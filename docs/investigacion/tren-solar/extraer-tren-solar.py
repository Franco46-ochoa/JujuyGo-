"""Extrae el trazado ferroviario y las estaciones del Tren Solar de la Quebrada desde OpenStreetMap.

Fuente: API de lectura de OpenStreetMap (/api/0.6/map), © OpenStreetMap contributors (ODbL).
Overpass estaba saturado; se baja el corredor Volcán–Tilcara en cajas chicas.
Las estaciones (Volcán, Tumbaya, Purmamarca, Posta de Hornillos, Maimará, Tilcara)
son las que publica el sitio oficial https://trensolar.com.ar/ ; las coordenadas
salen de los nodos railway=station/halt de OSM. Si una estación no aparece en OSM,
queda sin coordenadas (no se inventa).

Salida: frontend/public/investigacion/tren-solar.json
Uso: python docs/investigacion/tren-solar/extraer-tren-solar.py
"""
import json
import math
import time
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
SALIDA = RAIZ / 'frontend' / 'public' / 'investigacion' / 'tren-solar.json'
CACHE = Path(__file__).resolve().parent / 'cache'
UA = 'JujuyGo/1.0 (investigacion tren solar; github Franco46-ochoa)'

# Estaciones oficiales en orden sur → norte (trensolar.com.ar).
ESTACIONES = ['Volcán', 'Tumbaya', 'Purmamarca', 'Posta de Hornillos', 'Maimará', 'Tilcara']

# Corredor: cajas (min_lng, min_lat, max_lng, max_lat) de ~0.06° x 0.06°.
CAJAS = []
lat = -23.95
while lat < -23.55:
    CAJAS.append((-65.52, lat, -65.36, min(lat + 0.06, -23.55)))
    lat += 0.06


def normalizar(texto):
    return unicodedata.normalize('NFD', texto).encode('ascii', 'ignore').decode().lower()


def bajar(caja):
    CACHE.mkdir(exist_ok=True)
    archivo = CACHE / ('%.2f_%.2f.xml' % (caja[1], caja[0]))
    if archivo.exists():
        return archivo.read_bytes()
    url = 'https://api.openstreetmap.org/api/0.6/map?bbox=%.4f,%.4f,%.4f,%.4f' % caja
    pedido = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(pedido, timeout=120) as r:
        datos = r.read()
    archivo.write_bytes(datos)
    time.sleep(1.5)
    return datos


def main():
    nodos, vias, estaciones_osm = {}, {}, []
    for caja in CAJAS:
        raiz = ET.fromstring(bajar(caja))
        for n in raiz.iter('node'):
            nodos[n.get('id')] = (float(n.get('lat')), float(n.get('lon')))
            tags = {t.get('k'): t.get('v') for t in n.iter('tag')}
            if tags.get('railway') in ('station', 'halt') or (tags.get('public_transport') == 'station' and tags.get('train') == 'yes'):
                estaciones_osm.append({'id': n.get('id'), 'nombre': tags.get('name', ''), 'lat': float(n.get('lat')), 'lng': float(n.get('lon')), 'tags': tags})
        for w in raiz.iter('way'):
            tags = {t.get('k'): t.get('v') for t in w.iter('tag')}
            if tags.get('railway') in ('rail', 'narrow_gauge', 'light_rail'):
                vias[w.get('id')] = [nd.get('ref') for nd in w.iter('nd')]

    # Une las vías en cadenas por nodos compartidos.
    segmentos = [[nodos[r] for r in refs if r in nodos] for refs in vias.values()]
    segmentos = [s for s in segmentos if len(s) >= 2]

    def clave(p):
        return (round(p[0], 6), round(p[1], 6))

    cadenas = [list(s) for s in segmentos]
    unido = True
    while unido:
        unido = False
        for i in range(len(cadenas)):
            for j in range(len(cadenas)):
                if i == j:
                    continue
                a, b = cadenas[i], cadenas[j]
                if clave(a[-1]) == clave(b[0]):
                    cadenas[i] = a + b[1:]
                elif clave(a[-1]) == clave(b[-1]):
                    cadenas[i] = a + b[::-1][1:]
                elif clave(a[0]) == clave(b[-1]):
                    cadenas[i] = b + a[1:]
                elif clave(a[0]) == clave(b[0]):
                    cadenas[i] = b[::-1] + a[1:]
                else:
                    continue
                cadenas.pop(j)
                unido = True
                break
            if unido:
                break

    def largo(c):
        return sum(math.dist(c[k], c[k + 1]) for k in range(len(c) - 1))

    cadenas.sort(key=largo, reverse=True)
    principal = cadenas[0] if cadenas else []
    if principal and principal[0][0] > principal[-1][0]:
        principal = principal[::-1]  # sur → norte
    principal = principal[::-1] if principal and principal[0][0] > principal[-1][0] else principal

    estaciones = []
    for nombre in ESTACIONES:
        candidatas = [e for e in estaciones_osm if normalizar(nombre) in normalizar(e['nombre'])]
        e = candidatas[0] if candidatas else None
        estaciones.append({
            'nombre': nombre,
            'lat': e['lat'] if e else None,
            'lng': e['lng'] if e else None,
            'osm_nodo': e['id'] if e else None,
            'nombre_osm': e['nombre'] if e else None,
        })

    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps({
        'fuente_trazado': 'OpenStreetMap (© OpenStreetMap contributors, ODbL) — vías railway=rail del corredor Volcán–Tilcara',
        'fuente_estaciones': 'Estaciones según https://trensolar.com.ar/ ; coordenadas de nodos railway=station de OpenStreetMap',
        'nota': 'Horarios y tarifas: consultar en trensolar.com.ar. Este archivo no tiene horarios.',
        'estaciones': estaciones,
        'trazado': [[round(a, 5), round(b, 5)] for a, b in principal[::3]] + ([[round(principal[-1][0], 5), round(principal[-1][1], 5)]] if principal else []),
        'otras_estaciones_osm': [{'nombre': e['nombre'], 'lat': e['lat'], 'lng': e['lng']} for e in estaciones_osm],
    }, ensure_ascii=False, indent=1), encoding='utf-8')
    print('vías', len(vias), 'cadenas', len(cadenas), 'principal', len(principal), 'puntos; largo°', round(largo(principal), 3) if principal else 0)
    for e in estaciones:
        print(e)
    print('estaciones OSM:', [(e['nombre'], e['lat'], e['lng']) for e in estaciones_osm])


if __name__ == '__main__':
    main()
