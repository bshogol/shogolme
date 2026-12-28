import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CoverArt } from "../components/CoverArt";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { usePageMeta } from "../lib/meta";
import {
  CATEGORY_LABEL,
  countByCategory,
  favorites,
  shelfHaystack,
  upNext,
} from "../lib/shelf";
import type { ShelfCategory, ShelfItem, ShelfList } from "../lib/shelf";

const FILTERS: { id: ShelfCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "books", label: "Books" },
  { id: "movies", label: "Movies" },
  { id: "tv", label: "TV" },
  { id: "anime", label: "Anime" },
];

export function Shelf() {
  const [params, setParams] = useSearchParams();
  const list = (params.get("list") === "up-next" ? "up-next" : "favorites") as ShelfList;
  const category = (FILTERS.some((item) => item.id === params.get("cat")) ? params.get("cat") : "all") as
    | ShelfCategory
    | "all";
  const [query, setQuery] = useState("");
  const source = list === "favorites" ? favorites : upNext;
  const counts = countByCategory(source);
  const spotlight = favorites.filter((item) => item.rank === 1 || item.rank === 2).sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9));

  usePageMeta({
    title: "The Shelf — Shogol",
    description:
      "Books, movies, TV series, and anime Boris Shogol keeps coming back to, plus a short Up Next list.",
    path: "/shelf",
  });

  const visible = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return source.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (list === "favorites" && category === "all" && (item.rank === 1 || item.rank === 2) && !terms.length) {
        return false;
      }
      if (!terms.length) return true;
      return terms.every((term) => shelfHaystack(item).includes(term));
    });
  }, [source, category, query, list]);

  useEffect(() => {
    const id = params.get("item");
    if (!id) return;
    const node = document.getElementById(`shelf-${id}`);
    node?.scrollIntoView({ block: "center" });
  }, [params]);

  const setList = (next: ShelfList) => {
    const nextParams = new URLSearchParams(params);
    if (next === "favorites") nextParams.delete("list");
    else nextParams.set("list", next);
    setParams(nextParams, { replace: true });
  };

  const setCategory = (next: ShelfCategory | "all") => {
    const nextParams = new URLSearchParams(params);
    if (next === "all") nextParams.delete("cat");
    else nextParams.set("cat", next);
    setParams(nextParams, { replace: true });
  };

  return (
    <>
      <SiteHeader />
      <main className="home shelf-page" id="content">
        <section className="shelf-hero">
          <p className="cover-label mono">The personal shelf</p>
          <h1>Books, movies, TV, and anime I keep coming back to.</h1>
          <p className="hero-lede">
            Thirty-six confirmed favorites, plus twenty-eight titles still waiting. Dragon Ball Z is first. Cowboy
            Bebop is second.
          </p>
        </section>

        {list === "favorites" && (
          <section className="top-two" aria-labelledby="top-two-heading">
            <p className="top-two-kicker mono" id="top-two-heading">
              All-time top two · Anime spotlight
            </p>
            <div className="top-two-grid">
              {spotlight.map((item) => (
                <article className="top-two-col" key={item.id} id={`shelf-${item.id}`}>
                  <CoverArt id={item.id} title={item.title} className="top-two-cover" />
                  <div>
                    <p className="top-two-num mono">No. 0{item.rank} all-time</p>
                    <h2>{item.title}</h2>
                    <p className="meta mono">
                      {item.creator} · {item.year}
                    </p>
                    {item.note && <p className="quote">“{item.note}”</p>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <div className="shelf-toolbar">
          <div className="shelf-toggle" role="tablist" aria-label="Shelf lists">
            <button
              type="button"
              role="tab"
              aria-selected={list === "favorites"}
              className={list === "favorites" ? "is-on" : ""}
              onClick={() => setList("favorites")}
            >
              Favorites
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={list === "up-next"}
              className={list === "up-next" ? "is-on" : ""}
              onClick={() => setList("up-next")}
            >
              Up Next
            </button>
          </div>

          <div className="tabs" role="tablist" aria-label="Categories">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={category === filter.id}
                className={`tab${category === filter.id ? " active" : ""}`}
                onClick={() => setCategory(filter.id)}
              >
                {filter.label} ({counts[filter.id]})
              </button>
            ))}
          </div>

          <label className="shelf-filter">
            <span className="sr-only">Filter titles</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter titles, creators, notes…"
              autoComplete="off"
            />
          </label>
        </div>

        <div className="print-grid">
          {visible.map((item) => (
            <ShelfCard key={item.id} item={item} />
          ))}
        </div>
        {!visible.length && <p className="shelf-empty">No titles match that filter.</p>}
      </main>
      <SiteFooter />
    </>
  );
}

function ShelfCard({ item }: { item: ShelfItem }) {
  return (
    <article className="print-col" id={`shelf-${item.id}`}>
      <CoverArt id={item.id} title={item.title} className="print-cover" />
      <div>
        <p className="p-cat mono">
          {CATEGORY_LABEL[item.category]}
          {item.rank ? ` · #${item.rank} all-time` : ""}
        </p>
        <h2 className="p-title">{item.title}</h2>
        <p className="p-meta mono">
          {item.creator} · {item.year}
        </p>
      </div>
      <p className="p-sum">{item.summary}</p>
      {item.note && <p className="p-quote">“{item.note}”</p>}
      {item.related?.map((link) => (
        <Link key={link.href} className="p-link mono" to={link.href}>
          ↗ {link.label}
        </Link>
      ))}
    </article>
  );
}
