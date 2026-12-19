/* Three ways into the same atlas. Keep original text, maps and games as the source of truth. */
(() => {
  const el = (id) => document.getElementById(id);
  const welcome = el("welcome");
  if (!welcome.children.length) Frontispiece(welcome);
  let home = false;
  addEventListener('pageshow', event => {
    if (event.persisted && home) window.refreshResume();
  });
  function leaveHome() {
    if (!home) return;
    home = false;
    welcome.hidden = true;
    document.body.classList.remove("home-active");
    el("map-wrap").inert = false;
    el("sidebar").inert = false;
    requestAnimationFrame(() => { map.invalidateSize(); window.AtlasGuide?.queueFocus(); });
  }
  function showHome({ focus = true } = {}) {
    window.AtlasReader?.close({ navigate: false });
    library.close();
    exitStory();
    stopPlay();
    home = true;
    welcome.hidden = false;
    document.body.classList.add("home-active");
    el("map-wrap").inert = true;
    el("sidebar").inert = true;
    window.refreshResume();
    AtlasNavigation.write(Frontispiece.coverHash(welcome.dataset.year,false));
    requestAnimationFrame(() => { map.invalidateSize(); if (focus) el("welcome-title").focus({ preventScroll: true }); });
  }
  function explore() {
    if (home && welcome.dataset.year) {
      state.year = Number(welcome.dataset.year);
      state.mode = "upto";
      state.activeEra = null;
      el("year-slider").value = state.year;
      document.querySelector('input[name="tmode"][value="upto"]').checked = true;
    }
    leaveHome();
    window.AtlasReader?.close({ navigate: false });
    showEraOverview();
    updateAll();
    if (mqMobile.matches) sheetOpen(false);
    el("search-input").focus({ preventScroll: true });
  }
  function filterLibrary() {
    const q = AtlasScript.simplified(el("library-search").value).trim().toLowerCase();
    const era = el("library-era").value;
    const aliases = Object.entries(AtlasSearch.aliases)
      .filter(([, values]) => values.some((s) => AtlasScript.simplified(s) === q)).map(([name]) => name);
    let count = 0;
    for (const card of el("story-library-items").children) {
      const group = window.SANGUO_STORY_SCENES?.groups.find(g => g.id === card.dataset.libraryGroup);
      const terms = [card.textContent, ...(group?.guide?.steps || []).map(s => s.title + " " + s.text)];
      const text = AtlasScript.simplified(terms.join(" ")).toLowerCase();
      const matches = (!q || [q, ...aliases].some((term) => text.includes(term))) && (!era || card.dataset.libraryEra === era);
      card.hidden = !matches;
      if (matches) count++;
    }
    const { stars, stories } = Frontispiece.discover(q);
    const topics = el("library-topics");
    topics.replaceChildren();
    function topic(title, detail, href) {
      const link = document.createElement("a");
      link.href = href;
      const note = document.createElement("small");
      note.textContent = detail;
      link.append(title + " ↗", note);
      topics.append(link);
    }
    const hits = q && StarIndex.get(AtlasScript.simplified).find(q);
    for (const hit of hits || []) {
      topic("英雄如星 · " + hit.title, hit.detail, "atlas.html#" + hit.route + "&via=library");
      topics.lastElementChild.dataset.starhit = hit.id;
    }
    for (const [key, title, detail] of stars) {
      topic(title, detail, "atlas.html#" + Frontispiece.starRoutes[key] + "&via=library");
    }
    if (stars.length > 2) {
      const more = document.createElement('details'), heading = document.createElement('summary');
      heading.textContent = "更多看法 · 找人、对读、看时代";
      more.append(heading, ...Array.from(topics.children).slice(1 - stars.length));
      topics.append(more);
    }
    for (const [title, detail, to] of stories) {
      topic(title, detail, to === "stories=city" ? "jingzhou.html" : to.includes("=") ? "atlas.html#" + to : to);
    }
    el("story-library").querySelector(".library-short-route").hidden = !!q;
    el("story-library-resume").hidden = !!q;
    const n = topics.querySelectorAll("a").length;
    topics.hidden = !n;
    el("library-count").textContent = n ? `白话导读 ${count} 段 · 相关入口 ${n} 个（全部时期）` : count ? `${count} 段故事 · 也可从全书原文开始` : "没有找到这段故事，换一个词或阶段试试。";
  }
  function syncGuideMap() {
    const expanded = document.body.classList.contains("guide-map-expanded");
    for (const button of document.querySelectorAll(".guide-map-toggle")) {
      button.textContent = expanded ? "收起地图，继续读" : "展开地图";
      button.setAttribute("aria-expanded", String(expanded));
    }
  }
  window.AtlasExperience = { leaveHome, showHome, explore, filterLibrary, syncGuideMap, isHome: () => home };
  el("btn-welcome").addEventListener("click", (event) => { event.preventDefault(); showHome(); });
  el("btn-atlas").addEventListener("click", explore);
  welcome.addEventListener("click", (event) => {
    if (event.target.closest("[data-explore-atlas]")) explore();
    if (event.target.closest("[data-open-stories]")) openStoryLibrary();
    if (event.target.closest("[data-start-chibi]")) location.href = "journey.html";
    if (event.target.closest("[data-open-book]")) AtlasReader.open({ chapter: 1, full: true, fromHome: true });
  });
  el("library-era").innerHTML = '<option value="">全部阶段</option>' + ERAS.map((era) => `<option value="${era.id}">${era.name}</option>`).join("");
  el("library-era").addEventListener("change", filterLibrary);
  el("library-search").addEventListener("input", async () => {
    filterLibrary();
    try { await AtlasScript.ready(); filterLibrary(); } catch {}
  });
  // Native result buttons support Tab/Enter; arrows also allow fast search selection.
  const searchInput = el("search-input"), searchResults = el("search-results");
  searchInput.addEventListener("keydown", (event) => {
    const buttons = [...searchResults.querySelectorAll("button[data-kind]")];
    if (!searchResults.hidden && buttons.length && ["ArrowDown", "Enter"].includes(event.key)) {
      event.preventDefault(); buttons[0].focus();
      if (event.key === "Enter") buttons[0].click();
    }
  });
  searchResults.addEventListener("keydown", (event) => {
    const buttons = [...searchResults.querySelectorAll("button[data-kind]")];
    const index = buttons.indexOf(document.activeElement);
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      (next < 0 ? searchInput : buttons[Math.min(next, buttons.length - 1)])?.focus();
    }
    if (event.key === "Escape") { searchResults.hidden = true; searchInput.focus(); }
  });
  el("fig-filter").addEventListener("input", async () => {
    try { await AtlasScript.ready(); searchIndex = null; renderFigList(el("fig-filter").value); } catch {}
  });
  el("story-view").addEventListener("click", (event) => {
    if (!event.target.closest(".guide-map-toggle")) return;
    document.body.classList.toggle("guide-map-expanded");
    syncGuideMap();
    requestAnimationFrame(() => { map.invalidateSize(); AtlasGuide.queueFocus(); });
  });
  // The directory is a dialog, so its filters and scroll position are not in the map URL.
  library.addEventListener("click", event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const item = event.target.closest("a[href], [data-library-story], [data-library-resume], [data-library-book]");
    if (!item) return;
    const libraryReturn = {
      q: el("library-search").value, era: el("library-era").value, top: library.scrollTop,
      book: item.hasAttribute("data-library-book"),
      story: item.matches("[data-library-story], [data-library-resume]"),
    };
    history.replaceState({ ...history.state, libraryReturn }, "");
  }, true);
  const startup = new URLSearchParams(initialHash.slice(1));
  const inbound = new URLSearchParams(location.search).has("from");
  if ((!initialHash && !inbound) || (startup.get("view") === "home" && !startup.has("r"))) showHome({ focus: false });
  const savedLibrary = history.state?.libraryReturn;
  if (savedLibrary || startup.get("view") === "library") {
    history.replaceState({ ...history.state, libraryReturn: null }, "");
    if (startup.get("view") === "library") showHome({ focus: false });
    el("library-search").value = savedLibrary?.q ?? startup.get("q") ?? "";
    el("library-era").value = savedLibrary?.era || "";
    openStoryLibrary();
    if (savedLibrary?.book) library.querySelector("[data-library-book]").focus({ preventScroll: true });
    if (savedLibrary) library.scrollTop = savedLibrary.top;
    AtlasScript.ready().then(() => {
      if (!library.open) return;
      filterLibrary();
      if (savedLibrary && el("library-search").value === savedLibrary.q) library.scrollTop = savedLibrary.top;
    }).catch(() => {});
  }
  // Warm the small local conversion component only when search or the directory is used.
  for (const input of [searchInput, el("fig-filter"), el("library-search")]) {
    input.addEventListener("focus", () => AtlasScript.ready().catch(() => {}), { once: true });
  }
})();
