#!/usr/bin/env python3
"""
Alıntı kartları: essay frontmatter'ındaki `quotes:` listesinden 1080×1350
(Instagram / Threads dikey) PNG üretir → public/essays/<slug>/quotes/quote-<n>.png

Çalıştırma (app-frontend içinde):
    pip install pillow fonttools
    python3 scripts/essays/quote-cards.py            # quotes alanı olan tüm essay'ler
    python3 scripts/essays/quote-cards.py <slug> ... # yalnız verilenler

Font: @fontsource/lora (.woff) → geçici TTF'e çevrilir (npm install sonrası mevcut).
Kartlar build'e bağlı değil; üretilen PNG'ler repoya commit edilir.

Frontmatter örneği:
    quotes:
      - "Nature determines how long the night lasts; we determine how we remember it."
"""

import os
import sys
import tempfile

import yaml  # gray-matter ile aynı YAML; PyYAML çoğu ortamda hazır
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ESSAYS_DIR = os.path.join(ROOT, "content", "essays")
PUBLIC_DIR = os.path.join(ROOT, "public", "essays")
FONT_DIR = os.path.join(ROOT, "node_modules", "@fontsource", "lora", "files")

W, H = 1080, 1350
PAD_X = 104
PAPER = (247, 244, 238)
INK = (26, 23, 20)
INK_SOFT = (74, 69, 64)
INK_MUTED = (140, 130, 120)
ACCENT = (124, 92, 62)
RULE = (221, 216, 206)

_tmp = tempfile.mkdtemp(prefix="cg-fonts-")


def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    """weight: '400-normal' | '500-normal' | '600-normal' | '400-italic'"""
    ttf = os.path.join(_tmp, f"lora-{weight}.ttf")
    if not os.path.exists(ttf):
        f = TTFont(os.path.join(FONT_DIR, f"lora-latin-{weight}.woff"))
        f.flavor = None
        f.save(ttf)
    return ImageFont.truetype(ttf, size)


def wrap(draw: ImageDraw.ImageDraw, text: str, fnt, max_w: int) -> list[str]:
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if draw.textlength(trial, font=fnt) <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def fit_quote(draw, text: str, max_w: int, max_h: int):
    """En büyük punto: 76 px'ten aşağı, kutuya sığana dek."""
    for size in range(76, 39, -2):
        fnt = font("500-normal", size)
        lines = wrap(draw, text, fnt, max_w)
        line_h = int(size * 1.38)
        if len(lines) * line_h <= max_h:
            return fnt, lines, line_h
    fnt = font("500-normal", 40)
    return fnt, wrap(draw, text, fnt, max_w), int(40 * 1.38)


def render(quote: str, title: str, out_path: str) -> None:
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    max_w = W - 2 * PAD_X

    # Üst etiket
    d.text((PAD_X, 112), "COGLETTA ESSAYS", font=font("600-normal", 26), fill=ACCENT)
    d.line([(PAD_X, 166), (PAD_X + 72, 166)], fill=ACCENT, width=3)

    # Açılış tırnağı
    d.text((PAD_X - 8, 214), "\u201c", font=font("500-normal", 190), fill=ACCENT)

    # Alıntı: 400–1010 px arası dikey alan, içerik bu alanda ortalanır
    top, bottom = 400, 1010
    fnt, lines, line_h = fit_quote(d, quote, max_w, bottom - top)
    y = top + ((bottom - top) - len(lines) * line_h) // 2
    for line in lines:
        d.text((PAD_X, y), line, font=fnt, fill=INK)
        y += line_h

    # Alt bölüm: çizgi, başlık (italik), alan adı
    d.line([(PAD_X, 1090), (W - PAD_X, 1090)], fill=RULE, width=2)
    tfont = font("400-italic", 32)
    tlines = wrap(d, title, tfont, max_w)[:2]
    ty = 1120
    for tl in tlines:
        d.text((PAD_X, ty), tl, font=tfont, fill=INK_SOFT)
        ty += 44
    d.text((PAD_X, 1238), "cogletta.com/essays", font=font("400-normal", 26), fill=INK_MUTED)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img.save(out_path)


def read_frontmatter(path: str) -> dict:
    with open(path, encoding="utf-8") as f:
        text = f.read()
    if not text.startswith("---"):
        return {}
    end = text.index("\n---", 3)
    return yaml.safe_load(text[3:end]) or {}


def main(slugs: list[str]) -> None:
    files = sorted(f for f in os.listdir(ESSAYS_DIR) if f.endswith(".md"))
    done = 0
    for f in files:
        slug = f[:-3]
        if slugs and slug not in slugs:
            continue
        data = read_frontmatter(os.path.join(ESSAYS_DIR, f))
        quotes = data.get("quotes") or []
        for i, q in enumerate(quotes, 1):
            out = os.path.join(PUBLIC_DIR, slug, "quotes", f"quote-{i}.png")
            # Tipografik kesme işareti: ' → ’
            render(str(q).strip().replace("'", "\u2019"), str(data.get("title", "")).replace("'", "\u2019"), out)
            print(f"[quote-cards] {slug}/quotes/quote-{i}.png")
            done += 1
    print(f"[quote-cards] {done} card(s)")


if __name__ == "__main__":
    main(sys.argv[1:])
