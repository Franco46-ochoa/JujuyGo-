"""Genera una galería local y un paquete de revisión desde manifest.json."""

from html import escape
from pathlib import Path
from urllib.parse import urlsplit
import json
import zipfile

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent
data = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
photos = data["fotos"]
hero = data["hero"]
assert len(photos) == 33 and len({photo["id"] for photo in photos}) == 33

license_links = {
    "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
    "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
    "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
    "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
    "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
    "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
}
for photo in [hero, *photos]:
    assert photo["source"] and photo["author"] and photo["license"]
    with Image.open(ROOT / photo["local"]) as image:
        image.verify()
    if not photo.get("license_url"):
        photo["license_url"] = license_links.get(photo["license"], "")
(ROOT / "manifest.json").write_text(
    json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
)


def card(photo):
    name = escape(photo["lugar"])
    local = escape(photo["local"], quote=True)
    source = escape(photo["source"], quote=True)
    source_name = escape(urlsplit(photo["source"]).hostname.removeprefix("www."))
    status = (
        escape(photo["license"])
        if photo["uso"] == "licencia-reutilizable"
        else "Requiere permiso para publicarse"
    )
    notes = " ".join(photo.get("notas", []))
    license_url = photo.get("license_url", "")
    license_link = (
        f'<a href="{escape(license_url, quote=True)}">Condiciones de licencia</a>'
        if license_url else ""
    )
    return f"""<article>
      <a href="{source}" aria-label="Ver fuente original de la foto: {name}">
        <img src="{local}" alt="{name}" loading="lazy" width="600" height="400">
      </a>
      <div class="caption">
        <p class="credit">Foto: {escape(photo['author'])}<br>
          Fuente: <a href="{source}">{source_name}</a>
        </p>
        <p class="status">{status}</p><h3>{name}</h3>
        <p class="notes">{escape(notes)}</p>
        <details><summary>Licencia y archivo</summary>
          <p>{escape(photo['license'])}</p>
          <a href="{local}">Abrir archivo descargado</a>
          {license_link}
        </details>
      </div>
    </article>"""


