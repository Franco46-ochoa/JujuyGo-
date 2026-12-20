# Normaliza extractos/*.json -> matriz de cobertura + chequeo de calidad.
# 1) mapeo de localidades -> paradas canónicas RN9 / ciudades dataset / zonas nuevas
# 2) por servicio: orden temporal (monotonía con wrap 24h) y detección de horas corruptas
#    (grilla de 72 min: 1:12, 2:24, 3:36, 4:48, 7:12, 8:24, 9:36, 10:48, 13:12...)
import json, glob, re, os, unicodedata
from collections import defaultdict, Counter

EXTRACTOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extractos')

# ---------- normalización de nombres de localidad ----------
def norm(s):
    if not s: return ''
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.upper()
    s = re.sub(r'[^A-Z0-9 ]', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s

# canonical id -> (display, ciudad_id_dataset o None, zona)
CANON = {
    # terminal / RN9 sur->norte
    'SAN SALVADOR DE JUJUY': ('terminal-jjs', 10, 'acceso'),
    'S S DE JUJUY': ('terminal-jjs', 10, 'acceso'),
    'S S DE JUJUY ': ('terminal-jjs', 10, 'acceso'),
    'SSJ': ('terminal-jjs', 10, 'acceso'),
    'JUJUY': ('terminal-jjs', 10, 'acceso'),  # ambiguo: también es la provincia; en tablas = terminal
    'VOLCAN': ('volcan', 15, 'quebrada'),
    'TUMBAYA GRANDE': ('tumbaya-grande', 17, 'quebrada'),
    'TUMBAYA': ('tumbaya', 16, 'quebrada'),
    'PURMAMARCA CRUCE': ('purmamarca-cruce', 18, 'quebrada'),
    'CRUCE PURMAMARCA': ('purmamarca-cruce', 18, 'quebrada'),
    'PURMAMARCA PUEBLO': ('purmamarca-pueblo', 19, 'quebrada'),
    'PURMAMARCA P': ('purmamarca-pueblo', 19, 'quebrada'),
    'PURMAMARCA': ('purmamarca-ambiguo', None, 'quebrada'),
    'MAIMARA': ('maimara', 20, 'quebrada'),
    'TILCARA': ('tilcara', 21, 'quebrada'),
    'HUACALERA': ('huacalera', 22, 'quebrada'),
    'SENADOR PEREZ': ('senador-perez', None, 'quebrada'),
    'UQUIA': ('uquia', 23, 'quebrada'),
    'HUMAHUACA': ('humahuaca', 24, 'quebrada'),
    'ABRA PAMPA': ('abra-pampa', 25, 'puna'),
    'LA QUIACA': ('la-quiaca', 26, 'puna'),
    # corredor RP4 / valles bajo
    'YALA': ('yala', 11, 'valles'),
    'LOZANO': ('lozano', 12, 'valles'),
    'LEON': ('leon', 13, 'valles'),
    'BARCENA': ('barcena', 14, 'valles'),
}

# variantes ya cubiertas por norm(); añadir alias compuestos frecuentes
ALIAS = {
    'P TE DIQUE LOS ALISOS': 'LOS ALISOS',
    'PTE DIQUE LOS ALISOS': 'LOS ALISOS',
    'MAQ VERON': 'M VERON',
    'MAQ . VERON': 'M VERON',
    'MAQ. VERON': 'M VERON',
    'LIB GRAL SAN MARTIN': 'L GRAL S M',
    'LIB GRAL SAN MARTIN.': 'L GRAL S M',
    'LIB. GRAL SAN MARTIN': 'L GRAL S M',
    'LIB. GRAL. SAN MARTIN': 'L GRAL S M',
    'L GRAL S M': 'L GRAL S M',
    'L.G. SAN MARTIN': 'L GRAL S M',
    'L GRAL SAN MARTIN': 'L GRAL S M',
    'H IRIGOYEN': 'HIPOLITO IRIGOYEN',
    'LA CENA': 'LA CIENAGA',
    'CIENAGA': 'LA CIENAGA',
    'LA CENAGA': 'LA CIENAGA',
}

def canon_localidad(raw):
    n = norm(raw)
    n = ALIAS.get(n, n)
    # prefijos/sufijos comunes
    n = re.sub(r'\s+', ' ', n).strip()
    if n in CANON: return CANON[n][0]
    # heurísticas RN9
    if n.startswith('SAN SALVADOR') or n.startswith('S S') or n == 'S SALVADOR DE JUJUY' or n.startswith('S SALVADOR'):
        return 'terminal-jjs'
    if n.startswith('PURMAMARCA'):
        if 'CRUCE' in n: return 'purmamarca-cruce'
        if 'PUEBLO' in n or n.endswith(' P') or n == 'PURMAMARCA P': return 'purmamarca-pueblo'
        return 'purmamarca-ambiguo'
    if n.startswith('MAIMARA') or n == 'MAIMARA': return 'maimara'
    if n.startswith('TILCARA'): return 'tilcara'
    if n.startswith('HUACALERA'): return 'huacalera'
    if n.startswith('UQUIA'): return 'uquia'
    if n.startswith('HUMAHUACA'): return 'humahuaca'
    if n.startswith('SENADOR PEREZ') or n.startswith('SENADOR'): return 'senador-perez'
    if n.startswith('TUMBAYA GRANDE') or n.startswith('TUMBAYA G'): return 'tumbaya-grande'
    if n.startswith('TUMBAYA'): return 'tumbaya'
    if n.startswith('VOLCAN') or n.startswith('VOLCÁN'): return 'volcan'
    if n.startswith('ABRA PAMPA') or n == 'ABRA PAMPA': return 'abra-pampa'
    if n.startswith('LA QUIACA'): return 'la-quiaca'
    if n.startswith('BARCENA') or n.startswith('BARCENA'): return 'barcena'
    if n.startswith('LEON') or n == 'LEON': return 'leon'
    if n.startswith('LOZANO'): return 'lozano'
    if n == 'YALA': return 'yala'
    if 'IRUYA' in n: return 'iruya'
    return 'OTRO:' + n

# ---------- horas ----------
def a_min(h):
    if not h or not isinstance(h, str): return None
    h = h.strip().replace('.', ':')
    m = re.match(r'^(\d{1,2})[:h](\d{2})$', h)
    if not m: return None
    hh, mm = int(m.group(1)), int(m.group(2))
    if hh > 35 or mm > 59: return None
    return hh * 60 + mm

# grilla corrupta de 72 min (excluye horas redondas 0/6/12/18)
def es_grilla72(mins):
    if mins is None: return False
    return mins % 72 == 0 and mins % 360 != 0

# ---------- cargar ----------
servicios = []  # cada servicio = una columna de una línea
for path in sorted(glob.glob(os.path.join(EXTRACTOS, '*.json'))):
    slug = os.path.basename(path)[:-5]
    d = json.load(open(path, encoding='utf-8'))
    emp = d.get('empresa') or slug
    for li, linea in enumerate(d.get('lineas', [])):
        for sv in linea.get('servicios', []):
            recorrido = []
            for p in sv.get('recorrido', []):
                loc_raw = (p.get('localidad') or '').strip()
                if not loc_raw: continue
                canon = canon_localidad(loc_raw)
                minutos = a_min(p.get('hora'))
                recorrido.append({
                    'raw': loc_raw,
                    'canon': canon,
                    'rol': (p.get('rol') or '').lower() or None,
                    'hora': p.get('hora'),
                    'min': minutos,
                })
            servicios.append({
                'empresa': emp, 'slug': slug,
                'linea_titulo': linea.get('titulo'), 'ruta': linea.get('ruta_declarada'),
                'sentido': linea.get('sentido'), 'bloque': linea.get('bloque'),
                'dias': linea.get('dias'), 'col': sv.get('col'), 'etiqueta': sv.get('etiqueta'),
                'recorrido': recorrido,
            })

print(f'servicios cargados: {len(servicios)}')

# ---------- chequeo de calidad por servicio ----------
reporte_calidad = []
for sv in servicios:
    pts = [p for p in sv['recorrido'] if p['min'] is not None]
    n = len(pts)
    if n < 2:
        continue
    grilla = sum(1 for p in pts if es_grilla72(p['min']))
    frac_grilla = grilla / n
    # monotonía con wrap: permitir pasos >= -30min (ruido) ; contar retrocesos > 45min
    retrocesos = 0
    prev = None
    for p in pts:
        if prev is not None:
            delta = p['min'] - prev
            # wrap: si delta < -720 asumimos cruce de medianoche ya representado
            if delta < -45 and delta > -1400:
                retrocesos += 1
        prev = p['min']
    sospechoso = frac_grilla > 0.4 or retrocesos >= max(1, n // 3)
    if sospechoso or frac_grilla > 0.15 or retrocesos > 0:
        reporte_calidad.append({
            'empresa': sv['empresa'], 'slug': sv['slug'], 'linea': sv['linea_titulo'],
            'col': sv['col'], 'n_puntos': n, 'frac_grilla72': round(frac_grilla, 2),
            'retrocesos': retrocesos, 'ruta': sv['ruta'],
        })

print(f'servicios con tiempos sospechosos: {len(reporte_calidad)}')
for r in reporte_calidad[:40]:
    print(f"  {r['slug']:20s} {str(r['linea'])[:30]:32s} col={r['col']} pts={r['n_puntos']} grilla={r['frac_grilla72']} retro={r['retrocesos']}")

# ---------- matriz de cobertura RN9 ----------
# paradas canónicas RN9 en orden sur->norte
ORDEN_RN9 = ['terminal-jjs', 'volcan', 'tumbaya-grande', 'tumbaya', 'purmamarca-cruce',
             'purmamarca-pueblo', 'maimara', 'tilcara', 'huacalera', 'senador-perez',
             'uquia', 'humahuaca', 'abra-pampa', 'la-quiaca', 'iruya']

cobertura = defaultdict(list)  # canon -> lista de (empresa, slug, linea, col, sentido, rol, hora)
for sv in servicios:
    for p in sv['recorrido']:
        if p['canon'] in ORDEN_RN9:
            cobertura[p['canon']].append({
                'empresa': sv['empresa'], 'slug': sv['slug'], 'linea': sv['linea_titulo'],
                'col': sv['col'], 'sentido': sv['sentido'], 'bloque': sv['bloque'],
                'rol': p['rol'], 'hora': p['hora'],
            })

print('\n=== COBERTURA RN9 (servicios que tocan cada parada) ===')
for stop in ORDEN_RN9:
    items = cobertura.get(stop, [])
    empresas = sorted(set(i['empresa'] for i in items))
    print(f'{stop:22s} {len(items):3d} toques | {len(empresas):2d} empresas: {", ".join(empresas[:8])}')

# guardar intermedios para análisis posterior
json.dump(reporte_calidad, open(os.path.join(EXTRACTOS, '_calidad.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
