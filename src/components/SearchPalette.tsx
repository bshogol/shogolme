import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { onComboKeyDown, trapTab } from "../lib/combo";
import { searchJumps } from "../lib/search";
import { SearchIcon } from "./SiteHeader";

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const navigate = useNavigate();

  const hits = useMemo(() => searchJumps(query, 12), [query]);
  const listId = "search-palette-list";
  const searching = query.trim().length > 0;
  const activeId = hits[active] ? `search-palette-opt-${active}` : undefined;

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const restore = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      restore?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const go = (index: number) => {
    const hit = hits[index];
    if (!hit) return;
    if (hit.external) {
      window.location.assign(hit.href);
    } else {
      navigate(hit.href);
    }
    onClose();
  };

  const resultLabel = `${hits.length} ${hits.length === 1 ? "result" : "results"}`;

  return (
    <div className="palette-scrim" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Quick jump"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          trapTab(event, dialogRef.current);
          onComboKeyDown(event, active, hits.length, setActive, go, onClose);
        }}
      >
        <div className="palette-field">
          <SearchIcon />
          <input
            ref={inputRef}
            role="combobox"
            value={query}
            placeholder="Search essays, series, shelf, pages…"
            aria-label="Search essays, series, shelf, and pages"
            aria-autocomplete="list"
            aria-expanded={true}
            aria-controls={listId}
            aria-activedescendant={activeId}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
          />
          <kbd className="mono">Esc</kbd>
        </div>

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {resultLabel}
        </p>

        <ul id={listId} className="palette-results" role="listbox" aria-label="Search results">
          {hits.map((hit, index) => (
            <li key={hit.id} role="presentation">
              <button
                type="button"
                id={`search-palette-opt-${index}`}
                role="option"
                aria-selected={index === active}
                tabIndex={-1}
                className={`palette-hit${index === active ? " is-active" : ""}`}
                onMouseEnter={() => setActive(index)}
                onClick={() => go(index)}
              >
                <span className="mono palette-hit-num">{String(index + 1).padStart(2, "0")}</span>
                <span className="palette-hit-text">
                  <span className="palette-hit-title">{hit.title}</span>
                  <span className="palette-hit-sub">{hit.sub}</span>
                </span>
                <span className="mono palette-hit-series">{hit.group}</span>
              </button>
            </li>
          ))}
          {!hits.length && (
            <li className="palette-empty">
              {searching ? `Nothing matches “${query}”.` : "Start typing to jump."}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
