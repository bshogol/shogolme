import { Link } from "react-router";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { series, seriesPath, totals } from "../lib/content";
import { GITHUB_HANDLE, GITHUB_URL, RSS_PATH, SHOJEY_URL, SITE_REPO_URL, SUPZ_URL, X_HANDLE, X_URL } from "../lib/links";
import { usePageMeta } from "../lib/meta";

export function About() {
  usePageMeta({
    title: "About — Shogol",
    description:
      "Boris Shogol writes long-form series at shogol.me on AI systems, Go, philosophy, and the projects he ships.",
    path: "/about",
  });

  return (
    <>
      <SiteHeader />
      <main className="home about-page" id="content">
        <section className="about-hero">
          <p className="cover-label mono">About</p>
          <h1>Boris Shogol</h1>
          <p className="hero-lede">
            I write long-form series at shogol.me on AI systems, Go, philosophy, and the projects I ship.
          </p>
        </section>

        <section className="about-block">
          <h2>The writing</h2>
          <p>
            I write at shogol.me to work through ideas from first principles rather than skimming summaries. The
            writing lives in {totals.series} sequential series:{" "}
            {series.map((item, index) => (
              <span key={item.slug}>
                {index > 0 && index === series.length - 1 ? ", and " : index > 0 ? ", " : ""}
                <Link to={seriesPath(item.slug)}>{item.title}</Link>
              </span>
            ))}
            . Each series stands alone; each part stands alone inside it.
          </p>
        </section>

        <section className="about-block">
          <h2>Selected projects</h2>
          <ul className="about-projects">
            <li>
              <a href={SHOJEY_URL} rel="noreferrer">
                shojey
              </a>
              <span>
                A tiny music player plugin for the Omarchy shell: SomaFM, Radio Paradise, Radio Browser, Audius, and
                ccMixter through mpv. The series starts at{" "}
                <Link to="/series/shojey">Shojey</Link>.
              </span>
            </li>
            <li>
              <a href={SUPZ_URL} rel="noreferrer">
                supz.games
              </a>
              <span>
                One character, every world — a browser platform of retro games sharing one fighter. The live beta is
                at beta.supz.games; the series starts at <Link to="/series/supz-games">Supz.games</Link>.
              </span>
            </li>
            <li>
              <a href={SITE_REPO_URL} rel="noreferrer">
                shogol.me
              </a>
              <span>This site: a statically prerendered reading room for the series, with custom diagrams.</span>
            </li>
          </ul>
        </section>

        <section className="about-block about-shelf">
          <h2>Outside the series</h2>
          <p>
            When I am not writing, I keep a short shelf of books, movies, TV series, and anime I return to — from
            Dragon Ball Z and Cowboy Bebop to The Book of Five Rings and The Matrix.
          </p>
          <Link className="btn-accent mono" to="/shelf">
            Open the shelf →
          </Link>
        </section>

        <section className="about-block">
          <h2>Follow</h2>
          <ul className="about-follow">
            <li>
              <a href={X_URL} rel="noreferrer">
                X {X_HANDLE}
              </a>
            </li>
            <li>
              <a href={GITHUB_URL} rel="noreferrer">
                GitHub {GITHUB_HANDLE}
              </a>
            </li>
            <li>
              <a href={RSS_PATH}>RSS /rss.xml</a>
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
