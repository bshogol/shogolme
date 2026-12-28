import { Link } from "react-router";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { GITHUB_HANDLE, GITHUB_URL, RSS_PATH, SHOJEY_URL, SITE_REPO_URL, SUPZ_URL, X_HANDLE, X_URL } from "../lib/links";
import { usePageMeta } from "../lib/meta";

export function About() {
  usePageMeta({
    title: "About — Shogol",
    description:
      "Boris Shogol writes long-form series on AI systems, Go, and philosophy at shogol.me, and builds small tools and projects on the side.",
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
            I write long-form series on AI systems, Go, and philosophy at shogol.me, and I build small tools and
            projects on the side.
          </p>
        </section>

        <section className="about-block">
          <h2>The writing</h2>
          <p>
            I write at shogol.me to work through ideas from first principles rather than skimming summaries. Most of
            the writing lives in three sequential series:{" "}
            <Link to="/series/tokens-to-agents">From Tokens to Agents</Link> on how modern AI systems work under the
            hood, <Link to="/series/advanced-go-patterns">Advanced Go Patterns</Link> on production Go idioms, and{" "}
            <Link to="/series/ancient-answers">Ancient Answers</Link> on classical philosophy arguments that still
            refuse to stay settled.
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
                ccMixter through mpv.
              </span>
            </li>
            <li>
              <a href={SUPZ_URL} rel="noreferrer">
                supz.games
              </a>
              <span>Web games and interactive experiments.</span>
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
