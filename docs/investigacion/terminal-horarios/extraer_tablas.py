# Extrae las tablas TablePress de cada página del terminal a TSV (filas x cols,
# resolviendo rowspan/colspan). Salida: tsv/<slug>.tsv + resumen en stdout.
import re, os, glob
from lxml import html as LH

SRC = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(SRC, 'tsv')
os.makedirs(OUT, exist_ok=True)

def extraer_tablas(doc):
    """Devuelve lista de tablas; cada tabla = lista de filas de celdas (texto)."""
    tablas = []
    for tab in doc.xpath('//table[contains(@class,"tablepress")]'):
        filas = []
        # span tracking: grid[r][c] ocupado por rowspan
        pendientes = {}  # (row, col) -> texto para rellenar
        grid_filas = []
        trs = tab.xpath('.//tr')
        for ri, tr in enumerate(trs):
            celdas = []
            ci = 0
            # obtener th/td en orden
            for cell in tr.xpath('./th|./td'):
                # saltar columnas ocupadas por rowspan de filas anteriores
                while (ri, ci) in pendientes:
                    celdas.append(pendientes.pop((ri, ci)))
                    ci += 1
                txt = ' '.join(cell.itertext()).strip()
                txt = re.sub(r'\s+', ' ', txt)
                colspan = int(cell.get('colspan', 1))
                rowspan = int(cell.get('rowspan', 1))
                # anexar repeticiones por colspan
                for k in range(colspan):
                    celdas.append(txt if k == 0 else '')
                    if rowspan > 1:
                        pendientes[(ri + rowspan - 1, ci)] = txt  # solo última fila la necesita? no: cada fila intermedia
                    ci += 1
                if rowspan > 1:
                    # marcar ocupación en filas intermedias también
                    for dr in range(1, rowspan):
                        for k in range(colspan):
                            pendientes.setdefault((ri + dr, ci - colspan + k), txt)
            # cerrar fila: rellenar pendientes restantes
            maxc = max([len(celdas)] + [c for (r, c) in pendientes if r == ri] or [0])
            while len(celdas) < maxc:
                if (ri, len(celdas)) in pendientes:
                    celdas.append(pendientes.pop((ri, len(celdas))))
                else:
                    celdas.append('')
                if len(celdas) > 60: break
            filas.append(celdas)
            # limpiar pendientes de esta fila
            for key in [k for k in pendientes if k[0] == ri]:
                pendientes.pop(key, None)
        if filas:
            tablas.append(filas)
    return tablas

resumen = []
for path in sorted(glob.glob(os.path.join(SRC, '*.html'))):
    slug = os.path.basename(path)[:-5]
    if slug in ('horarios-locales', 'horarios-nacionales', 'index', 'mapa', 'mapa-arbus'):
        continue
    doc = LH.parse(path)
    tablas = extraer_tablas(doc)
    if not tablas:
        resumen.append((slug, 0, 0, 0))
        continue
    # puede haber varias tablas por página; concatenar con separador
    out = os.path.join(OUT, slug + '.tsv')
    nfilas = 0
    with open(out, 'w', encoding='utf-8') as f:
        for ti, filas in enumerate(tablas):
            if ti > 0:
                f.write('\n### TABLA %d ###\n' % (ti + 1))
            for fila in filas:
                f.write('\t'.join(fila) + '\n')
                nfilas += 1
    resumen.append((slug, len(tablas), nfilas, os.path.getsize(out)))

for slug, nt, nf, sz in resumen:
    print(f'{slug:45s} tablas={nt} filas={nf:4d} bytes={sz}')
