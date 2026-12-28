import { GITHUB_HANDLE, GITHUB_URL, RSS_PATH, X_HANDLE, X_URL } from "../lib/links";
import { SITE } from "../lib/meta";

export function AuthorBox({ title, path }: { title: string; path: string }) {
  const share = `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(`${SITE}${path}`)}`;

  return (
    <aside className="author-box" aria-label="About the author">
      <p className="mono author-kicker">Written by</p>
      <p className="author-name">Boris Shogol</p>
      <p className="author-copy">
        Long-form series at shogol.me on AI systems, Go, philosophy, and the projects he ships. Follow along, or send
        this essay to someone who would argue with it.
      </p>
      <div className="author-actions">
        <a className="btn-ink mono" href={share} rel="noreferrer">
          Share on X
        </a>
        <a className="btn-accent mono" href={X_URL} rel="noreferrer">
          {X_HANDLE}
        </a>
        <a className="author-link mono" href={GITHUB_URL} rel="noreferrer">
          GitHub {GITHUB_HANDLE}
        </a>
        <a className="author-link mono" href={RSS_PATH}>
          RSS
        </a>
      </div>
    </aside>
  );
}
