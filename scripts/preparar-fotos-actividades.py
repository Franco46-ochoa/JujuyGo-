"""Genera assets locales optimizados y metadatos desde la selección revisada.

Ejecutar desde cualquier directorio: python scripts/preparar-fotos-actividades.py
Requiere Pillow. No descarga archivos ni modifica datos de la aplicación.
"""

import json
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SELECTION = ROOT / "docs/mockups/fotos-actividades"
OUTPUT = ROOT / "frontend/public/img/actividades"
COMPONENT = ROOT / "frontend/src/app/fotos-actividades"
data = json.loads((SELECTION / "manifest.json").read_text(encoding="utf-8"))
assert len(data["fotos"]) == 33
OUTPUT.mkdir(exist_ok=True)
COMPONENT.mkdir(exist_ok=True)

regions = {"Quebrada": "quebrada", "Valles": "valles", "Yungas": "yungas", "Puna": "puna"}
captions = {
    "v03": "Circuito aéreo en la galería de Eco Lodge de la Selva.",
    "v07a": "Cabalgata por el camino al Mirador de Jaire.",
    "q04": "Vista del cañón y su acceso.",
    "y02": "Un tramo por las Yungas de la travesía Calilegua–Tilcara.",
}
photos = []
credits = ["# Créditos de fotografías de actividades", "",
           "Selección de Franco. La atribución no reemplaza el permiso de publicación.",
           "22 referencias siguen pendientes de autorización. No se amplían ni recortan imágenes.",
           ""]
for row in [data["hero"], *data["fotos"]]:
    source = SELECTION / row["local"]
    stem = source.stem
    with Image.open(source) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")
        width, height = image.size
        widths = sorted({min(size, width) for size in [480, 960, 1440, 1920]})
        variants = []
        for size in widths:
            output = OUTPUT / f"{stem}-{size}.webp"
            resized = image.resize((size, round(height * size / width)), Image.Resampling.LANCZOS)
            resized.save(output, format="WEBP", quality=80, method=6)
            variants.append(f"/img/actividades/{output.name} {size}w")
    source_url = row["source"]
    assert urlsplit(source_url).scheme == "https"
    pending = row["uso"] != "licencia-reutilizable"
    photo = {
        "id": "h01" if row is data["hero"] else row["id"],
        "nombre": "RN52 / Cuesta de Lipán" if row is data["hero"] else row["lugar"],
        "region": regions.get(row.get("region", ""), "puna"),
        "src": f"/img/actividades/{stem}-{max(widths)}.webp",
        "srcset": ", ".join(variants),
        "ancho": width,
        "alto": height,
        "autor": row["author"],
        "fuente": source_url,
        "sitio": urlsplit(source_url).hostname.removeprefix("www."),
        "licencia": row["license"],
        "licenciaUrl": row.get("license_url", ""),
        "permisoPendiente": pending,
        "pie": captions.get(row["id"], ""),
    }
    photos.append(photo)
    credits.extend([
        f"## {photo['nombre']}", "",
        f"- Archivos: `{stem}-*.webp`",
        f"- Autor/crédito: {photo['autor']}",
        f"- Fuente: {source_url}",
        f"- Licencia: {photo['licencia']}",
        f"- Permiso de publicación pendiente: {'sí' if pending else 'no'}",
        *[f"- {note}" for note in row.get("notas", [])],
        "",
    ])

definition = """// Generado por scripts/preparar-fotos-actividades.py; editar el manifiesto de origen.
export type RegionFoto = 'quebrada' | 'valles' | 'yungas' | 'puna';

export interface FotoActividad {
  id: string;
  nombre: string;
  region: RegionFoto;
  src: string;
  srcset: string;
  ancho: number;
  alto: number;
  autor: string;
  fuente: string;
  sitio: string;
  licencia: string;
  licenciaUrl: string;
  permisoPendiente: boolean;
  pie: string;
}

"""
definition += "export const FOTO_HERO: FotoActividad = " + json.dumps(photos[0], ensure_ascii=False, indent=2) + ";\n\n"
definition += "export const FOTOS_ACTIVIDADES: readonly FotoActividad[] = " + json.dumps(photos[1:], ensure_ascii=False, indent=2) + ";\n"
(COMPONENT / "fotos-actividades.data.ts").write_text(definition, encoding="utf-8")
(OUTPUT / "CREDITS.md").write_text("\n".join(credits), encoding="utf-8")
(OUTPUT / "manifest.json").write_text(json.dumps(photos, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Preparadas {len(photos)} fotos; {sum(p['permisoPendiente'] for p in photos)} con permiso pendiente.")
print(f"Variantes: {len(list(OUTPUT.glob('*.webp')))}; {sum(p.stat().st_size for p in OUTPUT.glob('*.webp')):,} bytes.")
