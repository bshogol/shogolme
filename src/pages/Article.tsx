import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ArticleBody } from "../components/ArticleBody";
import { AuthorBox } from "../components/AuthorBox";
import { BackToTop } from "../components/BackToTop";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import {
  articlePath,
  articlesByKey,
  formatDate,
  getArticle,
  loadArticle,
  neighbours,
  nextSeries,
  pad2,
  partsOf,
  relatedInOtherSeries,
  seriesBySlug,
  seriesPath,
} from "../lib/content";
import type { Article as ArticleData, ArticleMeta, Heading } from "../lib/content";
import { articleOgPath, usePageMeta } from "../lib/meta";
import { rememberArticle } from "../lib/reading";
import { useActiveHeading } from "../lib/useActiveHeading";
import { NotFound } from "./NotFound";

export function Article() {
  const params = useParams();
  const key = `${params.series}/${params.file}`;
  const meta = articlesByKey.get(key);
  const [body, setBody] = useState<ArticleData | undefined>(() => getArticle(key));

  useEffect(() => {
    const cached = getArticle(key);
    setBody(cached);
    if (cached) return;
    let live = true;
    loadArticle(key).then((article) => {
      if (live) setBody(article);
    });
    return () => {
      live = false;
    };
  }, [key]);

  if (!meta) return <NotFound />;
  return <ArticleView meta={meta} body={body} />;
}

