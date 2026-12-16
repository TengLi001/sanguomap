/* 五步导读复用主地图；剧情先出现，原文和完整地形按需载入。 */
(() => {
  const source = window.SANGUO_STORY_SCENES;
  if (!source || !window.AtlasStoryIndex || typeof map === "undefined") return;
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  // Each illustration is an optional generated interpretation of the scene.
  const illustrations = {
  "huanggai-prepares-oil-ships": "huanggai-prepares-oil-ships",
  "jingzhou-council": "jingzhou-council",
  "kongming-names-the-missing-wind": "kongming-names-the-missing-wind",
  "seven-stars-altar-on-nanping": "seven-stars-altar-on-nanping",
  "xinye-cannot-hold-long": "xinye-cannot-hold-long"
};
  const initial = new URLSearchParams(
    (typeof initialHash === "string" ? initialHash : location.hash).slice(1),
  );
  let selected = initial.get("su"),
    frame = null,
    focusedPlace = null,
    warmed = new Set();
  const pins = new Map();
  let shown = 0;
  const group = () =>
    source.groups.find(
      (g) =>
        g.guide?.steps?.length &&
        (Number.isInteger(g.guide.storyIndex)
          ? g.guide.storyIndex === storyIndex
          : g.passage === `chibi-${String(storyIndex + 1).padStart(2, "0")}`),
    );
  const active = () => storyIndex !== null && !!group();
  function model() {
    const g = group();
    if (!g) return null;
    const steps = g.guide.steps;
    let n = steps.findIndex(
      (s) => s.unit === selected || s.relatedUnits?.includes(selected),
    );
    if (n < 0) n = 0;
    const step = steps[n],
      unit = AtlasStoryIndex.get(step.unit);
    return { g, steps, n, step, unit };
  }
  function visibleRect() {
    const c = document.getElementById("map").getBoundingClientRect(),
      s = document.getElementById("sidebar").getBoundingClientRect();
    let right = c.right,
      bottom = c.bottom;
    if (s.left > c.left + 30) right = Math.min(right, s.left);
    else bottom = Math.min(bottom, s.top);
    const top = c.top + 52;
    return {
      left: c.left,
      top,
      right,
      bottom,
      width: Math.max(100, right - c.left),
      height: Math.max(100, bottom - top),
      map: c,
    };
  }
  function focus() {
    if (!active() || window.AtlasReader?.isOpen()) return;
    const m = model(),
      places = m.unit.places.map((p) => locById.get(p.id)),
      v = visibleRect();
    if (!places.length) return;
    const points = places.map((p) => map.project(locLL(p), 0)),
      box = L.bounds(points),
      d = box.getSize();
    const z = Math.max(
      4,
      Math.min(
        7.5,
        Math.floor(
          Math.min(
            Math.log2(Math.max(60, v.width - 132) / Math.max(1, d.x)),
            Math.log2(Math.max(60, v.height - 104) / Math.max(1, d.y)),
          ) * 10,
        ) / 10,
      ),
    );
    const center = L.latLngBounds(places.map(locLL)).getCenter(),
      size = map.getSize(),
      screenCenter = L.point(v.width / 2, v.top - v.map.top + v.height / 2);
    const target = map.unproject(
      map.project(center, z).add(size.divideBy(2).subtract(screenCenter)),
      z,
    );
    map.setView(target, z, { animate: false });
    layoutPins();
  }
  function queueFocus() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = null;
      focus();
    });
  }
  function layoutPins() {
    if (!active()) return;
    const v = visibleRect();
    document
      .getElementById("atlas-loading")
      .style.setProperty(
        "--guide-atlas-bottom",
        innerHeight - v.bottom + 5 + "px",
      );
    const note = document.getElementById("story-map-note");
    note.style.left = v.width / 2 + "px";
    note.style.maxWidth = Math.max(120, v.width - 100) + "px";
    const used = [
      ...document.querySelectorAll(".leaflet-control-zoom, #story-map-note"),
    ]
      .filter((el) => !el.hidden && el.getClientRects().length)
      .map((el) => el.getBoundingClientRect());
    for (const { marker } of pins.values()) {
      const node = marker.getElement(),
        label = node?.querySelector(".guide-pin-label");
      if (!label) continue;
      const w = label.offsetWidth,
        h = label.offsetHeight;
      let best = null,
        score = -1e9;
      for (let [x, y] of [
        [16, -h / 2],
        [-w - 10, -h / 2],
        [16, 0],
        [-w - 10, 0],
        [-w / 2, 17],
        [-w / 2, -h - 10],
        [16, -h - 14],
        [-w - 10, -h - 14],
        [16, h + 10],
        [-w - 10, h + 10],
        [-w / 2, h + 10],
        [-w / 2, -2 * h - 10],
      ]) {
        label.style.left = x + "px";
        label.style.top = y + "px";
        let r = label.getBoundingClientRect();
        // Large distances can put a marker near the viewport edge at minimum zoom.
        // Keep its label readable without changing the map's geographic position.
        x +=
          Math.max(0, v.left + 4 - r.left) - Math.max(0, r.right - v.right + 4);
        y +=
          Math.max(0, v.top + 4 - r.top) - Math.max(0, r.bottom - v.bottom + 4);
        label.style.left = x + "px";
        label.style.top = y + "px";
        r = label.getBoundingClientRect();
        const inside =
          r.left >= v.left + 4 &&
          r.right <= v.right - 4 &&
          r.top >= v.top + 4 &&
          r.bottom <= v.bottom - 4;
        const overlaps = used.filter(
          (q) =>
            r.left < q.right + 4 &&
            r.right > q.left - 4 &&
            r.top < q.bottom + 4 &&
            r.bottom > q.top - 4,
        ).length;
        const next = (inside ? 1000 : 0) - overlaps * 1500;
        if (next > score) {
          score = next;
          best = { x, y, r };
        }
        if (inside && !overlaps) break;
      }
      label.style.left = best.x + "px";
      label.style.top = best.y + "px";
      used.push(label.getBoundingClientRect());
    }
  }
  function draw() {
    if (!active()) return;
    const m = model();
    storyLayer.clearLayers();
    pins.clear();
    for (const link of m.unit.links || []) {
      const a = locById.get(link.from),
        b = locById.get(link.to);
      L.polyline([locLL(a), locLL(b)], {
        pane: "story",
        color: "#a28c61",
        weight: 1.5,
        dashArray: "5 6",
        interactive: false,
      }).addTo(storyLayer);
    }
    const places = [...m.unit.places].sort(
      (a, b) => Number(b.id === m.unit.focus) - Number(a.id === m.unit.focus),
    );
    for (const p of places) {
      const loc = locById.get(p.id),
        isCurrent = p.id === m.unit.focus,
        marker = L.marker(locLL(loc), {
          pane: "story",
          zIndexOffset: isCurrent ? 40 : 0,
          icon: L.divIcon({
            className: "guide-pin",
            html: `<button type="button" aria-label="${esc(m.step.people[p.id] || p.label || loc.name)}，${esc(loc.name)}" class="${isCurrent ? "current" : "related"} ${focusedPlace === p.id ? "picked" : ""}"><i></i><span class="guide-pin-label"><b>${esc(m.step.people[p.id] || p.label || loc.name)}</b><small>${esc(loc.name)}${isCurrent ? " · 当前发生" : p.role === "departure" ? " · 此前出发地" : ""}</small></span></button>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          }),
        }).addTo(storyLayer);
      marker.on("click", () => highlight(p.id));
      pins.set(p.id, { marker });
    }
    const note = document.getElementById("story-map-note");
    note.hidden = false;
    note.textContent = m.step.mapTitle;
    const view = visibleRect();
    note.style.left = view.width / 2 + "px";
    note.style.maxWidth = Math.max(120, view.width - 100) + "px";
    requestAnimationFrame(() => resume());
  }
  function resume(returnToStory = false) {
    if (!active()) return;
    if (returnToStory) document.querySelector(".guide-body").scrollTop = 0;
    window.AtlasScript?.apply(document.getElementById("story-view"));
    window.AtlasScript?.apply(document.getElementById("story-map-note"));
    for (const { marker } of pins.values())
      window.AtlasScript?.apply(marker.getElement());
    layoutPins();
  }
  function highlight(id) {
    if (!pins.has(id)) return;
    focusedPlace = id;
    for (const [key, { marker }] of pins)
      marker
        .getElement()
        ?.querySelector("button")
        .classList.toggle("picked", key === id);
    document
      .querySelectorAll("[data-guide-place]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.guidePlace === id)),
      );
  }
  function render(root) {
    const m = model();
    if (!m) return false;
    selected = m.step.unit;
    if (!window.AtlasReader?.isOpen()) {
      const resume = new URLSearchParams({s:String(storyIndex),su:selected});
      window.AtlasJourneyReturn?.writeHash(resume);
      window.AtlasActivity?.record({key:'guide:'+m.g.id,kind:'guide',title:'继续故事 · '+m.g.guide.title,detail:m.step.title,href:'#'+resume});
    }
    try {
      localStorage.setItem(
        "sanguo-story-guide-progress-v1",
        JSON.stringify({ group: m.g.id, unit: selected }),
      );
    } catch {}
    document.body.classList.add("story-guide-active");
    setTimeout(() => {
      if (window.AtlasReader) warm();
    }, 250);
    const { g, step, n, steps, unit } = m;
    root.setAttribute("aria-label", g.guide.title);
    const previous = Number.isInteger(g.guide.previous)
      ? `<button data-story-step="${g.guide.previous}">← 上一节</button>`
      : "<button disabled>← 上一幕</button>";
    const next = Number.isInteger(g.guide.nextChapter)
      ? `<button class="guide-next" data-guide-next-chapter="${g.guide.nextChapter}" data-guide-next-paragraph="${esc(g.guide.nextParagraph || "")}">${esc(g.guide.nextLabel || "继续读原文")} →</button>`
      : Number.isInteger(g.guide.next)
        ? `<button class="guide-next" data-story-step="${g.guide.next}">${esc(g.guide.nextLabel || `下一节：${STORY_ENTRIES[g.guide.next].title}`)} →</button>`
        : '<button class="guide-next" data-story-directory>查看故事目录 →</button>';
    const sideStory = window.AtlasSideData?.stories.find((s) => s.chapter === g.chapter && s.paragraphs.includes(step.quote.paragraph));
    root.innerHTML = `<header class="guide-heading"><div class="guide-topline"><button data-story-exit>← ${AtlasNavigation.storyBackLabel()}</button><span>${esc(g.guide.yearLabel || `${g.year}年`)} · ${esc(g.guide.period || "赤壁前夕")}</span></div><h2>${esc(g.guide.title)}</h2><p>${esc(g.guide.question)}</p><div class="guide-tools"><label>跳到这一幕<select data-guide-select aria-label="选择故事场景">${steps.map((s,i)=>`<option value="${esc(s.unit)}" ${i===n?"selected":""}>${i+1}. ${esc(s.title)}</option>`).join("")}</select></label><button type="button" class="guide-map-toggle" aria-expanded="false">展开地图</button></div><nav class="guide-progress" aria-label="这节故事的各幕">${steps.map((s, i) => `<button data-guide-step="${esc(s.unit)}" aria-label="第${i + 1}幕：${esc(s.title)}" aria-current="${i === n ? "step" : "false"}"><span>${i + 1}</span></button>`).join("")}</nav></header><article class="guide-body" aria-live="polite"><div class="guide-scene-meta">第 ${n + 1} / ${steps.length} 幕 · ${esc(step.placeLabel || (unit.focus ? locById.get(unit.focus).name : "具体地点未明"))}</div><h3>${esc(step.title)}</h3><p class="guide-story-text">${esc(step.text)}</p>${illustrations[step.unit] ? `<figure class="guide-illustration"><img src="images/story/${illustrations[step.unit]}-v1.webp" alt="${esc(step.title)}的场景插画" loading="lazy" decoding="async" width="960" height="400"><figcaption>AI 场景插画 · 艺术想象</figcaption></figure>` : ""}<div class="guide-people-heading">图上的人 · 点名字可高亮位置</div><div class="guide-people" aria-label="图上的人物与地点">${unit.places.map((p) => `<button data-guide-place="${esc(p.id)}" aria-pressed="false"><b>${esc(step.people[p.id] || p.label || locById.get(p.id).name)}</b><span>${esc(locById.get(p.id).name)}</span></button>`).join("")}</div><details class="guide-map-explanation"><summary>地图与改编说明</summary><p>${esc(step.why)}</p></details><div class="guide-source"><div>原文 · 第${g.chapter}回第${Number(step.quote.paragraph.split("p")[1])}段</div><blockquote data-original-script>${esc(step.quote.text)}</blockquote><button data-guide-read="${esc(step.unit)}">${g.passage ? "打开这一段原文与注释 ↗" : "打开这一段原文 ↗"}</button></div>${sideStory ? `<aside class="guide-side-story"><span>换一个人的眼睛看这一幕</span><p>${esc(sideStory.role)} · ${esc(sideStory.gameTitle)}</p><button data-side-open="${esc(sideStory.id)}">读番外，走进这一程 ↗</button><small>本站虚构延伸 · 随时返回这一幕</small></aside>` : ""}${n === steps.length - 1 && g.guide.finish ? `<p class="guide-finish">${esc(g.guide.finish)}</p>` : ""}</article><footer class="guide-navigation">${n === 0 ? previous : `<button data-guide-step="${esc(steps[n - 1].unit)}">← 上一幕</button>`}${n < steps.length - 1 ? `<button class="guide-next" data-guide-step="${esc(steps[n + 1].unit)}">下一幕 <span>→</span></button>` : next}</footer>`;
    // Keep the active scene visible when long chapters overflow the progress row.
    const progress = root.querySelector(".guide-progress");
    const current = progress.querySelector('[aria-current="step"]');
    if (progress.scrollWidth > progress.clientWidth && current) {
      const offset =
        current.getBoundingClientRect().left -
        progress.getBoundingClientRect().left +
        progress.scrollLeft;
      progress.scrollLeft = Math.max(
        0,
        Math.min(
          progress.scrollWidth - progress.clientWidth,
          offset - (progress.clientWidth - current.offsetWidth) / 2,
        ),
      );
    }
    root
      .querySelector(".guide-illustration img")
      ?.addEventListener(
        "error",
        (event) => event.currentTarget.closest("figure").remove(),
        { once: true },
      );
    root.querySelector(".guide-body").scrollTop = 0;
    window.AtlasScript?.apply(root);
    window.AtlasExperience?.syncGuideMap();
    shown++;
    return true;
  }
  function select(id) {
    const m = model();
    if (!m) return false;
    const next = m.steps.find(
      (s) => s.unit === id || s.relatedUnits?.includes(id),
    );
    if (!next) return false;
    const activeElement = document.activeElement;
    const inNext = activeElement?.classList.contains("guide-next"),
      inPrevious = activeElement?.closest(".guide-navigation") && !inNext;
    selected = next.unit;
    focusedPlace = null;
    render(document.getElementById("story-view"));
    draw();
    queueFocus();
    if (inNext)
      document.querySelector(".guide-next")?.focus({ preventScroll: true });
    else if (inPrevious)
      document
        .querySelector(".guide-navigation button:first-child")
        ?.focus({ preventScroll: true });
    else
      document
        .querySelector(`[data-guide-step="${selected}"]`)
        ?.focus({ preventScroll: true });
    syncHash();
    return true;
  }
  function leave() {
    document.body.classList.remove("story-guide-active", "guide-map-expanded");
    const note = document.getElementById("story-map-note");
    note.style.removeProperty("left");
    note.style.removeProperty("max-width");
    pins.clear();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }
  function openFromUnit(id) {
    const g = source.groups.find((g) =>
      g.guide?.steps.some((s) => s.unit === id || s.relatedUnits?.includes(id)),
    );
    if (!g) return false;
    const i = Number.isInteger(g.guide.storyIndex)
      ? g.guide.storyIndex
      : Number(g.passage.split("-")[1]) - 1;
    AtlasReader?.close({ navigate: false });
    startStory(i);
    select(id);
    return true;
  }
  document.getElementById("story-view").addEventListener("change", (e) => {
    if (e.target.matches("[data-guide-select]")) select(e.target.value);
  });
  document.getElementById("story-view").addEventListener("click", (e) => {
    const step = e.target.closest("[data-guide-step]"),
      place = e.target.closest("[data-guide-place]"),
      read = e.target.closest("[data-guide-read]"),
      continuation = e.target.closest("[data-guide-next-chapter]");
    if (step) {
      e.preventDefault();
      e.stopPropagation();
      select(step.dataset.guideStep);
    }
    if (place) {
      e.stopPropagation();
      highlight(place.dataset.guidePlace);
    }
    if (continuation) {
      e.stopPropagation();
      AtlasReader.open({
        chapter: Number(continuation.dataset.guideNextChapter),
        paragraph: continuation.dataset.guideNextParagraph || undefined,
        full: true,
        fromGuide: true,
      });
    }
    if (read) {
      e.stopPropagation();
      const u = AtlasStoryIndex.get(read.dataset.guideRead);
      const quoted = model()?.step;
      AtlasReader.open({
        chapter: u.chapter,
        scene: u.passage,
        unit: u.id,
        paragraph:
          quoted?.unit === u.id ? quoted.quote.paragraph : u.anchor.paragraph,
        fromGuide: true,
      });
    }
  });
  map.on("moveend zoomend", () => requestAnimationFrame(layoutPins));
  window.AtlasGuide = {
    active,
    render,
    draw,
    focus,
    queueFocus,
    resume,
    leave,
    select,
    openFromUnit,
    reset: () => {
      selected = null;
    },
    writeHash: (p) => {
      if (active()) p.set("su", model().step.unit);
    },
    getState: () => {
      const m = active() ? model() : null;
      return m
        ? {
            active: true,
            unit: m.step.unit,
            step: m.n + 1,
            total: m.steps.length,
            places: m.unit.places.map((p) => p.id),
            focus: m.unit.focus,
            renderCount: shown,
          }
        : { active: false };
    },
  };
  document.dispatchEvent(new Event("atlas-guide-ready"));
  function warm() {
    if (!active() || !window.AtlasReader) return;
    const chapter = model().g.chapter;
    if (warmed.has(chapter)) return;
    warmed.add(chapter);
    window.AtlasReader.prepare(chapter).then(() => {
      resume();
    });
  }
  if (storyIndex !== null) {
    renderStory();
    drawStoryRoute();
    refreshMarkers();
    queueFocus();
    syncHash();
  }
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));
  idle(warm, { timeout: 1000 });
  document
    .getElementById("story-view")
    .addEventListener("pointerover", warm, { once: true, passive: true });
})();
