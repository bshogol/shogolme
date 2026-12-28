import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { SearchIcon } from "../components/SiteHeader";
import { SeriesDirectory } from "../components/SeriesDirectory";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { onComboKeyDown } from "../lib/combo";
import { articlePath, articles, articlesByKey, pad2, partsOf, series, totals } from "../lib/content";
import { DEFAULT_TITLE, SITE_DESCRIPTION, usePageMeta } from "../lib/meta";
import { readHistory } from "../lib/reading";
import { search } from "../lib/search";

const START_HERE = [
  { key: "tokens-to-agents/01-the-big-picture", kicker: "AI" },
  { key: "advanced-go-patterns/01-functional-options", kicker: "Go" },
  { key: "ancient-answers/17-the-chinese-room", kicker: "Philosophy" },
  { key: "shojey/01-a-player-in-the-bar", kicker: "Music" },
  { key: "supz-games/01-one-character-every-world", kicker: "Games" },
] as const;

export function Home() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const hits = useMemo(() => search(query, 10), [query]);
  const newest = articles[0];
  const [history, setHistory] = useState<ReturnType<typeof readHistory>>(null);
  const searching = query.trim().length > 0;
  const listId = "home-search-list";
  const activeId = searching && hits[active] ? `home-search-opt-${active}` : undefined;

  usePageMeta({
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    path: "/",
  });

  useEffect(() => {
    setHistory(readHistory());
  }, []);

  const continueArticle = history ? articlesByKey.get(history.key) : undefined;
  const reading = continueArticle ?? newest;
  const readingLabel = continueArticle ? "Continue reading" : "Latest";

  return (
    <div className="home-shell">
      <SiteHeader />
      <main className="home" id="content">
        <section className="cover" aria-labelledby="cover-title">
          <div className="cover-ambient" aria-hidden="true" />
          <article className="cover-feature">
            <p className="cover-label mono">BORIS SHOGOL · PERSONAL SITE</p>
            <h1 id="cover-title">Writing, side projects, and the things I keep coming back to.</h1>
            <p className="cover-deck">
              Welcome to my corner of the internet. I write long-form series on AI systems, Go, philosophy, and the
              projects I ship — including shojey and supz.games — and keep a curated shelf of favorite books, movies,
              TV, and anime.
            </p>
            <p className="byline mono">
              {totals.articles} long-form articles across {totals.series} series
            </p>
            <div className="cover-actions">
              <Link className="btn-ink mono" to="/about">
                ABOUT &amp; PROJECTS →
              </Link>
              <Link className="btn-accent mono" to="/shelf">
                OPEN THE SHELF
              </Link>
            </div>
          </article>

          <aside className="cover-rail" aria-label={`${totals.series} series`}>
            <p className="rail-head mono">The {totals.series} series</p>
            {series.map((item) => {
              const parts = partsOf(item.slug);
              const first = parts[0];
              return (
                <div className="rail-item" key={item.slug}>
                  <p className="rail-item-meta mono">
                    <span>
                      {pad2(item.order)} · {item.tag}
                    </span>
                    <span>
                      {parts.length} {parts.length === 1 ? "part" : "parts"}
                    </span>
                  </p>
                  <h2>
                    <Link to={`/series/${item.slug}`}>{item.title}</Link>
                  </h2>
                  <p>{item.blurb}</p>
                  {first && (
                    <Link className="mono rail-start" to={articlePath(first)}>
                      Start part 1 →
                    </Link>
                  )}
                </div>
              );
            })}
          </aside>
        </section>

        {reading && (
          <Link to={articlePath(reading)} className="continue-link">
            <span className="mono continue-kicker">{readingLabel}</span>
            <span className="continue-body">
              <span className="continue-title">{reading.title}</span>
              <span className="mono continue-meta">
                {reading.seriesTitle} · Part {pad2(reading.part)} · {reading.readMinutes} min
              </span>
            </span>
          </Link>
        )}

        <section className="start-here" aria-labelledby="start-here-heading">
          <div className="sec-banner">
            <h2 id="start-here-heading">Start here</h2>
            <span className="mono sec-banner-meta">
              {START_HERE.length} essays, one from each series
            </span>
          </div>
          <div className="start-grid">
            {START_HERE.map((item) => {
              const article = articlesByKey.get(item.key);
              if (!article) return null;
              return (
                <Link key={item.key} to={articlePath(article)} className="start-card">
                  <span className="mono start-kicker">{item.kicker}</span>
                  <span className="start-title">{article.title}</span>
                  <span className="start-dek">{article.dek}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="reading" aria-label="Search and series">
          <div className="hero-search">
            <SearchIcon />
            <input
              role="combobox"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={(event) =>
                onComboKeyDown(
                  event,
                  active,
                  hits.length,
                  setActive,
                  (index) => {
                    const hit = hits[index];
                    if (hit) {
                      const node = document.getElementById(`home-search-opt-${index}`);
                      if (node instanceof HTMLAnchorElement) node.click();
                    }
                  },
                  () => {
                    if (query) setQuery("");
                    else (event.target as HTMLInputElement).blur();
                  },
                )
              }
              placeholder={`Search ${totals.articles} articles…`}
              aria-label="Search articles"
              aria-autocomplete="list"
              aria-expanded={searching}
              aria-controls={searching ? listId : undefined}
              aria-activedescendant={activeId}
              autoComplete="off"
              spellCheck={false}
            />
            {query && (
              <button className="hero-search-clear" onClick={() => setQuery("")} aria-label="Clear search">
                ✕
              </button>
            )}
          </div>

          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {searching ? `${hits.length} ${hits.length === 1 ? "result" : "results"}` : ""}
          </p>

          {searching && (
            <div id={listId} className="hero-results" role="listbox" aria-label="Search results">
              {hits.length ? (
                hits.map((hit, index) => (
                  <Link
                    key={hit.article.key}
                    id={`home-search-opt-${index}`}
                    to={articlePath(hit.article)}
                    role="option"
                    aria-selected={index === active}
                    className={`hit${index === active ? " is-active" : ""}`}
                    onMouseEnter={() => setActive(index)}
                  >
                    <span className="mono hit-num">{pad2(hit.article.part)}</span>
                    <span className="hit-text">
                      <span className="hit-title">{hit.article.title}</span>
                      <span className="hit-sub">{hit.heading ? `§ ${hit.heading}` : hit.article.dek}</span>
                    </span>
                    <span className="mono hit-series">{hit.article.seriesTitle}</span>
                  </Link>
                ))
              ) : (
                <p className="hit-empty">No article matches “{query}”.</p>
              )}
            </div>
          )}

          <div className="section-bar">
            <h2 className="section-head mono">Series</h2>
            <Link className="mono section-link" to="/series">
              All series
            </Link>
          </div>
          <SeriesDirectory series={series} preview={6} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
