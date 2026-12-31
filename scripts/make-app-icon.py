"""Draws the app icon, three blue chevrons on the dark grey of an iPhone's own dark icons, in every size the app needs.

Run it after changing the drawing: pip install playwright pillow && python3 scripts/make-app-icon.py
"""

import io
import pathlib

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
BLUE = "#4FC3FF"

# Three sharp chevrons that point up, stacked around 0, 0, with their sides cut straight down:
# half their width, how far each one rises, how thick it is from top to bottom, and the step to the next.
HALF, RISE, THICK, STEP = 275, 190, 100, 165
TOP = -(RISE + THICK + 2 * STEP) / 2
CHEVRONS = "".join(
    f'<polygon points="{-HALF},{y + RISE} 0,{y} {HALF},{y + RISE} {HALF},{y + RISE + THICK} 0,{y + THICK} {-HALF},{y + RISE + THICK}"/>'
    for y in (TOP, TOP + STEP, TOP + 2 * STEP)
)


def svg(scale, back=True, mark=True, color=BLUE):
    background = '<rect width="1024" height="1024" fill="url(#b)"/>' if back else ""
    shape = f'<g transform="translate(512 512) scale({scale})">{CHEVRONS}</g>'
    drawing = f'<g fill="{color}">{shape}</g>' if mark else ""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%"><defs>
<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#242426"/><stop offset="0.5" stop-color="#0F0F10"/></linearGradient></defs>
{background}{drawing}</svg>"""


# Android crops its layers to the middle, so the chevrons are smaller there.
FILES = {
    "assets/icon.png": (1024, svg(1.012)),
    "assets/favicon.png": (48, svg(1.12)),
    "assets/splash-icon.png": (1024, svg(0.75, back=False)),
    "assets/android-icon-background.png": (1024, svg(1, mark=False)),
    "assets/android-icon-foreground.png": (1024, svg(0.72, back=False)),
    "assets/android-icon-monochrome.png": (432, svg(0.72, back=False, color="#FFFFFF")),
    "public/pwa-192.png": (192, svg(1.012)),
    "public/pwa-512.png": (512, svg(1.012)),
    "public/apple-touch-icon.png": (180, svg(1.012)),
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
