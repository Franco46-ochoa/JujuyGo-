#!/usr/bin/env python3
"""Extrae de arbus.ar las lineas de Empresa Argentina (corredor Valles):
geometria real del recorrido (polyline codificado), waypoints (paradas con
coordenadas, en orden), nombres de paradas y nombre de la linea.

Salida: arbus-lineas.json
Uso: python extraer-arbus.py
"""
import json
import os
import re
import time
import urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "arbus-lineas.json")
SLUGS = [
    "san-pedro-arroyo-colorado", "san-pedro-el-piquete", "san-pedro-la-mendieta",
    "san-pedro-perico-directo", "san-pedro-perico-por-lotes", "san-pedro-piedritas",
    "san-pedro-santa-clara-el-piquete", "s-s-de-jujuy-palma-sola",
]
UA = {"User-Agent": "JujuyGo-investigacion/1.0"}


def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode("utf8")


def dec(s):
    pts, i, la, ln = [], 0, 0, 0
    while i < len(s):
        for k in range(2):
            sh = res = 0
            while True:
                b = ord(s[i]) - 63
                i += 1
                res |= (b & 31) << sh
                sh += 5
                if b < 32:
                    break
            dd = ~(res >> 1) if res & 1 else res >> 1
            if k == 0:
                la += dd
            else:
                ln += dd
        pts.append([round(la / 1e5, 5), round(ln / 1e5, 5)])
    return pts


def main():
    lineas = []
    for slug in SLUGS:
        url = f"https://arbus.ar/colectivos/{slug}"
        try:
            h = fetch(url)
        except Exception as e:
            print(f"  {slug}: ERROR {e}")
            continue
        m = re.search(r'<script type="application/json" id="line-data">(.*?)</script>', h, re.S)
        d = json.loads(m.group(1))
        stops = re.findall(r"<ul class=\"stops\">(.*?)</ul>", h, re.S)
        nombres = re.findall(r"<b>([^<]+)</b>", stops[0]) if stops else []
        hm = re.search(r"<h2[^>]*>Horarios</h2>(.*?)(<h2|$)", h, re.S)
        horarios = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", hm.group(1))).strip() if hm else ""
        tm = re.search(r"Tarifas entre paradas(.*?)(<h2|<section|$)", h, re.S)
        tarifas = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", tm.group(1))).strip()[:3000] if tm else ""
        lineas.append({
            "slug": slug,
            "url": url,
            "nombre": d.get("name"),
            "positions_url": d.get("positionsUrl"),
            "paradas": nombres,
            "waypoints": dec(d["waypoints"]) if d.get("waypoints") else [],
            "traza": dec(d["polyline"]) if d.get("polyline") else [],
            "horarios": horarios,
            "tarifas": tarifas,
        })
        print(f"  {slug}: {len(nombres)} paradas, {len(lineas[-1]['traza'])} pts traza")
        time.sleep(1.0)
    json.dump({"fuente": "https://arbus.ar/colectivos", "lineas": lineas},
              open(OUT, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(f"listo -> {OUT}")


if __name__ == "__main__":
    main()
