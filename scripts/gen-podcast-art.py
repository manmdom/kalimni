#!/usr/bin/env python3
"""Cover art for the podcast episodes: one image per episode, in the site's colours.

Each cover carries the episode's own English title, its level badge and a small motif for its
topic (family figures for "Family and Friends"), so no two episodes share a cover. The card
already prints the Arabic title, so nothing Arabic is baked into the image.

Usage: python3 scripts/gen-podcast-art.py
"""
import json
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content", "podcast")
MASCOT = os.path.join(ROOT, "public", "mascot", "hero-ram-alpha.webp")
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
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
    ImageDraw.Draw(layer).ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (alpha,))
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(r // 3)))


def clean_alpha(im):
    """Drops the faint white halo around the mascot still, which shows as a box on purple."""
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


def family_motif(img, x0, y0, color=(255, 255, 255, 42)):
    """Four figures, tall to small: the topic at a glance, quiet behind the title."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    heights = [150, 196, 128, 172]
    x = x0
    base = y0
    for h in heights:
        head = int(h * 0.30)
        body_w = int(h * 0.62)
        d.ellipse([x, base - h, x + head, base - h + head], fill=color)
        d.rounded_rectangle([x - (body_w - head) // 2, base - h + head + int(h * 0.06),
                             x + head + (body_w - head) // 2, base],
                            radius=int(head * 0.55), fill=color)
        x += body_w + int(h * 0.20)
    img.alpha_composite(layer)


def bubbles_motif(img, x0, y0, color=(255, 255, 255, 44)):
    """Two speech bubbles: a greeting episode."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w, h = 210, 140
    d.rounded_rectangle([x0, y0 - h, x0 + w, y0], radius=38, fill=color)
    d.polygon([(x0 + 40, y0 - 6), (x0 + 40, y0 + 34), (x0 + 86, y0 - 6)], fill=color)
    x1, y1 = x0 + 120, y0 - 96
    d.rounded_rectangle([x1, y1 - h + 30, x1 + w - 30, y1 + 30], radius=34, fill=color)
    d.polygon([(x1 + 150, y1 + 24), (x1 + 150, y1 + 58), (x1 + 108, y1 + 24)], fill=color)
    img.alpha_composite(layer)


def trip_motif(img, x0, y0, color=(255, 255, 255, 42)):
    """Mountains and a sun: a weekend trip."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    base = y0
    d.polygon([(x0, base), (x0 + 190, base - 210), (x0 + 360, base)], fill=color)
    d.polygon([(x0 + 210, base), (x0 + 360, base - 150), (x0 + 520, base)], fill=color)
    d.ellipse([x0 + 400, base - 300, x0 + 480, base - 220], fill=color)
    img.alpha_composite(layer)


def work_motif(img, x0, y0, color=(255, 255, 255, 42)):
    """A briefcase: an interview, a job."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w, h = 330, 210
    top = y0 - h
    d.rounded_rectangle([x0, top, x0 + w, y0], radius=26, fill=color)
    hw = 110
    hx = x0 + (w - hw) // 2
    d.rounded_rectangle([hx, top - 52, hx + hw, top + 26], radius=18, fill=color)
    d.rectangle([x0 + 30, top + h // 2 - 7, x0 + w - 30, top + h // 2 + 7], fill=(255, 255, 255, 70))
    img.alpha_composite(layer)


def home_motif(img, x0, y0, color=(255, 255, 255, 42)):
    """A house: renting, a flat."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w = 340
    body_h = 190
    d.polygon([(x0 - 30, y0 - body_h), (x0 + w // 2, y0 - body_h - 165), (x0 + w + 30, y0 - body_h)], fill=color)
    d.rectangle([x0, y0 - body_h, x0 + w, y0], fill=color)
    d.rectangle([x0 + w // 2 - 45, y0 - 120, x0 + w // 2 + 45, y0], fill=(255, 255, 255, 66))
    img.alpha_composite(layer)


def deal_motif(img, x0, y0, color=(255, 255, 255, 42)):
    """Two overlapping circles: two sides, one agreement."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r = 165
    cy = y0 - r
    d.ellipse([x0, cy - r, x0 + 2 * r, cy + r], outline=color, width=16)
    d.ellipse([x0 + int(r * 0.95), cy - r, x0 + int(r * 0.95) + 2 * r, cy + r], outline=color, width=16)
    img.alpha_composite(layer)


def wrap(d, text, font, max_w):
    words = text.split()
    out, line = [], ""
    for w in words:
        trial = (line + " " + w).strip()
        if d.textlength(trial, font=font) <= max_w or not line:
            line = trial
        else:
            out.append(line)
            line = w
    if line:
        out.append(line)
    return out


def cover(ep, out):
    img = gradient(SIZE, SIZE).convert("RGBA")
    glow(img, int(SIZE * 0.16), int(SIZE * 0.94), int(SIZE * 0.55), MINT, 135)
    glow(img, int(SIZE * 0.95), int(SIZE * 0.06), int(SIZE * 0.40), (150, 140, 255), 85)

    rings = Image.new("RGBA", img.size, (0, 0, 0, 0))
    rd = ImageDraw.Draw(rings)
    for i in range(5):
        r = int(SIZE * (0.30 + i * 0.11))
        rd.ellipse([SIZE * 0.5 - r, SIZE * 0.55 - r, SIZE * 0.5 + r, SIZE * 0.55 + r],
                   outline=(255, 255, 255, 26), width=3)
    img.alpha_composite(rings)

    motif = ep.get("motif")
    if motif == "family":
        family_motif(img, int(SIZE * 0.07), int(SIZE * 0.96))
    elif motif == "greeting":
        bubbles_motif(img, int(SIZE * 0.08), int(SIZE * 0.94))
    elif motif == "trip":
        trip_motif(img, int(SIZE * 0.03), int(SIZE * 0.98))
    elif motif == "work":
        work_motif(img, int(SIZE * 0.07), int(SIZE * 0.93))
    elif motif == "home":
        home_motif(img, int(SIZE * 0.08), int(SIZE * 0.96))
    elif motif == "deal":
        deal_motif(img, int(SIZE * 0.06), int(SIZE * 0.94))

    mascot = clean_alpha(Image.open(MASCOT))
    mh = int(SIZE * 0.66)
    mw = int(mascot.width * mh / mascot.height)
    img.alpha_composite(mascot.resize((mw, mh), Image.LANCZOS),
                        (SIZE - mw + int(SIZE * 0.03), SIZE - mh))

    d = ImageDraw.Draw(img)
    # KALIMNI PODCAST, small caps over the title
    kick = ImageFont.truetype(BOLD, int(SIZE * 0.032))
    d.text((int(SIZE * 0.075), int(SIZE * 0.085)), "KALIMNI  ·  PODCAST", font=kick, fill=MINT)

    # the episode's own title, wrapped, never over the mascot
    title = ep.get("title", ep["id"])
    size = int(SIZE * 0.088)
    while size > int(SIZE * 0.045):
        font = ImageFont.truetype(BOLD, size)
        rows = wrap(d, title, font, int(SIZE * 0.60))
        if len(rows) <= 3:
            break
        size -= 6
    y = int(SIZE * 0.16)
    for row in rows:
        d.text((int(SIZE * 0.075), y), row, font=font, fill=(255, 255, 255))
        y += int(size * 1.16)

    # level badge, mint pill with the level in deep purple
    lf = ImageFont.truetype(BOLD, int(SIZE * 0.075))
    lvl = ep["level"]
    tw = d.textlength(lvl, font=lf)
    pad_x, pad_y = int(SIZE * 0.038), int(SIZE * 0.016)
    bx, by = SIZE - int(SIZE * 0.06) - tw - pad_x * 2, int(SIZE * 0.055)
    badge = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(badge).rounded_rectangle(
        [bx, by, bx + tw + pad_x * 2, by + int(SIZE * 0.075) + pad_y * 2],
        radius=int(SIZE * 0.04), fill=MINT + (255,))
    img.alpha_composite(badge)
    d.text((bx + pad_x, by + pad_y - int(SIZE * 0.006)), lvl, font=lf, fill=PURPLE_DEEP)

    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.convert("RGB").save(out, "JPEG", quality=88, optimize=True)
    print(f"{os.path.basename(out)}: {os.path.getsize(out)/1024:.0f} KB")


def main():
    for name in sorted(os.listdir(CONTENT)):
        if not name.endswith(".json"):
            continue
        ep = json.load(open(os.path.join(CONTENT, name), encoding="utf-8"))
        rel = ep.get("image") or f"podcast/{ep['id']}.jpg"
        cover(ep, os.path.join(ROOT, rel))


if __name__ == "__main__":
    main()
