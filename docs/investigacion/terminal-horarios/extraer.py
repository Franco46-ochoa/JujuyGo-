"""Extrae los horarios publicados por el Terminal de Ómnibus de Jujuy.

Fuente: https://terminaldeomnibusdejujuy.com.ar/ (WordPress + TablePress).
- /horarios-locales/  -> tabla de llegadas a terminal (tabla 1)
- /horarios-nacionales/ -> tabla de líneas nacionales (tabla 4)
- /<empresa>/          -> un anexo por empresa con paradas, modalidad y horarios

Uso:  python docs/investigacion/terminal-horarios/extraer.py
Salida: este mismo directorio (llegadas-terminal.csv, nacionales.csv,
        anexos.json, lineas-indice.md).

NO es el dataset autorizado de horarios (backend/src/data/horario-quebrada.js).
Es materia prima de investigacion: los tiempos de algunos anexos vienen
corrompidos del PDF->HTML y las "OBSERVACIONES" definen que dias corre cada
numero de servicio. Ver README.md antes de usar estos datos.
"""

import csv
import html
import json
import re
import sys
import time
import unicodedata
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

BASE = "https://terminaldeomnibusdejujuy.com.ar"
SALIDA = Path(__file__).resolve().parent
UA = {"User-Agent": "JujuyGo-investigacion/1.0 (contacto: repo JujuyGo)"}

EMPRESAS = [
    "travil_sas", "24-de-septiembre", "23-de-agosto", "andes-bus",
    "andes-norte", "armagedon", "balut", "barranca", "burgos-bus",
    "el-humahuaqueno", "el-quiaqueno-srl", "el-yaveno", "etel-viajes",
    "evelia", "fdo-gutierrez-e-hijos-srl", "figueroa", "futuro-srl",
    "gch-gaspar", "gral-savio", "jama-bus", "linea-60-jujuy-la-mendieta",
    "pal-bus", "pana-bus",
    "panamericano-2b-65-24-43-3-2-2a-34-34a-32-2c-y-54",
    "purmamarca-jv-sas", "san-cayetano-srl", "san-jose-s-a-linea-15-60",
    "san-jose-s-a-3a", "santa-ana-srl", "t-cruz", "tasil",
    "transporte-fenix", "transporte-iruya", "transporte-lopez",
    "transporte-nahuel", "transporte-zoe", "tu-argentina",
    "viento-del-norte", "yasuvi-srl",
]

PAGINAS = {
    "llegadas-terminal": "/horarios-locales/",
    "nacionales": "/horarios-nacionales/",
}

RE_LINEA = re.compile(r"LINEA\s*(?:N[°ºoª.]*)?\s*([0-9A-Z][0-9A-Z\-]*)", re.I)
RE_TITULO_FIN = re.compile(r"ANEXO|SALIDA|REGRESO|LLEGADA|LOCALIDADES", re.I)
RE_TIEMPO = re.compile(r"^\d{1,2}[:.]\d{2}$|^-{2,}|^s/d$")
RE_HORA_DIA = re.compile(r"^\d{1,2}[:.]\d{2}$")
# fila que es solo el nombre de la empresa (con o sin prefijo EMPRESA)
RE_PURO_EMPRESA = re.compile(
    r"^(EMPRESA\s+)?[\"“'\wáéíóúñ .&()/-]{2,60}?"
    r"\b(S\.?\s?A\.?|S\.?\s?R\.?\s?L\.?|SRL|LTDA\.?|SAS)\b\.?\s*$", re.I)
# prefijo "EMPRESA X S.A." al inicio del titulo
RE_PREFIJO_EMPRESA = re.compile(
    r"^EMPRESA\s+[\"“'\wáéíóúñ .&()/-]{2,60}?"
    r"\b(S\.?\s?A\.?|S\.?\s?R\.?\s?L\.?|SRL|LTDA\.?|SAS)\b\.?\s+", re.I)
RE_PURO_NOMBRE_EMP = re.compile(
    r"^[A-ZÁÉÍÓÚÑ0-9\"“' .&()/-]{2,60}?"
    r"\b(S\.?A\.?|S\.?R\.?L\.?|SRL|LTDA|SAS)\.?\s*$")


def norm(texto):
    """Mayusculas sin tildes, para matchear LINEA/LÍNEA igual."""
    return unicodedata.normalize("NFKD", texto).encode(
        "ascii", "ignore").decode().upper()
# Valores que aparecen donde el PDF->HTML puso basura (orden de parada
# codificado como hora, celdas combinadas rotas, etc.)
RE_TARDE = re.compile(r"^([0-9]|1[0-2]):(00|12|24|36|48)$")


