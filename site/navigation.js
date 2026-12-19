/* Keep meaningful destinations in browser history; paragraph scrolling replaces the current entry. */
(() => {
  let enabled = false, pushedThisTurn = false, restoring = false;
  const initial = new URLSearchParams(location.hash.slice(1));
  if (initial.has("r") && initial.has("j") && !history.state?.atlasNavigation) {
    // A copied deep link has no local caller. Only follow an actual atlas history entry.
    const nav = window.navigation;
    const prior = nav?.currentEntry && nav.entries().find(entry => entry.index === nav.currentEntry.index - 1);
    const source = prior?.url || (!nav && history.length > 1 ? document.referrer : "");
    if (source && new URL(source).origin === location.origin &&
        new URL(source).pathname === new URL("atlas.html", location.href).pathname) {
      history.replaceState({ ...history.state, readerReturn: { source, steps: 1, room: true, stars: initial.get('j')==='stars' } }, "");
    }
  }
  const route = (url) => {
    const p = new URLSearchParams(new URL(url, location.href).hash.slice(1));
    if (p.has("r")) return "reader:" + p.get("r") + ":" + (p.get("rp") || "");
    if (["home","library"].includes(p.get("view"))) return "home";
    if (p.has("s")) return "story:" + p.get("s");
    return "atlas:" + (p.get("t") || "place") + ":" + (p.get("l") || "") + ":" + (p.get("f") || "");
  };
  function write(url, { replace = false } = {}) {
    // A pending scroll or chapter render must not overwrite the entry just traversed.
    if (restoring) return;
    const next = new URL(url, location.href);
    if (next.origin !== location.origin || next.pathname !== location.pathname) return;
    const old = location.href;
    const destination = route(next.href), current = route(old);
    const push = enabled && !replace && !pushedThisTurn && destination !== current;
    if (push) {
      pushedThisTurn = true;
      queueMicrotask(() => { pushedThisTurn = false; });
    }
    const previous = push ? old : history.state?.atlasPrevious;
    // Browser Back still steps by chapter. The reader's exit skips only chapters
    // opened since the caller, even after a reload or a browser Back operation.
    let readerReturn = history.state?.readerReturn;
    // During bootstrap the underlying map writes its route before the reader restores.
    if (enabled && !destination.startsWith("reader:")) readerReturn = null;
    else if (push) {
      if (!current.startsWith("reader:")) readerReturn = { source: old, steps: 1, library: !!history.state?.libraryReturn?.book };
      else if (readerReturn) readerReturn = { ...readerReturn, steps: readerReturn.steps + 1 };
    }
    let storyLibrarySteps = history.state?.storyLibrarySteps || 0;
    if (enabled && !destination.startsWith("story:")) storyLibrarySteps = 0;
    else if (push && history.state?.libraryReturn?.story) storyLibrarySteps = 1;
    else if (push && storyLibrarySteps) storyLibrarySteps++;
    history[push ? "pushState" : "replaceState"]({
      ...history.state, atlasNavigation: true, atlasPrevious: previous,
      readerReturn, storyLibrarySteps, libraryReturn: push ? null : history.state?.libraryReturn,
    }, "", next.href);
  }
  function returnTo(url) {
    const previous = history.state?.atlasPrevious;
    const origin = history.state?.readerReturn;
    if (enabled && origin && origin.steps < history.length && route(origin.source) === route(url)) {
      history.go(-origin.steps);
    } else if (enabled && previous && route(previous) === route(url)) history.back();
    else write(url, { replace: true });
  }
  function storyBackLabel() {
    return history.state?.libraryReturn?.story || history.state?.storyLibrarySteps ? "返回故事目录" : "纸本地图";
  }
  window.AtlasNavigation = { write, returnTo, route, storyBackLabel, initialHash: location.hash };
  document.addEventListener(document.currentScript?.dataset.paper ? "paper-ready" : "DOMContentLoaded", async () => {
    await window.AtlasReader?.ready;
    history.replaceState({ ...history.state, atlasNavigation: true }, "");
    enabled = true;
  });
  // Reuse the thoroughly established deep-link restoration path, including async chapter loading.
  // State changes through push/replaceState do not fire these events.
  const restore = () => {
    if (restoring) return;
    if (window.Frontispiece?.isCover() && !document.getElementById('welcome')?.hidden) return;
    restoring = true;
    location.reload();
  };
  addEventListener("popstate", restore);
  addEventListener("hashchange", restore);
})();
