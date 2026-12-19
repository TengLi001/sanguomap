/* 情节与原文的DOM适配：锚点不增加正文字符，滚动定位只读取已缓存的少量标记。 */
window.createReaderStory = function ({
  shell,
  textRoot,
  scrollRoot,
  onRead,
  onMap,
}) {
  const index =
    window.AtlasStoryIndex ||
    AtlasStoryEngine.createIndex(SANGUO_STORY_SCENES, SANGUO_DATA.locations);
  const locs = new Map(SANGUO_DATA.locations.map((l) => [l.id, l]));
  let compiled = null,
    current = null,
    markers = [],
    boundaries = [],
    nav = null,
    tail = null;
  function clear() {
    compiled = current = null;
    markers = [];
    boundaries = [];
    nav?.remove();
    tail?.remove();
    nav = null;
    tail = null;
  }
  function makeButton(text, id) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.dataset.storyUnit = id;
    return button;
  }
  function mount(chapter) {
    clear();
    try {
      compiled = index.compile(chapter);
    } catch {
      shell.dataset.storyUnavailable = "true";
      return;
    }
    delete shell.dataset.storyUnavailable;
    const visible = compiled.units.filter((u) =>
      textRoot.querySelector(`#${u.start.paragraph}`),
    );
    if (!visible.length) return;
    // Insert from the end of a paragraph, so earlier offsets stay exact after text splitting.
    const points = visible.map((unit) => ({ unit, point: unit.start }));
    for (const unit of compiled.units) {
      if (
        !compiled.units.some(
          (next) => next.start.absolute === unit.end.absolute,
        ) &&
        textRoot.querySelector(`#${unit.end.paragraph}`)
      )
        points.push({ unit: null, point: unit.end });
    }
    for (const { unit, point } of points.sort(
      (a, b) => b.point.absolute - a.point.absolute,
    )) {
      const p = textRoot.querySelector(
        `#${point.paragraph} p[data-original-script]`,
      );
      if (!p) continue;
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      let remaining = point.offset,
        node;
      while ((node = walker.nextNode())) {
        if (remaining > node.data.length) {
          remaining -= node.data.length;
          continue;
        }
        const anchor = document.createElement("span");
        anchor.className = unit
          ? "reader-story-anchor"
          : "reader-story-boundary";
        anchor.style.display = "block";
        if (unit) {
          anchor.dataset.storyAnchor = unit.id;
          anchor.dataset.label = AtlasScript.text(
            unit.title +
              " · " +
              (unit.focus ? locs.get(unit.focus).name : "地点未明确"),
          );
        }
        anchor.setAttribute("aria-hidden", "true");
        const after = node.splitText(remaining);
        after.before(anchor);
        boundaries.push({ unit, point, element: anchor });
        if (unit) markers.push({ unit, element: anchor });
        break;
      }
    }
    markers.sort((a, b) => a.unit.start.absolute - b.unit.start.absolute);
    boundaries.sort((a, b) => a.point.absolute - b.point.absolute);
    nav = document.createElement("details");
    nav.className = "reader-story-nav";
    const summary = document.createElement("summary");
    summary.innerHTML =
      "<span>情节与地理</span><b data-story-current>读到哪里，看到哪里</b>";
    const list = document.createElement("div");
    list.className = "reader-story-list";
    for (const unit of visible) {
      const b = makeButton(unit.title, unit.id);
      const small = document.createElement("small");
      small.textContent = unit.focus ? locs.get(unit.focus).name : "地点未明确";
      b.append(small);
      list.append(b);
    }
    const mapButton = document.createElement("button");
    mapButton.type = "button";
    mapButton.className = "reader-story-show-map";
    mapButton.textContent = "看当前情节的地图 ⌖";
    mapButton.addEventListener("click", onMap);
    nav.append(summary, list, mapButton);
    textRoot.querySelector(".reader-page-heading").after(nav);
    nav.addEventListener("click", (e) => {
      const b = e.target.closest("[data-story-unit]");
      if (b) {
        nav.open = false;
        onRead(b.dataset.storyUnit);
      }
    });
    AtlasScript.apply(nav);
    tail = document.createElement("div");
    tail.className = "reader-story-tail";
    tail.setAttribute("aria-hidden", "true");
    textRoot.append(tail);
    ensureTail();
  }
  function ensureTail() {
    const last = markers.at(-1)?.element;
    if (!tail || !last || !scrollRoot.getClientRects().length) return;
    const desired =
      scrollRoot.scrollTop +
      last.getBoundingClientRect().top -
      scrollRoot.getBoundingClientRect().top -
      20;
    const baseMax =
      scrollRoot.scrollHeight - scrollRoot.clientHeight - tail.offsetHeight;
    const height = Math.max(0, Math.ceil(desired - baseMax));
    if (Math.abs(height - tail.offsetHeight) > 1)
      tail.style.height = height + "px";
  }
  function set(unit) {
    if (current?.id === unit?.id) return false;
    current = unit || null;
    if (nav) {
      nav.querySelector("[data-story-current]").textContent = AtlasScript.text(
        current?.title || "本回情节一览",
      );
      nav
        .querySelectorAll("[data-story-unit]")
        .forEach((b) =>
          b.setAttribute(
            "aria-current",
            b.dataset.storyUnit === current?.id ? "step" : "false",
          ),
        );
    }
    return true;
  }
  function atParagraph(id) {
    set(compiled?.locate(id, 0));
  }
  function fromScroll(id) {
    if (!compiled || !markers.length || !scrollRoot.getClientRects().length)
      return false;
    if (
      !compiled.locate(id, 0) &&
      !compiled.units.some((u) => u.start.paragraph === id)
    )
      return set(null);
    const top = scrollRoot.getBoundingClientRect().top + 24;
    let found = compiled.locate(id, 0);
    for (const marker of boundaries) {
      // The leading line can still sit below the guide rail on mobile.
      // A marker in the previous paragraph cannot override this paragraph.
      if (marker.point.paragraph < id) continue;
      if (marker.point.paragraph > id) break;
      if (marker.element.getBoundingClientRect().top <= top)
        found = marker.unit;
      else break;
    }
    return set(found);
  }
  function select(id) {
    const unit = compiled?.get(id);
    if (!unit || !markers.some((m) => m.unit.id === id)) return null;
    set(unit);
    return unit;
  }
  function target(id) {
    return markers.find((m) => m.unit.id === id)?.element || null;
  }
  const observer = new ResizeObserver(ensureTail);
  observer.observe(scrollRoot);
  observer.observe(textRoot);
  return {
    ensureTail,
    refreshLabels() {
      for (const { unit, element } of markers)
        element.dataset.label = AtlasScript.text(
          unit.title +
            " · " +
            (unit.focus ? locs.get(unit.focus).name : "地点未明确"),
        );
    },
    mount,
    clear,
    atParagraph,
    fromScroll,
    select,
    target,
    current: () => current,
    units: () => compiled?.units || [],
    get: (id) => compiled?.get(id) || null,
    related: (id) => compiled?.related(id) || [],
    index,
  };
};

try {
  if (window.AtlasStoryEngine && window.SANGUO_STORY_SCENES)
    window.AtlasStoryIndex = AtlasStoryEngine.createIndex(
      SANGUO_STORY_SCENES,
      SANGUO_DATA.locations,
    );
} catch {
  /* Optional editorial data must not block the novel. */
}
document.dispatchEvent(new Event("atlas-story-ready"));