class TablaHTML(HTMLParser):
    """Parsea <table> conservando texto y spans por celda."""

    def __init__(self):
        super().__init__()
        self.tablas = []
        self._t = self._f = self._c = None
        self._buf = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "table":
            self._t = []
        elif self._t is not None and tag == "tr":
            self._f = []
        elif self._f is not None and tag in ("td", "th"):
            self._c = {
                "t": "",
                "cs": int(a.get("colspan", 1)),
                "rs": int(a.get("rowspan", 1)),
            }
            self._buf = []

    def handle_data(self, d):
        if self._buf is not None:
            self._buf.append(d)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self._c is not None:
            self._c["t"] = html.unescape("".join(self._buf))
            self._c["t"] = re.sub(r"[ \t\xa0]+", " ", self._c["t"]).strip()
            self._f.append(self._c)
            self._c = self._buf = None
        elif tag == "tr" and self._f is not None:
            self._t.append(self._f)
            self._f = None
        elif tag == "table" and self._t is not None:
            self.tablas.append(self._t)
            self._t = None


def bajar(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")


def fecha_modificacion(slug):
    """Fecha 'modified' de la pagina WP via REST (None si falla)."""
    try:
        data = json.loads(bajar(
            f"{BASE}/wp-json/wp/v2/pages?slug={slug}&_fields=modified"))
        return data[0]["modified"] if data else None
    except Exception:  # noqa: BLE001
        return None


def filas_tabla(html_doc):
    p = TablaHTML()
    p.feed(html_doc)
    return p.tablas[0] if p.tablas else []


def texto_fila(fila):
    return " | ".join(c["t"] for c in fila if c["t"])


def es_titulo_linea(texto):
    return bool(RE_LINEA.search(texto)) and not RE_TITULO_FIN.search(
        texto.split("LINEA", 1)[0]
    )


def parsear_anexo(tabla):
    """Convierte la tabla de un anexo en lineas -> secciones -> paradas.

    Estructura tolerante: busca filas 'LINEA', luego bloques
    SALIDAS/REGRESOS/LLEGADAS con filas LOCALIDADES y paradas
    (localidad, Sale/Pasa/Llega, tiempos...). Las OBSERVACIONES se guardan
    como texto crudo: ahi esta el mapeo numero de servicio -> dias.
    """
    lineas = []
    actual = None
    seccion = None
    en_obs = False
    bloque = 0
    pre_titulo = []  # filas antes del primer LINEA (algunas paginas
    # ponen la ruta antes que el numero de linea)

    def es_cabecera_linea(up):
        m = RE_LINEA.search(up)
        if not m or len(up) > 90:
            return None
        pos = up.find("LINEA")
        return m if pos <= 25 else None

    for fila in tabla:
        txt = texto_fila(fila)
        if not txt:
            continue
        up = norm(txt)
        m = es_cabecera_linea(up)
        if m:
            # cada fila LINEA abre una linea nueva (un anexo puede tener
            # varias variantes: 25, 25-A, 25-B...) y cierra las
            # observaciones de la anterior
            actual = {
                "linea": m.group(1),
                "titulo": "",
                "secciones": {},
                "observaciones": [],
            }
            lineas.append(actual)
            seccion = None
            en_obs = False
            bloque = 0
            continue
        if en_obs or "OBSERVACIONES" in up:
            if "OBSERVACIONES" in up:
                en_obs = True
                resto = txt.split(":", 1)[-1].strip()
                if actual is not None and resto and resto != "OBSERVACIONES":
                    actual["observaciones"].append(resto)
                continue
            if actual is not None:
                actual["observaciones"].append(txt)
            continue
        if actual is None:
            if not up.startswith("EMPRESA"):
                pre_titulo.append(txt)
            continue
        sm = re.match(r"\s*(SALIDAS?|REGRESOS?|REGERESOS?|LLEGADAS?)\s*:?", up)
        if sm:
            base = sm.group(1).lower()
            seccion = ("salidas" if base.startswith("sal")
                       else "regresos" if "regre" in base or "geres" in base
                       else "llegadas")
            actual["secciones"].setdefault(seccion, {"paradas": []})
            continue
        if "LOCALIDADES" in up:
            # sin encabezado explicito de seccion (algunos anexos van
            # directo): cada bloque LOCALIDADES es una direccion
            if seccion is None:
                bloque += 1
                seccion = f"bloque{bloque}"
                actual["secciones"].setdefault(seccion, {"paradas": []})
            continue
        if not seccion:
            # titulo de la linea: filas no vacias tras LINEA que no sean
            # encabezados ni el nombre de la empresa
            if (not RE_TITULO_FIN.search(up)
                    and not RE_PURO_EMPRESA.match(txt.strip())
                    and not RE_PURO_NOMBRE_EMP.match(txt.strip())):
                if not actual["titulo"]:
                    actual["titulo"] = txt
                else:
                    actual["titulo"] += " " + txt
            continue

        # fila de parada: localidad | operacion | tiempos...
        celdas = [c["t"] for c in fila if c["t"]]
        if len(celdas) < 2:
            continue
        oper = norm(celdas[1])
        if not any(o in oper for o in ("SALE", "PASA", "LLEGA")):
            continue
        tiempos = [t for t in celdas[2:] if RE_HORA_DIA.match(t) or RE_TIEMPO.match(t)]
        notas = [t for t in celdas[2:] if t not in tiempos]
        actual["secciones"][seccion]["paradas"].append({
            "localidad": celdas[0],
            "operacion": oper,
            "tiempos_crudos": tiempos,
            "notas": notas,
        })
    # fallback: anexos sin marca LINEA (p.ej. el-quiaqueno) -> una linea
    # sintetica con todo el contenido
    if not lineas and any(
            any(c["t"] for c in f) for f in tabla):
        lineas.append({
            "linea": None,
            "titulo": "",
            "secciones": {},
            "observaciones": [],
        })
        actual = lineas[0]
        seccion = None
        bloque = 0
        for fila in tabla:
            txt = texto_fila(fila)
            if not txt:
                continue
            up = norm(txt)
            if "OBSERVACIONES" in up:
                actual["observaciones"].append(txt)
                continue
            sm = re.match(r"\s*(SALIDAS?|REGRESOS?|REGERESOS?|LLEGADAS?)\s*:?", up)
            if sm:
                base = sm.group(1).lower()
                seccion = ("salidas" if base.startswith("sal")
                           else "regresos" if "regre" in base or "geres" in base
                           else "llegadas")
                actual["secciones"].setdefault(seccion, {"paradas": []})
                continue
            if "LOCALIDADES" in up:
                if seccion is None:
                    bloque += 1
                    seccion = f"bloque{bloque}"
                    actual["secciones"].setdefault(seccion, {"paradas": []})
                continue
            if "EMPRESA" in up or RE_TITULO_FIN.search(up):
                if not actual["titulo"] and not up.startswith("EMPRESA"):
                    actual["titulo"] = txt
                continue
            celdas = [c["t"] for c in fila if c["t"]]
            if len(celdas) < 2 or seccion is None:
                continue
            oper = norm(celdas[1])
            if not any(o in oper for o in ("SALE", "PASA", "LLEGA")):
                continue
            tiempos = [t for t in celdas[2:] if RE_HORA_DIA.match(t) or RE_TIEMPO.match(t)]
            notas = [t for t in celdas[2:] if t not in tiempos]
            actual["secciones"][seccion]["paradas"].append({
                "localidad": celdas[0],
                "operacion": oper,
                "tiempos_crudos": tiempos,
                "notas": notas,
            })
    pre = " ".join(pre_titulo).strip(" -–—")
    for l in lineas:
        l.pop("_fin", None)
        if not l["titulo"] and pre:
            l["titulo"] = pre
        l["titulo"] = RE_PREFIJO_EMPRESA.sub("", l["titulo"]).strip(" -–—")
    return lineas


# Clasificacion gruesa de la ruta por region, solo para el indice de
# investigacion. Es orientativa: hay que verificarla contra el mapa.
REGIONES = {
    "quebrada": re.compile(
        r"HUMAHUACA|TILCARA|MAIMARA|PURMAMARCA|PURMARCARA|VOLC[AÁ]N|"
        r"TUMBAYA|BARCENA|LEON|HUMAHUACA", re.I),
    "yungas": re.compile(
        r"CALILEGUA|CAIMANCITO|LIBERTADOR|LIB\.?\s*GRAL|SAN MART[IÍ]N|YUTO|"
        r"SAN FRANCISCO|LOTE LIBERTAD|F\.?\s*PINTADO|CHALICAN|QUEMADO|"
        r"ARRAYANAL|VALLE GRANDE|VALLE COLORADO|EL MORENO", re.I),
    "valles": re.compile(
        r"SAN PEDRO|PERICO|PALPALA|MENDIETA|EL BRETE|OCLOYAS|TUMBAYA|IRUYA|"
        r"TRESSIERRA|EL FUERTE|YALA|REYES|EL CARMEN|MONTERRICO|"
        r"CANGREJILLOS|SALTA|CACHA|CAFAYATE|ANGASTACO|EL MOLLE|"
        r"MONTECARLO|LA MENDIETA|PALPARA|SAN JUAN DE DIOS|ARROYO COLORADO|"
        r"OVEJERIA|PAMPA BLANCA|PICHANAS|MANANTIALES|PAMPA VIEJA|"
        r"PUESTO VIEJO|SAN ANTONIO|DIQUE|ABRA DE?L?\s*CONDOR|CONDOR", re.I),
    "puna": re.compile(
        r"SUSQUES|TOLAR|SECLANT|LIPAN|COLORADOS|AGUAS BLANCAS|POTRERRILLO|"
        r"ABRA PAMPA|RINCONADA|RINCONADILLA|MUÑAYOC|MUNAYOC|LIVIARA|OROSMAYO|"
        r"CUSIS CUSI|SANTO DOMINGOS|SURIPUJIO|INTICANCA|ANGOSTO|SALADILLOS|"
        r"LARCAS|YAVI|CABRERIA|LA QUIACA|POZUELOS|SALINAS|"
        r"ANTOFAGASTA|LA CIENAGA|TUCUMAN|HIPOLITO YRIGOYEN|"
        r"EL AGUILAR|EL TALAR|CARA CARA|RIO CINSEL|ESCUELA CIENEGO|"
        r"ESCUELA SANTO DOMINGO|EMPALME MORROS|ESCUELA|CASABINDO", re.I),
}


def region_de_linea(linea):
    texto = " ".join(
        [linea.get("titulo", "")] +
        [p["localidad"] for s in linea["secciones"].values()
         for p in s["paradas"]])
    halladas = {r for r, rx in REGIONES.items() if rx.search(texto)}
    if len(halladas) == 1:
        return halladas.pop()
    if not halladas:
        return "otra"
    return "mixta:" + "+".join(sorted(halladas))


def calidad_tiempos(lineas):
    """% de tiempos HH:MM que no parecen basura del PDF."""
    total = ok = 0
    for l in lineas:
        for s in l["secciones"].values():
            for p in s["paradas"]:
                for t in p["tiempos_crudos"]:
                    if RE_HORA_DIA.match(t):
                        total += 1
                        if not RE_TARDE.match(t.replace(".", ":")):
                            ok += 1
    return round(ok / total, 3) if total else None


def main():
    resultados = {"fuente": BASE, "extraido": time.strftime("%Y-%m-%d")}

    # 1) tablas maestras (llegadas a terminal / nacionales)
    for nombre, path in PAGINAS.items():
        html_doc = bajar(BASE + path)
        tabla = filas_tabla(html_doc)
        filas = [[c["t"] for c in f] for f in tabla]
        with open(SALIDA / f"{nombre}.csv", "w", newline="", encoding="utf-8") as fh:
            csv.writer(fh).writerows(filas)
        resultados[nombre] = {"url": BASE + path, "filas": len(filas)}
        print(f"{nombre}: {len(filas)} filas")
        time.sleep(0.5)

    # 2) anexos por empresa
    anexos = {}
    for emp in EMPRESAS:
        url = f"{BASE}/{emp}/"
        try:
            html_doc = bajar(url)
        except Exception as e:  # noqa: BLE001
            print(f"{emp}: ERROR {e}", file=sys.stderr)
            continue
        tabla = filas_tabla(html_doc)
        if not tabla:
            print(f"{emp}: sin tabla")
            continue
        lineas = parsear_anexo(tabla)
        for l in lineas:
            l["region"] = region_de_linea(l)
        empresa = next(
            (c["t"] for f in tabla for c in f if "EMPRESA" in c["t"].upper()),
            emp,
        )
        modificado = fecha_modificacion(emp)
        anexos[emp] = {
            "url": url,
            "empresa": empresa.strip(),
            "modificado": modificado,
            "lineas": lineas,
            "calidad_tiempos": calidad_tiempos(lineas),
        }
        print(f"{emp}: {len(lineas)} linea(s), calidad={anexos[emp]['calidad_tiempos']}")
        time.sleep(0.4)

    with open(SALIDA / "anexos.json", "w", encoding="utf-8") as fh:
        json.dump(anexos, fh, ensure_ascii=False, indent=1)

    # 3) indice de lineas
    with open(SALIDA / "lineas-indice.md", "w", encoding="utf-8") as fh:
        fh.write("# Indice de lineas del terminal\n\n")
        fh.write("Generado por `extraer.py`. Una fila por linea/variant hallada "
                 "en los anexos.\n\n")
        fh.write("| Empresa | Linea | Region | Ruta | Calidad tiempos | URL |\n")
        fh.write("|---|---|---|---|---|---|\n")
        for emp, d in anexos.items():
            for l in d["lineas"]:
                fh.write(f"| {d['empresa']} | {l['linea']} | {l.get('region','')} | "
                         f"{l['titulo']} | {d['calidad_tiempos']} | {d['url']} |\n")

    with open(SALIDA / "extraccion.json", "w", encoding="utf-8") as fh:
        json.dump(resultados | {"anexos": len(anexos)}, fh,
                  ensure_ascii=False, indent=1)
    print("listo")


if __name__ == "__main__":
    main()
