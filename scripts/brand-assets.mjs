/* Favicon, apple touch icon, site OG card, and per-article 1200×630 cards. */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = resolve(root, "public");
const ogDir = resolve(publicDir, "og");

const PAPER = "#f7f3eb";
const INK = "#121110";
const BLUE = "#1d4ed8";
const MUTED = "#4a4640";

function escapeXml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrap(text, maxChars, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = next;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.join(" ").length < text.length && lines.length) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = `${last.replace(/[.,;:!?]?$/, "")}…`;
  }
  return lines;
}

function cardSvg({ kicker, title, footer }) {
  const lines = wrap(title, 28, 4);
  const titleSvg = lines
    .map(
      (line, index) =>
        `<text x="88" y="${250 + index * 62}" fill="${INK}" font-family="Noto Serif, Liberation Serif, serif" font-size="52">${escapeXml(line)}</text>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${PAPER}"/>
  <rect x="0" y="0" width="1200" height="10" fill="${BLUE}"/>
  <text x="88" y="92" fill="${INK}" font-family="Noto Serif, Liberation Serif, serif" font-size="42" font-weight="700" letter-spacing="8">SHOGOL</text>
  <line x1="88" y1="118" x2="1112" y2="118" stroke="${INK}" stroke-width="3"/>
  <line x1="88" y1="126" x2="1112" y2="126" stroke="${INK}" stroke-width="1"/>
  <text x="88" y="178" fill="${BLUE}" font-family="Inter, Liberation Sans, sans-serif" font-size="20" font-weight="700" letter-spacing="2">${escapeXml(kicker.toUpperCase())}</text>
  ${titleSvg}
  <text x="88" y="560" fill="${MUTED}" font-family="Inter, Liberation Sans, sans-serif" font-size="22">${escapeXml(footer)}</text>
</svg>`;
}

async function writePng(svg, path) {
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path);
}

async function mark(size, path) {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${INK}"/>
  <text x="32" y="44" text-anchor="middle" fill="${PAPER}" font-family="Noto Serif, Liberation Serif, serif" font-size="36" font-weight="700">S</text>
</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path);
}

mkdirSync(publicDir, { recursive: true });
mkdirSync(ogDir, { recursive: true });

await mark(64, resolve(publicDir, "favicon.png"));
await mark(180, resolve(publicDir, "apple-touch-icon.png"));
await writePng(
  cardSvg({
    kicker: "The personal journal",
    title: "Long-form series on AI, Go, and philosophy",
    footer: "Boris Shogol · shogol.me",
  }),
  resolve(publicDir, "og.png"),
);

const indexPath = resolve(root, "src/content/generated/index.json");
let cards = 0;
if (existsSync(indexPath)) {
  const index = JSON.parse(readFileSync(indexPath, "utf8"));
  for (const article of index.articles) {
    const svg = cardSvg({
      kicker: `${article.seriesTitle} · Part ${article.part}`,
      title: article.title,
      footer: "Boris Shogol · shogol.me",
    });
    await writePng(svg, resolve(ogDir, `${article.series}__${article.file}.png`));
    cards += 1;
  }
}

console.log(`brand: favicon, apple-touch-icon, og.png, ${cards} article cards`);
