#!/usr/bin/env python3
"""Genera mapa-data.js para mapa.html.

1. Por cada linea/seccion elige, para cada parada, el candidato de Nominatim
   que minimiza el recorrido total (programacion dinamica sobre las paradas
   en orden). Asi "Volcan" cae en Tumbaya y no en un barrio de Perico.
2. Descarta paradas que obligan a un desvio absurdo respecto de sus vecinas.
3. Traza cada tramo por calle/ruta con OSRM (cache en osrm-cache.json).
   Si OSRM no rutea o el tramo da un rodeo > 2.5x la distancia recta, el
   tramo queda recto y se dibuja punteado.

Uso: python generar-mapa.py [--sin-osrm]
"""
import json
import math
import os
import sys
import time
import unicodedata
import re
import urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
ANEXOS = os.path.join(BASE, "anexos.json")
CANDS = os.path.join(BASE, "geocodificacion-candidatos.json")
OSRM_CACHE = os.path.join(BASE, "osrm-cache.json")
OUT = os.path.join(BASE, "mapa-data.js")
OSRM = "https://router.project-osrm.org/route/v1/driving/"
UA = {"User-Agent": "JujuyGo-investigacion/1.0"}

# Misma coordenada que backend/src/routes/transporte.js (terminal-jjs), pendiente de verificar en PARTE.md
TERMINAL = (-24.2128, -65.2891)
FIJOS = {"SAN SALVADOR DE JUJUY": TERMINAL, "JUJUY": TERMINAL}
# Nombre del anexo -> clave de candidatos a usar (Nominatim resuelve "Tres Pozos" en La Poma, Salta)
MISMO_LUGAR = {"TRES POZOS": "SANTUARIO TRES POZOS"}
PENAL_RANGO_KM = 3.0
DESVIO_MAX = 3.0
DESVIO_MIN_KM = 40
RODEO_MAX = 2.5

COLORS = {"quebrada": "#e8734a", "yungas": "#2f9e5b", "valles": "#3b7fd0", "puna": "#8e44ad"}


def norm(s):
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", s.upper().strip())


def base_key(s):
    return re.sub(r"\s+", " ", re.sub(r"[^A-Z0-9 ]", " ", norm(s))).strip()


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


def region_principal(region):
    r = (region or "").replace("mixta:", "")
    return r.split("+")[0] if r else "otra"


def candidatos(loc, cands):
    k = base_key(loc)
    if k in FIJOS:
        return [{"lat": FIJOS[k][0], "lon": FIJOS[k][1], "display_name": "Terminal de Ómnibus SSJ"}]
    return (cands.get(MISMO_LUGAR.get(k, k)) or {}).get("candidatos", [])


def elegir(paradas, cands):
    """Viterbi: minimiza suma de distancias + penalidad por rango del candidato."""
    pasos = [(p, candidatos(p, cands)) for p in paradas]
    pasos = [(p, c) for p, c in pasos if c]
    if not pasos:
        return []
    costo = [i * PENAL_RANGO_KM for i in range(len(pasos[0][1]))]
    previo = []
    for j in range(1, len(pasos)):
        ant, act = pasos[j - 1][1], pasos[j][1]
        nuevo, back = [], []
        for i, c in enumerate(act):
            mejor = min(range(len(ant)), key=lambda a: costo[a] + km((ant[a]["lat"], ant[a]["lon"]), (c["lat"], c["lon"])))
            nuevo.append(costo[mejor] + km((ant[mejor]["lat"], ant[mejor]["lon"]), (c["lat"], c["lon"])) + i * PENAL_RANGO_KM)
            back.append(mejor)
        costo, previo = nuevo, previo + [back]
    i = min(range(len(costo)), key=lambda x: costo[x])
    idx = [i]
    for back in reversed(previo):
        i = back[i]
        idx.append(i)
    idx.reverse()
    return [{"nombre": p, "lat": c[i]["lat"], "lon": c[i]["lon"], "lugar": c[i]["display_name"]}
            for (p, c), i in zip(pasos, idx)]


