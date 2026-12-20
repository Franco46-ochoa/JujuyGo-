#!/usr/bin/env python3
# normalizar-servicios.py — fase 3 del pipeline terminal-horarios.
#
# Entrada (todo dentro de esta carpeta):
#   extractos/*.json                  servicios transcritos (SPEC-EXTRACCION)
#   paradas-geocodificadas.json       nombre crudo -> {ok,lat,lon,...}
#   extractos/_calidad.json           frac_grilla72 por servicio
#   lineas-indice.md                  región estimada por línea
#
# Salida:
#   ../../../backend/src/data/terminal-horarios.json
#
# Reglas (spec 056):
#   - Las paradas son confiables; las horas ~50% corruptas (grilla 72min).
#     frac_grilla72 >= 0.5  -> las horas se marcan 'estimada' al proyectar.
#   - '00:00' se trata como placeholder -> hora null (salvo terminus reales
#     documentados; se cuentan en meta.placeholders_0000).
#   - dias/observaciones se parsean a una regla por columna de servicio;
#     lo no parseable queda dias_regla=null (el servicio va a pendientes).
#   - Nada se inventa: sin coordenada -> lat/lng null; sin regla de días
#     -> null; hora inválida -> null.
#
# Uso: python normalizar-servicios.py   (desde esta carpeta)

import json, glob, os, re, sys, unicodedata, hashlib
from collections import defaultdict, Counter

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(BASE, '..', '..', '..', 'backend', 'src', 'data', 'terminal-horarios.json'))

# ---------------------------------------------------------------- utilidades

