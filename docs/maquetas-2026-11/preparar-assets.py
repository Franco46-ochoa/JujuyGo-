"""Prepara los assets de marca entregados por Franco para la app.

Entradas (Downloads del usuario):
  - logo.png: logo JujuyGo sobre fondo blanco.
  - Gemini_Generated_Image_konaz2konaz2kona.png: ilustración de la combi
    (banda Travesía del Home), sobre fondo blanco.

Salidas en frontend/public/editorial/:
  - logo-jujuygo.png / .webp: fondo transparente, recortado al contenido.
  - logo-jujuygo-claro.png / .webp: misma forma en papel (#F4EDE3) para fondos verdes.
  - ilustracion-combi.png / .webp: fondo transparente, recortada.

Uso: python docs/maquetas-2026-11/preparar-assets.py [carpeta-de-entrada]
"""
import sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
ENTRADA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / 'Downloads'
SALIDA = RAIZ / 'frontend' / 'public' / 'editorial'
PAPEL = (0xF4, 0xED, 0xE3)


def sin_fondo_blanco(im: Image.Image, umbral: int = 235, suave: int = 40) -> Image.Image:
    """Convierte el blanco en transparencia con borde suave (antialias)."""
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            claridad = min(r, g, b)
            if claridad >= umbral:
                px[x, y] = (r, g, b, 0)
            elif claridad >= umbral - suave:
                alfa = int(255 * (umbral - claridad) / suave)
                px[x, y] = (r, g, b, alfa)
    return im.crop(im.getbbox())


def guardar(im: Image.Image, nombre: str, ancho: int) -> None:
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(SALIDA / f'{nombre}.png', optimize=True)
    im.save(SALIDA / f'{nombre}.webp', quality=90, method=6)
    print(f'{nombre}: {im.size}')


def main() -> None:
    SALIDA.mkdir(parents=True, exist_ok=True)

    logo = sin_fondo_blanco(Image.open(ENTRADA / 'logo.png'))
    guardar(logo, 'logo-jujuygo', 640)

    claro = logo.copy()
    px = claro.load()
    for y in range(claro.height):
        for x in range(claro.width):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (*PAPEL, a)
    guardar(claro, 'logo-jujuygo-claro', 640)

    combi = sin_fondo_blanco(Image.open(ENTRADA / 'Gemini_Generated_Image_konaz2konaz2kona.png'), umbral=245, suave=30)
    guardar(combi, 'ilustracion-combi', 900)


if __name__ == '__main__':
    main()
