"""Genera el contorno ilustrado de Jujuy para el panel «Explorá el mapa» del Home.

Fuente: límite provincial de OpenStreetMap vía Nominatim (© OpenStreetMap
contributors, ODbL). Se simplifica (Douglas-Peucker) y se proyecta a un
viewBox 0..1000 conservando la proporción. Los pines decorativos usan las
coordenadas reales de lugares del catálogo, proyectadas igual.

Salida: frontend/src/app/home/contorno-jujuy.ts (constantes TS).
Uso: python docs/maquetas-2026-11/contorno-jujuy.py
"""
import json
import math
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / 'frontend' / 'src' / 'app' / 'home' / 'contorno-jujuy.ts'
URL = ('https://nominatim.openstreetmap.org/search?state=Jujuy&country=Argentina'
       '&format=json&polygon_geojson=1&limit=1')

SALIDA_LIMITE = RAIZ / 'frontend' / 'src' / 'app' / 'editorial' / 'limite-jujuy.ts'

# slug, lat, lng, región, etiqueta, lado de la etiqueta (coordenadas de la tabla `lugar`;
# la capital, de la Plaza Belgrano del catálogo).
PINES = [
    ('la-quiaca', -22.1045, -65.5967, 'puna', 'La Quiaca', 'der'),
    ('laguna-de-los-pozuelos', -22.335, -65.98, 'puna', 'Pozuelos', 'izq'),
    ('serrania-del-hornocal', -23.205, -65.181, 'quebrada', 'Hornocal', 'der'),
    ('pucara-de-tilcara', -23.5895, -65.4024, 'quebrada', 'Tilcara', 'der'),
    ('cerro-siete-colores', -23.7448, -65.4995, 'quebrada', 'Purmamarca', 'izq-abajo'),
    ('salinas-grandes', -23.637, -66.095, 'puna', 'Salinas Grandes', 'izq'),
    ('parque-nacional-calilegua', -23.771, -64.851, 'yungas', 'Calilegua', 'der'),
    ('lagunas-de-yala', -24.117, -65.471, 'valles', 'Yala', 'izq'),
    ('plaza-belgrano-jujuy', -24.1858, -65.2995, 'capital', 'San Salvador', 'der'),
]


def douglas_peucker(puntos, tolerancia):
    if len(puntos) < 3:
        return puntos
    (x1, y1), (x2, y2) = puntos[0], puntos[-1]
    dx, dy = x2 - x1, y2 - y1
    norma = math.hypot(dx, dy) or 1e-12
    maximo, indice = 0.0, 0
    for i, (x, y) in enumerate(puntos[1:-1], start=1):
        d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / norma
        if d > maximo:
            maximo, indice = d, i
    if maximo <= tolerancia:
        return [puntos[0], puntos[-1]]
    izq = douglas_peucker(puntos[: indice + 1], tolerancia)
    der = douglas_peucker(puntos[indice:], tolerancia)
    return izq[:-1] + der


def main() -> None:
    pedido = urllib.request.Request(URL, headers={'User-Agent': 'JujuyGo/1.0 (contorno ilustrado)'})
    with urllib.request.urlopen(pedido, timeout=30) as respuesta:
        datos = json.load(respuesta)
    geo = datos[0]['geojson']
    anillos = geo['coordinates'] if geo['type'] == 'Polygon' else max(geo['coordinates'], key=lambda p: len(p[0]))
    anillo = anillos[0]  # [lng, lat]

    lngs = [p[0] for p in anillo]
    lats = [p[1] for p in anillo]
    lat_media = math.radians(sum(lats) / len(lats))
    kx = math.cos(lat_media)
    min_x, max_x = min(lngs) * kx, max(lngs) * kx
    min_y, max_y = -max(lats), -min(lats)
    escala = 1000 / max(max_x - min_x, max_y - min_y)
    ancho = (max_x - min_x) * escala
    alto = (max_y - min_y) * escala

    def proyectar(lng, lat):
        return ((lng * kx - min_x) * escala, (-lat - min_y) * escala)

    puntos = [proyectar(lng, lat) for lng, lat in anillo]
    # Anillo cerrado: se parte en el punto más lejano al inicio para que
    # Douglas-Peucker no colapse un segmento de longitud cero.
    lejano = max(range(len(puntos)), key=lambda i: math.dist(puntos[0], puntos[i]))
    simple = douglas_peucker(puntos[: lejano + 1], 3.5)[:-1] + douglas_peucker(puntos[lejano:], 3.5)
    camino = 'M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in simple) + ' Z'

    pines = []
    for slug, lat, lng, region, etiqueta, lado in PINES:
        x, y = proyectar(lng, lat)
        pines.append({'slug': slug, 'x': round(x), 'y': round(y), 'region': region, 'etiqueta': etiqueta, 'lado': lado})

    # Límite en lat/lng para enmascarar el mapa interactivo fuera de Jujuy.
    latlng = [(lat, lng) for lng, lat in anillo]
    lejano_g = max(range(len(latlng)), key=lambda i: math.dist(latlng[0], latlng[i]))
    simple_g = douglas_peucker(latlng[: lejano_g + 1], 0.004)[:-1] + douglas_peucker(latlng[lejano_g:], 0.004)
    SALIDA_LIMITE.write_text(
        '// Generado por docs/maquetas-2026-11/contorno-jujuy.py. No editar a mano.\n'
        '// Límite provincial de Jujuy [lat, lng], © OpenStreetMap contributors (ODbL), simplificado.\n'
        f'export const LIMITE_JUJUY: readonly [number, number][] = {json.dumps([[round(a, 4), round(b, 4)] for a, b in simple_g])};\n',
        encoding='utf-8',
    )

    SALIDA.write_text(
        '// Generado por docs/maquetas-2026-11/contorno-jujuy.py. No editar a mano.\n'
        '// Contorno: límite provincial de Jujuy, © OpenStreetMap contributors (ODbL), simplificado.\n'
        f'export const CONTORNO_VIEWBOX = \'0 0 {ancho:.0f} {alto:.0f}\';\n'
        f'export const CONTORNO_JUJUY = \'{camino}\';\n'
        f'export const PINES_JUJUY = {json.dumps(pines, ensure_ascii=False)} as const;\n',
        encoding='utf-8',
    )
    print(f'{len(anillo)} puntos -> {len(simple)}; viewBox {ancho:.0f}x{alto:.0f}')


if __name__ == '__main__':
    main()
