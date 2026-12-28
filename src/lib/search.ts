import { articlePath, articles, series, seriesPath } from "./content";
import type { ArticleMeta } from "./content";
import { CATEGORY_LABEL, shelfHaystack, shelfItems } from "./shelf";

export type SearchHit = { article: ArticleMeta; score: number; heading?: string };

export type JumpHit = {
  id: string;
  href: string;
  title: string;
  sub: string;
  group: string;
  external?: boolean;
};

export const QUICK_JUMPS: JumpHit[] = [
  { id: "page-about", href: "/about", title: "About", sub: "Boris Shogol, projects, and follow links", group: "Pages" },
  { id: "page-shelf", href: "/shelf", title: "Shelf", sub: "Favorites and Up Next", group: "Pages" },
  { id: "page-series", href: "/series", title: "All series", sub: "Every essay, grouped by series", group: "Pages" },
  { id: "page-rss", href: "/rss.xml", title: "RSS", sub: "Subscribe to new essays", group: "Pages", external: true },
];

/** Every term must appear somewhere in the article's haystack (title, dek,
 *  category, series, headings). Title matches outrank heading matches so
 *  "context" finds the Context article before the ten pages that mention it. */
export function search(query: string, limit = 8): SearchHit[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];

  const hits: SearchHit[] = [];
  for (const article of articles) {
    if (!terms.every((term) => article.haystack.includes(term))) continue;

    const title = article.title.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (title.startsWith(term)) score += 6;
      else if (title.includes(term)) score += 4;
      if (article.dek.toLowerCase().includes(term)) score += 2;
      if (article.category.toLowerCase().includes(term)) score += 1;
    }

    const heading = article.headings.find((h) => terms.every((term) => h.text.toLowerCase().includes(term)));
    if (heading) score += 2;

    hits.push({ article, score, heading: score <= 2 ? heading?.text : undefined });
  }

  return hits.sort((a, b) => b.score - a.score || (a.article.date < b.article.date ? 1 : -1)).slice(0, limit);
}

function matches(hay: string, terms: string[]): boolean {
  return terms.every((term) => hay.includes(term));
}

/** Palette search: essays, series, shelf titles, and page jumps. */
export function searchJumps(query: string, limit = 12): JumpHit[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) {
    return [
      ...QUICK_JUMPS,
      ...series.map((item) => ({
        id: `series-${item.slug}`,
        href: seriesPath(item.slug),
        title: item.title,
        sub: item.blurb,
        group: "Series",
      })),
    ];
  }

  const hits: { hit: JumpHit; score: number }[] = [];

  for (const jump of QUICK_JUMPS) {
    const hay = `${jump.title} ${jump.sub} ${jump.group}`.toLowerCase();
    if (!matches(hay, terms)) continue;
    hits.push({ hit: jump, score: jump.title.toLowerCase().startsWith(terms[0]) ? 12 : 8 });
  }

  for (const item of series) {
    const hay = `${item.title} ${item.tag} ${item.blurb} series`.toLowerCase();
    if (!matches(hay, terms)) continue;
    hits.push({
      hit: {
        id: `series-${item.slug}`,
        href: seriesPath(item.slug),
        title: item.title,
        sub: item.blurb,
        group: "Series",
      },
      score: item.title.toLowerCase().includes(terms[0]) ? 10 : 6,
    });
  }

  for (const article of search(query, 8)) {
    hits.push({
      hit: {
        id: `article-${article.article.key}`,
        href: articlePath(article.article),
        title: article.article.title,
        sub: article.heading ? `§ ${article.heading}` : article.article.dek,
        group: article.article.seriesTitle,
      },
      score: 7 + article.score,
    });
  }

  for (const item of shelfItems) {
    if (!matches(shelfHaystack(item), terms)) continue;
    hits.push({
      hit: {
        id: `shelf-${item.id}`,
        href: `/shelf?item=${encodeURIComponent(item.id)}`,
        title: item.title,
        sub: `${CATEGORY_LABEL[item.category]} · ${item.creator}`,
        group: item.list === "favorites" ? "Shelf" : "Up Next",
      },
      score: item.title.toLowerCase().includes(terms[0]) ? 9 : 5,
    });
  }

  return hits
    .sort((a, b) => b.score - a.score || a.hit.title.localeCompare(b.hit.title))
    .slice(0, limit)
    .map((row) => row.hit);
}
