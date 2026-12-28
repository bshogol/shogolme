import { useEffect, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

export const THEME_KEY = "shogol-theme";

/** Mirrors the pre-paint script in index.html — keep the two in step. */
export function paint(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#121110" : "#f7f3eb");
}

export function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function currentTheme(): Theme {
  const painted = document.documentElement.getAttribute("data-theme");
  if (painted === "light" || painted === "dark") return painted;
  return storedTheme() ?? systemTheme();
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode can block storage; the painted theme still applies.
  }
  paint(theme);
  window.dispatchEvent(new Event("shogol-theme"));
}

export function toggleTheme() {
  setTheme(currentTheme() === "dark" ? "light" : "dark");
}

function subscribe(onStoreChange: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const onMedia = () => {
    if (!storedTheme()) paint(systemTheme());
    onStoreChange();
  };
  media.addEventListener("change", onMedia);
  window.addEventListener("shogol-theme", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    media.removeEventListener("change", onMedia);
    window.removeEventListener("shogol-theme", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

/** Follows a stored choice when present, otherwise the OS. The inline script
 *  has already painted the right theme before first paint. */
export function SystemTheme() {
  useEffect(() => subscribe(() => undefined), []);
  return null;
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => "light");
}
