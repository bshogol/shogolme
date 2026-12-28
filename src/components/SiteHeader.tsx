import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { pad2, series, totals } from "../lib/content";
import { GITHUB_URL, RSS_PATH, X_URL } from "../lib/links";
import { SearchPalette } from "./SearchPalette";
import { ThemeToggle } from "./ThemeToggle";

/** Full double-ruled masthead at rest; a slim sticky bar after it scrolls away. */
export function SiteHeader() {
  const [stuck, setStuck] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const mastRef = useRef<HTMLElement>(null);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const node = mastRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      const onScroll = () => setStuck(window.scrollY > 120);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => window.removeEventListener("scroll", onScroll);
    }
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), {
      threshold: 0,
      rootMargin: "-8px 0px 0px 0px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="masthead" ref={mastRef}>
        <div className="mast-wrap">
          <div className="edition-bar mono">
            <span>The personal journal · {totals.articles} essays</span>
            <span>{series.map((item) => item.tag).join(" · ")} · Shelf</span>
          </div>
          <div className="mast-title-row">
            <Link className="mast-title" to="/" aria-label="Shogol home">
              SHOGOL
            </Link>
            <p className="mast-sub mono">The Personal Journal &amp; Curated Shelf of Boris Shogol</p>
          </div>
          <nav className="mast-nav mono" aria-label="Primary">
            <NavLink to="/series">Series</NavLink>
            <NavLink to="/shelf">Shelf</NavLink>
            <NavLink to="/about">About</NavLink>
            <button type="button" className="mast-search" onClick={() => setSearchOpen(true)}>
              Search
            </button>
            <ThemeToggle className="mast-theme" />
            <button
              type="button"
              className="mast-menu"
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="site-drawer"
              onClick={() => setMenuOpen(true)}
            >
              Menu
            </button>
          </nav>
        </div>
      </header>

      <div className={`sticky-bar${stuck || menuOpen ? " is-on" : ""}`} aria-hidden={stuck || menuOpen ? undefined : true}>
        <div className="sticky-bar-in">
          <Link className="sticky-brand" to="/">
            SHOGOL
          </Link>
          <nav className="sticky-nav mono" aria-label="Sticky">
            <NavLink to="/series">Series</NavLink>
            <NavLink to="/shelf">Shelf</NavLink>
            <NavLink to="/about">About</NavLink>
          </nav>
          <div className="sticky-actions">
            <ThemeToggle className="sticky-theme" />
            <button
              type="button"
              className="search-trigger"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <SearchIcon />
              <span className="search-trigger-label">Search</span>
              <kbd className="mono">⌘K</kbd>
            </button>
            <button
              type="button"
              className="icon-btn bar-burger"
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="site-drawer"
              onClick={() => setMenuOpen(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M4 8h16M4 16h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <div className="drawer-scrim" onClick={() => setMenuOpen(false)} role="presentation">
          <div
            id="site-drawer"
            className="site-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="site-drawer-head">
              <p className="mast-title mast-title--sm">SHOGOL</p>
              <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <nav className="site-drawer-nav" aria-label="Pages">
              <Link to="/">Cover</Link>
              <Link to="/series">Series</Link>
              <Link to="/shelf">Shelf</Link>
              <Link to="/about">About</Link>
            </nav>
            <p className="mono site-drawer-kicker">The {totals.series} series</p>
            <nav className="site-drawer-series" aria-label="Series">
              {series.map((item) => (
                <Link key={item.slug} to={`/series/${item.slug}`}>
                  <span className="mono">{pad2(item.order)}</span>
                  {item.title}
                </Link>
              ))}
            </nav>
            <ThemeToggle className="drawer-theme" />
            <div className="site-drawer-follow mono">
              <a href={X_URL} rel="noreferrer">
                X
              </a>
              <a href={GITHUB_URL} rel="noreferrer">
                GitHub
              </a>
              <a href={RSS_PATH}>RSS</a>
            </div>
          </div>
        </div>
      )}

      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.6-3.6" />
    </svg>
  );
}
