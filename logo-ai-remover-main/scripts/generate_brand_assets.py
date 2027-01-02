"""Build favicons, logo files and social preview images from the current Bellix ribbon mark.

Run from the app folder:  python scripts/generate_brand_assets.py
Needs Pillow and Playwright (Chromium). Fonts load from Google Fonts while rendering.

When an OG design changes, raise OG_VERSION here and in src/lib/seo.ts together, so social
platforms see a new image URL instead of their cached copy.
"""

import base64
import io
import shutil
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter
from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parent.parent / "public"
OG_VERSION = "v2"

TEAL, TEAL_DEEP, GOLD, IVORY = "#0F4C4A", "#0A3A38", "#F7B538", "#FCFDF4"


def data_uri(image: Image.Image, fmt: str = "PNG") -> str:
    buffer = io.BytesIO()
    image.save(buffer, fmt, quality=92)
    return f"data:image/{fmt.lower()};base64,{base64.b64encode(buffer.getvalue()).decode()}"


# ---------------------------------------------------------------- icons

# The 260px square ribbon is the largest copy of the current mark in the project.
MARK = Image.open(PUBLIC / "favicon.png").convert("RGBA")
MARK = MARK.crop(MARK.getbbox())


def square(size: int, scale: float = 0.94, background: str | None = None) -> Image.Image:
    mark = MARK.copy()
    ratio = size * scale / max(mark.size)
    mark = mark.resize((round(mark.width * ratio), round(mark.height * ratio)), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), background or (0, 0, 0, 0))
    canvas.alpha_composite(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    return canvas


def build_icons() -> None:
    for name, size in {
        "favicon-16x16.png": 16,
        "favicon-32x32.png": 32,
        "favicon-48x48.png": 48,
        "favicon-96x96.png": 96,
        "android-chrome-192x192.png": 192,
        "android-chrome-512x512.png": 512,
    }.items():
        square(size, 1.0 if size <= 32 else 0.94).save(PUBLIC / name, optimize=True)

    square(48, 1.0).save(
        PUBLIC / "favicon.ico",
        sizes=[(48, 48), (32, 32), (16, 16)],
        append_images=[square(32, 1.0), square(16, 1.0)],
    )
    # iOS paints transparency black, and Android crops "maskable" icons to a circle.
    square(180, 0.78, IVORY).convert("RGB").save(PUBLIC / "apple-touch-icon.png", optimize=True)
    square(512, 0.62, IVORY).convert("RGB").save(PUBLIC / "maskable-512x512.png", optimize=True)

    # There is no vector master of the mark, so the SVG favicon carries a PNG.
    (PUBLIC / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">'
        f'<image width="192" height="192" href="{data_uri(square(192))}"/></svg>\n',
        encoding="utf-8",
    )


# ---------------------------------------------------------------- before/after crops


def corner_pair(before: str, after: str, ratio: float = 476 / 251):
    """Bottom-right crops of a real pair, plus where the sparkle sits inside the crop."""
    a = Image.open(PUBLIC / before).convert("RGB")
    b = Image.open(PUBLIC / after).convert("RGB").resize(a.size, Image.LANCZOS)
    diff = ImageChops.difference(a, b).convert("L")
    # Blurring first means re-compression noise cancels out and only the removed mark peaks.
    half = (a.width // 2, a.height // 2)
    corner = diff.crop((*half, *a.size)).filter(ImageFilter.BoxBlur(a.width // 80))
    peak = corner.getextrema()[1]
    box = corner.point(lambda v: 255 if v >= peak * 0.6 else 0).getbbox()
    cx = half[0] + (box[0] + box[2]) / 2
    cy = half[1] + (box[1] + box[3]) / 2

    width = a.width * 0.34
    height = width / ratio
    left = min(max(cx - width * 0.68, 0), a.width - width)
    top = min(max(cy - height * 0.60, 0), a.height - height)
    area = (round(left), round(top), round(left + width), round(top + height))
    spot = ((cx - left) / width * 100, (cy - top) / height * 100)
    return data_uri(a.crop(area), "JPEG"), data_uri(b.crop(area), "JPEG"), spot


def gallery(name: str):
    return corner_pair(f"gallery/before/{name}.webp", f"gallery/images/{name}.webp")


def scene(number: int):
    folder = "showcase/before-after"
    return corner_pair(f"{folder}/scene-{number}-before.webp", f"{folder}/scene-{number}-after.webp")


# ---------------------------------------------------------------- social images


def compare(pair, ring: bool = True) -> str:
    before, after, (x, y) = pair
    circle = f'<i class="ring" style="left:{x}%;top:{y}%"></i>' if ring else ""
    return (
        f'<div class="card"><img src="{before}">{circle}<b>BEFORE</b></div>'
        f'<div class="card"><img src="{after}"><b class="after">AFTER</b></div>'
    )


def panel(points: list[str]) -> str:
    items = "".join(f"<li>{point}</li>" for point in points)
    return f'<div class="panel"><img src="{data_uri(square(260))}"><ul>{items}</ul></div>'


def synthid(pair) -> str:
    before, _, (x, y) = pair
    return (
        f'<div class="card"><img src="{before}"><i class="ring" style="left:{x}%;top:{y}%"></i>'
        "<b>VISIBLE SPARKLE</b></div>"
        '<div class="card note"><strong>SynthID</strong><span>Invisible provenance signal</span>'
        "<em>Bellix does not remove it</em></div>"
    )


def pages() -> dict[str, tuple[str, str, str, str]]:
    """slug: (label, headline, subline, right-hand visual). The slug is the last URL segment."""
    lane = gallery("03-a-family-walk-down-a-country-lane")
    farm = gallery("04-lambs-and-smiles-at-the-farm-gate")
    coast = gallery("06-looking-out-over-the-wild-coast")
    fire = gallery("07-supper-by-a-warm-fireside")
    hike = gallery("08-a-family-hike-in-the-green-hills")
    room, party = scene(1), scene(2)
    return {
        "home": ("FREE · NO SIGN-UP", "Free Gemini Image &amp; Video Watermark Remover",
                 "Compare, then download.", compare(farm)),
        "image": ("IMAGE CLEANER", "Gemini Image Watermark Remover",
                  "PNG, JPG and WebP, kept at the original size.", compare(hike)),
        "video": ("VIDEO CLEANER", "Gemini &amp; Veo Video Watermark Remover",
                  "MP4, MOV, WebM and MKV up to 500 MB.", compare(room)),
        "gallery": ("GALLERY", "Before and after gallery",
                    "Gemini pictures and videos, with and without the sparkle.", compare(coast)),
        "guides": ("GUIDES", "Gemini &amp; Veo watermark guides",
                   "Turn it off, clean it, and know the limits.", compare(lane)),
        "turn-off-gemini-watermark": (
            "GUIDE · SETTING", "How to turn off the Gemini watermark",
            "Google's Media Watermark setting, explained.",
            panel(["Where the setting is", "Who gets it", "What it does not change"])),
        "gemini-watermark-size-and-position": (
            "GUIDE · REFERENCE", "Gemini watermark size and position",
            "Pixel size and margin for 1K, 2K and 4K.", compare(fire)),
        "remove-gemini-watermark-from-image": (
            "GUIDE · IMAGE", "Remove the Gemini watermark from an image",
            "Steps, formats, a real test and the limits.", compare(lane)),
        "remove-gemini-watermark-from-video": (
            "GUIDE · VIDEO", "Remove the Gemini watermark from a video",
            "Steps for MP4, MOV, WebM and MKV.", compare(party)),
        "remove-veo-watermark-from-video": (
            "GUIDE · VEO", "Remove the Veo watermark from a video",
            "Tell the Veo label from the sparkle, then clean it.",
            panel(["Veo text label or sparkle", "Clean the clip", "Check the export"])),
        "gemini-watermark-vs-synthid": (
            "GUIDE · PROVENANCE", "Visible Gemini watermark vs SynthID",
            "What can be removed and what stays.", synthid(coast)),
        "gemini-watermark-not-removed": (
            "GUIDE · HELP", "Gemini watermark still visible?",
            "Common causes and what to check.",
            panel(["Use the original file", "Check the selected area", "Review the export"])),
        "gemini-watermark-remover-comparison": (
            "COMPARISON", "Gemini watermark removers compared",
            "What to check before you pick a tool.",
            panel(["Where files are processed", "Formats and limits", "What stays in the file"])),
        "gemini-watermark-cleanup-test": (
            "MEASURED TEST", "16 Gemini images, cleaned and measured",
            "Time, output size and changed pixels.", compare(hike, ring=False)),
        "about": ("ABOUT", "About Bellix", "What it does, and what it cannot.",
                  panel(["Gemini image cleanup", "Gemini and Veo video cleanup", "Visible marks only"])),
        "contact": ("SUPPORT", "Contact Bellix", "Help with cleanup, formats and exports.",
                    panel(["Supported formats", "File requirements", "Export problems"])),
        "privacy-policy": ("LEGAL", "Privacy Policy", "What is collected and who processes it.",
                           panel(["Your files", "Your account", "Deletion requests"])),
        "terms-and-conditions": ("LEGAL", "Terms of Service", "Rules for using Bellix.",
                                 panel(["Permitted use", "Your rights", "Limits"])),
        "chrome-extension-privacy": (
            "LEGAL", "Chrome extension privacy", "How the Bellix extension handles data.",
            panel(["What it reads", "What it stores", "How to remove it"])),
    }


STYLE = f"""
*{{margin:0;padding:0;box-sizing:border-box}}
body{{width:1200px;height:630px;overflow:hidden;background:{TEAL};color:{IVORY};font-family:Inter,sans-serif}}
.left{{position:absolute;left:64px;top:52px;width:556px;height:526px;display:flex;flex-direction:column}}
.brand{{display:flex;align-items:center;gap:14px;font:800 44px Sora,sans-serif;letter-spacing:-1px}}
.brand img{{height:72px}}
.label{{align-self:flex-start;margin-top:34px;padding:10px 18px;border-radius:8px;background:{GOLD};color:{TEAL_DEEP};font-weight:800;font-size:19px;letter-spacing:1.5px}}
h1{{margin-top:24px;font:800 54px/1.1 Sora,sans-serif;letter-spacing:-1.5px;text-wrap:balance}}
p{{margin-top:22px;font-size:27px;line-height:1.35;font-weight:500}}
.domain{{margin-top:auto;font-size:24px;font-weight:700;color:{GOLD}}}
.right{{position:absolute;left:660px;top:48px;width:476px;height:534px;display:flex;flex-direction:column;gap:32px}}
.card{{position:relative;height:251px;border:4px solid {GOLD};border-radius:22px;overflow:hidden;background:{TEAL_DEEP}}}
.card img{{width:100%;height:100%;object-fit:cover;display:block}}
.card b{{position:absolute;left:16px;top:16px;padding:7px 14px;border-radius:8px;background:{IVORY};color:{TEAL_DEEP};font-size:20px;letter-spacing:1px}}
.card b.after{{background:{GOLD}}}
.ring{{position:absolute;width:86px;height:86px;margin:-43px 0 0 -43px;border:4px solid {GOLD};border-radius:50%;box-shadow:0 0 0 2px {TEAL_DEEP}}}
.note{{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;border-style:dashed}}
.note strong{{font:800 46px Sora,sans-serif}}
.note span{{font-size:24px}}
.note em{{font-style:normal;font-weight:800;font-size:24px;color:{GOLD}}}
.panel{{height:100%;border-radius:26px;background:{IVORY};color:{TEAL_DEEP};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px}}
.panel img{{width:190px}}
.panel ul{{list-style:none;width:400px}}
.panel li{{padding:16px 0;border-top:2px solid rgba(15,76,74,.16);font-size:27px;font-weight:700;text-align:center}}
"""

FONTS = (
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
    'family=Inter:wght@500;700;800&family=Sora:wght@800&display=block">'
)


def build_social(browser) -> None:
    out = PUBLIC / "og" / OG_VERSION
    out.mkdir(parents=True, exist_ok=True)
    page = browser.new_page(viewport={"width": 1200, "height": 630})
    mark = data_uri(square(144, 1.0))
    for slug, (label, headline, subline, visual) in pages().items():
        page.set_content(
            f"<!doctype html><meta charset=utf-8>{FONTS}<style>{STYLE}</style>"
            f'<div class="left"><div class="brand"><img src="{mark}">Bellix.us</div>'
            f'<div class="label">{label}</div><h1>{headline}</h1><p>{subline}</p>'
            f'<div class="domain">www.bellix.us</div></div><div class="right">{visual}</div>',
            wait_until="networkidle",
        )
        page.evaluate("document.fonts.ready")
        shot = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
        shot.save(out / f"{slug}.jpg", quality=88, optimize=True, subsampling=0)
    page.close()

    # Old image URLs that platforms already hold now show the new design too.
    for old, new in {
        "og/home.jpg": "home",
        "og/image.jpg": "image",
        "og/video.jpg": "video",
        "og/guide-image.jpg": "guides",
        "og/guide-video.jpg": "remove-gemini-watermark-from-video",
        "og/guide-synthid.jpg": "gemini-watermark-vs-synthid",
        "og-image.jpg": "home",
    }.items():
        shutil.copyfile(out / f"{new}.jpg", PUBLIC / old)
    Image.open(out / "home.jpg").quantize(256).save(PUBLIC / "og-image.png", optimize=True)


def build_logo_files(browser) -> None:
    """logo.png and navbar-logo.png are still public, so they carry the current lockup."""
    mark = data_uri(square(512, 1.0))
    for name, (width, height) in {"logo.png": (2180, 721), "navbar-logo.png": (1365, 578)}.items():
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_content(
            f"<!doctype html>{FONTS}<style>body{{margin:0;width:{width}px;height:{height}px;"
            f"display:flex;align-items:center;justify-content:center;gap:{width // 40}px;"
            f"font:800 {width // 7}px Sora,sans-serif;color:{TEAL};letter-spacing:-.02em}}"
            f'img{{height:{round(height * 0.62)}px}}</style><img src="{mark}">Bellix.us',
            wait_until="networkidle",
        )
        page.evaluate("document.fonts.ready")
        page.screenshot(path=PUBLIC / name, omit_background=True)
        page.close()


if __name__ == "__main__":
    build_icons()
    with sync_playwright() as p:
        chromium = p.chromium.launch()
        build_social(chromium)
        build_logo_files(chromium)
        chromium.close()
    print("Brand assets written to", PUBLIC)