css = """
*{box-sizing:border-box}body{margin:0;background:#f4ede3;color:#241610;
font:16px/1.55 system-ui,sans-serif}header,main,footer{max-width:1320px;
margin:auto;padding:32px 24px}header{padding-top:56px}h1{font:clamp(36px,6vw,64px)
/1.1 Georgia,serif;max-width:850px;margin:16px 0 24px}h2{font:36px/1.2 Georgia,serif;
margin:0 0 24px}h3{font-size:20px;line-height:1.3;margin:8px 0 16px}
p{max-width:900px}a{color:#80331d;text-underline-offset:3px}
a:focus-visible,summary:focus-visible{outline:3px solid #80331d;outline-offset:4px}
nav{display:flex;flex-wrap:wrap;gap:8px 24px}nav a{display:inline-flex;
align-items:center;min-height:44px}section{margin:0 0 64px;scroll-margin-top:24px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px}
article{min-width:0;border-bottom:1px solid #c9b9a5;padding-bottom:24px}
img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:contain;
background:#e7ddce}article>a{display:block}.caption{padding-top:16px}
.credit{font-size:14px;line-height:1.5;margin:0 0 12px;overflow-wrap:anywhere}
.credit a{display:inline-flex;align-items:center;min-height:44px;max-width:100%}
.status{font-size:14px;font-weight:600;color:#2e4a3e;margin:0}
.notes{font-size:15px}summary{cursor:pointer;min-height:44px;padding:10px 0}
details a{display:block;min-height:44px;padding:8px 0;overflow-wrap:anywhere}
a:active{color:#241610}
@media(hover:hover){a:hover{text-decoration-thickness:2px}}
.hero article{max-width:900px}.hero img{aspect-ratio:3/2}
footer{border-top:1px solid #c9b9a5;font-size:14px}
@media(max-width:900px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.grid{grid-template-columns:1fr}header,main,footer{
padding-left:16px;padding-right:16px}header{padding-top:32px}}
"""
regions = ["Valles", "Quebrada", "Yungas", "Puna"]
sections = [f'<section class="hero" id="hero"><h2>Hero · ruta sin colectivo</h2>{card(hero)}</section>']
catalog = [
    "# Catálogo de fotos",
    "",
    "33 entradas de la lista y una imagen de hero. Consultar README.md antes de publicar.",
    "",
]
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 17)
sheet_files = []
for region in regions:
    regional = [photo for photo in photos if photo["region"] == region]
    sections.append(
        f'<section id="{region.lower()}"><h2>{region} · {len(regional)} imágenes</h2>'
        f'<div class="grid">{"".join(card(photo) for photo in regional)}</div></section>'
    )
    catalog.extend([f"## {region}", ""])
    sheet = Image.new("RGB", (1200, 300 * ((len(regional) + 2) // 3)), "#f4ede3")
    for number, photo in enumerate(regional):
        catalog.extend([
            f"### {photo['id']} · {photo['lugar']}",
            "",
            f"[Ver imagen]({photo['local']}) · [Fuente original]({photo['source']})",
            "",
            f"- Autor/crédito: {photo['author']}",
            f"- Licencia: {photo['license']}",
            f"- Dimensiones: {photo['dimensions'][0]}×{photo['dimensions'][1]} px",
            *[f"- {note}" for note in photo.get("notas", [])],
            "",
        ])
        with Image.open(ROOT / photo["local"]) as image:
            thumb = ImageOps.contain(image, (394, 245))
            x, y = (number % 3) * 400, (number // 3) * 300
            sheet.paste(thumb, (x + (400 - thumb.width) // 2, y))
        label = f"{photo['id']} · {photo['lugar']}"
        if len(label) > 40:
            split = label.rfind(" ", 0, 40)
            label = label[:split] + "\n" + label[split + 1:]
        ImageDraw.Draw(sheet).multiline_text(
            (x + 6, y + 251), label, fill="#241610", font=font, spacing=3
        )
    name = f"seleccion-{region.lower()}.jpg"
    sheet.save(ROOT / name, quality=90)
    sheet_files.append(name)

catalog.extend([
    "## Hero — ruta sin colectivo",
    "",
    f"[Ver imagen]({hero['local']}) · [Fuente original]({hero['source']})",
    "",
    f"{hero['author']} · {hero['license']}",
    "",
])
(ROOT / "catalogo.md").write_text("\n".join(catalog), encoding="utf-8")
nav = ' · '.join(f'<a href="#{r.lower()}">{r}</a>' for r in regions)
document = f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fotos de actividades — JujuyGo</title><style>{css}</style></head>
<body><header><p>JUJUYGO · SELECCIÓN PARA REVISIÓN</p>
<h1>Jujuy, lugar por lugar.</h1>
<p>33 imágenes para la lista de actividades y una ruta para el hero.
Once de la lista tienen licencia reutilizable; veintidós necesitan permiso
para publicar. El hero tiene licencia CC BY-SA 4.0.</p>
<p>Las fotos documentan lugares y circuitos. No verifican horarios,
actividades habilitadas ni transporte.</p>
<nav aria-label="Regiones"><a href="#hero">Hero</a>{nav}
<a href="catalogo.md">Catálogo y créditos</a></nav></header>
<main>{''.join(sections)}</main>
<footer>Galería local de revisión. Consultar <a href="README.md">alcance y
observaciones</a> y <a href="manifest.json">manifiesto completo</a>.
Las fotos mantienen su autoría. No se han integrado a la app.</footer></body></html>"""
(ROOT / "index.html").write_text(document, encoding="utf-8")

files = ["index.html", "README.md", "catalogo.md", "manifest.json", *sheet_files]
files += [photo["local"] for photo in [hero, *photos]]
with zipfile.ZipFile(ROOT / "JujuyGo-fotos-actividades.zip", "w", zipfile.ZIP_DEFLATED) as package:
    for file in files:
        package.write(ROOT / file, arcname=f"JujuyGo-fotos-actividades/{file}")
print(f"Galería generada: {len(photos)} entradas + hero; ZIP con {len(files)} archivos.")
