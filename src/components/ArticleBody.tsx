import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

/** Arming the hidden state has to happen before paint, and the prerenderer has
 *  no paint to be before. */
const useArmEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Renders a generated article body and wires the three things the static
 *  markup can't do for itself: in-app links, diagram reveals, copy buttons. */
export function ArticleBody({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [lightbox, setLightbox] = useState<string | null>(null);

  // In-app navigation for the sibling links baked into the prose.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as HTMLElement).closest("a");
      const href = link?.getAttribute("href");
      if (!link || !href || !href.startsWith("/")) return;
      event.preventDefault();
      navigate(href);
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [navigate, html]);

  // Copy buttons. Delegated, so re-rendered bodies never leak listeners.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const onClick = async (event: MouseEvent) => {
      const headingLink = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-heading-link]");
      if (headingLink) {
        const id = headingLink.closest("h2, h3, h4")?.id;
        if (!id) return;
        const url = `${location.origin}${location.pathname}${location.search}#${id}`;
        try {
          await navigator.clipboard.writeText(url);
          markCopied(headingLink);
        } catch {
          // Clipboard gated (insecure context, denied permission) — say nothing.
        }
        return;
      }
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-copy]");
      const code = button?.parentElement?.parentElement?.querySelector("pre");
      if (!button || !code) return;
      try {
        await navigator.clipboard.writeText(code.innerText);
        markCopied(button);
      } catch {
        // Clipboard gated (insecure context, denied permission) — say nothing.
      }
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [html]);

  // Diagrams render visible; the hidden state is armed before paint and
  // released on intersection, so no-JS and pre-hydration paints see the page.
  useArmEffect(() => {
    const root = ref.current;
    if (!root) return;
    const diagrams = Array.from(root.querySelectorAll<HTMLElement>(".diagram"));
    if (!diagrams.length) return;

    if (typeof IntersectionObserver === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      diagrams.forEach((figure) => figure.classList.add("is-in"));
      return;
    }

    diagrams.forEach((figure) => figure.classList.add("is-armed"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
    );
    diagrams.forEach((figure) => observer.observe(figure));
    return () => observer.disconnect();
  }, [html]);

  useArmEffect(() => {
    const root = ref.current;
    if (!root) return;
    const diagrams = Array.from(root.querySelectorAll<HTMLElement>(".diagram"));
    const cleanups: Array<() => void> = [];

    for (const figure of diagrams) {
      figure.classList.add("is-scrollable");
      if (!figure.querySelector(".diagram-expand")) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "diagram-expand mono";
        button.textContent = "Enlarge diagram";
        figure.appendChild(button);
      }
      const open = () => {
        const svg = figure.querySelector("svg");
        if (svg) setLightbox(svg.outerHTML);
      };
      const onClick = (event: Event) => {
        const target = event.target as HTMLElement;
        if (target.closest(".diagram-expand") || window.matchMedia("(max-width: 720px)").matches) {
          event.preventDefault();
          open();
        }
      };
      figure.addEventListener("click", onClick);
      cleanups.push(() => figure.removeEventListener("click", onClick));
    }

    return () => cleanups.forEach((fn) => fn());
  }, [html]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox]);

  return (
    <>
      <div className="prose" ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
      {lightbox && (
        <div className="diagram-lightbox" role="dialog" aria-modal="true" aria-label="Diagram" onClick={() => setLightbox(null)}>
          <button type="button" className="diagram-lightbox-close mono" onClick={() => setLightbox(null)}>
            Close
          </button>
          <div className="diagram-lightbox-stage" onClick={(event) => event.stopPropagation()} dangerouslySetInnerHTML={{ __html: lightbox }} />
        </div>
      )}
    </>
  );
}

function markCopied(button: HTMLButtonElement) {
  button.classList.add("is-copied");
  window.setTimeout(() => button.classList.remove("is-copied"), 1400);
}
