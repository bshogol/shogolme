import { Link } from "react-router";
import { formatDate, series, totals } from "../lib/content";
import { GITHUB_HANDLE, GITHUB_URL, RSS_PATH, X_HANDLE, X_URL } from "../lib/links";

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <div className="foot-brand">
          <p className="foot-name">SHOGOL</p>
          <p className="foot-tag">Long-form series by Boris Shogol on AI, Go, philosophy, and the projects he ships.</p>
        </div>

        <nav className="foot-links" aria-label="Series">
          <p className="mono foot-head">Series</p>
          {series.map((s) => (
            <Link key={s.slug} to={`/series/${s.slug}`}>
              {s.title}
            </Link>
          ))}
        </nav>

        <nav className="foot-links" aria-label="Site">
          <p className="mono foot-head">Site</p>
          <Link to="/series">Full index</Link>
          <Link to="/shelf">Shelf</Link>
          <Link to="/about">About</Link>
        </nav>

        <nav className="foot-links" aria-label="Follow">
          <p className="mono foot-head">Follow</p>
          <a href={X_URL} rel="noreferrer">
            X {X_HANDLE}
          </a>
          <a href={GITHUB_URL} rel="noreferrer">
            GitHub {GITHUB_HANDLE}
          </a>
          <a href={RSS_PATH}>RSS</a>
        </nav>
      </div>

      <div className="foot-rule mono">
        <span>© {new Date().getFullYear()} Boris Shogol</span>
        <span>
          {totals.articles} articles · {totals.series} series
        </span>
        <span>Last updated {formatDate(totals.updated)}</span>
      </div>
    </footer>
  );
}