def depurar(puntos):
    descartados = []
    cambio = True
    while cambio and len(puntos) > 2:
        cambio = False
        for i in range(1, len(puntos) - 1):
            a, p, b = [(x["lat"], x["lon"]) for x in (puntos[i - 1], puntos[i], puntos[i + 1])]
            directo = km(a, b)
            via = km(a, p) + km(p, b)
            if via - directo > DESVIO_MIN_KM and via > DESVIO_MAX * max(directo, 1):
                descartados.append(puntos.pop(i))
                cambio = True
                break
    return puntos, descartados


def osrm_tramo(a, b, cache, usar_osrm):
    key = f"{a[0]:.4f},{a[1]:.4f};{b[0]:.4f},{b[1]:.4f}"
    if key in cache:
        return cache[key]
    if not usar_osrm:
        return None
    url = f"{OSRM}{a[1]},{a[0]};{b[1]},{b[0]}?overview=full&geometries=geojson"
    res = None
    for intento in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                j = json.loads(r.read().decode("utf8"))
            ruta = (j.get("routes") or [None])[0]
            if ruta:
                res = {"km": round(ruta["distance"] / 1000, 1),
                       "coords": [[round(lat, 5), round(lon, 5)] for lon, lat in ruta["geometry"]["coordinates"]]}
            break
        except Exception:
            time.sleep(2 * (intento + 1))
    cache[key] = res
    time.sleep(1.0)
    return res


def main():
    usar_osrm = "--sin-osrm" not in sys.argv
    anexos = json.load(open(ANEXOS, encoding="utf8"))
    cands = json.load(open(CANDS, encoding="utf8"))
    cache = json.load(open(OSRM_CACHE, encoding="utf8")) if os.path.exists(OSRM_CACHE) else {}

    lineas, n_tramos, n_rectos = [], 0, 0
    for emp, a in anexos.items():
        for l in a.get("lineas", []):
            for sec_name, sec in (l.get("secciones") or {}).items():
                nombres = [(p.get("localidad") or "").strip() for p in sec.get("paradas", [])]
                nombres = [n for n in nombres if n and base_key(n) != "SALE"]
                puntos, descartados = depurar(elegir(nombres, cands))
                if len(puntos) < 2:
                    continue
                tramos = []
                for p, q in zip(puntos, puntos[1:]):
                    a_, b_ = (p["lat"], p["lon"]), (q["lat"], q["lon"])
                    if km(a_, b_) < 0.3:
                        continue
                    r = osrm_tramo(a_, b_, cache, usar_osrm)
                    n_tramos += 1
                    recto = not r or r["km"] > RODEO_MAX * max(km(a_, b_), 2)
                    n_rectos += recto
                    tramos.append({"recto": recto, "coords": [list(a_), list(b_)] if recto else r["coords"]})
                reg = region_principal(l.get("region"))
                lineas.append({
                    "empresa": a.get("empresa") or emp,
                    "linea": l.get("linea") or "?",
                    "titulo": l.get("titulo") or "",
                    "region": reg,
                    "region_detalle": l.get("region") or "",
                    "seccion": sec_name,
                    "color": COLORS.get(reg, "#777"),
                    "paradas_total": len(nombres),
                    "puntos": puntos,
                    "descartados": [d["nombre"] for d in descartados],
                    "sin_coordenada": [n for n in nombres if not candidatos(n, cands)],
                    "tramos": tramos,
                })
            json.dump(cache, open(OSRM_CACHE, "w", encoding="utf8"))

    data = {"lineas": lineas, "terminal": list(TERMINAL), "generado": time.strftime("%Y-%m-%d"),
            "colores": COLORS}
    with open(OUT, "w", encoding="utf8") as f:
        f.write("window.MAPA_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n")
    print(f"{len(lineas)} trazas | tramos {n_tramos} | por ruta {n_tramos - n_rectos} | rectos {n_rectos}")


if __name__ == "__main__":
    main()
