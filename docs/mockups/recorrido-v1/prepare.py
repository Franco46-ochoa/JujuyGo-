"""Extract review fixtures/assets from versioned files. Never connects to a DB."""
from pathlib import Path
import json
import re
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ASSETS = HERE / "assets"
ASSETS.mkdir(exist_ok=True)

sql = (ROOT / "backend/migrations/001-zonas-lugares.sql").read_text(encoding="utf8")
quoted = r"'((?:[^']|'')*)'"
pattern = (
    r"\(\(SELECT id FROM zona WHERE slug = " + quoted + r"\), "
    + quoted + r", " + quoted + r", ([-\d.]+), ([-\d.]+), (\d+),\s*"
    + quoted + r",\s*" + quoted + r",\s*" + quoted
    + r", (NULL|'[^']*'),\s*" + quoted + r"::jsonb\)"
)
places = []
for row in re.findall(pattern, sql):
    zone, name, slug, lat, lng, altitude, description, access, season, photo, meta = row
    places.append(dict(zone=zone, name=name, slug=slug, lat=float(lat), lng=float(lng),
                       altitude=int(altitude), description=description, access=access,
                       season=season, photo=photo.strip("'") if photo != "NULL" else None,
                       **json.loads(meta)))
assert len(places) == 17, "Catalog extraction changed; inspect migration before regenerating"

hotels_sql = (ROOT / "backend/migrations/003-hospedaje.sql").read_text(encoding="utf8")
hotels = [dict(zip(["name", "slug", "type", "town", "zone"], row), verified=False)
          for row in re.findall(r"\(" + ", ".join([quoted] * 5)
                                + r", 'por verificar', false\)", hotels_sql)]
assert len(hotels) == 6

manifest = json.loads((ROOT / "docs/mockups/fotos-actividades/manifest.json").read_text(encoding="utf8"))
photos = {}
for p in manifest["fotos"]:
    if p["uso"] != "licencia-reutilizable":
        continue
    source = ROOT / "docs/mockups/fotos-actividades" / p["local"]
    dest = ASSETS / f'{p["id"]}.webp'
    with Image.open(source) as im:
        im.thumbnail((1280, 1280))
        im.save(dest, "WEBP", quality=84)
    photos[p["id"]] = dict(src=f"assets/{dest.name}", title=p["lugar"],
                           author=p["author"], source=p["source"], license=p["license"])

credits = (ROOT / "frontend/public/img/CREDITS.md").read_text(encoding="utf8")
for filename, author, license_name, source in re.findall(
        r"\| `([^`]+)` \| ([^|]+) \| ([^|]+) \| \[Wikimedia Commons\]\((.+)\) \|", credits):
    key = Path(filename).stem
    with Image.open(ROOT / "frontend/public/img" / filename) as im:
        im.thumbnail((1280, 1280))
        im.save(ASSETS / f"{key}.webp", "WEBP", quality=84)
    photos[key] = dict(src=f"assets/{key}.webp", title=key, author=author.strip(),
                      source=source, license=license_name.strip())

hero = manifest["hero"]
with Image.open(ROOT / "frontend/public/img/actividades/h01-rn52-cuesta-de-lipan-1920.webp") as im:
    im.save(ASSETS / "ruta.webp", "WEBP", quality=88)
photos["ruta"] = dict(src="assets/ruta.webp", title="RN52 / Cuesta de Lipán",
                      author=hero["author"], source=hero["source"], license=hero["license"])

downloads = Path.home() / "Downloads"
with Image.open(downloads / "Gemini_Generated_Image_45ex5545ex5545ex.png") as im:
    logo = im.convert("RGBA")
    logo = logo.crop(logo.getbbox())
    logo.thumbnail((600, 300))
    logo.save(ASSETS / "logo.png")
    light = Image.new("RGBA", logo.size, (249, 239, 222, 255))
    light.putalpha(logo.getchannel("A"))
    light.save(ASSETS / "logo-claro.png")
with Image.open(downloads / "Gemini_Generated_Image_konaz2konaz2kona.png") as im:
    im.convert("RGBA").save(ASSETS / "travesia.png")
with Image.open(downloads / "JujuyGo_ Descubrí Jujuy.png") as im:
    # Text-free paper area of the supplied reference, retained as design material.
    im.crop((1, 460, 40, 650)).save(ASSETS / "papel.png")

# Never use region placeholders as photos of another site.
specific = {
    "cerro-siete-colores": "purmamarca", "garganta-del-diablo-tilcara": "q04",
    "pucara-de-tilcara": "tilcara", "serrania-del-hornocal": "q09",
    "tren-solar-estacion-volcan": "tren", "salinas-grandes": "p01a",
    "laguna-de-los-pozuelos": "p04", "parque-nacional-calilegua": "y01",
    "lagunas-de-yala": "v02",
}
for p in places:
    p["image"] = specific.get(p["slug"])

payload = dict(places=places, hotels=hotels, photos=photos,
               source="Migraciones 001 y 003 del repositorio; muestra local, no inventario en vivo.")
(HERE / "data.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
print(f"Prepared {len(places)} places, {len(hotels)} hotels, {len(photos)} licensed photographs.")
