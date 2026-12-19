/* 阅读器内独立地图：只展示已有关联；查看时不修改主地图和阅读状态。 */
window.createReaderMap = function ({ container, onExplore, onReadUnit }) {
  const data = window.SANGUO_DATA,
    locations = new Map(data.locations.map((l) => [l.id, l]));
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
  const t = (s) => esc(AtlasScript.text(s));
  let context = null,
    map = null,
    pins = null,
    geography = null,
    opened = false,
    selected = null,
    loading = null;
  let groups = [],
    currentPassage = null;
  container.innerHTML = `<header class="reader-map-heading"><div><span>山河随读</span><h3 id="reader-map-title">本回相关地点</h3></div><button id="reader-map-close" aria-label="收起阅读地图">收起 ▾</button></header><p id="reader-map-context"></p><div class="reader-map-canvas-wrap"><div id="reader-map-canvas" aria-label="本回地点地图"></div><div id="reader-map-loading" role="status" hidden>山河展卷中…</div></div><div id="reader-story-map-status" class="reader-story-map-status" hidden><span id="reader-story-map-state" aria-live="polite"></span><button id="reader-story-follow">回到当前情节</button></div><div class="reader-map-actions"><button id="reader-map-overview">本回全览</button><button id="reader-map-current" hidden>选段地点</button><span id="reader-map-relation-note">今地近似 · 非行军路线</span></div><div id="reader-map-details"></div><div id="reader-map-places" aria-label="本回地点列表"></div>`;
  const el = (id) => container.querySelector("#" + id);
  let allGroups = [],
    currentUnit = null,
    storyUnits = [],
    contextKey = "",
    scope = "current",
    follower = null,
    cameraFrame = null,
    programmatic = false,
    renderCount = 0;
  const follow = () =>
    follower || (follower = window.AtlasStoryEngine?.createFollower());
  const roleFor = (id) =>
    currentUnit?.places.find((p) => p.id === id) ||
    (storyUnits
      .flatMap((u) => u.places)
      .filter((p) => p.id === id)
      .every((p) => p.role === "history") &&
    storyUnits.some((u) => u.places.some((p) => p.id === id))
      ? { role: "history", label: "本回追述的旧事" }
      : null);
  const roleLabel = (id) => {
    const p = roleFor(id);
    return p ? p.label || AtlasStoryEngine.roles[p.role] : "本回相关地点";
  };
  function regroup() {
    const ids = new Set(currentUnit?.places.map((p) => p.id) || []);
    if (selected) ids.add(selected);
    groups =
      currentUnit && scope === "current"
        ? allGroups.filter((g) => ids.has(g.location.id))
        : allGroups;
  }
  function updateContext(next) {
    const oldChapter = context?.chapter,
      previous = currentUnit?.id;
    context = next;
    currentUnit = next.storyUnit || null;
    storyUnits = next.storyUnits || [];
    const key = [
      next.chapter,
      currentUnit?.id,
      next.passages.find(
        (p) => next.paragraphId >= p.startId && next.paragraphId <= p.endId,
      )?.id,
      storyUnits.length,
    ].join(":");
    if (key === contextKey) return;
    contextKey = key;
    if (oldChapter !== next.chapter) {
      follow()?.reset();
      scope = "current";
      selected = null;
    }
    follow()?.read(currentUnit);
    if (currentUnit && follow()?.state().following)
      selected = currentUnit.focus;
    else if (!currentUnit && follow()?.state().following) selected = null;
    const grouped = new Map();
    const add = (id) => {
      if (locations.has(id) && !grouped.has(id))
        grouped.set(id, { location: locations.get(id), events: [] });
    };
    for (const event of next.events) {
      add(event.locationId);
      grouped.get(event.locationId)?.events.push(event);
    }
    for (const unit of storyUnits)
      for (const place of unit.places) add(place.id);
    for (const loc of locations.values())
      if (loc.readingChapters?.includes(next.chapter)) add(loc.id);
    if (selected) add(selected);
    allGroups = [...grouped.values()];
    currentPassage =
      next.passages.find(
        (p) => next.paragraphId >= p.startId && next.paragraphId <= p.endId,
      ) || null;
    regroup();
    renderInfo();
    if (opened) {
      drawPins();
      if (
        currentUnit &&
        previous !== currentUnit.id &&
        follow()?.state().following
      )
        queueCamera();
      else if (oldChapter !== next.chapter) overview();
    }
  }
  function renderInfo() {
    renderCount++;
    container.classList.toggle("reader-map-narrative", !!currentUnit);
    el("reader-map-title").textContent = AtlasScript.text(
      currentUnit?.title ||
        `第${context?.chapter || ""}回 · ${groups.length}处古地`,
    );
    el("reader-map-context").textContent = AtlasScript.text(
      currentUnit
        ? currentUnit.summary
        : currentPassage
          ? `当前段落在已核对选段“${currentPassage.title}”内，可查看选段关联地点。`
          : "本回相关地点：依据回目与事件关联展示，可点选地点查看往事。",
    );
    el("reader-map-current").hidden = !currentUnit && !currentPassage;
    el("reader-map-current").textContent = currentUnit
      ? "跟随当前情节"
      : "选段地点";
    el("reader-story-map-status").hidden = !currentUnit;
    const following = follow()?.state().following !== false;
    el("reader-story-follow").hidden = following;
    if (currentUnit) {
      const preview = follow()?.state().preview;
      el("reader-story-map-state").textContent = AtlasScript.text(
        following
          ? currentUnit.focus
            ? `${currentUnit.year}年 · ${currentUnit.kind === "aside" ? "叙述背景" : "当前发生"}：${locations.get(currentUnit.focus).name}`
            : `${currentUnit.title} · 地点未明确`
          : preview
            ? `正在看${locations.get(preview)?.name || "地点"} · ${roleLabel(preview)}`
            : `自由查看 · 阅读仍在“${currentUnit.title}”`,
      );
    }
    el("reader-map-relation-note").textContent = currentUnit?.links?.length
      ? `${currentUnit.links.every((l) => l.kind === "message") ? "消息" : "情节"}关系示意 · 非实际路线`
      : "今地近似 · 非行军路线";
    el("reader-map-places").innerHTML = groups.length
      ? groups
          .map(
            (g, i) =>
              `<button data-reader-map-place="${esc(g.location.id)}" aria-pressed="${g.location.id === selected}"><span>${String(i + 1).padStart(2, "0")}</span><b>${t(g.location.name)}</b><small>${currentUnit ? t(roleLabel(g.location.id)) : `${g.events.length}件事`}</small></button>`,
          )
          .join("")
      : '<p class="reader-map-empty">本回暂无已录入的地图事件，仍可继续阅读原文。</p>';
    renderDetails();
    AtlasScript.apply(container);
  }
  function renderDetails() {
    const group = allGroups.find((g) => g.location.id === selected);
    if (!group) {
      el("reader-map-details").innerHTML = "";
      return;
    }
    const loc = group.location,
      exact =
        !!currentPassage &&
        group.events.some((e) => currentPassage.events.includes(e.id));
    const related = storyUnits.filter((u) =>
      u.places.some((p) => p.id === loc.id),
    );
    const sceneLinks = related.length
      ? `<div class="reader-map-unit-links"><span>在原文读这里</span>${related.map((u) => `<button data-reader-map-unit="${esc(u.id)}" aria-current="${u.id === currentUnit?.id ? "step" : "false"}"><b>${t(u.title)}</b><small>${t(AtlasStoryEngine.roles[u.places.find((p) => p.id === loc.id).role])} · 第${Number(u.start.paragraph.split("p")[1])}段 ↗</small></button>`).join("")}</div>`
      : "";
    el("reader-map-details").innerHTML =
      `<article class="reader-map-place-card"><div class="reader-map-place-kind">${currentUnit ? t(roleLabel(loc.id)) : exact ? "已核对选段关联地点" : "本回相关地点"}</div><h4>${t(loc.name)}</h4><p>今地 · ${t(loc.modern || "位置见地图")}</p>${sceneLinks}<ul>${group.events.map((e) => `<li><span>${e.year}</span>${t(e.title)}</li>`).join("")}</ul><button data-reader-map-explore="${esc(loc.id)}">进入完整地图 <span>↗</span></button></article>`;
  }
  function queueCamera(manual = false) {
    if (cameraFrame !== null) cancelAnimationFrame(cameraFrame);
    cameraFrame = requestAnimationFrame(() => {
      cameraFrame = null;
      if (!opened || !map || (!manual && follow()?.state().following === false))
        return;
      programmatic = true;
      try {
        if (manual && selected) {
          const loc = locations.get(selected);
          map.setView([loc.lat, loc.lng], Math.max(map.getZoom(), 8), {
            animate: false,
          });
          return;
        }
        const unit = currentUnit;
        if (!unit) return;
        const ids = unit.links?.length
          ? [...new Set(unit.links.flatMap((l) => [l.from, l.to]))]
          : unit.places.filter((p) => p.role !== "history").map((p) => p.id);
        const points = ids
          .map((id) => locations.get(id))
          .map((l) => [l.lat, l.lng]);
        if (
          points.length > 1 &&
          (!unit.focus ||
            unit.links?.length ||
            !map.getBounds().contains(points[0]))
        )
          map.fitBounds(points, {
            padding: [40, 40],
            maxZoom: 8,
            animate: false,
          });
        else if (unit.focus) {
          const loc = locations.get(unit.focus),
            ll = L.latLng(loc.lat, loc.lng);
          if (!map.getBounds().pad(-0.22).contains(ll))
            map.panTo(ll, {
              animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
              duration: 0.25,
            });
        } else if (points.length)
          map.fitBounds(points, {
            padding: [40, 40],
            maxZoom: 7,
            animate: false,
          });
      } finally {
        programmatic = false;
      }
    });
  }
  function followStory() {
    follow()?.resume();
    scope = "current";
    if (currentUnit) selected = currentUnit.focus;
    regroup();
    renderInfo();
    if (opened) {
      drawPins();
      queueCamera();
    }
  }
  async function ensureMap() {
    if (!map) {
      map = L.map(el("reader-map-canvas"), {
        center: [33, 112],
        zoom: 4,
        zoomControl: true,
        attributionControl: false,
        scrollWheelZoom: false,
        minZoom: 3,
        maxZoom: 10,
      });
      const shade = map.createPane('reader-shade');
      shade.style.zIndex='405';shade.style.pointerEvents='none';
      geography = L.layerGroup().addTo(map);
      pins = L.layerGroup().addTo(map);
      map.on("zoomend", drawPins);
      map.on("movestart", () => {
        if (!programmatic && currentUnit && follow()?.state().following) {
          if (cameraFrame !== null) cancelAnimationFrame(cameraFrame);
          cameraFrame = null;
          follow().pause();
          renderInfo();
        }
      });
      map.on("moveend", () => requestAnimationFrame(layoutLabels));
    }
    if (!geography.getLayers().length && !loading) {
      el("reader-map-loading").hidden = false;
      loading = (async () => {
        await loadAtlas();
        if (!atlasData) throw new Error("地理底图暂未载入");
        for (const [key, style] of [
          [
            "land",
            {
              color: "#b6bca5",
              weight: 0.6,
              fillColor: "#eee8d5",
              fillOpacity: 1,
            },
          ],
          [
            "mountains",
            { stroke: false, fillColor: "#a5ab87", fillOpacity: 0.04 },
          ],
          [
            "lakes",
            {
              color: "#a7bcb0",
              weight: 0.5,
              fillColor: "#c6d6c9",
              fillOpacity: 0.9,
            },
          ],
          ["rivers", { color: "#39828b", weight: 1.6, opacity: 0.85 }],
        ])
          L.geoJSON(
            { type: "FeatureCollection", features: atlasData[key] || [] },
            { style, interactive: false },
          ).addTo(geography);
        Mountains.leaflet(geography, 'reader-shade');
        el("reader-map-relation-note").title=Mountains.credits;
        el("reader-map-loading").hidden = true;
      })()
        .catch(() => {
          el("reader-map-loading").innerHTML =
            "底图暂未载入 <button data-reader-map-retry>重试</button>";
        })
        .finally(() => {
          loading = null;
        });
    }
    await loading;
  }
  const relationLayers = new Map(),
    pinCache = new Map();
  let pinCreates = 0;
  function drawPins() {
    if (!pins) return;
    const usedPins = new Set();
    const precise = new Set(currentPassage?.events || []);
    const relationIds = new Set();
    if (currentUnit && scope === "current")
      for (const link of currentUnit.links || []) {
        const id = link.from + ":" + link.to,
          from = locations.get(link.from),
          to = locations.get(link.to);
        relationIds.add(id);
        if (!relationLayers.has(id))
          relationLayers.set(
            id,
            L.polyline(
              [
                [from.lat, from.lng],
                [to.lat, to.lng],
              ],
              { color: "#9f7d4d", weight: 1.5, dashArray: "5 6", opacity: 0.7 },
            )
              .bindTooltip(t(link.label) + " · 关系示意，非实际路线")
              .addTo(map),
          );
        relationLayers
          .get(id)
          .setTooltipContent(t(link.label) + " · 关系示意，非实际路线");
      }
    for (const [id, layer] of relationLayers)
      if (!relationIds.has(id)) {
        layer.remove();
        relationLayers.delete(id);
      }
    const positions = [];
    groups.forEach((g, i) => {
      const point = map.project(
        [g.location.lat, g.location.lng],
        map.getZoom(),
      );
      let group = positions.find((p) => p.point.distanceTo(point) < 25);
      if (!group) {
        group = { point, entries: [] };
        positions.push(group);
      }
      group.entries.push({ ...g, number: i + 1 });
    });
    for (const { entries } of positions) {
      const loc = (
          entries.find((g) => g.location.id === selected) || entries[0]
        ).location,
        active = entries.some((g) => g.location.id === selected);
      const exact = entries.some((g) =>
        g.events.some((e) => precise.has(e.id)),
      );
      const names =
          entries.length > 2
            ? `${entries[0].location.name}等${entries.length}处`
            : entries.map((g) => g.location.name).join(" / "),
        numbers =
          entries.length > 3
            ? `${entries.length}处`
            : entries.map((g) => g.number).join("·");
      const title =
        entries.length > 1
          ? `查看${names}；相邻地点合并显示，点击切换或在下方分别查看`
          : `查看${names}`;
      const key = entries.map((g) => g.location.id).join("|");
      usedPins.add(key);
      let record = pinCache.get(key);
      if (!record) {
        const marker = L.marker([loc.lat, loc.lng], {
          keyboard: false,
          icon: L.divIcon({
            className: "reader-map-marker",
            html: `<button aria-label="${t(title)}" title="${t(title)}" class="${active ? "active" : ""} ${exact ? "is-passage" : ""} ${entries.some((g) => g.location.id === currentUnit?.focus) ? "is-story-current" : ""} ${entries.every((g) => roleFor(g.location.id)?.role === "history") ? "is-story-history" : ""}"><span>${numbers}</span><b>${t(names)}</b></button>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          }),
        });
        record = { marker, entries };
        pinCache.set(key, record);
        pinCreates++;
        marker.on("click", () => {
          const live = record.entries,
            current = live.findIndex((g) => g.location.id === selected);
          focus(live[(current + 1) % live.length].location.id);
        });
        marker.addTo(pins);
      }
      record.entries = entries;
      record.marker.setLatLng([loc.lat, loc.lng]);
      const button = record.marker.getElement().querySelector("button");
      button.classList.toggle("active", active);
      button.classList.toggle("is-passage", exact);
      button.classList.toggle(
        "is-story-current",
        entries.some((g) => g.location.id === currentUnit?.focus),
      );
      button.classList.toggle(
        "is-story-history",
        entries.every((g) => roleFor(g.location.id)?.role === "history"),
      );
      button.setAttribute("aria-label", AtlasScript.text(title));
      button.title = AtlasScript.text(title);
      button.querySelector("span").textContent = numbers;
      button.querySelector("b").textContent = AtlasScript.text(names);
    }
    for (const [key, record] of pinCache)
      if (!usedPins.has(key)) {
        pins.removeLayer(record.marker);
        pinCache.delete(key);
      }
    requestAnimationFrame(layoutLabels);
  }
  function layoutLabels() {
    if (!opened || !map) return;
    const canvas = el("reader-map-canvas").getBoundingClientRect();
    const buttons = [
      ...container.querySelectorAll(".reader-map-marker button"),
    ];
    const circles = buttons.map((b) =>
      b.querySelector("span").getBoundingClientRect(),
    );
    const used = [];
    const overlaps = (a, b) =>
      a.left < b.right + 3 &&
      a.right > b.left - 3 &&
      a.top < b.bottom + 3 &&
      a.bottom > b.top - 3;
    buttons.sort(
      (a, b) =>
        Number(b.classList.contains("active")) -
        Number(a.classList.contains("active")),
    );
    for (const button of buttons) {
      const label = button.querySelector("b");
      label.style.visibility = "visible";
      const { width, height } = label.getBoundingClientRect();
      let placed = false;
      for (const [x, y] of [
        [29, 4],
        [-width - 4, 4],
        [(25 - width) / 2, -height - 5],
        [(25 - width) / 2, 30],
      ]) {
        label.style.left = x + "px";
        label.style.top = y + "px";
        const rect = label.getBoundingClientRect();
        if (
          rect.left < canvas.left + 3 ||
          rect.right > canvas.right - 3 ||
          rect.top < canvas.top + 3 ||
          rect.bottom > canvas.bottom - 3
        )
          continue;
        if (
          used.some((r) => overlaps(rect, r)) ||
          circles.some((r) => overlaps(rect, r))
        )
          continue;
        used.push(rect);
        placed = true;
        break;
      }
      if (!placed) label.style.visibility = "hidden";
    }
  }
  function overview() {
    if (!map) return;
    if (groups.length)
      map.fitBounds(
        L.latLngBounds(groups.map((g) => [g.location.lat, g.location.lng])),
        { padding: [45, 45], maxZoom: 9, animate: false },
      );
    else map.setView([33, 112], 4, { animate: false });
  }
  function focus(id) {
    if (!locations.has(id) || !allGroups.some((g) => g.location.id === id))
      return;
    selected = id;
    if (currentUnit) follow()?.inspect(id);
    regroup();
    renderInfo();
    drawPins();
    queueCamera(true);
  }
  let displayToken = 0;
  async function show(id) {
    const request = ++displayToken;
    opened = true;
    container.hidden = false;
    await ensureMap();
    if (!opened || request !== displayToken) return;
    map.invalidateSize({ animate: false });
    drawPins();
    if (id) focus(id);
    else if (currentUnit && follow()?.state().following) {
      // Initial bounds use only the current scene, never historic mentions.
      programmatic = true;
      try {
        const nearby = currentUnit.places
          .filter((p) => p.role !== "history")
          .map((p) => locations.get(p.id))
          .map((l) => [l.lat, l.lng]);
        if (nearby.length)
          map.fitBounds(nearby, {
            padding: [40, 40],
            maxZoom: 8,
            animate: false,
          });
      } finally {
        programmatic = false;
      }
      queueCamera();
    } else if (!selected) {
      overview();
      const first = groups.find((g) =>
        g.events.some((e) => currentPassage?.events.includes(e.id)),
      );
      if (first) {
        selected = first.location.id;
        renderInfo();
        drawPins();
      }
    }
  }
  function hide() {
    ++displayToken;
    opened = false;
    container.hidden = true;
  }
  function refresh() {
    renderInfo();
    drawPins();
    if (opened && map) map.invalidateSize({ animate: false });
  }
  container.addEventListener("click", (e) => {
    const place = e.target.closest("[data-reader-map-place]");
    if (place) focus(place.dataset.readerMapPlace);
    const explore = e.target.closest("[data-reader-map-explore]");
    if (explore) {
      const group = groups.find(
        (g) => g.location.id === explore.dataset.readerMapExplore,
      );
      onExplore(
        group.location.id,
        currentUnit
          ? roleFor(group.location.id)?.role === "history"
            ? null
            : { year: currentUnit.year }
          : group.events.find((e) => currentPassage?.events.includes(e.id)) ||
              group.events[0],
      );
    }
    if (e.target.closest("#reader-map-overview")) {
      selected = null;
      scope = "overview";
      follow()?.pause();
      regroup();
      renderInfo();
      drawPins();
      overview();
    }
    const readUnit = e.target.closest("[data-reader-map-unit]");
    if (readUnit) {
      followStory();
      onReadUnit?.(readUnit.dataset.readerMapUnit);
      return;
    }
    if (e.target.closest("#reader-story-follow")) {
      followStory();
      el("reader-map-current").focus({ preventScroll: true });
      return;
    }
    if (e.target.closest("#reader-map-current")) {
      if (currentUnit) {
        followStory();
        return;
      }
      const group = groups.find((g) =>
        g.events.some((e) => currentPassage?.events.includes(e.id)),
      );
      if (group) focus(group.location.id);
    }
    if (e.target.closest("[data-reader-map-retry]")) ensureMap();
  });
  window.addEventListener("resize", () => {
    if (opened)
      requestAnimationFrame(() => map?.invalidateSize({ animate: false }));
  });
  return {
    updateContext,
    show,
    hide,
    refresh,
    focus,
    isOpen: () => opened,
    followStory,
    getState: () => ({
      opened,
      locations: groups.map((g) => g.location.id),
      selected,
      passage: currentPassage?.id || null,
      center: map?.getCenter(),
      storyUnit: currentUnit?.id || null,
      following: follow()?.state().following !== false,
      scope,
      renderCount,
      relations: relationLayers.size,
      pinCreates,
      pinCacheSize: pinCache.size,
    }),
  };
};
