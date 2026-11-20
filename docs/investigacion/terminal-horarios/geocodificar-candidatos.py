#!/usr/bin/env python3
"""Pide a Nominatim hasta 8 candidatos por localidad dentro de una caja que
cubre Jujuy (y bordes de Salta, para Iruya). La elección del candidato
correcto la hace generar-mapa.py según las paradas vecinas de cada línea.

Salida: geocodificacion-candidatos.json  {key: {nombre, query, candidatos:[...]}}
Uso: python geocodificar-candidatos.py [--forzar]
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

from importlib import util

BASE = os.path.dirname(os.path.abspath(__file__))
spec = util.spec_from_file_location("geo", os.path.join(BASE, "geocodificar.py"))
geo = util.module_from_spec(spec)
spec.loader.exec_module(geo)

OUT = os.path.join(BASE, "geocodificacion-candidatos.json")
VIEWBOX = "-67.6,-21.6,-64.0,-24.8"
TIPOS_DESCARTADOS = {"peak", "river", "stream", "school", "hospital", "bus_stop", "mountain_range", "ridge"}


def consultar(q):
    params = {"q": q, "format": "json", "limit": "8", "countrycodes": "ar",
              "accept-language": "es", "viewbox": VIEWBOX, "bounded": "1"}
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=geo.UA)
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return json.loads(r.read().decode("utf8"))
    except Exception:
        return []


def main():
    forzar = "--forzar" in sys.argv
    anexos = json.load(open(geo.ANEXOS, encoding="utf8"))
    unicas = {}
    for a in anexos.values():
        for l in a.get("lineas", []):
            for sec in (l.get("secciones") or {}).values():
                for p in sec.get("paradas", []):
                    loc = (p.get("localidad") or "").strip()
                    if loc:
                        unicas.setdefault(geo.base_key(loc), set()).add(loc)

    out = {} if forzar or not os.path.exists(OUT) else json.load(open(OUT, encoding="utf8"))
    pendientes = [k for k in unicas if k not in out]
    print(f"localidades: {len(unicas)} | pendientes: {len(pendientes)}")
    for i, k in enumerate(pendientes, 1):
        rep = sorted(unicas[k], key=len)[0]
        if geo.NO_GEOCODIFICABLE.match(k) and k not in geo.ALIAS_N:
            out[k] = {"nombre": rep, "query": None, "candidatos": []}
            continue
        q = geo.ALIAS_N.get(geo.norm(rep), rep)
        vistos, cands = set(), []
        for r in consultar(q):
            if r.get("type") in TIPOS_DESCARTADOS:
                continue
            lat, lon = round(float(r["lat"]), 5), round(float(r["lon"]), 5)
            if (lat, lon) in vistos:
                continue
            vistos.add((lat, lon))
            cands.append({"lat": lat, "lon": lon, "tipo": r.get("type"),
                          "importancia": r.get("importance") or 0,
                          "display_name": r.get("display_name", "")})
        out[k] = {"nombre": rep, "query": q, "candidatos": cands}
        time.sleep(1.1)
        if i % 25 == 0:
            print(f"  {i}/{len(pendientes)}")
            json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    con = sum(1 for v in out.values() if v["candidatos"])
    print(f"listo: {con}/{len(out)} con al menos un candidato")


if __name__ == "__main__":
    main()
