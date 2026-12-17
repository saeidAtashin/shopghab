function navigationType(): PerformanceNavigationTiming["type"] | undefined {
  const nav = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  return nav?.type;
}

/** Fresh loads and reloads only. Back, forward, and bfcache keep their position. */
export function shouldSettleInitialScroll(): boolean {
  const type = navigationType();
  return type === "navigate" || type === "reload";
}

export function settleInitialScroll(): void {
  if (!shouldSettleInitialScroll()) return;

  const hash = window.location.hash;
  if (hash && hash !== "#main") {
    let id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // Keep the raw fragment when it is not valid encoding.
    }
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ block: "start" });
      return;
    }
  }

  if (hash === "#main") {
    history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
  }

  window.scrollTo(0, 0);

  // Manual mode only blocks the browser from restoring the old position
  // during this load. Turn it back on so Back keeps the place you left.
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "auto";
  }
}
