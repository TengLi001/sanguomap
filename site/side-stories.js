(function () {
  "use strict";
  const S = window.AtlasSideData;
  if (!S || typeof map === "undefined") return;
  const escape = (v) =>
    String(v).replace(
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
  const pane = map.createPane("side-easter-eggs");
  pane.style.zIndex = 390; // Below original locations, labels and story layers.
  pane.style.pointerEvents = "none";
  const layer = L.layerGroup().addTo(map);
  let marker = null,
    activeId = null,
    visible = false,
    current = null,
    returnFocus = null,
    sourceContext = null;
  try {
    visible = localStorage.getItem("sanguomap-side-markers-v2") === "1";
  } catch {}
  const filter = document.createElement("label");
  filter.className = "side-filter";
  filter.innerHTML =
    '<input type="checkbox" id="toggle-side-stories" ' +
    (visible ? "checked" : "") +
    "> 显示番外彩蛋 <small>放大地图后可见</small>";
  document.querySelector("#filter-panel .layer-options").append(filter);
  filter.querySelector("input").onchange = (e) => {
    visible = e.target.checked;
    try {
      localStorage.setItem("sanguomap-side-markers-v2", visible ? "1" : "0");
    } catch {}
    refreshMap();
  };
  const dialog = document.createElement("dialog");
  dialog.id = "side-story-dialog";
  dialog.setAttribute("aria-labelledby", "side-story-title");
  dialog.innerHTML =
    '<div class="side-dialog-head"><span>三国图志 · 番外</span><button type="button" data-side-close aria-label="关闭番外，回到进入位置">×</button></div><div id="side-story-body"></div>';
  document.body.append(dialog);
  function card(g, where) {
    return `<details class="side-entry side-entry-quiet" data-side-entry="${where}"><summary><span>${where === "reader" ? "本段彩蛋" : "此地彩蛋"}</span><span>${escape(g.title)}</span></summary><div><p class="side-kicker">第${g.chapter}回 · 原著情节的虚构延伸</p><p>${escape(g.originTitle)}</p><button type="button" data-side-open="${g.id}">读这则番外 ↗</button><small>本站虚构 · ${escape(g.locationName)}</small></div></details>`;
  }
  function refreshMap() {
    const g = S.stories.find((s) => s.era === currentEra().id);
    const showMarker = visible && map.getZoom() >= 7 && storyIndex === null;
    if (g?.id !== activeId || !showMarker) {
      layer.clearLayers();
      marker = null;
      activeId = g?.id || null;
    }
    if (showMarker && g && !marker) {
      const loc = locById.get(g.location);
      if (loc) {
        marker = L.marker(locLL(loc), {
          title: "番外 · " + g.title,
          keyboard: true,
          pane: "side-easter-eggs",
          zIndexOffset: -100,
          icon: L.divIcon({
            className: "side-bookmark",
            html: `<span class="side-bookmark-seal" aria-hidden="true">外</span><span class="side-bookmark-label">${escape(g.title)}</span>`,
            iconSize: [32, 32],
            iconAnchor: [-10, -8],
          }),
        })
          .addTo(layer)
          .on("click", () => open(g.id));
        marker
          .getElement()
          ?.setAttribute(
            "aria-label",
            "读番外：" + g.title + "，第" + g.chapter + "回延伸",
          );
      }
    }
    if (marker && g) {
      const position = L.latLng(locLL(locById.get(g.location)));
      if (!marker.getLatLng().equals(position)) marker.setLatLng(position);
    }
    refreshPlace();
  }
  function refreshPlace() {
    let node = document.getElementById("side-place-entry");
    if (!node) {
      node = document.createElement("div");
      node.id = "side-place-entry";
      document.getElementById("place-events").after(node);
    }
    const g = S.stories.find((s) => s.location === state.selectedLoc);
    if (node.dataset.story !== g?.id) {
      node.dataset.story = g?.id || "";
      node.innerHTML = g ? card(g, "place") : "";
    }
  }
  function readerChanged(info) {
    const host = document.getElementById("reader-notes");
    if (!host) return;
    let node = document.getElementById("side-reader-entry");
    const g = S.stories.find((s) => s.chapter === info.chapter);
    if (!g || !g.paragraphs.includes(info.paragraphId)) {
      node?.remove();
      return;
    }
    if (!node) {
      node = document.createElement("section");
      node.id = "side-reader-entry";
      const credit = host.querySelector(".reader-notes-credit");
      if (credit) credit.before(node);
      else host.append(node);
    }
    if (node.dataset.story !== g.id) {
      node.dataset.story = g.id;
      node.innerHTML = card(g, "reader");
      node.querySelector(".side-kicker").textContent =
        `本段番外 · 第${g.chapter}回 · 本站虚构延伸`;
      AtlasScript?.apply(node);
    }
  }

  function capture() {
    const reader = window.AtlasReader?.isOpen()
      ? AtlasReader.captureSideContext()
      : null;
    return {
      hash: S.safeHash(location.hash) || "",
      entry: reader ? "reader" : "map",
      reader,
      map: {
        center: [map.getCenter().lat, map.getCenter().lng],
        zoom: map.getZoom(),
      },
      panel: {
        tab: state.tab,
        open: document.body.classList.contains("sb-open"),
        scroll: document.getElementById("tab-" + state.tab)?.scrollTop || 0,
      },
    };
  }
  function open(id) {
    const g = S.get(id);
    if (!g) return;
    if (!dialog.open) {
      returnFocus = document.activeElement;
      stopPlay();
      sourceContext = capture();
    }
    current = g;
    document.getElementById("side-story-body").innerHTML =
      `<header class="side-story-heading"><p class="side-kicker">${escape(g.eraName)} · ${g.year}年 · ${escape(g.locationName)}</p><h1 id="side-story-title">${escape(g.title)}</h1><p>从第${g.chapter}回的情节，走进${escape(g.role)}的一程</p></header><section class="side-origin"><span class="side-kicker">先从原著引入 · 第${g.chapter}回第${Number(g.anchor.split("p")[1])}段</span><h2>${escape(g.originTitle)}</h2><blockquote>${escape(g.display)}</blockquote><p>${escape(g.bridge)}</p><button type="button" data-side-read="${g.id}">展开原文，读这一段 ↗</button></section><section class="side-fiction"><p class="side-kicker">以下为本站虚构番外</p>${g.intro.map((p) => "<p>" + escape(p) + "</p>").join("")}</section><section class="side-invitation"><p>${escape(g.invite)}</p><p class="side-game-kind">${escape(g.gameTitle)} · ${escape(g.mechanic)}</p><a class="side-primary" id="side-start-game" href="games/${g.id}/">${escape(g.startLabel)} →</a><button type="button" data-side-close>留在原文与地图</button><p id="side-store-note" role="status"></p></section><details class="side-more"><summary>原文与番外，怎样相连？</summary><p>${escape(g.echo)}</p><p>${escape(g.question)}</p><p>人物、内部路线和玩法为假想推演；地图标记依附${escape(g.locationName)}，不定位虚构巷舍或渡口。</p></details>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    document.body.classList.add("side-story-open");
    if (window.AtlasReader?.isOpen()) AtlasScript.apply(dialog);
  }
  dialog.addEventListener("close", () => {
    document.body.classList.remove("side-story-open");
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest(
      "[data-side-open],[data-side-close],[data-side-read],#side-start-game",
    );
    if (!b) return;
    if (b.dataset.sideOpen) {
      e.preventDefault();
      open(b.dataset.sideOpen);
    } else if (b.hasAttribute("data-side-close")) {
      e.preventDefault();
      dialog.close();
    } else if (b.dataset.sideRead) {
      const g = S.get(b.dataset.sideRead);
      if (g) {
        dialog.close();
        AtlasReader.open({
          chapter: g.chapter,
          paragraph: g.anchor,
          full: true,
        });
      }
    } else if (b.id === "side-start-game" && current) {
      const c = sourceContext || capture(),
        token = S.remember(current.id, c);
      const q = new URLSearchParams({ side: current.id });
      if (token) q.set("back", token);
      else {
        document.getElementById("side-store-note").textContent =
          "浏览器无法记住返回位置，仍可游玩；返回时会进入本番外对应的原文。";
      }
      b.href = "games/" + current.id + "/?" + q;
    }
  });
  async function restoreReturn() {
    const q = new URLSearchParams(location.search);
    if (q.get("from") !== "side") return;
    const g = S.get(q.get("sid"));
    if (!g) return;
    const c = S.context(q.get("back"), g.id);
    history.replaceState(null, "", location.pathname + location.hash);
    if (c) {
      if (c.map) map.setView(c.map.center, c.map.zoom, { animate: false });
      if (c.reader) await AtlasReader.restoreSideContext(c.reader);
      const tab = document.getElementById("tab-" + c.panel?.tab);
      if (tab) tab.scrollTop = Number(c.panel.scroll) || 0;
      if (mqMobile.matches && typeof c.panel?.open === "boolean")
        sheetOpen(c.panel.open);
      sourceContext = c;
    } else if (q.has("back")) {
      const n = document.createElement("p");
      n.className = "side-return-notice";
      n.setAttribute("role", "status");
      n.textContent =
        "原来的返回位置已不可用，已打开这则番外对应的原文或地图。";
      document.body.append(n);
      setTimeout(() => n.remove(), 7000);
    }
    if (q.get("view") === "story") {
      open(g.id);
      if (c) sourceContext = c;
    }
  }
  window.AtlasSideStories = {
    open,
    refreshMap,
    refreshPlace,
    readerChanged,
    isOpen: () => dialog.open,
    markerCount: () => layer.getLayers().length,
  };
  map.on("zoomend", refreshMap);
  refreshMap();
  if (window.AtlasReader?.isOpen()) {
    const r = AtlasReader.getState();
    if (r.chapter)
      readerChanged({ chapter: r.chapter, paragraphId: r.paragraphId });
  }
  restoreReturn().catch(() => {
    document.body.classList.remove("side-story-open");
  });
})();
