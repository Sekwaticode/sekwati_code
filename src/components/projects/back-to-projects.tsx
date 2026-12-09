"use client";

/** Pages that show the projects grid, so "back" can return to them through history. */
const GRID_PAGES = ["/", "/projects"];

/**
 * Back to the projects grid. When the visitor came straight from a page with
 * the grid, go back in history instead: the browser restores their scroll
 * position, so the card is in view for the hero to shrink back into.
 * Otherwise it's an ordinary link to the projects page.
 */
export function BackToProjects({ className }: { className?: string }) {
  return (
    <a
      href="/projects"
      aria-label="Back to all projects"
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        try {
          const from = document.referrer ? new URL(document.referrer) : null;
          if (from && from.origin === location.origin && GRID_PAGES.includes(from.pathname) && history.length > 1) {
            event.preventDefault();
            history.back();
          }
        } catch {
          // Unparseable referrer: follow the link.
        }
      }}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <path d="M19 12H5M11 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}
