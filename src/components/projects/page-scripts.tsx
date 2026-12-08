/**
 * Inline scripts for the projects pages. Render this before any project media.
 *
 * Video sync: every project video seeks to the same point on a shared clock
 * (wall time modulo its duration) as soon as its metadata loads. The card on
 * the grid and the hero on the case study then show the same frame, so the
 * morph between them doesn't jump. It runs inline, during HTML parsing,
 * because the videos often load their metadata before React hydrates.
 * Pages restored from the back/forward cache are re-synced on pageshow.
 *
 * Late names: a card marked data-vt-name only takes its view-transition-name
 * at pageswap, when the browser is leaving for that card's page. The "Next
 * project" card uses this: given its name up front, it would pair with the
 * same project's tile on the landing page and fly off to the bottom of the
 * case study whenever someone arrived from the grid.
 *
 * Speculation rules: Chrome prerenders a case study while the visitor hovers
 * its link, so the transition starts without waiting on the network.
 */
const videoSync = `(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sync = (v) => {
    if (!(v instanceof HTMLVideoElement) || !v.hasAttribute("data-sync-video")) return;
    if (reduce) { v.pause(); return; }
    if (isFinite(v.duration) && v.duration > 0) v.currentTime = (Date.now() / 1000) % v.duration;
  };
  document.addEventListener("loadedmetadata", (e) => sync(e.target), true);
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll("video[data-sync-video]").forEach(sync);
    document.querySelectorAll("[data-vt-name]").forEach((el) => (el.style.viewTransitionName = ""));
  });
  // Arrived through a view transition: let projects.css skip entrance
  // animations that would hide the element the card morphs into. A class on
  // <html> would trip React's hydration check, so it goes on a <style>.
  addEventListener("pagereveal", (e) => {
    if (!e.viewTransition || document.getElementById("vt-arrival")) return;
    const style = document.createElement("style");
    style.id = "vt-arrival";
    style.textContent = ".case-cover .cbh-photo{animation:none}";
    document.head.append(style);
  });
  addEventListener("pageswap", (e) => {
    if (!e.viewTransition || !e.activation || !e.activation.entry) return;
    const to = new URL(e.activation.entry.url).pathname;
    document.querySelectorAll("a[data-vt-name]").forEach((a) => {
      if (a.pathname === to) a.style.viewTransitionName = a.dataset.vtName;
    });
  });
})();`;

/**
 * Hold the page's first paint until the element with this id has been
 * parsed. Without it, Chrome can take the view transition's "after" snapshot
 * before the hero (or the grid) exists, and the card has nothing to morph
 * into: the visitor just sees the page fade. React hoists this into <head>.
 *
 * Chrome releases the hold as soon as the element's opening tag is parsed,
 * not its contents, so point it at a <RenderMarker> placed AFTER the content
 * that has to be there.
 */
export function RenderBlockUntil({ id }: { id: string }) {
  return <link rel="expect" href={`#${id}`} {...{ blocking: "render" }} />;
}

/** An empty element for RenderBlockUntil to wait for. */
export function RenderMarker({ id }: { id: string }) {
  return <span id={id} hidden />;
}

const speculationRules = JSON.stringify({
  prerender: [{ where: { href_matches: "/projects/*" }, eagerness: "moderate" }],
});

export function ProjectPageScripts() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: videoSync }} />
      <script
        type="speculationrules"
        dangerouslySetInnerHTML={{ __html: speculationRules }}
      />
    </>
  );
}