function ArticleView({ meta, body }: { meta: ArticleMeta; body?: ArticleData }) {
  const series = seriesBySlug(meta.series);
  const parts = partsOf(meta.series);
  const { prev, next } = neighbours(meta);
  const following = nextSeries(meta.series);
  const followingFirst = following ? partsOf(following.slug)[0] : undefined;
  const active = useActiveHeading(meta.headings, Boolean(body));
  const related = relatedInOtherSeries(meta);
  const [contentsOpen, setContentsOpen] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const { hash } = useLocation();
  const navigate = useNavigate();

  usePageMeta({
    title: `${meta.title} — ${series?.title ?? "Shogol"}`,
    headline: meta.title,
    description: meta.dek,
    path: articlePath(meta),
    type: "article",
    published: meta.date,
    image: articleOgPath(meta.series, meta.file),
    imageAlt: `${meta.title} — ${series?.title ?? "Shogol"}`,
  });

  useEffect(() => {
    rememberArticle(meta);
  }, [meta]);

  useEffect(() => {
    if (!body || !hash) return;
    const id = decodeHash(hash);
    if (!id) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, [body, hash]);

  useEffect(() => {
    const bar = progressRef.current;
    if (!bar) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const column = document.querySelector<HTMLElement>(".wiki-col");
      if (!column) return;
      const start = column.getBoundingClientRect().top + window.scrollY;
      const total = column.offsetHeight - window.innerHeight * 0.45;
      const seen = window.scrollY + window.innerHeight * 0.12 - start;
      const progress = total > 0 ? Math.min(1, Math.max(0, seen / total)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [body]);

  useEffect(() => {
    if (!next) return;
    const node = document.querySelector(".art-pn");
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        void loadArticle(next.key);
        observer.disconnect();
      },
      { rootMargin: "280px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [next]);

  return (
    <div className="wiki">
      <div className="read-progress" ref={progressRef} aria-hidden="true" />
      <SiteHeader />

      <div className="wiki-frame">
        <main className="wiki-main" id="content">
          <div className="wiki-col">
            <nav className="art-crumbs" aria-label="Breadcrumb">
              <Link to={seriesPath(meta.series)}>{series?.title}</Link>
              <span aria-hidden="true">·</span>
              <span>
                Part {meta.part} of {parts.length}
              </span>
            </nav>

            <details
              className="contents-bar"
              open={contentsOpen}
              onToggle={(event) => setContentsOpen((event.target as HTMLDetailsElement).open)}
            >
              <summary className="mono">
                Contents · Part {meta.part} of {parts.length}
              </summary>
              <div className="contents-bar-body">
                <label className="series-switch">
                  <span className="mono">All parts in this series</span>
                  <select
                    value={articlePath(meta)}
                    onChange={(event) => navigate(event.target.value)}
                  >
                    {parts.map((part) => (
                      <option key={part.key} value={articlePath(part)}>
                        {pad2(part.part)} · {part.title}
                      </option>
                    ))}
                  </select>
                </label>
                <nav aria-label="On this page">
                  {meta.headings.map((heading: Heading) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      className={`outline-row lvl-${heading.level}${heading.id === active ? " is-active" : ""}`}
                    >
                      {heading.text}
                    </a>
                  ))}
                </nav>
              </div>
            </details>

            <header className="art-head">
              <h1>{meta.title}</h1>
              <p className="art-lede">{meta.dek}</p>
              <div className="art-meta mono">
                <span>{formatDate(meta.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{meta.readMinutes} min read</span>
                <span aria-hidden="true">·</span>
                <span>{meta.category}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Part {pad2(meta.part)} of {pad2(parts.length)}
                </span>
              </div>
            </header>

            {body ? <ArticleBody html={body.html} /> : <ArticleSkeleton />}

            <nav className="art-pn" aria-label="Series navigation">
              {prev ? (
                <Link to={articlePath(prev)} className="pn-card">
                  <span className="mono pn-k">← Part {pad2(prev.part)}</span>
                  <span className="pn-title">{prev.title}</span>
                </Link>
              ) : (
                <span className="pn-card pn-card--empty" aria-hidden="true" />
              )}
              {next ? (
                <Link to={articlePath(next)} className="pn-card pn-card--next">
                  <span className="mono pn-k">Part {pad2(next.part)} →</span>
                  <span className="pn-title">{next.title}</span>
                </Link>
              ) : following && followingFirst ? (
                <Link to={articlePath(followingFirst)} className="pn-card pn-card--next">
                  <span className="mono pn-k">Next series →</span>
                  <span className="pn-title">{following.title}</span>
                </Link>
              ) : (
                <Link to={seriesPath(meta.series)} className="pn-card pn-card--next">
                  <span className="mono pn-k">Series</span>
                  <span className="pn-title">Back to {series?.title}</span>
                </Link>
              )}
            </nav>

            {related.length > 0 && (
              <section className="art-related" aria-labelledby="related-heading">
                <p className="mono art-related-head" id="related-heading">
                  Related in other series
                </p>
                <div className="art-related-grid">
                  {related.map((item) => (
                    <Link key={item.key} to={articlePath(item)} className="pn-card">
                      <span className="mono pn-k">{item.seriesTitle}</span>
                      <span className="pn-title">{item.title}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <AuthorBox title={meta.title} path={articlePath(meta)} />
          </div>

          <SiteFooter />
        </main>

        <aside className="wiki-outline" aria-label="On this page">
          <div className="outline-in">
            <label className="series-switch series-switch--rail">
              <span className="mono outline-head">All parts in this series</span>
              <select
                value={articlePath(meta)}
                onChange={(event) => navigate(event.target.value)}
              >
                {parts.map((part) => (
                  <option key={part.key} value={articlePath(part)}>
                    {pad2(part.part)} · {part.title}
                  </option>
                ))}
              </select>
            </label>
            <p className="mono outline-head">On this page</p>
            <nav>
              {meta.headings.map((heading: Heading) => (
                <a
                  key={heading.id}
                  href={`#${heading.id}`}
                  className={`outline-row lvl-${heading.level}${heading.id === active ? " is-active" : ""}`}
                >
                  {heading.text}
                </a>
              ))}
            </nav>
          </div>
        </aside>
      </div>
      <BackToTop />
    </div>
  );
}

function ArticleSkeleton() {
  return (
    <div className="prose" aria-busy="true">
      {[92, 78, 86, 40].map((width, index) => (
        <div key={index} className="skeleton" style={{ width: `${width}%` }} />
      ))}
    </div>
  );
}

function decodeHash(hash: string): string {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
