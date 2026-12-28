import catalog from "../content/shelf.json";

export type ShelfCategory = "books" | "movies" | "tv" | "anime";
export type ShelfList = "favorites" | "up-next";

export type ShelfLink = { label: string; href: string };

export type ShelfItem = {
  id: string;
  list: ShelfList;
  category: ShelfCategory;
  title: string;
  creator: string;
  year: string;
  summary: string;
  note?: string;
  rank?: number;
  related?: ShelfLink[];
};

export const favorites = catalog.favorites as ShelfItem[];
export const upNext = catalog.upNext as ShelfItem[];
export const shelfItems = [...favorites, ...upNext];

export const CATEGORY_LABEL: Record<ShelfCategory, string> = {
  books: "Books",
  movies: "Movies",
  tv: "TV Series",
  anime: "Anime",
};

export function coverSrc(id: string): string {
  return `/shelf/${id}.webp`;
}

export function coverFallback(id: string): string {
  return `/shelf/${id}.svg`;
}

export function shelfHaystack(item: ShelfItem): string {
  return [item.title, item.creator, item.year, item.summary, item.note ?? "", CATEGORY_LABEL[item.category], item.list]
    .join(" ")
    .toLowerCase();
}

export function countByCategory(items: ShelfItem[]): Record<ShelfCategory | "all", number> {
  return {
    all: items.length,
    books: items.filter((item) => item.category === "books").length,
    movies: items.filter((item) => item.category === "movies").length,
    tv: items.filter((item) => item.category === "tv").length,
    anime: items.filter((item) => item.category === "anime").length,
  };
}