def norm(s):
    if not s:
        return ''
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.upper()
    s = re.sub(r'[^A-Z0-9 ]', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s

def slugify(s):
    s = norm(s).lower()
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s

def a_min(h):
    """'HH:MM' (H puede ser >23 por trasnocho) -> minutos, o None."""
    if not h or not isinstance(h, str):
        return None
    h = h.strip().replace('.', ':')
    m = re.match(r'^(\d{1,2})[:h](\d{2})$', h)
    if not m:
        return None
    hh, mm = int(m.group(1)), int(m.group(2))
    if mm > 59 or hh > 47:
        return None
    return hh * 60 + mm

def hora_de_min(t):
    return f"{(t // 60) % 24:02d}:{t % 60:02d}"

# ---------------------------------------------------------------- canonicalización
# Alias de nombres crudos -> forma canónica ANTES del slug.
ALIAS = {
    'LIB GRAL SAN MARTIN': 'LIBERTADOR GENERAL SAN MARTIN',
    'LIB. GRAL SAN MARTIN': 'LIBERTADOR GENERAL SAN MARTIN',
    'LIB. GRAL. SAN MARTIN': 'LIBERTADOR GENERAL SAN MARTIN',
    'LIB GRAL S M': 'LIBERTADOR GENERAL SAN MARTIN',
    'L GRAL S M': 'LIBERTADOR GENERAL SAN MARTIN',
    'L.G. SAN MARTIN': 'LIBERTADOR GENERAL SAN MARTIN',
    'L GRAL SAN MARTIN': 'LIBERTADOR GENERAL SAN MARTIN',
    'LIBERTADOR GRAL SAN MARTIN': 'LIBERTADOR GENERAL SAN MARTIN',
    'S S DE JUJUY': 'SAN SALVADOR DE JUJUY',
    'S SALVADOR DE JUJUY': 'SAN SALVADOR DE JUJUY',
    'S SALVADOR JUJUY': 'SAN SALVADOR DE JUJUY',
    'SSJ': 'SAN SALVADOR DE JUJUY',
    'JUJUY': 'SAN SALVADOR DE JUJUY',
    'SAN SALVADOR': 'SAN SALVADOR DE JUJUY',
    'SAN SALVADOR DE JUJUY.': 'SAN SALVADOR DE JUJUY',
    'MAQ VERON': 'MAQUINISTA VERON',
    'MAQ . VERON': 'MAQUINISTA VERON',
    'MAQ. VERON': 'MAQUINISTA VERON',
    'M VERON': 'MAQUINISTA VERON',
    'P TE DIQUE LOS ALISOS': 'PRESIDENTE DIQUE LOS ALISOS',
    'PTE DIQUE LOS ALISOS': 'PRESIDENTE DIQUE LOS ALISOS',
    'LOS ALISOS': 'PRESIDENTE DIQUE LOS ALISOS',
    'H IRIGOYEN': 'HIPOLITO IRIGOYEN',
    'CIENAGA': 'LA CIENAGA',
    'LA CENA': 'LA CIENAGA',
    'TUMBAYA GRANDE': 'TUMBAYA GRANDE',
    'PURMAMARCA CRUCE': 'PURMAMARCA CRUCE',
    'CRUCE PURMAMARCA': 'PURMAMARCA CRUCE',
    'PURMAMARCA PUEBLO': 'PURMAMARCA PUEBLO',
    'PURMAMARCA P': 'PURMAMARCA PUEBLO',
    'LA MENDIETA': 'LA MENDIETA',
    'EL CARMEN': 'EL CARMEN',
    'SAN ANTONIO': 'SAN ANTONIO',
    'VILLA JARDIN DE REYES': 'VILLA JARDIN DE REYES',
    'REYES': 'VILLA JARDIN DE REYES',
    'SALINAS GRANDES': 'SALINAS GRANDES',
}

# Prefijos que resuelven a un canon aunque el nombre tenga más texto.
PREFIJOS = [
    ('LIBERTADOR GENERAL SAN MARTIN', 'LIBERTADOR GENERAL SAN MARTIN'),
    ('LIBERTADOR GRAL SAN MARTIN', 'LIBERTADOR GENERAL SAN MARTIN'),
    ('L G SAN MARTIN', 'LIBERTADOR GENERAL SAN MARTIN'),
    ('LGRAL SAN MARTIN', 'LIBERTADOR GENERAL SAN MARTIN'),
    ('L GRAL SAN MARTIN', 'LIBERTADOR GENERAL SAN MARTIN'),
    ('SAN SALVADOR DE JUJUY', 'SAN SALVADOR DE JUJUY'),
    ('S S DE JUJUY', 'SAN SALVADOR DE JUJUY'),
    ('S SALVADOR DE JUJUY', 'SAN SALVADOR DE JUJUY'),
    ('S SALVADOR JUJUY', 'SAN SALVADOR DE JUJUY'),
    ('SAN SALVADOR', 'SAN SALVADOR DE JUJUY'),
    ('PURMAMARCA CRUCE', 'PURMAMARCA CRUCE'),
    ('CRUCE PURMAMARCA', 'PURMAMARCA CRUCE'),
    ('PURMAMARCA PUEBLO', 'PURMAMARCA PUEBLO'),
    ('PURMAMARCA P', 'PURMAMARCA PUEBLO'),
    ('TUMBAYA GRANDE', 'TUMBAYA GRANDE'),
    ('MAQUINISTA VERON', 'MAQUINISTA VERON'),
    ('MAQ VERON', 'MAQUINISTA VERON'),
    ('PTE DIQUE LOS ALISOS', 'PRESIDENTE DIQUE LOS ALISOS'),
    ('LA CIENAGA', 'LA CIENAGA'),
    ('VILLA JARDIN DE REYES', 'VILLA JARDIN DE REYES'),
    ('HIPOLITO IRIGOYEN', 'HIPOLITO IRIGOYEN'),
    ('LA MENDIETA', 'LA MENDIETA'),
]

def canon_localidad(raw):
    """Nombre crudo -> clave canónica de parada (o None si hay que slugificar)."""
    n = norm(raw)
    n = ALIAS.get(n, n)
    n = re.sub(r'\s+', ' ', n).strip()
    if n in ALIAS.values() or n in ALIAS:
        return ALIAS.get(n, n)
    for pref, canon in PREFIJOS:
        if n == pref or n.startswith(pref + ' ') or n.startswith(pref + '.'):
            return canon
    if n.startswith('PURMAMARCA'):
        if 'CRUCE' in n:
            return 'PURMAMARCA CRUCE'
        if 'PUEBLO' in n or n.endswith(' P'):
            return 'PURMAMARCA PUEBLO'
        return 'PURMAMARCA'
    if n.startswith('SAN SALVADOR') or n.startswith('S S') or n == 'SSJ' or n.startswith('S SALVADOR'):
        return 'SAN SALVADOR DE JUJUY'
    if n.startswith('LIBERTADOR') or n.startswith('L GRAL') or n.startswith('L.G.'):
        return 'LIBERTADOR GENERAL SAN MARTIN'
    return n  # el resto se slugifica tal cual

# ---------------------------------------------------------------- días
DIAS = {
    'DOMINGO': 0, 'LUNES': 1, 'MARTES': 2, 'MIERCOLES': 3,
    'JUEVES': 4, 'VIERNES': 5, 'SABADO': 6,
}
DIAS_ALT = {'MIÉRCOLES': 'MIERCOLES', 'SÁBADO': 'SABADO', 'MIERCOLES': 'MIERCOLES'}

def _norm_dias_txt(t):
    t = norm(t)
    t = t.replace('MIÉRCOLES', 'MIERCOLES').replace('SÁBADO', 'SABADO')
    # abreviaturas de día -> nombre completo (\b evita tocar LUNES/VIERNES/...)
    for ab, full in [('LUN', 'LUNES'), ('MAR', 'MARTES'), ('MIE', 'MIERCOLES'),
                     ('JUE', 'JUEVES'), ('VIE', 'VIERNES'), ('SAB', 'SABADO'),
                     ('DOM', 'DOMINGO')]:
        t = re.sub(r'\b' + ab + r'\b', full, t)
    return t

def regla_dias_simple(texto):
    """Texto libre -> regla {dias_semana, todos, feriados, periodo_lectivo, texto} o None."""
    t = _norm_dias_txt(texto or '')
    if not t:
        return None
    tl = t.lower()
    regla = {'dias_semana': [], 'todos': False, 'feriados': False,
             'periodo_lectivo': False, 'texto': (texto or '').strip()}

    if re.search(r'\bdiari[oa]s?\b', tl) and 'no' not in tl:
        regla['todos'] = True
        regla['periodo_lectivo'] = 'lectiv' in tl or 'escolar' in tl
        return regla
    if 'todos los dias' in tl:
        regla['todos'] = True
        return regla

    # "lunes a viernes", "lun-vie", "domingos a viernes", "de lunes a miercoles"
    m = re.search(r'(lunes|martes|miercoles|jueves|viernes|sabado|domingo)s?\s*(?:a|al|[-–—])\s*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)s?', tl)
    if m:
        def dia_key(w):
            w = w.upper()
            for k in DIAS:
                if w.startswith(k) or k.startswith(w):
                    return DIAS[k]
            return None
        a, b = dia_key(m.group(1)), dia_key(m.group(2))
        if a is not None and b is not None:
            if a <= b:
                regla['dias_semana'] = list(range(a, b + 1))
            else:
                regla['dias_semana'] = list(range(a, 7)) + list(range(0, b + 1))
            regla['feriados'] = 'feriado' in tl
            regla['periodo_lectivo'] = 'lectiv' in tl or 'escolar' in tl
            return regla

    # lista de días: "lunes, miercoles y viernes", "martes, miercoles, viernes y domingos"
    encontrados = []
    for k, v in DIAS.items():
        if re.search(r'\b' + k.lower() + r's?\b', tl):
            encontrados.append(v)
    if encontrados:
        regla['dias_semana'] = sorted(set(encontrados))
        regla['feriados'] = 'feriado' in tl or 'y feriados' in tl
        regla['periodo_lectivo'] = 'lectiv' in tl or 'escolar' in tl
        # "dias habiles" sin días concretos -> lun-vie
        if not regla['dias_semana'] and 'habiles' in tl:
            regla['dias_semana'] = [1, 2, 3, 4, 5]
        return regla if regla['dias_semana'] else None

    if 'habiles' in tl or 'lectiv' in tl or 'escolar' in tl:
        regla['dias_semana'] = [1, 2, 3, 4, 5]
        regla['periodo_lectivo'] = 'lectiv' in tl or 'escolar' in tl
        regla['feriados'] = 'feriado' in tl
        return regla
    return None

def parsear_reglas_linea(dias_texto, obs_texto):
    """Devuelve {etiqueta: regla} o {'*': regla} si es una sola regla para todo."""
    textos = [str(t) for t in (dias_texto, obs_texto) if t]
    combinado = ' || '.join(textos)

    simple = regla_dias_simple(dias_texto or '')
    if simple and not re.search(r'servicio\s*\d|etiqueta|modalidad|leyenda|\d\s*=\s*', combinado, re.I):
        return {'*': simple}

    reglas = {}
    # inline "etiqueta=regla": "1=Diario, 2=Lun-Vie hábiles, 4=Sab y Dom"
    for m in re.finditer(r'(\d{1,2})\s*=\s*([^,;|]+)', combinado):
        r = regla_dias_simple(m.group(2))
        if r:
            reglas[m.group(1)] = r
    # "N- texto" / "N.- texto" / "Servicio N: texto" -> regla del tramo siguiente
    for m in re.finditer(
            r'(?:servicio\s*)?(\d{1,2})\s*[-–—:.]+\s*([^|;]*?)'
            r'(?=(?:servicio\s*)?\d{1,2}\s*[-–—:.]+\s*|$)', combinado, re.I):
        num, txt = m.group(1), m.group(2)
        if num in reglas:
            continue
        r = regla_dias_simple(txt[:250])
        if r:
            reglas[num] = r
    if reglas:
        return reglas
    if simple:
        return {'*': simple}
    r_obs = regla_dias_simple(obs_texto or '')
    if r_obs:
        return {'*': r_obs}
    return {}

def regla_para_servicio(reglas, etiqueta, col):
    if not reglas:
        return None
    if '*' in reglas:
        return reglas['*']
    et = str(etiqueta or '').strip()
    # etiqueta puede ser '1', '2', '5-7', 'Servicio 3'...
    m = re.match(r'^(\d+)', et)
    if m and m.group(1) in reglas:
        return reglas[m.group(1)]
    if str(col) in reglas:
        return reglas[str(col)]
    # '5-7' -> probar cada número
    for part in re.findall(r'\d+', et):
        if part in reglas:
            return reglas[part]
    return None

# ---------------------------------------------------------------- región (lineas-indice)

def cargar_regiones():
    """lineas-indice.md -> {(slug, titulo_norm): region}."""
    path = os.path.join(BASE, 'lineas-indice.md')
    regiones = {}
    if not os.path.exists(path):
        return regiones
    for line in open(path, encoding='utf-8'):
        if not line.startswith('|'):
            continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if len(cells) < 5 or cells[0] in ('Empresa', '---') or set(cells[0]) <= set('-: '):
            continue
        empresa, linea, region, ruta, calidad, url = (cells + [''] * 6)[:6]
        m = re.search(r'terminaldeomnibusdejujuy\.com\.ar/([^/]+)/?', url or '')
        if not m:
            continue
        slug = m.group(1)
        # la "linea" del índice a veces es el título, a veces un número
        key = (slug, norm(linea))
        regiones[key] = region
        regiones[(slug, norm(ruta)[:60])] = region
    return regiones

def region_de(slug, titulo, ruta, regiones):
    for key in [(slug, norm(titulo)), (slug, norm(ruta)[:60])]:
        if key in regiones:
            return regiones[key]
    # fallback: mismo slug, cualquier línea
    for (s, _), r in regiones.items():
        if s == slug:
            return r
    return 'otra'

# ---------------------------------------------------------------- main

def main():
    # geocodificadas: norm(nombre) -> mejor entrada ok
    geo_path = os.path.join(BASE, 'paradas-geocodificadas.json')
    geo_raw = json.load(open(geo_path, encoding='utf-8'))
    geo = {}
    for k, v in geo_raw.items():
        nk = norm(k)
        cur = geo.get(nk)
        if cur is None or (not cur.get('ok') and v.get('ok')):
            geo[nk] = v

    # calidad por (slug, col); si hay varias, nos quedamos con la peor (conservador)
    calidad = {}
    for q in json.load(open(os.path.join(BASE, 'extractos', '_calidad.json'), encoding='utf-8')):
        key = (q.get('slug'), q.get('col'))
        prev = calidad.get(key)
        frac = q.get('frac_grilla72')
        if prev is None or (frac is not None and (prev is None or frac > prev)):
            calidad[key] = frac

    regiones = cargar_regiones()

    # 1) recolectar localidades crudas -> canon
    archivos = sorted(glob.glob(os.path.join(BASE, 'extractos', '*.json')))
    # linea-60-jujuy-la-mendieta duplica san-jose-s-a-linea-15-60 (misma línea 60,
    # mismos anexos I-III según RESUMEN; verificado en revisión 2026-11-30)
    SLUGS_DEDUPE = {'linea-60-jujuy-la-mendieta'}
    servicios_raw = []
    for path in archivos:
        slug = os.path.basename(path)[:-5]
        if slug.startswith('_') or slug in SLUGS_DEDUPE:
            continue
        d = json.load(open(path, encoding='utf-8'))
        for li, linea in enumerate(d.get('lineas', [])):
            reglas = parsear_reglas_linea(linea.get('dias'), linea.get('observaciones'))
            for sv in linea.get('servicios', []):
                pts = []
                for p in sv.get('recorrido', []):
                    loc = (p.get('localidad') or '').strip()
                    if not loc:
                        continue
                    pts.append({
                        'canon': canon_localidad(loc),
                        'nombre_crudo': loc,
                        'rol': (p.get('rol') or '').lower() or None,
                        'hora': p.get('hora'),
                    })
                if len(pts) < 2:
                    continue
                servicios_raw.append({
                    'slug': slug, 'linea_idx': li, 'empresa': d.get('empresa') or slug,
                    'pagina': d.get('pagina'), 'titulo': linea.get('titulo'),
                    'ruta': linea.get('ruta_declarada'), 'sentido': linea.get('sentido'),
                    'bloque': linea.get('bloque'), 'dias_texto': linea.get('dias'),
                    'obs': linea.get('observaciones'), 'reglas': reglas,
                    'etiqueta': sv.get('etiqueta'), 'col': sv.get('col'),
                    'pts': pts,
                })

    # 2) universo de paradas: canon -> {nombres, geo}
    paradas = {}
    def parada_de(canon, nombre_crudo):
        if canon not in paradas:
            paradas[canon] = {'canon': canon, 'nombres': set(), 'geo': None}
        paradas[canon]['nombres'].add(nombre_crudo)
        return paradas[canon]

    for s in servicios_raw:
        for p in s['pts']:
            parada_de(p['canon'], p['nombre_crudo'])

    freq_nombres = Counter(p['nombre_crudo'] for s in servicios_raw for p in s['pts'])

    # coordenadas: buscar en geo por cada nombre crudo normalizado y por el canon
    sin_coord = []
    geo_por_canon = defaultdict(list)   # canon -> [(nombre, lat, lng)]
    for canon, info in paradas.items():
        for cand in sorted(info['nombres']):
            for forma in {norm(cand), norm(ALIAS.get(norm(cand), cand))}:
                g = geo.get(forma)
                if g and g.get('ok') and g.get('lat') is not None and g.get('lon') is not None:
                    geo_por_canon[canon].append((cand, float(g['lat']), float(g['lon'])))
                    break
        # elegir la coordenada del nombre más frecuente con geo ok
        freq = {n: freq_nombres.get(n, 0) for n, _, _ in geo_por_canon[canon]}
        mejor = None
        for cand, la, lo in geo_por_canon[canon]:
            if mejor is None or freq.get(cand, 0) > freq.get(mejor[0], 0):
                mejor = (cand, la, lo)
        if mejor:
            # guardar display del geo ganador
            disp = None
            for forma in {norm(mejor[0]), norm(ALIAS.get(norm(mejor[0]), mejor[0]))}:
                g = geo.get(forma)
                if g and g.get('ok'):
                    disp = g.get('display_name')
                    break
            info['geo'] = {'lat': mejor[1], 'lng': mejor[2], 'display': disp}
        else:
            sin_coord.append(canon)

    # La terminal es la parada real de los servicios; la geocodificación de
    # "San Salvador de Jujuy" apunta al centro municipal (~3 km al norte).
    ssj = paradas.get('SAN SALVADOR DE JUJUY')
    if ssj:
        ssj['geo'] = {'lat': -24.2128, 'lng': -65.2891,
                      'display': 'Terminal de Ómnibus SS.Jujuy (coordenadas del backend)'}

    # colisiones: mismo canon con geos a >0,3 grados (~30 km) -> revisar a mano
    colisiones = []
    for canon, pts_geo in geo_por_canon.items():
        lats = [p[1] for p in pts_geo]
        lngs = [p[2] for p in pts_geo]
        if pts_geo and (max(lats) - min(lats) > 0.3 or max(lngs) - min(lngs) > 0.3):
            colisiones.append((canon, sorted(set((round(p[1], 3), round(p[2], 3)) for p in pts_geo))))
    # 3) emitir paradas (nombre visible = el más frecuente en la fuente)
    out_paradas = []
    canon_a_slug = {}
    for canon in sorted(paradas):
        info = paradas[canon]
        slug = 'term-' + slugify(canon)
        canon_a_slug[canon] = slug
        nombre = max(info['nombres'], key=lambda n: freq_nombres.get(n, 0))
        out_paradas.append({
            'id': slug,
            'slug': slug,
            'nombre': nombre.strip().title(),
            'lat': info['geo']['lat'] if info['geo'] else None,
            'lng': info['geo']['lng'] if info['geo'] else None,
            'coordenada_fuente': info['geo']['display'] if info['geo'] else None,
            'aliases': sorted(info['nombres']),
        })

    # 4) emitir servicios
    out_servicios = []
    stats = {'placeholders_0000': 0, 'horas_invalidas': 0, 'sin_regla_dias': 0,
             'servicios': 0, 'paradas': len(out_paradas),
             'con_coordenadas': sum(1 for p in out_paradas if p['lat'] is not None)}
    for s in servicios_raw:
        regla = regla_para_servicio(s['reglas'], s['etiqueta'], s['col'])
        if regla is None:
            stats['sin_regla_dias'] += 1
        frac = calidad.get((s['slug'], s['col']))
        recorrido = []
        prev_min = None
        for p in s['pts']:
            pid = canon_a_slug.get(p['canon'])
            if pid is None:
                continue
            mn_raw = a_min(p['hora'])
            mn = None
            hora_out = None
            if mn_raw is not None:
                if mn_raw == 0:
                    # '00:00' en esta fuente es casi siempre placeholder
                    stats['placeholders_0000'] += 1
                else:
                    cand = mn_raw
                    if prev_min is not None and cand < prev_min - 60:
                        # probable cruce de medianoche: el parte lo publica como
                        # 0:xx aunque sea del día siguiente
                        cand += 1440
                        if cand < prev_min - 60:
                            stats['horas_invalidas'] += 1
                            cand = None
                    if cand is not None:
                        mn = cand
                        hora_out = hora_de_min(cand)
                        prev_min = cand
            elif p['hora']:
                stats['horas_invalidas'] += 1
            recorrido.append({'parada': pid, 'rol': p['rol'], 'hora': hora_out,
                              'minutos': mn})
        if len(recorrido) < 2:
            continue
        sid = f"term-{s['slug']}-{s['linea_idx']}-{s['col'] if s['col'] is not None else 'x'}"
        stats['servicios'] += 1
        out_servicios.append({
            'id': sid,
            'empresa': s['empresa'],
            'pagina': s['pagina'],
            'linea': s['titulo'],
            'ruta_declarada': s['ruta'],
            'sentido': s['sentido'],
            'bloque': s['bloque'],
            'etiqueta': s['etiqueta'],
            'col': s['col'],
            'dias_texto': s['dias_texto'],
            'dias_regla': regla,
            'calidad_tiempos': frac,
            'region': region_de(s['slug'], s['titulo'], s['ruta'], regiones),
            'recorrido': recorrido,
        })

    doc = {
        'meta': {
            'generado_en': '2026-11-30',
            'fuente': 'terminaldeomnibusdejujuy.com.ar',
            'version': 1,
            'generado_por': 'docs/investigacion/terminal-horarios/normalizar-servicios.py',
            'nota': 'Datos del sitio público del terminal (extracción autorizada). Paradas confiables; horas con calidad variable (calidad_tiempos = frac_grilla72; >=0.5 => horas estimadas). dias_regla null => pendiente dias-no-verificados.',
            'conteos': stats,
        },
        'paradas': out_paradas,
        'servicios': out_servicios,
    }
    # 5) hash del archivo serializado con sha256 vacío (reproducible desde JS:
    #    los floats integrales como 0.0/1.0 no sobreviven un round-trip JSON.parse)
    doc['meta']['sha256'] = ''
    canon = json.dumps(doc, ensure_ascii=False, indent=1) + '\n'
    doc['meta']['sha256'] = hashlib.sha256(canon.encode('utf-8')).hexdigest()

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    # newline='' : sin traducción de saltos (el hash es sobre \n siempre)
    with open(OUT, 'w', encoding='utf-8', newline='') as f:
        f.write(json.dumps(doc, ensure_ascii=False, indent=1))
        f.write('\n')

    # reporte
    print(f"paradas: {stats['paradas']} ({stats['con_coordenadas']} con coords)")
    print(f"servicios: {stats['servicios']}")
    print(f"sin regla de días: {stats['sin_regla_dias']}")
    print(f"placeholders 00:00 anulados: {stats['placeholders_0000']}")
    print(f"horas inválidas/retrocesos anulados: {stats['horas_invalidas']}")
    print(f"sin coordenadas ({len(sin_coord)}): {sorted(sin_coord)[:40]}")
    if colisiones:
        print(f"COLISIONES geo (>0,3°): {colisiones}")
    print(f"-> {OUT}")
    print(f"sha256: {doc['meta']['sha256']}")

if __name__ == '__main__':
    main()
