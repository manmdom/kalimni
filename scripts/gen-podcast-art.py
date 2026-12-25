#!/usr/bin/env python3
"""Cover art for the podcast episodes: one square image per episode, in the site's colours.

Purple #5145D8 to a deeper purple, a mint #36D6A5 glow, and the mascot. No text is baked in
except the level badge: the card already prints the title in the page's own fonts.

Usage: python3 scripts/gen-podcast-art.py
"""
import json
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content", "podcast")
OUT = os.path.join(ROOT, "podcast")
MASCOT = os.path.join(ROOT, "public", "mascot", "hero-ram-alpha.webp")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SIZE = 1200
PURPLE = (81, 69, 216)
PURPLE_DEEP = (44, 34, 128)
MINT = (54, 214, 165)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(w, h):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=lerp(PURPLE, PURPLE_DEEP, y / h))
    return img


def glow(img, cx, cy, r, color, alpha=120):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (alpha,))
    layer = layer.filter(ImageFilter.GaussianBlur(r // 3))
    img.alpha_composite(layer)


def clean_alpha(im: Image.Image) -> Image.Image:
    """Drops the faint white halo and any leftover light background around the mascot.

    The still carries a soft light shadow and a few near-white pixels at low alpha; over the
    purple they read as a white box behind the legs.
    """
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            light = r > 200 and g > 200 and b > 200
            if a < 40 or (light and a < 200):
                px[x, y] = (r, g, b, 0)
            elif light and a < 255:
                px[x, y] = (r, g, b, int(a * 0.55))
    return im


def cover(level: str, out: str) -> None:
    img = gradient(SIZE, SIZE).convert("RGBA")
    glow(img, int(SIZE * 0.18), int(SIZE * 0.92), int(SIZE * 0.55), MINT, 130)
    glow(img, int(SIZE * 0.92), int(SIZE * 0.08), int(SIZE * 0.42), (150, 140, 255), 90)

    # soft rings, so the flat gradient has some depth
    rings = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(rings)
    for i in range(5):
        r = int(SIZE * (0.30 + i * 0.11))
        d.ellipse([SIZE * 0.5 - r, SIZE * 0.52 - r, SIZE * 0.5 + r, SIZE * 0.52 + r],
                  outline=(255, 255, 255, 26), width=3)
    img.alpha_composite(rings)

    mascot = clean_alpha(Image.open(MASCOT))
    mh = int(SIZE * 0.86)
    mw = int(mascot.width * mh / mascot.height)
    mascot = mascot.resize((mw, mh), Image.LANCZOS)
    img.alpha_composite(mascot, (SIZE - mw + int(SIZE * 0.02), SIZE - mh))

    # level badge, top right: mint pill with the level in purple
    font = ImageFont.truetype(FONT, int(SIZE * 0.10))
    tw = d.textlength(level, font=font)
    pad_x, pad_y = int(SIZE * 0.045), int(SIZE * 0.022)
    x0, y0 = SIZE - int(SIZE * 0.07) - tw - pad_x * 2, int(SIZE * 0.07)
    badge = Image.new("RGBA", img.size, (0, 0, 0, 0))
    bd = ImageDraw.Draw(badge)
    bd.rounded_rectangle([x0, y0, x0 + tw + pad_x * 2, y0 + int(SIZE * 0.10) + pad_y * 2],
                         radius=int(SIZE * 0.05), fill=MINT + (255,))
    img.alpha_composite(badge)
    dd = ImageDraw.Draw(img)
    dd.text((x0 + pad_x, y0 + pad_y - int(SIZE * 0.008)), level, font=font, fill=PURPLE_DEEP)

    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.convert("RGB").save(out, "JPEG", quality=88, optimize=True)
    print(f"{os.path.basename(out)}: {os.path.getsize(out)/1024:.0f} KB")


def main() -> None:
    for name in sorted(os.listdir(CONTENT)):
        if not name.endswith(".json"):
            continue
        ep = json.load(open(os.path.join(CONTENT, name), encoding="utf-8"))
        rel = ep.get("image") or f"podcast/{ep['id']}.jpg"
        cover(ep["level"], os.path.join(ROOT, rel))


if __name__ == "__main__":
    main()
