"""Draws the app icon, a glowing blue dumbbell on a dark background, in every size the app needs.

Run it after changing the drawing: pip install playwright pillow && python3 scripts/make-app-icon.py
"""

import io
import pathlib

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
BLUE = "#4FC3FF"

# x, y, width, height, corner: the bar, then the plates and end caps of both sides, around 0, 0.
PARTS = [(-190, -29, 380, 58, 0)]
for side in (-1, 1):
    for near, w, h, r in ((150, 84, 330, 30), (248, 66, 226, 26), (328, 40, 84, 18)):
        PARTS.append((near if side > 0 else -near - w, -h / 2, w, h, r))
DUMBBELL = "".join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}"/>' for x, y, w, h, r in PARTS)


def svg(scale, back=True, mark=True, color=BLUE, glow=True):
    background = '<rect width="1024" height="1024" fill="url(#b)"/>' if back else ""
    shape = f'<g transform="translate(512 512) rotate(-45) scale({scale})">{DUMBBELL}</g>'
    halo = f'<g fill="{color}" opacity=".6" filter="url(#g)">{shape}</g>' if glow else ""
    drawing = f'{halo}<g fill="{color}">{shape}</g>' if mark else ""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%"><defs>
<radialGradient id="b"><stop offset="0" stop-color="#0E1B33"/><stop offset="1" stop-color="#05070D"/></radialGradient>
<filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter></defs>
{background}{drawing}</svg>"""


# Android crops its layers to the middle, so the dumbbell is smaller there.
FILES = {
    "assets/icon.png": (1024, svg(0.92)),
    "assets/favicon.png": (48, svg(1.12, glow=False)),
    "assets/splash-icon.png": (1024, svg(0.75, back=False)),
    "assets/android-icon-background.png": (1024, svg(1, mark=False)),
    "assets/android-icon-foreground.png": (1024, svg(0.72, back=False)),
    "assets/android-icon-monochrome.png": (432, svg(0.72, back=False, color="#FFFFFF", glow=False)),
    "public/pwa-192.png": (192, svg(0.92)),
    "public/pwa-512.png": (512, svg(0.92)),
    "public/apple-touch-icon.png": (180, svg(0.92)),
}

with sync_playwright() as p:
    browser = p.chromium.launch()
    for name, (size, drawing) in FILES.items():
        page = browser.new_page(viewport={"width": size, "height": size})
        page.set_content(f"<style>*{{margin:0}}svg{{display:block}}body{{background:transparent}}</style>{drawing}")
        image = Image.open(io.BytesIO(page.screenshot(omit_background=True)))
        # iPhones want an icon without transparency.
        image.convert("RGB" if "apple" in name else "RGBA").save(ROOT / name)
        page.close()
    browser.close()
