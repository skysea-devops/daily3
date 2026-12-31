// app-frontend/scripts/essays/quote-cards.mjs
//
// Alıntı kartları: essay frontmatter'ındaki `quotes:` listesinden 1080×1350
// (Instagram / Threads dikey) PNG üretir → public/essays/<slug>/quotes/quote-<n>.png
//
// build.mjs (prebuild / npm run essays) her çalıştığında çağırır; CI'da da
// otomatik üretilir, dosyalar repoya commit edilmez (gitignore).
//
// Font sistemden okunmaz: @fontsource/lora .woff dosyaları opentype.js ile
// vektör yollarına çevrilir, SVG'yi sharp rasterize eder. Böylece CI'da font
// kurulu olmasa da çıktı aynıdır.
//
// Frontmatter:
//   quotes:
//     - "Nature determines how long the night lasts; we determine how we remember it."

import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const W = 1080;
const H = 1350;
const PAD_X = 104;
const C = {
  paper: "#f7f4ee",
  ink: "#1a1714",
  inkSoft: "#4a4540",
  inkMuted: "#8c8278",
  accent: "#7c5c3e",
  rule: "#ddd8ce",
};

function loadFonts(root) {
  const dir = path.join(root, "node_modules/@fontsource/lora/files");
  const load = (w) => {
    const buf = fs.readFileSync(path.join(dir, `lora-latin-${w}.woff`));
    return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  };
  return {
    regular: load("400-normal"),
    medium: load("500-normal"),
    semibold: load("600-normal"),
    italic: load("400-italic"),
  };
}

const typographic = (s) => s.replace(/'/g, "\u2019");

function wrap(font, text, size, maxW) {
  const lines = [];
  let cur = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const trial = cur ? `${cur} ${word}` : word;
    if (font.getAdvanceWidth(trial, size) <= maxW) cur = trial;
    else {
      if (cur) lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Metni vektör yol olarak döndürür (y = taban çizgisi). */
function textPath(font, text, x, y, size, fill) {
  return `<path d="${font.getPath(text, x, y, size).toPathData(2)}" fill="${fill}"/>`;
}

function cardSvg(fonts, quote, title) {
  const maxW = W - 2 * PAD_X;
  const parts = [];
  parts.push(`<rect width="${W}" height="${H}" fill="${C.paper}"/>`);

  // Üst etiket + kısa çizgi
  parts.push(textPath(fonts.semibold, "COGLETTA ESSAYS", PAD_X, 138, 26, C.accent));
  parts.push(`<rect x="${PAD_X}" y="165" width="72" height="3" fill="${C.accent}"/>`);

  // Açılış tırnağı
  parts.push(textPath(fonts.medium, "\u201c", PAD_X - 8, 360, 190, C.accent));

  // Alıntı: 400–1010 px arası alanda, en büyük sığan punto ile dikey ortalı
  const top = 400;
  const bottom = 1010;
  let size = 76;
  let lines = [];
  let lineH = 0;
  for (; size >= 40; size -= 2) {
    lines = wrap(fonts.medium, quote, size, maxW);
    lineH = Math.round(size * 1.38);
    if (lines.length * lineH <= bottom - top) break;
  }
  let y = top + Math.floor((bottom - top - lines.length * lineH) / 2) + Math.round(size * 0.95);
  for (const line of lines) {
    parts.push(textPath(fonts.medium, line, PAD_X, y, size, C.ink));
    y += lineH;
  }

  // Alt bölüm: çizgi, başlık (italik, en fazla 2 satır), alan adı
  parts.push(`<rect x="${PAD_X}" y="1089" width="${maxW}" height="2" fill="${C.rule}"/>`);
  let ty = 1150;
  for (const tl of wrap(fonts.italic, title, 32, maxW).slice(0, 2)) {
    parts.push(textPath(fonts.italic, tl, PAD_X, ty, 32, C.inkSoft));
    ty += 44;
  }
  parts.push(textPath(fonts.regular, "cogletta.com/essays", PAD_X, 1262, 26, C.inkMuted));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join("")}</svg>`;
}

/**
 * Tüm essay'ler için kartları üretir. Eski kartlar silinir (alıntı kaldırılırsa
 * kart da kalkar). Dönen değer: üretilen kart sayısı.
 */
export async function buildQuoteCards({ root, essays, sharp }) {
  const publicEssays = path.join(root, "public/essays");
  let fonts = null;
  let count = 0;
  for (const e of essays) {
    const dir = path.join(publicEssays, e.slug, "quotes");
    fs.rmSync(dir, { recursive: true, force: true });
    if (!e.quotes?.length) continue;
    if (!sharp) {
      console.warn(`[essays] sharp not available; skipping quote cards for ${e.slug}`);
      continue;
    }
    fonts ??= loadFonts(root);
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, q] of e.quotes.entries()) {
      const svg = cardSvg(fonts, typographic(q), typographic(e.title));
      await sharp(Buffer.from(svg)).png().toFile(path.join(dir, `quote-${i + 1}.png`));
      count++;
    }
  }
  return count;
}
