"""Download the project's two open-source typefaces for an offline review."""
from pathlib import Path
from urllib.request import Request, urlopen
import re

HERE = Path(__file__).resolve().parent
url = ("https://fonts.googleapis.com/css2?family=Archivo:wght@400..700"
       "&family=Fraunces:ital,wght@0,400..600;1,400..500&display=swap")
request = Request(url, headers={"User-Agent": "Mozilla/5.0"})
css = urlopen(request, timeout=30).read().decode()
for i, remote in enumerate(dict.fromkeys(re.findall(r"url\((https://[^)]+)\)", css))):
    extension = Path(remote).suffix
    name = f"font-{i}{extension}"
    (HERE / "assets" / name).write_bytes(urlopen(remote, timeout=30).read())
    css = css.replace(remote, f"assets/{name}")
(HERE / "fonts.css").write_text(css, encoding="utf8")
for family, repo in [("Archivo", "archivo"), ("Fraunces", "fraunces")]:
    license_url = f"https://raw.githubusercontent.com/google/fonts/main/ofl/{repo}/OFL.txt"
    (HERE / "assets" / f"{family}-OFL.txt").write_bytes(urlopen(license_url, timeout=30).read())
print("Typefaces and SIL Open Font Licenses saved locally.")
