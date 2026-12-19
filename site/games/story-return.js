(function () {
  "use strict";
  const S = window.AtlasSideData,
    id = document.currentScript?.dataset.storyId,
    g = S?.get(id);
  if (!g) return;
  const q = new URLSearchParams(location.search),
    activeKey = "sanguomap-side-active-v1:" + id;
  const map = !q.has("side") && GamePath.caller(location.hash);
  const fragment = map ? GamePath.fragment(map.value) : "";
  const site = "../../";
  const town = site + GamePath.town(g);
  const read = site + GamePath.page(g);
  let token = q.get("side") === id ? q.get("back") : null;
  try {
    if (q.get("side") === id) {
      if (S.context(token, id)) sessionStorage.setItem(activeKey, token);
      else sessionStorage.removeItem(activeKey);
    } else if (map || q.has("challenge") || q.has("night") || q.has("weather") || q.has("wagon") || q.has("alley"))
      sessionStorage.removeItem(activeKey);
    else token = sessionStorage.getItem(activeKey);
  } catch {}
  const c = S.context(token, id),
    escape = (v) =>
      String(v).replace(
        /[&<>"']/g,
        (ch) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[ch],
      );
  function back(view) {
    if (c) {
      const p = new URLSearchParams({
        from: "side",
        sid: id,
        back: token,
        view,
      });
      return "../../?" + p + c.hash;
    }
    return "../../" + S.url(g, view === "story" ? "story" : "reader");
  }
  const sourceName = c?.entry === "reader" ? "原文" : new URLSearchParams(c?.hash?.slice(1) || "").has("s") ? "故事" : "地图";
  const sourceLabel = c ? "回到刚才的" + sourceName : "读对应原文";
  const bar = document.createElement("nav");
  bar.className = "story-game-return";
  bar.setAttribute("aria-label", "番外与原著");
  bar.innerHTML = `<span>第${g.chapter}回番外 · ${escape(g.title)}</span><div><a href="${escape(back("story"))}">${c ? "回到番外" : "先读番外引子"}</a><a href="${escape(back("back"))}">${sourceLabel} →</a></div>`;
  if (map) {
    bar.classList.add("from-map");
    bar.innerHTML = `<span>虚构番外 · ${escape(g.marker)}</span><a href="${read}">读第 ${g.chapter} 回原段 →</a>`;
  }
  document.querySelector(".masthead").after(bar);
  const masthead = document.querySelector(".masthead"),
    origin = masthead.querySelector("a"),
    caption = masthead.querySelector("span");
  if (c && origin) {
    origin.href = back("back");
    origin.textContent = "← " + sourceName;
    origin.setAttribute(
      "aria-label",
      sourceLabel,
    );
  }
  if (map && origin) {
    origin.href = site + map.href;
    origin.textContent = "← " + GamePath.label(map, g);
    origin.classList.add("map-origin");
    origin.setAttribute("aria-label", "回到" + GamePath.label(map, g));
    // Return through the current tab's history if that exact map is still
    // behind the menu. A cold link always has an ordinary href to fall back on.
    origin.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button || !window.navigation?.currentEntry) return;
      const nav = window.navigation, entries = nav.entries(), here = nav.currentEntry.index;
      const dest = new URL(origin.href);
      for (let i = here - 1; i >= 0 && here - i <= 3; --i) {
        if (!entries[i]?.url) break;
        const url = new URL(entries[i].url);
        if (url.origin !== dest.origin || url.pathname !== dest.pathname) break;
        if (AtlasAddress.capture(url.hash) === map.value) {
          e.preventDefault();history.go(i - here);return;
        }
        if (!new URLSearchParams(url.hash.slice(1)).has("open")) break;
      }
    });
    document.querySelector('a[href="#game-main"]')?.addEventListener("click", (e) => {
      e.preventDefault();document.getElementById("game-main").focus();
    });
  }
  if (caption) {
    caption.classList.add("story-masthead-caption");
    if (map) caption.textContent = g.locationName + " · 番外";
    else caption.innerHTML = `<a href="${escape(back("story"))}" title="${escape(g.title)}">番外 · ${escape(g.marker)}</a>`;
  }
  function update() {
    bar.classList.toggle(
      "is-playing",
      !!document.querySelector("#game-main .run-head"),
    );
    const link = document.querySelector('#game-main .small-link[href="../../"]');
    if (link && map) {
      link.href = town;
      link.textContent = "看 " + g.year + " 年的" + g.locationName + " ↗";
    }
    const result = document.querySelector("#game-main .result");
    if (!result || result.querySelector(".story-game-echo")) return;
    const e = document.createElement("section");
    e.className = "story-game-echo";
    e.innerHTML = `<p class="story-echo-kicker">番外这一程 · 回到三国图志</p><h2>${escape(g.title)}</h2><p>${escape(g.echo)}</p><p class="story-echo-question">${escape(g.question)}</p><div><a class="story-return-primary" href="${escape(back("back"))}">${c ? sourceLabel : "接着读第" + g.chapter + "回"} →</a><a href="${escape(back("story"))}">再读番外引子</a></div><small>本次结果属于虚构番外。原著摘引与本站续写分别标注。</small>`;
    if (map) {
      const row = e.querySelector("div");
      row.innerHTML = `<a class="story-return-primary" href="${town}">看 ${g.year} 年的${escape(g.locationName)} →</a><a href="${read}">读第 ${g.chapter} 回原段</a>`;
    }
    if(id==='market'||id==='register'){
      const link=document.createElement('a');
      link.className='story-return-primary';link.href='../../atlas.html#homes=old-'+id;
      link.textContent='在《江上人家》接读这一局 →';
      e.querySelector('div').append(link);
      result.querySelector('.result-card')?.after(e);
      return;
    }
    const source = result.querySelector(".sources,.source-note");
    if (source) source.before(e);
    else result.append(e);
  }
  new MutationObserver(update).observe(document.getElementById("game-main"), {
    childList: true,
    subtree: true,
  });
  update();
  window.AtlasStoryGame = { id, hasReturnContext: !!(c || map), fragment, path: location.pathname + fragment };
})();
