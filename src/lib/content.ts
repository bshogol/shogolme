import index from "../content/generated/index.json";

export type Heading = { id: string; text: string; level: number };

export type ArticleMeta = {
  key: string;
  series: string;
  seriesTitle: string;
  part: number;
  date: string;
  category: string;
  title: string;
  dek: string;
  file: string;
  headings: Heading[];
  words: number;
  readMinutes: number;
  haystack: string;
};

export type Article = ArticleMeta & { html: string };

export type Series = {
  slug: string;
  order: number;
  title: string;
  tag: string;
  blurb: string;
};

export const series: Series[] = index.series;

/** Newest first — the shape the home page and the "latest" rail want. */
export const articles: ArticleMeta[] = index.articles;

export const articlesByKey = new Map(articles.map((a) => [a.key, a]));

export function seriesBySlug(slug: string): Series | undefined {
  return series.find((s) => s.slug === slug);
}

/** Parts of one series in reading order. */
export function partsOf(slug: string): ArticleMeta[] {
  return articles.filter((a) => a.series === slug).sort((a, b) => a.part - b.part);
}

export function neighbours(article: ArticleMeta) {
  const parts = partsOf(article.series);
  const i = parts.findIndex((p) => p.key === article.key);
  return { prev: i > 0 ? parts[i - 1] : undefined, next: i >= 0 ? parts[i + 1] : undefined };
}

export const totals = {
  articles: articles.length,
  series: series.length,
  words: articles.reduce((sum, a) => sum + a.words, 0),
  updated: articles[0]?.date ?? "",
};

const RELATED_STOP = new Set([
  "a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "from", "by", "is", "are",
  "was", "were", "be", "as", "at", "it", "its", "this", "that", "these", "those", "over",
  "than", "then", "what", "when", "how", "why", "who", "which", "your", "you", "we", "our", "their",
  "them", "they", "not", "but", "about", "after", "before", "between", "within", "without", "across",
  "using", "use", "used", "via", "into", "just", "only", "also", "more", "some", "such",
]);

function relatedWords(value: string): string[] {
  return [
    ...new Set(
      value
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((word) => word.length > 3 && !RELATED_STOP.has(word)),
    ),
  ];
}

/** Hand-picked bridges where two series actually share an argument. */
const CURATED_RELATED: Record<string, string[]> = {
  "ancient-answers/18-marys-room": ["tokens-to-agents/02-what-is-an-llm", "tokens-to-agents/01-the-big-picture"],
  "ancient-answers/17-the-chinese-room": ["tokens-to-agents/12-what-is-an-agent", "tokens-to-agents/02-what-is-an-llm"],
  "ancient-answers/03-the-cave-and-the-divided-line": ["tokens-to-agents/09-prompting-and-context"],
  "ancient-answers/04-the-ship-of-theseus": ["advanced-go-patterns/02-interface-design"],
  "ancient-answers/16-free-will-and-compatibilism": ["tokens-to-agents/12-what-is-an-agent"],
  "ancient-answers/08-phronesis": ["advanced-go-patterns/01-functional-options"],
  "ancient-answers/13-skepticism-and-the-regress": ["tokens-to-agents/15-evaluation-safety-future"],
  "tokens-to-agents/01-the-big-picture": ["ancient-answers/17-the-chinese-room"],
  "tokens-to-agents/02-what-is-an-llm": ["ancient-answers/18-marys-room"],
  "tokens-to-agents/12-what-is-an-agent": ["ancient-answers/17-the-chinese-room"],
  "tokens-to-agents/15-evaluation-safety-future": ["ancient-answers/13-skepticism-and-the-regress"],
  "advanced-go-patterns/01-functional-options": ["tokens-to-agents/10-the-harness"],
  "advanced-go-patterns/05-context": ["tokens-to-agents/07-the-inference-engine"],
  "advanced-go-patterns/02-interface-design": ["ancient-answers/04-the-ship-of-theseus"],
};

function hasWord(hay: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(hay);
}

/** Related essays from other series. Curated bridges first, then word-boundary
 *  matches. Zero-score leftovers are dropped so unrelated articles never appear. */
export function relatedInOtherSeries(article: ArticleMeta, limit = 2): ArticleMeta[] {
  const picked: ArticleMeta[] = [];
  const seen = new Set<string>();

  const take = (other: ArticleMeta | undefined) => {
    if (!other || other.series === article.series || seen.has(other.series)) return;
    seen.add(other.series);
    picked.push(other);
  };

  for (const key of CURATED_RELATED[article.key] ?? []) {
    take(articlesByKey.get(key));
    if (picked.length >= limit) return picked;
  }

  const words = relatedWords(`${article.title} ${article.dek} ${article.category}`);
  const ranked = articles
    .filter((other) => other.series !== article.series)
    .map((other) => {
      const hay = `${other.title} ${other.dek} ${other.category}`.toLowerCase();
      let score = 0;
      for (const word of words) if (hasWord(hay, word)) score += 1;
      return { other, score };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || (a.other.date < b.other.date ? 1 : -1));

  for (const row of ranked) {
    take(row.other);
    if (picked.length >= limit) break;
  }
  return picked;
}

/** The series that follows this one in reading order, wrapping to the first. */
export function nextSeries(slug: string): Series | undefined {
  const index = series.findIndex((item) => item.slug === slug);
  if (index < 0) return undefined;
  return series[(index + 1) % series.length];
}

// ---------------------------------------------------------------------------
// Article bodies are one lazily-imported chunk each, so visiting the home page
// never downloads every article of HTML. Loaded bodies are cached for the session
// and the prerenderer seeds the cache before rendering.

const loaders = import.meta.glob<{ default: Article }>("../content/generated/articles/*.json");
const cache = new Map<string, Article>();

const chunkPath = (key: string) => `../content/generated/articles/${key.replace("/", "__")}.json`;

export function getArticle(key: string): Article | undefined {
  return cache.get(key);
}

export function seedArticle(article: Article): void {
  cache.set(article.key, article);
}

export async function loadArticle(key: string): Promise<Article | undefined> {
  const cached = cache.get(key);
  if (cached) return cached;
  const load = loaders[chunkPath(key)];
  if (!load) return undefined;
  const article = (await load()).default;
  cache.set(key, article);
  return article;
}

// ---------------------------------------------------------------------------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-01-08" -> "Jan 8, 2026". Parsed by hand: `new Date(iso)` is UTC and
 *  renders as the previous day for anyone west of Greenwich. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${MONTHS[Number(month) - 1]} ${Number(day)}, ${year}`;
}

export function formatMonth(iso: string): string {
  const [year, month] = iso.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** "Jan 2026 – May 2026", or one month when the series was published inside it. */
export function dateRange(dates: string[]): string {
  if (!dates.length) return "";
  const sorted = [...dates].sort();
  const start = formatMonth(sorted[0]);
  const end = formatMonth(sorted[sorted.length - 1]);
  return start === end ? start : `${start} – ${end}`;
}

export function articlePath(a: { series: string; file: string }): string {
  return `/posts/${a.series}/${a.file}`;
}

export function seriesPath(slug: string): string {
  return `/series/${slug}`;
}

export const pad2 = (n: number): string => String(n).padStart(2, "0");
