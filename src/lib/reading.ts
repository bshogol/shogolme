import { articlePath, articlesByKey } from "./content";
import type { ArticleMeta } from "./content";

const KEY = "shogol.reading";

export type ReadingRecord = {
  key: string;
  path: string;
  title: string;
  seriesTitle: string;
  part: number;
  readMinutes: number;
  updatedAt: number;
};

export function readHistory(): ReadingRecord | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ReadingRecord;
    if (!parsed?.key || !articlesByKey.has(parsed.key)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function rememberArticle(article: ArticleMeta): void {
  if (typeof localStorage === "undefined") return;
  const record: ReadingRecord = {
    key: article.key,
    path: articlePath(article),
    title: article.title,
    seriesTitle: article.seriesTitle,
    part: article.part,
    readMinutes: article.readMinutes,
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(record));
  } catch {
    // Private mode or blocked storage — the Latest label still works.
  }
}
