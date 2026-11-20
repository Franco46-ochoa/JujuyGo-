#!/usr/bin/env python3
"""Geocodifica las paradas de los anexos del terminal via Nominatim (OSM).

Lee anexos.json, junta las localidades de cada linea (salidas+regresos),
las normaliza, consulta Nominatim con rate-limit educado y escribe:
  - paradas-geocodificadas.json : cache nombre -> resultado OSM
  - lineas-paradas-geo.csv     : empresa,linea,seccion,orden,localidad,lat,lon,fuente_calidad

Uso: python geocodificar.py [--forzar]
"""
import csv
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
ANEXOS = os.path.join(BASE, "anexos.json")
CACHE = os.path.join(BASE, "geocodificacion-cache.json")
OUT_JSON = os.path.join(BASE, "paradas-geocodificadas.json")
OUT_CSV = os.path.join(BASE, "lineas-paradas-geo.csv")

UA = {"User-Agent": "JujuyGo-investigacion/1.0 (contacto: proyecto local)"}
# Bbox aprox de la provincia de Jujuy para validar resultados
BBOX = (-68.6, -25.6, -64.0, -21.4)  # minlon,minlat,maxlon,maxlat

# Alias evidentes -> forma canonica para buscar en OSM
ALIAS = {
    "JUJUY": "San Salvador de Jujuy",
    "LIB GRAL SAN MARTIN": "Libertador General San Martín",
    "LIB. GRAL SAN MARTIN": "Libertador General San Martín",
    "LIB. GRAL. SAN MARTIN": "Libertador General San Martín",
    "LIB GRAL SAN MARTIN.": "Libertador General San Martín",
    "L.G. SAN MARTIN": "Libertador General San Martín",
    "L.Gral.S.M": "Libertador General San Martín",
    "P. BLANCA.": "Pampa Blanca",
    "MANANTIALES": "Manantiales",
    "MANATIALES": "Manantiales",  # error tipografico del anexo
    "PUEBLO VIEJO": "Pueblo Viejo",
    "Purmamarca - Pueblo": "Purmamarca",
    "Purmamarca (Pueblo)": "Purmamarca",
    "Purmamarca Pueblo": "Purmamarca",
    "Purmamarca-Pueblo": "Purmamarca",
    "Purmamarca-pueblo": "Purmamarca",
    "Purmamarca P.": "Purmamarca",
    "PURMAMARCA - PUEBLO": "Purmamarca",
    "PURMAMARCA CRUCE": "Purmamarca",
    "PURMAMARCA PUEBLO": "Purmamarca",
    "PURMAMARCA Pueblo": "Purmamarca",
    "Abra Pampa.": "Abra Pampa",
    "POTRERRILLO": "Potrerillos, Jujuy",
    "POTRERRILLOS": "Potrerillos, Jujuy",
    "PAMPICHELA": "Pampichuela, Jujuy",
    "EMP. YOSCABA": "Yoscaba, Jujuy",
    "CUESTA DE URON": "Cuesta de Urón, Jujuy",
}

# Nombres que NO son localidades geocodificables (cruces, empalmes, genericos)
NO_GEOCODIFICABLE = re.compile(
    r"^(CRUCE|EMPALME|EMP\.|ESC\.|ESCUELA|CEMENTerio|CEMENTerio|PTE\.|MAQ|H\.|F\.|L\.|M\.|RIO|R\. ?O|ACCESO|PUERTA|ORATORIO|LOTE|CONDOR$|CASILLAS$)",
    re.I,
)

def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.upper().strip()
    s = re.sub(r"\s+", " ", s)
    return s


# ALIAS indexado por forma normalizada (norm() = MAYUSCULAS sin acentos)
ALIAS_N = {norm(k): v for k, v in ALIAS.items()}


