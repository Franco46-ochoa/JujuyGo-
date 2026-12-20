# Cruza horarios del dataset (hq-XXXX) con servicios del terminal para generar
# candidatos a PARADAS_INTERMEDIAS_CONFIRMADAS: {horario, parada} = "este servicio
# del dataset pasa por esta ciudad", evidenciado por el anexo del terminal.
#
# Reglas:
# - Solo servicios NO urbanos del dataset (los 'Urbano' los cubre colejuy).
# - Match exige: misma empresa + mismo origen + misma hora de salida (±tol)
#   + mismo destino final + el servicio del terminal lista esa parada intermedia.
# - purmamarca-ambiguo NO confirma ni 18 ni 19.
import json, glob, os, re, unicodedata
from collections import defaultdict

BASE = os.path.dirname(os.path.abspath(__file__))

def norm(s):
    if not s: return ''
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.upper()
    s = re.sub(r'[^A-Z0-9 ]', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s

# ---------- canon_localidad (misma lógica que normalizar.py) ----------
CANON = {
    'SAN SALVADOR DE JUJUY': 'terminal-jjs', 'S S DE JUJUY': 'terminal-jjs',
    'JUJUY': 'terminal-jjs', 'SSJ': 'terminal-jjs',
    'VOLCAN': 'volcan', 'TUMBAYA GRANDE': 'tumbaya-grande', 'TUMBAYA': 'tumbaya',
    'PURMAMARCA CRUCE': 'purmamarca-cruce', 'CRUCE PURMAMARCA': 'purmamarca-cruce',
    'PURMAMARCA PUEBLO': 'purmamarca-pueblo', 'PURMAMARCA P': 'purmamarca-pueblo',
    'PURMAMARCA': 'purmamarca-ambiguo',
    'MAIMARA': 'maimara', 'TILCARA': 'tilcara', 'HUACALERA': 'huacalera',
    'SENADOR PEREZ': 'senador-perez', 'UQUIA': 'uquia', 'HUMAHUACA': 'humahuaca',
    'ABRA PAMPA': 'abra-pampa', 'LA QUIACA': 'la-quiaca',
    'YALA': 'yala', 'LOZANO': 'lozano', 'LEON': 'leon', 'BARCENA': 'barcena',
}
ALIAS = {
    'LIB GRAL SAN MARTIN': 'L GRAL S M', 'LIB GRAL SAN MARTIN.': 'L GRAL S M',
    'LIB. GRAL SAN MARTIN': 'L GRAL S M', 'LIB. GRAL. SAN MARTIN': 'L GRAL S M',
    'L GRAL S M': 'L GRAL S M', 'L.G. SAN MARTIN': 'L GRAL S M',
    'MAQ VERON': 'M VERON', 'MAQ . VERON': 'M VERON', 'MAQ. VERON': 'M VERON',
    'H IRIGOYEN': 'HIPOLITO IRIGOYEN', 'CIENAGA': 'LA CIENAGA', 'LA CENA': 'LA CIENAGA',
    'P TE DIQUE LOS ALISOS': 'LOS ALISOS', 'PTE DIQUE LOS ALISOS': 'LOS ALISOS',
}
def canon_localidad(raw):
    n = norm(raw); n = ALIAS.get(n, n); n = re.sub(r'\s+', ' ', n).strip()
    if n in CANON: return CANON[n]
    if n.startswith('SAN SALVADOR') or n.startswith('S S') or n.startswith('S SALVADOR'): return 'terminal-jjs'
    if n.startswith('PURMAMARCA'):
        if 'CRUCE' in n: return 'purmamarca-cruce'
        if 'PUEBLO' in n or n.endswith(' P') or n == 'PURMAMARCA P': return 'purmamarca-pueblo'
        return 'purmamarca-ambiguo'
    if n.startswith('MAIMARA'): return 'maimara'
    if n.startswith('TILCARA'): return 'tilcara'
    if n.startswith('HUACALERA'): return 'huacalera'
    if n.startswith('UQUIA'): return 'uquia'
    if n.startswith('HUMAHUACA'): return 'humahuaca'
    if n.startswith('SENADOR'): return 'senador-perez'
    if n.startswith('TUMBAYA GRANDE') or n.startswith('TUMBAYA G'): return 'tumbaya-grande'
    if n.startswith('TUMBAYA'): return 'tumbaya'
    if n.startswith('VOLCAN'): return 'volcan'
    if n.startswith('ABRA PAMPA'): return 'abra-pampa'
    if n.startswith('LA QUIACA'): return 'la-quiaca'
    if n.startswith('BARCENA'): return 'barcena'
    if n.startswith('LEON'): return 'leon'
    if n.startswith('LOZANO'): return 'lozano'
    if n == 'YALA': return 'yala'
    if 'IRUYA' in n: return 'iruya'
    return 'OTRO:' + n

def a_min(h):
    if not h or not isinstance(h, str): return None
    h = h.strip().replace('.', ':')
    m = re.match(r'^(\d{1,2})[:h](\d{2})$', h)
    if not m: return None
    hh, mm = int(m.group(1)), int(m.group(2))
    return hh * 60 + mm if hh <= 35 and mm <= 59 else None

# canon -> dataset ciudad_id (solo ciudades del modelo RN9)
CANON_A_CIUDAD = {
    'terminal-jjs': 10, 'yala': 11, 'lozano': 12, 'leon': 13, 'barcena': 14,
    'volcan': 15, 'tumbaya': 16, 'tumbaya-grande': 17, 'purmamarca-cruce': 18,
    'purmamarca-pueblo': 19, 'maimara': 20, 'tilcara': 21, 'huacalera': 22,
    'uquia': 23, 'humahuaca': 24, 'abra-pampa': 25, 'la-quiaca': 26, 'iruya': 27,
}
CIUDAD_A_CANON = {v: k for k, v in CANON_A_CIUDAD.items()}

# empresa dataset -> predicado sobre empresa terminal
EMPRESAS = {
    'evelia': lambda e: 'evelia' in e,
    'santa ana': lambda e: 'santa ana' in e,
    'panamericano': lambda e: 'panamericano' in e,
    'vientos del norte': lambda e: 'viento' in e,
    'san jose': lambda e: 'san jose' in e or 'san jos' in e,
    'el quiaqueño': lambda e: 'quiaque' in e or 'quiaquen' in e,
    'jama bus': lambda e: 'jama' in e,
    'balut': lambda e: 'balut' in e,
    'transporte iruya': lambda e: 'iruya' in e,
    'travil': lambda e: 'travil' in e,
}
def empresa_key(nombre):
    n = norm(nombre).lower()
    for k, pred in EMPRESAS.items():
        if pred(n): return k
    return None

# ---------- cargar dataset ----------
ds = json.load(open(os.path.join(BASE, 'dataset.json'), encoding='utf-8'))
ciudades = {c['id']: c for c in ds['ciudades']}
horarios = [h for h in ds['horarios'] if h.get('servicio') != 'Urbano']
print(f'dataset: {len(horarios)} horarios no urbanos de {len(ds["horarios"])}')

# ---------- cargar servicios terminal ----------
servicios = []
for path in sorted(glob.glob(os.path.join(BASE, 'extractos', '*.json'))):
    slug = os.path.basename(path)[:-5]
    if slug.startswith('_'): continue
    d = json.load(open(path, encoding='utf-8'))
    emp = d.get('empresa') or slug
    for linea in d.get('lineas', []):
        for sv in linea.get('servicios', []):
            pts = []
            for p in sv.get('recorrido', []):
                loc = (p.get('localidad') or '').strip()
                if not loc: continue
                pts.append({'canon': canon_localidad(loc), 'rol': (p.get('rol') or '').lower() or None,
                            'hora': p.get('hora'), 'min': a_min(p.get('hora'))})
            if len(pts) < 2: continue
            servicios.append({'empresa': emp, 'slug': slug, 'ekey': empresa_key(emp),
                              'linea': linea.get('titulo'), 'ruta': linea.get('ruta_declarada'),
                              'sentido': linea.get('sentido'), 'bloque': linea.get('bloque'),
                              'pts': pts})

con_empresa = [s for s in servicios if s['ekey']]
print(f'servicios terminal con empresa mapeable: {len(con_empresa)} de {len(servicios)}')

# ---------- matching ----------
TOL = 10  # minutos de tolerancia en hora de salida
candidatos = defaultdict(set)   # hq_id -> set(parada_ciudad_id)
match_log = []
sin_match_hq = 0

for h in horarios:
    ekey = empresa_key(h['empresa'])
    if not ekey: continue
    o_canon = CIUDAD_A_CANON.get(h['origen_id'])
    d_canon = CIUDAD_A_CANON.get(h['destino_id'])
    if not o_canon or not d_canon: continue
    hmin = a_min(h['hora'])
    if hmin is None: continue

    matches = []
    for sv in con_empresa:
        if sv['ekey'] != ekey: continue
        first, last = sv['pts'][0], sv['pts'][-1]
        if first['canon'] != o_canon or last['canon'] != d_canon: continue
        if first['min'] is None or abs(first['min'] - hmin) > TOL: continue
        matches.append(sv)

    if not matches:
        sin_match_hq += 1
        continue

    # intermedias: ciudades del dataset que aparecen como parada intermedia
    for sv in matches:
        parada_ids = set()
        for p in sv['pts'][1:-1]:
            cid = CANON_A_CIUDAD.get(p['canon'])
            if cid and cid != h['origen_id'] and cid != h['destino_id']:
                parada_ids.add(cid)
        for pid in parada_ids:
            candidatos[h['id']].add(pid)
        match_log.append({'hq': h['id'], 'empresa': h['empresa'], 'hora': h['hora'],
                          'o': h['origen_id'], 'd': h['destino_id'],
                          'terminal': f"{sv['slug']}/{sv['linea']}", 'paradas': sorted(parada_ids)})

print(f'\nhorarios con match en terminal: {len(candidatos)} | sin match: {sin_match_hq}')
total_par = sum(len(v) for v in candidatos.values())
print(f'candidatos (horario,parada) totales: {total_par}')

# volcar
out = {
    'generado': '2026-11-30',
    'fuente_evidencia': 'terminaldeomnibusdejujuy.com.ar anexos por empresa',
    'tolerancia_min': TOL,
    'candidatos': {k: sorted(v) for k, v in sorted(candidatos.items())},
    'matches': match_log,
}
json.dump(out, open(os.path.join(BASE, 'candidatos-intermedias.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)

# resumen por horario origen->destino
por_par = defaultdict(int)
for hq, pids in candidatos.items():
    for pid in pids: por_par[pid] += 1
print('\n=== paradas confirmables por ciudad (dataset id) ===')
for pid in sorted(por_par, key=lambda x: -por_par[x]):
    print(f'  id={pid:2d} {ciudades.get(pid,{}).get("nombre","?"):22s} -> {por_par[pid]} horarios')
