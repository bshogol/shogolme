/* Download public cover art and write 2:3 WebP thumbnails under public/shelf/.
 * Every item also gets a typographic SVG fallback in the magazine palette.
 * Safe to re-run: existing WebP files are kept unless --force is passed.
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "public/shelf");
const catalog = JSON.parse(readFileSync(resolve(root, "src/content/shelf.json"), "utf8"));
const items = [...catalog.favorites, ...catalog.upNext];
const force = process.argv.includes("--force");
const UA = "shogol.me-cover-fetch/1.0 (https://www.shogol.me; personal site build)";

mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms));

async function get(url, as = "json") {
  const response = await fetch(url, {
    headers: { "User-Agent": UA, Accept: as === "json" ? "application/json" : "*/*" },
    redirect: "follow",
  });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  if (as === "buffer") return Buffer.from(await response.arrayBuffer());
  return response.json();
}

function escapeXml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapTitle(title, max = 16) {
  const words = title.split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > max && current) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  if (current) lines.push(current);
  return lines.slice(0, 6);
}

function typographicSvg(item) {
  const lines = wrapTitle(item.title);
  const startY = 250 - (lines.length - 1) * 18;
  const title = lines
    .map(
      (line, index) =>
        `<text x="200" y="${startY + index * 36}" text-anchor="middle" fill="#121110" font-family="Georgia, 'Times New Roman', serif" font-size="28">${escapeXml(line)}</text>`,
    )
    .join("");
  const cat = item.category === "tv" ? "TV SERIES" : item.category.toUpperCase();
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
  <rect width="400" height="600" fill="#f7f3eb"/>
  <rect x="18" y="18" width="364" height="564" fill="none" stroke="#1d4ed8" stroke-width="2"/>
  <rect x="26" y="26" width="348" height="548" fill="none" stroke="#121110" stroke-width="1"/>
  <text x="200" y="78" text-anchor="middle" fill="#1d4ed8" font-family="ui-monospace, Menlo, monospace" font-size="13" letter-spacing="3">${escapeXml(cat)}</text>
  <line x1="80" y1="98" x2="320" y2="98" stroke="#d4cdc0" stroke-width="1"/>
  ${title}
  <line x1="80" y1="500" x2="320" y2="500" stroke="#d4cdc0" stroke-width="1"/>
  <text x="200" y="532" text-anchor="middle" fill="#4a4640" font-family="ui-monospace, Menlo, monospace" font-size="12">${escapeXml(item.creator)}</text>
  <text x="200" y="556" text-anchor="middle" fill="#1d4ed8" font-family="Georgia, serif" font-size="14" letter-spacing="4">SHOGOL</text>
</svg>
`;
}

function normalizeTitle(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function bookCoverUrl(query) {
  if (query.coverId) return `https://covers.openlibrary.org/b/id/${query.coverId}-L.jpg`;
  const params = new URLSearchParams({
    title: query.title,
    author: query.author ?? "",
    limit: "12",
    fields: "title,author_name,cover_i,isbn",
  });
  const data = await get(`https://openlibrary.org/search.json?${params}`);
  const docs = data.docs ?? [];
  const wanted = normalizeTitle(query.title);
  const ranked = docs
    .filter((doc) => doc.cover_i)
    .map((doc) => {
      const title = normalizeTitle(doc.title ?? "");
      let score = 0;
      if (title === wanted) score += 8;
      else if (title.startsWith(wanted) || wanted.startsWith(title)) score += 5;
      else if (title.includes(wanted) || wanted.includes(title)) score += 2;
      if (/\b(series book|box set|collect)/.test(title)) score -= 4;
      return { doc, score };
    })
    .sort((a, b) => b.score - a.score);
  const best = ranked.find((row) => row.score >= 5) ?? ranked[0];
  if (best?.doc.cover_i && best.score > 0) return `https://covers.openlibrary.org/b/id/${best.doc.cover_i}-L.jpg`;
  const isbn = docs.flatMap((doc) => doc.isbn ?? []).find((value) => value.length === 13 || value.length === 10);
  if (isbn) return `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
  return null;
}

async function itunesCover(term, entity) {
  const params = new URLSearchParams({ term, entity, limit: "5", media: entity === "movie" ? "movie" : "tvShow" });
  const data = await get(`https://itunes.apple.com/search?${params}`);
  const hit = (data.results ?? []).find((row) => row.artworkUrl100);
  if (!hit) return null;
  return hit.artworkUrl100.replace(/\/\d+x\d+bb\./, "/600x600bb.");
}

