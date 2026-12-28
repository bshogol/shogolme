import { toggleTheme } from "../lib/theme";

export function ThemeToggle({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      className={`theme-toggle mono ${className}`.trim()}
      onClick={toggleTheme}
      aria-label="Toggle color theme"
    >
      <span className="theme-when-light">Dark</span>
      <span className="theme-when-dark">Light</span>
    </button>
  );
}