def base_key(s: str) -> str:
    """Normaliza para deduplicar variantes de escritura."""
    s = norm(s)
    s = re.sub(r"[^A-Z0-9 ]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def en_bbox(lat: float, lon: float) -> bool:
    return BBOX[1] <= lat <= BBOX[3] and BBOX[0] <= lon <= BBOX[2]


def nominatim(q: str):
    params = {
        "q": q,
        "format": "json",
        "limit": "1",
        "countrycodes": "ar",
        "accept-language": "es",
    }
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf8"))


def buscar(localidad: str):
    """Devuelve dict con lat/lon/osm o None."""
    n = norm(localidad)
    alias = ALIAS_N.get(n, localidad)
    candidatos = [alias]
    if "," not in alias:
        candidatos.append(f"{alias}, Jujuy, Argentina")
    # variantes: sin 'de', con 'localidad'
    for c in list(candidatos):
        candidatos.append(c.replace("San Salvador de Jujuy", "San Salvador de Jujuy, Jujuy"))
    for q in candidatos:
        try:
            res = nominatim(q)
        except Exception:
            res = []
        if not res:
            time.sleep(1.1)
            continue
        top = res[0]
        try:
            lat, lon = float(top["lat"]), float(top["lon"])
        except Exception:
            time.sleep(1.1)
            continue
        if not en_bbox(lat, lon):
            time.sleep(1.1)
            continue
        return {
            "lat": lat,
            "lon": lon,
            "osm_type": top.get("type"),
            "osm_class": top.get("class"),
            "display_name": top.get("display_name", ""),
            "query": q,
        }
        # no return -> sleep below unreachable
    return None


def main():
    forzar = "--forzar" in sys.argv
    anexos = json.load(open(ANEXOS, encoding="utf8"))

    # 1) juntar localidades unicas por clave normalizada
    unicas = {}  # key -> {nombres:set, lineas:set}
    filas = []   # (empresa, linea, seccion, idx, localidad)
    for emp, a in anexos.items():
        for l in a.get("lineas", []):
            lid = l.get("linea") or "?"
            for sec_name, sec in (l.get("secciones") or {}).items():
                for i, p in enumerate(sec.get("paradas", [])):
                    loc = (p.get("localidad") or "").strip()
                    if not loc:
                        continue
                    filas.append((emp, lid, sec_name, i, loc))
                    k = base_key(loc)
                    unicas.setdefault(k, {"nombres": set(), "lineas": set()})
                    unicas[k]["nombres"].add(loc)
                    unicas[k]["lineas"].add(f"{emp}/{lid}")

    # 2) cargar cache
    cache = {}
    if os.path.exists(CACHE) and not forzar:
        cache = json.load(open(CACHE, encoding="utf8"))

    pendientes = [k for k in unicas if k not in cache]
    print(f"localidades unicas: {len(unicas)} | pendientes: {len(pendientes)}")

    # 3) geocodificar pendientes
    hechos = 0
    for k in pendientes:
        # nombre representativo: el mas corto (suele ser el mas limpio)
        rep = sorted(unicas[k]["nombres"], key=len)[0]
        if NO_GEOCODIFICABLE.match(base_key(rep)) and base_key(rep) not in ALIAS_N:
            cache[k] = {"error": "no_geocodificable", "nombre": rep}
        else:
            res = buscar(rep)
            if res:
                cache[k] = {"ok": True, "nombre": rep, **res}
            else:
                cache[k] = {"error": "sin_resultado", "nombre": rep}
        hechos += 1
        time.sleep(1.1)  # rate limit Nominatim
        if hechos % 25 == 0:
            print(f"  {hechos}/{len(pendientes)} ...")
            json.dump(cache, open(CACHE, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    json.dump(cache, open(CACHE, "w", encoding="utf8"), ensure_ascii=False, indent=1)

    # 4) emitir paradas-geocodificadas.json (por nombre original)
    out = {}
    for k, info in unicas.items():
        c = cache.get(k, {})
        for nombre in info["nombres"]:
            out[nombre] = {
                "key": k,
                "ok": bool(c.get("ok")),
                "lat": c.get("lat"),
                "lon": c.get("lon"),
                "osm_type": c.get("osm_type"),
                "display_name": c.get("display_name"),
                "error": c.get("error"),
                "lineas": sorted(info["lineas"]),
            }
    json.dump(out, open(OUT_JSON, "w", encoding="utf8"), ensure_ascii=False, indent=1)

    # 5) CSV por linea/parada
    with open(OUT_CSV, "w", newline="", encoding="utf8") as f:
        w = csv.writer(f)
        w.writerow(["empresa", "linea", "seccion", "orden", "localidad", "lat", "lon",
                    "osm_type", "calidad"])
        for emp, lid, sec, i, loc in filas:
            c = out.get(loc, {})
            cal = "ok" if c.get("ok") else (c.get("error") or "?")
            w.writerow([emp, lid, sec, i, loc, c.get("lat") or "", c.get("lon") or "",
                        c.get("osm_type") or "", cal])

    ok = sum(1 for v in cache.values() if v.get("ok"))
    print(f"listo: {ok}/{len(unicas)} geocodificadas -> {OUT_JSON} , {OUT_CSV}")


if __name__ == "__main__":
    main()