async function tvmazeCover(title) {
  try {
    const data = await get(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}`);
    return data?.image?.original || data?.image?.medium || null;
  } catch {
    return null;
  }
}

async function anilistCover(title, year) {
  const response = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": UA },
    body: JSON.stringify({
      query: `query ($search: String) {
        Page(perPage: 8) {
          media(search: $search, type: ANIME) {
            format
            startDate { year }
            title { romaji english }
            coverImage { extraLarge large }
          }
        }
      }`,
      variables: { search: title },
    }),
  });
  if (!response.ok) return null;
  const data = await response.json();
  const media = data?.data?.Page?.media ?? [];
  const ranked = media
    .map((entry) => {
      let score = 0;
      if (entry.format === "TV") score += 4;
      if (year && entry.startDate?.year === year) score += 6;
      const names = `${entry.title?.english ?? ""} ${entry.title?.romaji ?? ""}`.toLowerCase();
      if (names.includes(title.toLowerCase().slice(0, 12))) score += 2;
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score);
  const best = ranked[0]?.entry;
  return best?.coverImage?.extraLarge || best?.coverImage?.large || null;
}

async function wikiCoverUrl(page) {
  const encoded = encodeURIComponent(page.replace(/ /g, "_"));
  try {
    const summary = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`);
    const source = summary.originalimage?.source || summary.thumbnail?.source;
    if (source) return source.split("?")[0];
  } catch {
    return null;
  }
  return null;
}

async function candidateUrls(item) {
  const urls = [];
  const q = item.coverQuery;
  if (q.coverUrl) urls.push(q.coverUrl);
  if (q.kind === "book") {
    const book = await bookCoverUrl(q);
    if (book) urls.push(book);
    return urls;
  }
  if (item.category === "anime") {
    const anime = await anilistCover(q.search || item.title, q.year);
    if (anime) urls.push(anime);
  }
  if (item.category === "tv" || item.category === "anime") {
    const tv = await tvmazeCover(q.search || item.title);
    if (tv) urls.push(tv);
    const itunes = await itunesCover(q.search || item.title, "tvShow");
    if (itunes) urls.push(itunes);
  }
  if (item.category === "movies") {
    const itunes = await itunesCover(q.search || item.title, "movie");
    if (itunes) urls.push(itunes);
  }
  if (q.page) {
    const wiki = await wikiCoverUrl(q.page);
    if (wiki) urls.push(wiki);
  }
  return [...new Set(urls)];
}

async function inspect(buffer) {
  const image = sharp(buffer, { failOn: "none" }).rotate();
  const meta = await image.metadata();
  if (!meta.width || !meta.height || meta.width < 80 || meta.height < 80) return null;
  const stats = await image.clone().resize(32, 48, { fit: "cover" }).stats();
  const channels = stats.channels.slice(0, 3);
  const mean = channels.reduce((sum, channel) => sum + channel.mean, 0) / channels.length;
  const stdev = channels.reduce((sum, channel) => sum + channel.stdev, 0) / channels.length;
  const ratio = meta.width / meta.height;
  return { image, meta, mean, stdev, ratio };
}

function usable(info) {
  if (!info) return false;
  if (info.stdev < 12) return false;
  if (info.mean < 8) return false;
  return true;
}

async function writeCover(item, buffer) {
  const info = await inspect(buffer);
  if (!usable(info)) throw new Error("rejected image");
  const pipeline =
    info.ratio > 0.85
      ? info.image.resize(400, 600, {
          fit: "contain",
          background: { r: 242, g: 237, b: 226, alpha: 1 },
        })
      : info.image.resize(400, 600, { fit: "cover", position: "centre" });
  await pipeline.webp({ quality: 78 }).toFile(resolve(outDir, `${item.id}.webp`));
}

async function fetchOne(item) {
  const webp = resolve(outDir, `${item.id}.webp`);
  const svgPath = resolve(outDir, `${item.id}.svg`);
  writeFileSync(svgPath, typographicSvg(item));

  if (!force && existsSync(webp)) return { id: item.id, status: "kept" };

  let urls = [];
  try {
    urls = await candidateUrls(item);
  } catch (error) {
    console.warn(`  lookup failed ${item.id}: ${error.message}`);
  }

  for (const url of urls) {
    try {
      const buffer = await get(url, "buffer");
      await writeCover(item, buffer);
      return { id: item.id, status: "photo", url };
    } catch (error) {
      console.warn(`  skip ${item.id}: ${error.message}`);
    }
  }

  const svg = Buffer.from(typographicSvg(item));
  await sharp(svg).resize(400, 600).webp({ quality: 82 }).toFile(webp);
  return { id: item.id, status: "typographic" };
}

const results = [];
for (const item of items) {
  const result = await fetchOne(item);
  results.push(result);
  console.log(`${result.status.padEnd(12)} ${item.id}${result.url ? `  ${result.url}` : ""}`);
  await sleep(140);
}

const photo = results.filter((row) => row.status === "photo" || row.status === "kept").length;
const drawn = results.filter((row) => row.status === "typographic").length;
console.log(`covers: ${results.length} items · ${photo} photographic · ${drawn} typographic`);
if (results.length !== 64) {
  console.error(`expected 64 shelf items, found ${results.length}`);
  process.exit(1);
}
