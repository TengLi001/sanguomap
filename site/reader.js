/* 站内原文精读：固定底本、稳定段落、独立编注与可恢复阅读状态。 */
(() => {
  "use strict";
  const el = (id) => document.getElementById(id);
  const safe = (value) =>
    String(value ?? "").replace(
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
  const originalHash =
    typeof initialHash === "string" ? initialHash : location.hash;
  const cache = new Map();
  let metadata = null,
    annotations = null,
    eventLinks = null,
    catalogPromise = null;
  let opened = false,
    chapter = null,
    scene = null,
    full = true,
    paragraphId = null,
    token = 0,
    loadingChapter = false;
  let returnFocus = null,
    lastOptions = null,
    scrollTimer = null;
  let fontSize = 19,
    positions = {},
    eventContext = null;
  let readingScope = "chapter";
  try {
    const saved = JSON.parse(
      localStorage.getItem("sanguo-reading-positions") || "{}",
    );
    if (saved && typeof saved === "object" && !Array.isArray(saved))
      positions = saved;
  } catch {}
  const positionKey = () =>
    chapter
      ? `${chapter.edition}:${chapter.number}:${scene?.id || "full"}`
      : "";
  try {
    fontSize = Math.max(
      16,
      Math.min(25, Number(localStorage.getItem("sanguo-reading-font")) || 19),
    );
  } catch {}
  const shell = document.createElement("section");
  shell.id = "reader";
  shell.hidden = true;
  shell.setAttribute("role", "dialog");
  shell.setAttribute("aria-modal", "true");
  shell.setAttribute("aria-labelledby", "reader-title");
  shell.innerHTML = `<header class="reader-header"><button id="reader-close" class="reader-back">← 纸本地图</button><div class="reader-brand"><span>三国图志 / 原文精读</span><h2 id="reader-title">展卷</h2></div><div class="reader-tools"><div class="reader-script-choice" role="group" aria-label="阅读字形" data-script-control><button data-reader-script="hans" aria-pressed="true">简体</button><button data-reader-script="hant" aria-pressed="false">繁體</button></div><button id="reader-smaller" aria-label="缩小字号">A−</button><button id="reader-larger" aria-label="放大字号">A＋</button><button data-paper-ink>摘句</button><button id="reader-share" aria-label="分享此段" title="分享此段">分享此段 ↗</button></div></header>
  <nav class="reader-controls" aria-label="原文阅读导航"><label class="reader-select-label">回目<select id="reader-chapters" aria-label="选择回目"></select></label><button id="reader-scope">展开整回</button><label class="reader-paragraph-label">段落<select id="reader-paragraphs" aria-label="跳转段落"></select></label><span id="reader-edition">简体显示 · 底本保留</span><button id="reader-map-toggle" aria-expanded="false" aria-controls="reader-map-panel">看地点 ⌖</button></nav>
  <div class="reader-mobile-tabs" role="tablist" aria-label="精读视图"><button id="reader-text-tab" role="tab" aria-selected="true">原文</button><button data-paper-ink>摘句</button><button id="reader-notes-tab" role="tab" aria-selected="false">注释与延伸</button><button id="reader-map-mobile" aria-expanded="false" aria-controls="reader-map-panel">看地点 ⌖</button></div>
  <div class="reader-layout"><main id="reader-scroll" tabindex="0" aria-label="小说原文"><div id="reader-text"></div></main><aside id="reader-aside"><nav class="reader-aside-tabs" role="tablist" aria-label="阅读辅助"><button id="reader-aside-notes" role="tab" aria-selected="true">注释与延伸</button><button id="reader-aside-map" role="tab" aria-selected="false">地图</button></nav><div id="reader-notes" aria-label="注释与延伸"></div><section id="reader-map-panel" hidden aria-label="阅读地图"></section></aside></div>
  <footer class="reader-footer"><button id="reader-prev">← 上一回</button><span id="reader-progress">正在载入</span><button id="reader-next">下一回 →</button></footer><div id="reader-status" role="status" aria-live="polite"></div>`;
  document.body.appendChild(shell);
  shell.style.setProperty("--reader-font", fontSize + "px");

  const readerMap = createReaderMap({
    container: el("reader-map-panel"),
    onExplore: exploreLocation,
    onReadUnit: readStoryUnit,
  });
  let storyReader = null,
    unitPositions = {},
    libraryOrigin = false,
    guideOrigin = false,
    homeOrigin = false;
  function backLabel() {
    if (libraryOrigin) return "返回故事目录";
    if (history.state?.readerReturn?.stars) return "回到英雄如星";
    const caller=window.AtlasJourneyReturn?.origin;
    if (caller) return caller.p.has("stars") ? caller.label : caller.p.has("actor") ? caller.p.get("actor")+" · 地图原段" : "地图原段";
    if (history.state?.readerReturn?.room) return "返回上一页";
    if (guideOrigin) return "返回这幕故事";
    if (homeOrigin) return "返回首页";
    return "纸本地图";
  }
  const scriptNotice = document.createElement("div");
  scriptNotice.id = "reader-script-notice";
  scriptNotice.hidden = true;
  scriptNotice.setAttribute("role", "status");
  shell.querySelector(".reader-controls").after(scriptNotice);
  scriptNotice.addEventListener("click", (event) => {
    if (event.target.closest("[data-script-retry]")) watchScript(token);
  });
  let scriptFailure = false;
  function watchScript(request) {
    scriptFailure = false;
    scriptNotice.hidden = AtlasScript.isReady();
    if (AtlasScript.isReady()) return;
    scriptNotice.textContent = "先显示底本原字，简繁转换载入中…";
    AtlasScript.ready().then(
      () => {
        if (request !== token || !opened) return;
        const anchor = readingAnchor() || mobileReader.getAnchor(),
          unit = storyReader?.current()?.id,
          noteScroll = el("reader-notes").scrollTop;
        scriptNotice.hidden = true;
        if (loadingChapter) return;
        renderText();
        if (unit) storyReader?.select(unit);
        restoreReadingAnchor(anchor);
        el("reader-notes").scrollTop = noteScroll;
        mapContext();
        el("reader-status").textContent = "原文已载入";
      },
      () => {
        if (request !== token || !opened) return;
        scriptFailure = true;
        scriptNotice.hidden = false;
        scriptNotice.innerHTML =
          "简繁转换暂未载入，当前显示底本原字。<button data-script-retry>重试字形</button>";
        if (!loadingChapter) applyScript();
      },
    );
  }
  const guideContext = document.createElement("div");
  guideContext.id = "reader-guide-context";
  guideContext.hidden = true;
  shell.querySelector(".reader-controls").after(guideContext);
  guideContext.addEventListener("click", (e) => {
    const b = e.target.closest("[data-reader-guide]");
    if (b) window.AtlasGuide?.openFromUnit(b.dataset.readerGuide);
  });
  function updateGuideContext() {
    const unit = storyReader?.current();
    const show = !!unit && !guideOrigin && !!window.AtlasGuide;
    guideContext.hidden = !show;
    if (show && guideContext.dataset.unit !== unit.id) {
      guideContext.dataset.unit = unit.id;
      guideContext.innerHTML = `<span>这段在讲“${safe(unit.title)}”</span><button data-reader-guide="${safe(unit.id)}">先看白话故事与地图 →</button>`;
    }
    el("reader-close").textContent = "← " + backLabel();
    if (shell.dataset.view !== "notes") el("reader-mobile-back").textContent = "‹ " + backLabel();
  }
  document.addEventListener("atlas-guide-ready", updateGuideContext);
  try {
    const saved = JSON.parse(
      localStorage.getItem("sanguo-reading-units-v1") || "{}",
    );
    if (saved && typeof saved === "object" && !Array.isArray(saved))
      unitPositions = saved;
  } catch {}
  function setupStoryReader() {
    if (storyReader || !window.AtlasStoryIndex || !window.createReaderStory)
      return storyReader;
    storyReader = createReaderStory({
      shell,
      textRoot: el("reader-text"),
      scrollRoot: el("reader-scroll"),
      onRead: readStoryUnit,
      onMap: () => setMapOpen(true),
    });
    return storyReader;
  }
  function readStoryUnit(id) {
    if (!opened || loadingChapter) return;
    let unit = storyReader?.get(id);
    if (!unit) return;
    if (!storyReader.target(id) && scene) {
      full = true;
      renderText();
      unit = storyReader.get(id);
    }
    if (mobileReader.isMobile()) setMapOpen(false);
    readerMap.followStory?.();
    showView("text");
    jump(unit.start.paragraph, { unit: id });
  }
  function storyReady() {
    if (!setupStoryReader() || !opened || !chapter || loadingChapter) return;
    const anchor = readingAnchor();
    renderText();
    storyReader.atParagraph(paragraphId);
    if (
      lastOptions?.unit &&
      storyReader.get(lastOptions.unit)?.start.paragraph === paragraphId
    )
      readStoryUnit(lastOptions.unit);
    else {
      restoreReadingAnchor(anchor);
      mapContext();
    }
  }
  document.addEventListener("atlas-story-ready", storyReady);
  document.addEventListener(document.currentScript?.dataset.paper ? "paper-ready" : "DOMContentLoaded", () => {
    if (!storyReader) storyReady();
  });

  const mobileReader = createMobileReader({
    shell,
    onClose: close,
    onText: () => {
      setMapOpen(false);
      showView("text");
      mobileReader.focusBack();
    },
    onCloseMap: () => setMapOpen(false),
    captureAnchor: readingAnchor,
    restoreAnchor: restoreReadingAnchor,
  });
  function refreshMobileReader() {
    mobileReader.update({
      chapter: chapter?.number,
      paragraphId,
      total: chapter?Bookends.total(chapter):0,
      fontSize,
      view: shell.dataset.view || "text",
      backLabel: backLabel(),
      loading: loadingChapter,
    });
  }
  function restoreReadingAnchor(anchor) {
    if (!anchor) return;
    if (!el("reader-scroll").getClientRects().length) {
      mobileReader.deferAnchor(anchor);
      return;
    }
    positionLock = true;
    clearTimeout(scrollTimer);
    const sceneTarget = anchor.unit && storyReader?.target(anchor.unit);
    const target = sceneTarget || document.getElementById(anchor.id);
    storyReader?.ensureTail();
    if (target)
      el("reader-scroll").scrollTop +=
        target.getBoundingClientRect().top -
        el("reader-scroll").getBoundingClientRect().top -
        (sceneTarget ? anchor.unitOffset : anchor.offset);
    requestAnimationFrame(() => {
      positionLock = false;
    });
  }

  async function json(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const r = await fetch(url, { signal: controller.signal });
      if (!r.ok) throw new Error(`读取失败（HTTP ${r.status}）`);
      return await r.json();
    } catch (error) {
      if (controller.signal.aborted)
        throw new Error("网络响应较慢，请重试；已读进度会保留");
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  function catalog() {
    if (!catalogPromise)
      catalogPromise = Promise.all([
        json("data/reading/index.json"),
        json("data/reading/chibi-notes.json"),
        json("data/reading/event-links.json"),
      ])
        .then(([m, n, l]) => {
          if (m.chapters?.length !== 120 || n.edition !== m.edition)
            throw new Error("原文版本不匹配");
          metadata = m;
          annotations = n;
          eventLinks = l;
          el("reader-chapters").innerHTML = m.chapters
            .map(
              (c) =>
                `<option value="${c.number}">第${c.number}回 · ${safe(c.title)}</option>`,
            )
            .join("");
        })
        .catch((e) => {
          catalogPromise = null;
          throw e;
        });
    return catalogPromise;
  }
  async function loadChapter(number) {
    if (!cache.has(number))
      cache.set(
        number,
        json(`data/reading/${String(number).padStart(3, "0")}.json`)
          .then((c) => {
            if (c.number !== number || !c.paragraphs?.length)
              throw new Error("回目数据不完整");
            return c;
          })
          .catch((e) => {
            cache.delete(number);
            throw e;
          }),
      );
    return cache.get(number);
  }
  function showView(view) {
    if (view === "notes") mobileReader.rememberAnchor();
    shell.dataset.view = view;
    el("reader-text-tab").setAttribute("aria-pressed", String(view === "text"));
    el("reader-notes-tab").setAttribute(
      "aria-pressed",
      String(view === "notes"),
    );
    refreshMobileReader();
  }
  function sourceHTML(key) {
    const source = annotations.sources[key];
    return source
      ? `<a href="${safe(source.url)}" target="_blank" rel="noopener noreferrer">${safe(source.title)} ↗</a>`
      : "";
  }
  function scenesForChapter() {
    return annotations.passages.filter((p) => p.chapter === chapter.number);
  }
  function currentNotes() {
    return [...(scene ? [scene] : scenesForChapter()).flatMap((p) => p.notes), ...(window.AtlasEditorial?.notes || []).filter(n => n.chapter === chapter.number)];
  }
  let geoAliases = new Map(),
    geoPattern = null,
    positionLock = false;
  const relatedEvents = () =>
    DATA.events.filter((e) =>
      eventLinks[e.id]?.chapters.includes(chapter.number),
    );
  function prepareGeonyms() {
    const ids = new Set(relatedEvents().map((e) => e.locationId));
    for (const loc of DATA.locations)
      if (loc.readingChapters?.includes(chapter.number)) ids.add(loc.id);
    for (const unit of window.AtlasStoryIndex?.forChapter(chapter.number) || [])
      for (const place of unit.places) ids.add(place.id);
    const candidates = new Map();
    for (const loc of DATA.locations.filter((l) => ids.has(l.id))) {
      const localWord = loc.readingWord && loc.readingChapters?.includes(chapter.number) ? [loc.readingWord] : [];
      for (const name of [loc.name, ...(loc.alias || []), ...localWord]) {
        for (const alias of new Set([
          name,
          AtlasScript.simplified(name),
          AtlasScript.traditional(name),
        ])) {
          if (alias.length < 2) continue;
          if (!candidates.has(alias)) candidates.set(alias, new Set());
          candidates.get(alias).add(loc.id);
        }
      }
    }
    geoAliases = new Map(
      [...candidates]
        .filter(([, ids]) => ids.size === 1)
        .map(([name, ids]) => [name, [...ids][0]]),
    );
    const escapePattern = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    geoPattern = geoAliases.size
      ? new RegExp(
          [...geoAliases.keys()]
            .sort((a, b) => b.length - a.length)
            .map(escapePattern)
            .join("|"),
          "g",
        )
      : null;
  }
  function renderParagraph(p) {
    if(p.id===Bookends.credit)
      return '<section class="reader-paragraph bookCredit" id="'+p.id+'" data-paragraph="'+p.id+'">'+Bookends.ending(p.text,safe)+'</section>';
    const spans = currentNotes()
      .filter((n) => n.paragraphId === p.id)
      .map((n) => ({ at: p.text.indexOf(n.term), length: n.term.length, n }))
      .filter((s) => s.at >= 0);
    if (geoPattern) {
      geoPattern.lastIndex = 0;
      for (const match of p.text.matchAll(geoPattern)) {
        const at = match.index,
          length = match[0].length;
        if (!spans.some((s) => at < s.at + s.length && at + length > s.at))
          spans.push({ at, length, location: geoAliases.get(match[0]) });
      }
    }
    spans.sort((a, b) => a.at - b.at);
    let cursor = 0;
    const parts = [];
    for (const span of spans) {
      if (span.at < cursor) continue;
      const before = p.text.slice(cursor, span.at);
      const prefix = before.match(/[「『（【《〈“‘]+$/)?.[0] || "";
      const after = span.at + span.length;
      const suffix =
        p.text.slice(after).match(/^[，。！？；：、」』）】》〉”’]+/)?.[0] ||
        "";
      parts.push(safe(before.slice(0, before.length - prefix.length)));
      const word = safe(p.text.slice(span.at, after));
      const button = span.n
        ? `<button class="reader-term" data-reader-note="${safe(span.n.id)}" aria-label="${safe(span.n.term)}的${safe(span.n.kind)}注释">${word}</button>`
        : `<button class="reader-place-term" data-reader-map-location="${safe(span.location)}" aria-label="在阅读地图查看${word}">${word}</button>`;
      // 注释按钮与相邻中文标点同排，避免逗号单独落在下一行开头。
      parts.push(
        `<span class="reader-annotated-word">${safe(prefix)}${button}${safe(suffix)}</span>`,
      );
      cursor = after + suffix.length;
    }
    parts.push(safe(p.text.slice(cursor)));
    const selected = scene && p.id >= scene.startId && p.id <= scene.endId;
    return `<section class="reader-paragraph ${selected ? "is-selected" : ""}" id="${p.id}" data-paragraph="${p.id}"><button class="reader-anchor" data-reader-paragraph="${p.id}" aria-label="定位并分享第${Number(p.id.split("p")[1])}段">${Number(p.id.split("p")[1])}</button><p data-original-script>${parts.join("")}</p></section>`;
  }
  function mapContext() {
    updateGuideContext();
    if (!chapter || !eventLinks) return;
    window.AtlasSideStories?.readerChanged({
      chapter: chapter.number,
      paragraphId,
    });
    readerMap.updateContext({
      chapter: chapter.number,
      paragraphId: paragraphId || "",
      passages: scenesForChapter(),
      events: relatedEvents(),
      storyUnit: storyReader?.current() || null,
      storyUnits: storyReader?.units() || [],
    });
  }
  // Ranges survive inline annotations and do not add characters or break
  // place links. Recreate after conversion because the text nodes change.
  function atlasCitation(focus=false){
    const value=window.AtlasJourneyReturn?.cite;
    if(!value||!chapter)return;
    const id=value.split('.')[0],p=el(id)?.querySelector('p[data-original-script]');
    const line=chapter.paragraphs.find(a=>a.id===id);
    const pairs=AtlasAddress.spans(value,line);
    const highlights=window.CSS?.highlights;
    highlights?.delete('atlas-citation');
    if(!pairs.length||!p)return;
    const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
    const spans=[];
    let i=0;
    for(let node;node=walker.nextNode();){
      spans.push({node,start:i,end:i+node.length});
      i+=node.length;
    }
    const ranges=[];
    for(const [start,length] of pairs){
      const word=AtlasScript.text(line.text.slice(start,start+length),true);
      const a=AtlasScript.text(line.text.slice(0,start),true).length,b=a+word.length;
      const first=spans.find(n=>n.end>a),last=spans.find(n=>n.end>=b);
      if(!first||!last||p.textContent.slice(a,b)!==word)continue;
      const range=new Range();
      range.setStart(first.node,a-first.start);
      range.setEnd(last.node,b-last.start);
      ranges.push(range);
    }
    if(!ranges.length)return;
    if(highlights&&window.Highlight)highlights.set('atlas-citation',new Highlight(...ranges));
    if(focus&&id===paragraphId){
      const paper=el('reader-scroll');
      paper.scrollTop+=ranges[0].getBoundingClientRect().top-paper.getBoundingClientRect().top-20;
    }
  }
  function applyScript() {
    storyReader?.refreshLabels();
    refreshMobileReader();
    const pendingLabel = scriptFailure
      ? "底本原字 · 字形待重试"
      : "底本原字 · 字形载入中";
    el("reader-edition").textContent = !AtlasScript.isReady()
      ? pendingLabel
      : AtlasScript.getMode() === "hans"
        ? "简体显示 · 底本保留"
        : "繁体显示 · 底本原字";
    const line = shell.querySelector(".reader-edition-line");
    if (line)
      line.textContent = `${!AtlasScript.isReady() ? pendingLabel : AtlasScript.getMode() === "hans" ? "简体转换显示" : "正文保留底本原字"} · Project Gutenberg #23950 · 注释与导读独立列示`;
    AtlasScript.apply(shell);
    atlasCitation();
  }
  function readingAnchor() {
    const top = el("reader-scroll").getBoundingClientRect().top;
    const current = [
      ...el("reader-text").querySelectorAll("[data-paragraph]"),
    ].find((p) => p.getBoundingClientRect().bottom > top + 2);
    if (!current) return null;
    const anchor = {
      id: current.id,
      offset: current.getBoundingClientRect().top - top,
    };
    const unit = storyReader?.current(),
      marker = unit && storyReader.target(unit.id);
    if (marker && unit.start.paragraph === current.id) {
      anchor.unit = unit.id;
      anchor.unitOffset = marker.getBoundingClientRect().top - top;
    }
    return anchor;
  }
  async function changeScript(mode) {
    const anchor = readingAnchor() || mobileReader.getAnchor();
    await AtlasScript.setMode(mode);
    if (!opened) return;
    positionLock = true;
    clearTimeout(scrollTimer);
    applyScript();
    readerMap.refresh();
    restoreReadingAnchor(anchor);
    requestAnimationFrame(() => {
      positionLock = false;
    });
    sync();
  }
  let mapReturnFocus = null;
  function setMapOpen(open, locationId) {
    if (open && (!chapter || loadingChapter)) return;
    if (open && !readerMap.isOpen()) mapReturnFocus = document.activeElement;
    shell.classList.toggle("reader-map-open", !!open);
    el("reader-map-toggle").setAttribute("aria-expanded", String(!!open));
    el("reader-map-mobile").setAttribute("aria-expanded", String(!!open));
    el("reader-aside-map").setAttribute("aria-selected", String(!!open));
    el("reader-aside-notes").setAttribute("aria-selected", String(!open));
    if (open) {
      showView("text");
      mapContext();
      readerMap.show(locationId).catch(() => {
        el("reader-status").textContent = "地图暂未载入，可收起后继续阅读";
      });
    } else {
      const restoreFocus =
        readerMap.isOpen() &&
        el("reader-map-panel").contains(document.activeElement);
      readerMap.hide();
      if (
        restoreFocus &&
        mapReturnFocus?.isConnected &&
        mapReturnFocus.getClientRects().length
      )
        mapReturnFocus.focus({ preventScroll: true });
    }
  }
  function exploreLocation(locationId, event) {
    const resume = {
      chapter: chapter.number,
      scene: scene?.id,
      paragraph: paragraphId,
      full,
      event: eventContext?.id,
      unit: storyReader?.current()?.id,
      anchor: readingAnchor(),
      fromGuide: guideOrigin,
      guideIndex: guideOrigin ? storyIndex : null,
      guideUnit: guideOrigin ? storyReader?.current()?.id : null,
    };
    saveReturn(resume);
    close({ navigate: false });
    exitStory();
    if (event) {
      state.year = event.year;
      state.mode = "window";
      state.activeEra = null;
      document.querySelector("#year-slider").value = state.year;
      document.querySelector('input[name="tmode"][value="window"]').checked =
        true;
      updateAll();
    }
    selectLocation(locationId, { pan: true });
    returnBar.hidden = false;
  }
  let returnOptions = null;
  const returnBar = document.createElement("div");
  returnBar.id = "reader-return";
  returnBar.hidden = true;
  returnBar.innerHTML =
    '<button id="reader-continue">↖ 继续阅读</button><button id="reader-return-dismiss" aria-label="关闭继续阅读提示">×</button>';
  document.querySelector("#map-wrap").appendChild(returnBar);
  function saveReturn(options) {
    returnOptions = options;
    el("reader-continue").textContent = `↖ 继续阅读 · 第${options.chapter}回`;
    try {
      sessionStorage.setItem("sanguo-reader-return", JSON.stringify(options));
    } catch {}
  }
  try {
    const saved = JSON.parse(
      sessionStorage.getItem("sanguo-reader-return") || "null",
    );
    if (
      saved &&
      Number.isInteger(saved.chapter) &&
      saved.chapter >= 1 &&
      saved.chapter <= 120
    ) {
      saveReturn(saved);
      returnBar.hidden = false;
    }
  } catch {}
  el("reader-continue").addEventListener("click", () => {
    if (returnOptions) {
      if (returnOptions.fromGuide && Number.isInteger(returnOptions.guideIndex)) { startStory(returnOptions.guideIndex); window.AtlasGuide?.select(returnOptions.guideUnit); }
      open(returnOptions);
    }
  });
  el("reader-return-dismiss").addEventListener("click", () => {
    returnBar.hidden = true;
    returnOptions = null;
    try {
      sessionStorage.removeItem("sanguo-reader-return");
    } catch {}
  });

  function refreshChapterChoices() {
    el("reader-chapters").innerHTML = metadata.chapters.map(c => `<option value="${c.number}">第${c.number}回 · ${safe(c.title)}</option>`).join('');
  }
  function renderText() {
    refreshChapterChoices();
    prepareGeonyms();
    const paragraphs = full
      ? chapter.paragraphs
      : chapter.paragraphs.filter(
          (p) => p.id >= scene.startId && p.id <= scene.endId,
        );
    el("reader-title").textContent = scene
      ? scene.title
      : eventContext?.title || `第${chapter.number}回`;
    el("reader-text").innerHTML =
      `<header class="reader-page-heading"><div class="reader-eyebrow">${scene ? "核对选段 / CLOSE READING" : "本回全文 / ORIGINAL TEXT"}</div><h1>第${chapter.number}回</h1><h3 data-original-script>${safe(chapter.title)}</h3><p>${safe(scene ? scene.intro : "按回阅读原文；回目与事件的关联采用本站事件记录。")}</p><div class="reader-edition-line">底本原字 · Project Gutenberg #23950 · 注释与导读独立列示</div></header>${paragraphs.map(renderParagraph).join("")}<div class="reader-text-end">${full ? chapter.number===120?"全书终":"本回终" : "选段终 · 可展开整回继续阅读"}</div><nav class="reader-end-nav" aria-label="继续阅读"><button data-reader-prev ${chapter.number === 1 ? "disabled" : ""}>← 上一回</button><button data-reader-next ${chapter.number === 120 ? "disabled" : ""}>下一回 →</button></nav><details class="reader-source"><summary>底本与编注说明</summary><p>${safe(metadata.editorialNote)}</p><p>${safe(metadata.source.credit)}</p><a href="${safe(metadata.source.url)}" target="_blank" rel="noopener noreferrer">查阅底本来源 ↗</a> · <a href="data/reading/source.txt" target="_blank" rel="noopener">完整底本与许可</a></details>`;
    for(const id of [Bookends.lyric,Bookends.verse])Bookends.typeset(el(id)?.querySelector('p[data-original-script]'),id);
    if(lastOptions.bookEdge&&el(lastOptions.paragraph))
      el(lastOptions.paragraph).insertAdjacentHTML('beforeend','<button class="reader-jz" data-credit-return>回到卷末 ↩</button>');
    const at={
      1:['c001-p014','life=0','从桃园出发，跟刘备走一生'],
      40:['c040-p019','stories=letter','跟宋忠走一程，看看消息怎样到达新野'],
      50:['c050-p019','stories=oldfriend','慢读华容道，谁最后赶到？'],
      85:['c085-p014','life=16','回望刘备走过的十七站']
    }[chapter.number];
    if(at)el(at[0])?.insertAdjacentHTML('beforeend','<a class="reader-jz" href="atlas.html#'+at[1]+'">'+at[2]+' ↗</a>');
    // Keep the earlier passage in place, outside the offset-sensitive original text.
    if (chapter.number === 41) {
      el('c041-p009')?.insertAdjacentHTML('beforeend',
        '<details class="reader-jz"><summary>孔明上一次说“为家”，说的是哪里？</summary>' +
        '<small>第三十八回 · 第 8 段 · 隆中</small>' +
        '<blockquote data-original-script>先取荊州為家，後即取西川建基業</blockquote>' +
        '在隆中，孔明谈的是立足荆州。到了襄阳城外，他给刘备指出一个具体去处，江陵。</details>');
    }
    // Offer the precise scene only on paragraphs with a witnessed long-scroll source.
    if(!history.state?.readerReturn?.stars){
      const {byRef}=StarIndex.get(AtlasScript.simplified);
      for(const para of paragraphs){
        const hits=byRef.get(chapter.number+'.'+Number(para.id.split('-p')[1]));
        const p=el(para.id);
        if(!hits||!p)continue;
        let host=p;
        if(hits.length>1){
          host=document.createElement('details');
          host.className='reader-jz';
          const summary=document.createElement('summary');
          summary.textContent='英雄如星 · 同一段里的 '+hits.length+' 个视角';
          host.append(summary);p.append(host);
        }
        for(const hit of hits){
          const link=document.createElement('a');
          link.className='reader-jz';link.href='atlas.html#'+hit.route+'&via=reader';
          link.textContent=(hits.length===1?'英雄如星 · ':'')+hit.title+' ↗';
          host.append(link);
        }
      }
    }
    if (chapter.number === 76) {
      el('c076-p015')?.insertAdjacentHTML('beforeend',
        '<a class="reader-jz" href="jingzhou.html#at=city">跟着家书回营 · 读《荆州，谁的家？》 ↗</a>');
    }
    el("reader-chapters").value = chapter.number;
    el("reader-paragraphs").innerHTML = paragraphs
      .map(
        (p) =>
          `<option value="${p.id}">${p.id===Bookends.credit?"卷末 · 版本说明":"第"+Number(p.id.split("p")[1])+"段"}</option>`,
      )
      .join("");
    // A late script conversion rebuilds the options after jump() has run.
    // Keep the selected paragraph and its visible marker aligned with the text.
    if (paragraphId && paragraphs.some(p => p.id === paragraphId)) {
      el("reader-paragraphs").value = paragraphId;
      el(paragraphId)?.classList.add("is-current");
    }
    el("reader-scope").hidden = !scene;
    el("reader-scope").textContent = full ? "只读选段" : "展开整回";
    el("reader-prev").disabled = chapter.number === 1;
    el("reader-next").disabled = chapter.number === 120;
    renderNotes();
    setupStoryReader()?.mount(chapter);
    applyScript();
    mapContext();
  }
  function sceneChooser() {
    return `<section class="reader-related"><h3>赤壁六段精读</h3>${annotations.passages.map((p) => `<button data-reader-scene="${p.id}" class="${scene?.id === p.id ? "active" : ""}"><span>0${p.story + 1}</span>${safe(p.title.split("：")[0])}<small>第${p.chapter}回</small></button>`).join("")}</section>`;
  }
  function renderNotes() {
    const notes = currentNotes();
    let content = eventContext
      ? `<section class="reader-event-context"><span>从地图纪事进入</span><h3>${safe(eventContext.title)}</h3><small>${eventContext.year} 年 · ${safe(locById.get(eventContext.locationId)?.name || "")}</small><p>${safe(eventContext.summary)}</p><div>${eventLinks[eventContext.id].chapters.map((n) => `<button data-read-chapter="${n}">第${n}回 ↗</button>`).join("")}</div></section>`
      : "";
    content += `<div class="reader-aside-heading"><span>随文笺注</span><small>本站编注 · ${notes.length} 条</small></div>`;
    if (!notes.length)
      content += `<section class="reader-empty-note"><h3>从原文继续读下去</h3><p>本回提供完整原文和相关事件。精确选段与逐词笺注正逐步补充；可结合本回地图纪事阅读。</p></section>`;
    for (const n of notes)
      content += `<article class="reader-note-card" id="${n.id}"><div><span class="reader-note-kind">${safe(n.kind)}</span><button data-reader-paragraph="${n.paragraphId}">第${n.paragraph}段 ↖</button></div><h3>${safe(n.term)}</h3><p>${safe(n.body)}</p><div class="reader-note-links">${n.figure ? `<button data-reader-figure="${safe(n.figure)}">人物列传：${safe(n.figure)} ↗</button>` : ""}${n.location ? `<button data-reader-location="${safe(n.location)}">看此地的位置 ⌖</button>` : ""}${n.source ? sourceHTML(n.source) : ""}</div></article>`;
    const chosen = scene ? [scene] : scenesForChapter();
    for (const p of chosen) {
      content += `<section class="reader-extension"><div class="reader-aside-heading"><span>文学解读</span><small>本站导读 · 文本分析</small></div>${p.analysis.map((a) => `<article><h3>${safe(a.title)}</h3><p>${safe(a.body)}</p></article>`).join("")}<div class="reader-aside-heading"><span>史料对读</span><small>原典有据 · 留意叙述层次</small></div><article><h3>${safe(p.history.title)}</h3><blockquote>${safe(p.history.quote)}</blockquote><p>${safe(p.history.body)}</p><div class="reader-citations">${p.history.sources.map(sourceHTML).join("")}</div></article><div class="reader-question"><span>再想一步</span><p>${safe(p.question)}</p></div></section>`;
    }
    const allRelated = relatedEvents();
    const related = AtlasEditorial.chapterEvents(DATA.events, eventLinks, chapter.number, readingScope, readingEvents().map(e => e.id));
    content += `<section class="reader-related"><h3>本回地图纪事 <small>${related.length} 件</small></h3><div class="reader-time-scope" role="group" aria-label="纪事时间范围"><button data-reading-scope="chapter" aria-pressed="${readingScope === 'chapter'}">本回全部 · ${allRelated.length}</button><button data-reading-scope="map" aria-pressed="${readingScope === 'map'}">沿用地图时间</button></div><p>${safe(readingScope === 'chapter' ? '按本回内容列出，不受地图时间筛选影响。' : readingTimeLabel())}</p>${!related.length ? '<p>这一时间范围内没有本回纪事，可切换“本回全部”。</p>' : ''}${related.map(e => `<button data-reader-event-location="${safe(e.id)}"><span>${e.year}</span>${safe(e.title)}<small>↗</small></button>`).join('')}</section>${scenesForChapter().length ? sceneChooser() : ""}<div class="reader-notes-credit">小说原文、本站编注、文学导读和史料对读分别呈现。原文保留底本异体与可能的录入讹误。</div>`;
    el("reader-notes").innerHTML = content;
    window.AtlasSideStories?.readerChanged({
      chapter: chapter.number,
      paragraphId,
    });
  }
  function writeHash(params) {
    if (!opened || !chapter) return;
    params.set("r", String(chapter.number));
    if (homeOrigin) params.set("via","home");
    if (scene) params.set("rp", scene.id);
    if (paragraphId) params.set("p", paragraphId);
    if (storyReader?.current()) params.set("ru", storyReader.current().id);
    if (scene && full) params.set("rf", "1");
  }
  function sync() {
    if (!opened || !chapter) return;
    if (paragraphId) {
      positions[positionKey()] = paragraphId;
      try {
        localStorage.setItem(
          "sanguo-reading-positions",
          JSON.stringify(positions),
        );
      } catch {}
    }
    if (!loadingChapter && paragraphId) {
      const unit = storyReader?.current();
      if (unit) unitPositions[positionKey()] = unit.id;
      else if (storyReader?.units().length) delete unitPositions[positionKey()];
      try {
        localStorage.setItem(
          "sanguo-reading-units-v1",
          JSON.stringify(unitPositions),
        );
      } catch {}
    }
    const p = new URLSearchParams(location.hash.slice(1));
    for (const k of ["r", "rp", "p", "rf", "ru"]) p.delete(k);
    if(p.get('view')==='library'||p.get('library')==='1'){
      for(const k of ['library','q','era','page'])p.delete(k);
    }
    p.delete("view");
    writeHash(p);
    window.AtlasJourneyReturn?.writeHash(p);
    AtlasNavigation.write(location.pathname + location.search + "#" + p);
    if(!loadingChapter && paragraphId){
      const ref=chapter.number+"."+Number(paragraphId.split("p")[1]);
      Notebook.remember({ref});
      paperLabel(ref);
    }
    if (!loadingChapter && paragraphId && full) window.Leaf?.set(chapter.number+"."+Number(paragraphId.split("p")[1]));
    if (!loadingChapter && paragraphId) window.AtlasActivity?.record({key:"reader:"+chapter.number,kind:"reader",title:paragraphId===Bookends.credit?"原文 · 回到卷末":`继续原文 · 第${chapter.number}回第${Number(paragraphId.split("p")[1])}段`,detail:AtlasScript.simplified(chapter.title),href:(new URLSearchParams(location.search).get("from") === "reflection" ? "?from=reflection&game=letter" : "")+"#"+p});
  }
  function jump(id, { persist = true, unit = null } = {}) {
    let target = document.getElementById(id);
    if (!target || !el("reader-text").contains(target)) return;
    paragraphId = id;
    if (unit) storyReader?.select(unit);
    else storyReader?.atParagraph(id);
    el("reader-text")
      .querySelectorAll(".is-current")
      .forEach((n) => n.classList.remove("is-current"));
    target.classList.add("is-current");
    storyReader?.ensureTail();
    const paper = el("reader-scroll");
    paper.scrollTop += target.getBoundingClientRect().top -
      paper.getBoundingClientRect().top - 20;
    // A later paragraph inside a scene must remain the scroll target.
    const anchor =
      unit &&
      storyReader?.get(unit)?.start.paragraph === id &&
      storyReader.target(unit);
    if (anchor)
      el("reader-scroll").scrollTop +=
        anchor.getBoundingClientRect().top -
        el("reader-scroll").getBoundingClientRect().top -
        20;
    el("reader-paragraphs").value = id;
    el("reader-progress").textContent =
      `第${chapter.number}回 · ${Bookends.label(chapter,id)}`;
    if (persist) sync();
    mapContext();
    applyScript();
  }
  function setChapterControlsPending(pending) {
    shell.setAttribute("aria-busy", String(pending));
    for (const id of [
      "reader-prev",
      "reader-next",
      "reader-scope",
      "reader-paragraphs",
      "reader-share",
      "reader-map-toggle",
      "reader-map-mobile",
      "reader-aside-map",
    ])
      el(id).disabled = pending;
  }
  async function open(options = {}) {
    // Chapter changes stay in the same reading session, including its return target.
    if (!opened) {
      libraryOrigin = !!(history.state?.libraryReturn?.book || history.state?.readerReturn?.library);
      guideOrigin = !!options.fromGuide;
      homeOrigin = !guideOrigin && (!!options.fromHome || !!window.AtlasExperience?.isHome());
    }
    window.AtlasExperience?.leaveHome();
    if (options.event) options = { ...options, event: DATA.eventAliases?.[options.event] || options.event };
    const corrected = DATA.events.find(e => e.id === options.event);
    if (corrected?.sourceParagraph && !options.paragraph) options = { ...options, paragraph: corrected.sourceParagraph };
    readingScope = "chapter";
    clearTimeout(scrollTimer);
    mobileReader.closeTools({ restoreFocus: false });
    lastOptions = { ...options };
    updateGuideContext();
    const request = ++token;
    loadingChapter = true;
    watchScript(request);
    storyReader?.clear();
    setChapterControlsPending(true);
    if (!opened) {
      stopPlay();
      returnFocus = document.activeElement;
      opened = true;
      shell.hidden = false;
      document.getElementById("app").inert = true;
      mobileReader.focusBack();
    }
    returnBar.hidden = true;
    try {
      sessionStorage.removeItem("sanguo-reader-return");
    } catch {}
    setMapOpen(false);
    showView("text");
    el("reader-status").textContent = "原文载入中";
    mobileReader.focusBack();
    el("reader-text").innerHTML =
      '<div class="reader-loading" role="status">原文展卷中…</div>';
    el("reader-notes").innerHTML = "";
    const slowNotice = setTimeout(() => {
      if (request === token) {
        el("reader-status").textContent =
          "正在载入，网络较慢时可先返回，稍后重试";
        const hint = el("reader-text").querySelector(".reader-loading");
        if (hint) hint.textContent = "正在取回本回原文与字形，请稍候…";
      }
    }, 1800);
    try {
      // Known chapter requests begin fetching immediately, alongside catalog and script resources.
      const hinted = Number(
        options.chapter ||
          window.AtlasStoryIndex?.get(options.unit)?.chapter ||
          window.AtlasStoryIndex?.forPassage(options.scene)?.[0]?.chapter ||
          (options.event &&
            CHAPTERS.find((c) => c.events.some((e) => e.id === options.event))
              ?.num),
      );
      const early =
        Number.isInteger(hinted) && hinted >= 1 && hinted <= 120
          ? loadChapter(hinted).then(
              (data) => ({ data }),
              (error) => ({ error }),
            )
          : null;
      await catalog();
      if (request !== token) return;
      let requested = options.scene
        ? annotations.passages.find((p) => p.id === options.scene)
        : null;
      if (options.event) {
        const link = eventLinks[options.event];
        if (!link) throw new Error("未找到该事件的回目");
        requested =
          annotations.passages.find((p) => p.events.includes(options.event)) ||
          requested;
        options.chapter = options.chapter || link.chapters[0];
      }
      const number = Number(requested?.chapter ?? options.chapter ?? 1);
      if (!Number.isInteger(number) || number < 1 || number > 120)
        throw new Error("回目应在1至120之间");
      const prepared = number === hinted ? await early : null;
      if (prepared?.error) throw prepared.error;
      const data = prepared?.data || (await loadChapter(number));
      if (request !== token) return;
      chapter = data;
      scene = requested;
      full = !scene || !!options.full;
      eventContext = options.event
        ? DATA.events.find((e) => e.id === options.event)
        : null;
      if (scene) {
        const first = chapter.paragraphs.find((p) => p.id === scene.startId),
          last = chapter.paragraphs.find((p) => p.id === scene.endId);
        if (
          !first?.text.startsWith(scene.startQuote) ||
          !last?.text.endsWith(scene.endQuote)
        )
          throw new Error("选段与当前底本不符");
      }
      loadingChapter = false;
      setChapterControlsPending(false);
      renderText();
      el("reader-scroll").scrollTop = 0;
      el("reader-notes").scrollTop = 0;
      const remembered =
        options.paragraph || (!options.event && positions[positionKey()]);
      const valid =
        remembered && chapter.paragraphs.some((p) => p.id === remembered);
      paragraphId = valid
        ? remembered
        : scene?.startId || chapter.paragraphs[0].id;
      if (
        scene &&
        !full &&
        (paragraphId < scene.startId || paragraphId > scene.endId)
      )
        paragraphId = scene.startId;
      // Resolve the scene before saving, including when the reader closes before the next frame.
      const savedUnit = unitPositions[positionKey()];
      const requestedUnit =
        options.unit ||
        (storyReader?.get(savedUnit)?.start.paragraph === paragraphId
          ? savedUnit
          : null);
      let targetUnit =
        requestedUnit &&
        storyReader?.target(requestedUnit) &&
        storyReader.get(requestedUnit);
      if (options.unit && targetUnit) {
        readerMap.followStory?.();
        // Honor an explicit paragraph within the selected unit; fall back for
        // absent, hidden, or out-of-unit targets. Existing unit-only links
        // continue to begin at the exact scene anchor.
        const inside =
          options.paragraph === paragraphId &&
          paragraphId >= targetUnit.start.paragraph &&
          (paragraphId < targetUnit.end.paragraph ||
            (paragraphId === targetUnit.end.paragraph &&
              targetUnit.end.offset > 0));
        // A saved guide can predate a later scroll. An explicit paragraph
        // sent by the atlas takes priority over a stale guide on a cold visit.
        if (!inside && valid && options.paragraph && window.AtlasJourneyReturn?.origin)
          targetUnit = null;
        else if (!inside) paragraphId = targetUnit.start.paragraph;
      }
      if (targetUnit) storyReader.select(targetUnit.id);
      else storyReader?.atParagraph(paragraphId);
      sync();
      requestAnimationFrame(() => {
        if (request === token) {
          jump(paragraphId, { unit: targetUnit?.id });
          if (!valid && !targetUnit && !options.unit)
            el("reader-scroll").scrollTop = 0;
          if (options.anchor) restoreReadingAnchor(options.anchor);
          else if (options.paragraph===paragraphId) atlasCitation(true);
          el("reader-status").textContent = "原文已载入";
        }
      });
    } catch (e) {
      if (request !== token) return;
      setChapterControlsPending(true);
      shell.setAttribute("aria-busy", "false");
      el("reader-text").innerHTML =
        `<div class="reader-error"><h3>原文暂未载入</h3><p>${safe(e.message)}</p><button data-reader-retry>重新载入</button><button data-reader-close>${backLabel()}</button></div>`;
      el("reader-status").textContent = "原文载入失败，可重试";
    } finally {
      clearTimeout(slowNotice);
    }
  }
  function close({ navigate = true } = {}) {
    if (!opened) return;
    mobileReader.closeTools({ restoreFocus: false });
    clearTimeout(scrollTimer);
    sync();
    setMapOpen(false);
    ++token;
    opened = false;
    shell.hidden = true;
    shell.setAttribute("aria-busy", "false");
    document.getElementById("app").inert = false;
    window.AtlasGuide?.resume(guideOrigin);
    if (typeof settleMapViewportFocus === "function") settleMapViewportFocus();
    const p = new URLSearchParams(location.hash.slice(1));
    for (const k of ["r", "rp", "p", "rf", "ru", "via"]) p.delete(k);
    if (navigate && history.state?.readerReturn?.source) {
      AtlasNavigation.returnTo(history.state.readerReturn.source);
      return;
    }
    if (navigate && window.AtlasJourneyReturn?.origin) {
      location.replace(AtlasJourneyReturn.origin.href);
      return;
    }
    if (navigate && homeOrigin && !guideOrigin) {
      AtlasNavigation.returnTo("#view=home");
      // A shared link may have no preceding home entry.
      if (location.hash === "#view=home") AtlasExperience.showHome();
      return;
    }
    const destination = location.pathname + location.search + (p.toString() ? "#" + p : "#view=atlas");
    if (navigate) AtlasNavigation.returnTo(destination);
    else AtlasNavigation.write(destination, { replace: true });
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }
  function selectNote(id) {
    const card = document.getElementById(id);
    if (!card) return;
    el("reader-notes")
      .querySelectorAll(".is-active")
      .forEach((n) => n.classList.remove("is-active"));
    card.classList.add("is-active");
    setMapOpen(false);
    showView("notes");
    card.scrollIntoView({ block: "start", behavior: "auto" });
    el("reader-status").textContent =
      "已打开注释：" + card.querySelector("h3").textContent;
  }
  function changeFont(delta) {
    const anchor = readingAnchor() || mobileReader.getAnchor();
    fontSize = Math.max(16, Math.min(25, fontSize + delta));
    shell.style.setProperty("--reader-font", fontSize + "px");
    try {
      localStorage.setItem("sanguo-reading-font", fontSize);
    } catch {}
    refreshMobileReader();
    restoreReadingAnchor(anchor);
    applyScript();
  }
  el("reader-notes").addEventListener("click", (event) => {
    const scope = event.target.closest('[data-reading-scope]');
    if (scope) { readingScope = scope.dataset.readingScope === 'map' ? 'map' : 'chapter'; renderNotes(); applyScript(); el('reader-notes').querySelector(`[data-reading-scope="${readingScope}"]`).focus(); }
    const link = event.target.closest('[data-reader-event-location]');
    const item = link && DATA.events.find(e => e.id === link.dataset.readerEventLocation);
    if (item) exploreLocation(item.locationId, item);
  });
  el("reader-close").addEventListener("click", close);
  el("reader-chapters").addEventListener("change", (e) =>
    open({ chapter: Number(e.target.value) }),
  );
  el("reader-paragraphs").addEventListener("change", (e) =>
    jump(e.target.value),
  );
  el("reader-scope").addEventListener("click", () => {
    if (loadingChapter || !chapter || !scene) return;
    const unit = storyReader?.current()?.id;
    full = !full;
    renderText();
    jump(paragraphId || scene.startId, { unit });
  });
  el("reader-prev").addEventListener("click", () => {
    if (!loadingChapter && chapter && chapter.number > 1)
      open({ chapter: chapter.number - 1 });
  });
  el("reader-next").addEventListener("click", () => {
    if (!loadingChapter && chapter && chapter.number < 120)
      open({ chapter: chapter.number + 1 });
  });
  el("reader-smaller").addEventListener("click", () => changeFont(-1));
  el("reader-larger").addEventListener("click", () => changeFont(1));
  el("reader-text-tab").addEventListener("click", () => {
    setMapOpen(false);
    showView("text");
  });
  el("reader-notes-tab").addEventListener("click", () => {
    setMapOpen(false);
    showView("notes");
  });
  for (const id of [
    "reader-map-toggle",
    "reader-map-mobile",
    "reader-aside-map",
  ])
    el(id).addEventListener("click", () => setMapOpen(!readerMap.isOpen()));
  el("reader-aside-notes").addEventListener("click", () => {
    setMapOpen(false);
    showView("notes");
  });
  el("reader-map-close").addEventListener("click", () => setMapOpen(false));
  shell.querySelectorAll("[data-reader-script]").forEach((button) =>
    button.addEventListener("click", () =>
      changeScript(button.dataset.readerScript).catch(() => {
        el("reader-status").textContent = "字形切换失败，请重试";
      }),
    ),
  );
  function paperLabel(ref){
    const saved=Notebook.list().some(x=>x.ref===ref);
    shell.querySelectorAll('[data-paper-ink]').forEach(b=>b.textContent=saved?'已摘':ref==='120.48'?'版本':'摘句');
  }
  shell.querySelectorAll('[data-paper-ink]').forEach(b=>b.addEventListener('click',()=>{
    if(!opened||!chapter||loadingChapter||!paragraphId)return;
    if(paragraphId===Bookends.credit&&!Notebook.list().some(x=>x.ref==='120.48'))return Bookends.version(shell);
    const params=new URLSearchParams(location.hash.slice(1));
    const preferred=eventContext?.year??(params.get('j')==='world'?Number(params.get('js')):undefined);
    const {year,years}=Leaf.mapDates(SANGUO_DATA.events,eventLinks,chapter.number,preferred);
    const p=Number(paragraphId.split('p')[1]);
    Ink.excerpt({ch:chapter,p,year,years,cn:AtlasScript.simplified,after:message=>{
      paperLabel(chapter.number+'.'+p);el('reader-status').textContent=message;
    }});
  }));
  el("reader-share").addEventListener("click", async () => {
    if (loadingChapter || !chapter) return;
    sync();
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard");
      await navigator.clipboard.writeText(location.href);
      el("reader-status").textContent = "此段链接已复制";
      el("reader-share").textContent = "已复制 ✓";
    } catch {
      el("reader-status").textContent = "复制地址栏链接即可分享此段";
      el("reader-share").textContent = "复制地址栏链接";
    }
    setTimeout(() => {
      el("reader-share").textContent = "分享此段 ↗";
    }, 2400);
  });
  el("reader-scroll").addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    if (positionLock) return;
    scrollTimer = setTimeout(() => {
      if (!opened || !chapter || positionLock) return;
      const top = el("reader-scroll").getBoundingClientRect().top;
      const paragraphs = [
        ...el("reader-text").querySelectorAll("[data-paragraph]"),
      ];
      const current = paragraphs.find(
        (p) => p.getBoundingClientRect().bottom > top + 50,
      );
      if (current) {
        paragraphId = current.id;
        storyReader?.fromScroll(paragraphId);
        el("reader-paragraphs").value = paragraphId;
        el("reader-progress").textContent =
          `第${chapter.number}回 · ${Bookends.label(chapter,paragraphId)}`;
        sync();
        mapContext();
        applyScript();
      }
    }, 180);
  });
  function warmReader(e) {
    const control = e.target.closest?.(
      "[data-read-chapter],[data-read-event],[data-read-passage],[data-read-unit],[data-guide-read]",
    );
    if (!control || navigator.connection?.saveData) return;
    const number = Number(
      control.dataset.readChapter ||
        window.AtlasStoryIndex?.get(
          control.dataset.readUnit || control.dataset.guideRead,
        )?.chapter ||
        window.AtlasStoryIndex?.forPassage(control.dataset.readPassage)?.[0]
          ?.chapter ||
        (control.dataset.readEvent &&
          CHAPTERS.find((c) =>
            c.events.some((ev) => ev.id === control.dataset.readEvent),
          )?.num),
    );
    catalog().catch(() => {});
    AtlasScript.ready().catch(() => {});
    if (Number.isInteger(number) && number >= 1 && number <= 120)
      loadChapter(number).catch(() => {});
  }
  document.addEventListener("pointerover", warmReader, { passive: true });
  document.addEventListener("focusin", warmReader);
  document.addEventListener("touchstart", warmReader, { passive: true });
  document.addEventListener("click", (e) => {
    const edge=e.target.closest('#reader [data-book-edge]');
    if(edge){
      const target=Bookends.edges[edge.dataset.bookEdge];
      if(target)open({chapter:target.chapter,paragraph:target.id,bookEdge:true});
      return;
    }
    if(e.target.closest('#reader [data-credit-return]')){
      open({chapter:120,paragraph:Bookends.credit});return;
    }
    const chapterStep = e.target.closest(
      "[data-reader-prev],[data-reader-next]",
    );
    if (chapterStep && !chapterStep.disabled && chapter && !loadingChapter) {
      open({
        chapter:
          chapter.number +
          (chapterStep.hasAttribute("data-reader-next") ? 1 : -1),
      });
      return;
    }
    const storyUnit = e.target.closest("[data-read-unit]");
    if (storyUnit) {
      const unit = window.AtlasStoryIndex?.get(storyUnit.dataset.readUnit);
      if (unit)
        open({
          chapter: unit.chapter,
          scene: unit.passage,
          unit: unit.id,
          paragraph: unit.anchor.paragraph,
        });
      return;
    }
    const placeTerm = e.target.closest("[data-reader-map-location]");
    if (placeTerm) {
      setMapOpen(true, placeTerm.dataset.readerMapLocation);
      return;
    }
    const event = e.target.closest("[data-read-event]");
    if (event) {
      open({ event: event.dataset.readEvent });
      return;
    }
    const passage = e.target.closest("[data-read-passage]");
    if (passage) {
      open({ scene: passage.dataset.readPassage });
      return;
    }
    const ch = e.target.closest("[data-read-chapter]");
    if (ch) {
      open({ chapter: Number(ch.dataset.readChapter) });
      return;
    }
    const term = e.target.closest("[data-reader-note]");
    if (term) {
      selectNote(term.dataset.readerNote);
      return;
    }
    const pid = e.target.closest("[data-reader-paragraph]");
    if (pid) {
      if (
        !el("reader-text").querySelector(
          `[id="${pid.dataset.readerParagraph}"]`,
        ) &&
        scene
      ) {
        full = true;
        renderText();
      }
      showView("text");
      jump(pid.dataset.readerParagraph);
      return;
    }
    const other = e.target.closest("[data-reader-scene]");
    if (other) {
      open({ scene: other.dataset.readerScene });
      return;
    }
    const loc = e.target.closest("[data-reader-location]");
    if (loc) {
      setMapOpen(true, loc.dataset.readerLocation);
      return;
    }
    const figure = e.target.closest("[data-reader-figure]");
    if (figure) {
      close({ navigate: false });
      openFigure(figure.dataset.readerFigure);
      return;
    }
    if (e.target.closest("[data-reader-retry]")) open(lastOptions);
    if (e.target.closest("[data-reader-close]")) close();
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (!opened || window.AtlasSideStories?.isOpen() || document.querySelector('.inkDialog[open]')) return;
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        if (mobileReader.isToolsOpen()) mobileReader.closeTools();
        else if (readerMap.isOpen()) setMapOpen(false);
        else if (mobileReader.isImmersive() && shell.dataset.view === "text")
          mobileReader.setImmersive(false);
        else close();
        return;
      }
      if (e.key === "Tab") {
        const focusable = [
          ...mobileReader
            .focusScope()
            .querySelectorAll(
              'button:not(:disabled),a[href],select,[tabindex="0"]',
            ),
        ].filter(
          (n) =>
            !n.hidden &&
            !n.closest("[inert]") &&
            n.getClientRects().length &&
            getComputedStyle(n).visibility !== "hidden",
        );
        const first = focusable[0],
          last = focusable.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    true,
  );
  window.AtlasReader = {
    storyLinks: async () => { await catalog(); return {links:eventLinks,chapters:metadata.chapters}; },
    prepare: (number) => {
      if (navigator.connection?.saveData) return Promise.resolve();
      return Promise.allSettled([
        catalog(),
        AtlasScript.ready(),
        loadChapter(number),
      ]);
    },
    open,
    close,
    isOpen: () => opened,
    writeHash,
    captureSideContext: () => ({
      chapter: chapter?.number,
      scene: scene?.id,
      full,
      paragraph: paragraphId,
      script: AtlasScript.getMode(),
      anchor: readingAnchor() || mobileReader.getAnchor(),
      immersive: mobileReader.isImmersive(),
      unit: storyReader?.current()?.id,
      fromGuide: guideOrigin,
    }),
    restoreSideContext: async (c) => {
      if (
        !c ||
        !Number.isInteger(c.chapter) ||
        c.chapter < 1 ||
        c.chapter > 120
      )
        return;
      await open({
        chapter: c.chapter,
        scene: c.scene,
        full: !!c.full,
        paragraph: c.paragraph,
        unit: c.unit,
        fromGuide: !!c.fromGuide,
        anchor: c.anchor,
      });
      if (!opened || loadingChapter) return;
      if (
        ["hans", "hant"].includes(c.script) &&
        AtlasScript.getMode() !== c.script
      )
        await changeScript(c.script);
      showView("text");
      mobileReader.setImmersive(!!c.immersive);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      restoreReadingAnchor(c.anchor);
      sync();
    },
    getState: () => ({
      opened,
      chapter: chapter?.number,
      scene: scene?.id,
      full,
      paragraphId,
      script: AtlasScript.getMode(),
      scriptReady: AtlasScript.isReady(),
      loading: loadingChapter,
      fromGuide: guideOrigin,
      narrative: storyReader?.current()
        ? {
            id: storyReader.current().id,
            title: storyReader.current().title,
            focus: storyReader.current().focus,
            kind: storyReader.current().kind,
          }
        : null,
      map: readerMap.getState(),
      mobile: {
        active: mobileReader.isMobile(),
        immersive: mobileReader.isImmersive(),
        tools: mobileReader.isToolsOpen(),
      },
    }),
  };
  const startup = new URLSearchParams(originalHash.slice(1));
  if (startup.has("r"))
    window.AtlasReader.ready = open({
      chapter: Number(startup.get("r")),
      scene: startup.get("rp"),
      paragraph: startup.get("p"),
      full: startup.get("rf") === "1",
      unit: startup.get("ru"),
      fromGuide: startup.has("s"),
      fromHome: startup.get("via") === "home" && !startup.has("s"),
    });
})();
