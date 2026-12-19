(function () {
  "use strict";
  const esc = (v) =>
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
  let durableNotice = "";
  function notify(message) {
    message = message || durableNotice;
    const n = document.getElementById("notice");
    n.textContent = message;
    n.hidden = !message;
  }
  function storeNotify(message) {
    durableNotice = message;
    notify("");
  }
  function dialog(title, html) {
    const d = document.getElementById("panel");
    document.getElementById("panel-title").textContent = title;
    document.getElementById("panel-body").innerHTML = html;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }
  function sourceURL(game, view, paragraph) {
    if (view === "map" && window.GamePath) return "../../" + GamePath.town(game);
    const q = new URLSearchParams({ from: "series", g: game.id, view });
    let hash;
    if (view === "reader") {
      q.set("p", paragraph);
      hash = new URLSearchParams({ m: "era", e: game.era, y: String(game.year), l: game.location, r: String(game.chapter), p: paragraph });
    } else
      hash = new URLSearchParams({
        m: "era",
        e: game.era,
        y: String(game.year),
        l: game.location,
      });
    return "../../?" + q.toString() + "#" + hash.toString();
  }
  function sources(game) {
    return `<section class="sources"><p class="eyebrow">从这一局，回到小说与山河</p><h2>普通人的身影，原文里在哪里？</h2>${game.sources.map((s) => `<article><h3>${esc(s.title)}</h3><blockquote>“${esc(s.display)}”</blockquote><p>${esc(s.note)}</p><a href="${esc(sourceURL(game, "reader", s.paragraph))}" target="_blank" rel="noopener">读第${game.chapter}回这一段 ↗</a></article>`).join("")}<div class="map-context"><b>${game.year}年 · ${esc(game.locationName)}</b><p>主站地图可以查看古今地点与相关大事。本关人物、情节与内部图示为假想推演，不对应可考道路。</p><a class="secondary" href="${esc(sourceURL(game, "map"))}" target="_blank" rel="noopener">去三国地图看${esc(game.locationName)} ↗</a></div><p class="fineprint">引文简体显示；完整原文与底本说明由三国图志阅读器提供。本站注释和引申另列，不属于原文。</p></section>`;
  }
  function store(key, E, maxEndings) {
    let raw = null,
      current = null,
      trophies = [],
      persistent = true;
    function load() {
      try {
        raw = localStorage.getItem(key);
        if (!raw) {
          current = null;
          trophies = [];
          return;
        }
        const d = JSON.parse(raw);
        if (
          d.version !== 1 ||
          !Array.isArray(d.trophies) ||
          d.trophies.length > maxEndings
        )
          throw Error("bad store");
        current = d.current ? E.restore(d.current) : null;
        trophies = d.trophies.map(E.restore).filter((s) => s.ending);
        trophies = [...new Map(trophies.map((s) => [s.ending.id, s])).values()];
      } catch (e) {
        current = null;
        trophies = [];
        if (e.name === "SecurityError") {
          persistent = false;
          storeNotify(
            "此浏览器无法保存进度；本页仍可游玩，刷新或关闭后进度会丢失。",
          );
        } else storeNotify("存档无法读取，已回到开场。新局会建立新的存档。");
      }
    }
    function save(s) {
      current = s;
      const id = key.match(/^sanguomap-(\w+)-v1$/)?.[1];
      const meta = window.AtlasGameCatalog?.games.find(g => g.id === id);
      if (meta && s) window.AtlasActivity?.game(id,s,E.save(s).actions?.length ?? s.log?.length ?? s.manifest?.length ?? s.path?.length ?? 0,meta.title);
      if (s?.ending && !trophies.some((t) => t.ending.id === s.ending.id))
        trophies.push(s);
      if (!persistent) {
        notify("");
        return;
      }
      try {
        raw = JSON.stringify({
          version: 1,
          current: s ? E.save(s) : null,
          trophies: trophies.map(E.save),
        });
        localStorage.setItem(key, raw);
        storeNotify("");
      } catch {
        persistent = false;
        storeNotify(
          "进度暂时无法保存；可以继续游玩，刷新或关闭后这次进度可能丢失。",
        );
      }
    }
    function sync() {
      if (!persistent) return false;
      try {
        if (localStorage.getItem(key) !== raw) {
          load();
          storeNotify("另一页面更新了进度，已载入最新存档。请重新确认操作。");
          return true;
        }
      } catch {
        persistent = false;
        storeNotify("浏览器暂时不允许保存进度，本页仍可继续游玩。");
      }
      return false;
    }
    load();
    return {
      get current() {
        return current;
      },
      get trophies() {
        return trophies;
      },
      save,
      sync,
    };
  }
  async function share(text) {
    if (navigator.share) {
      try {
        await navigator.share({ title: "众生小传 · 三国图志", text });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        notify("挑战文字与链接已复制，不包含你的存档。");
        return;
      } catch {
        /* HTTP fallback */
      }
    }
    dialog(
      "把这一程留给朋友",
      `<p>全选或长按下方文字复制。朋友从同样的条件出发，不读取你的存档。</p><label for="share-text">挑战文字与链接</label><textarea id="share-text" readonly>${esc(text)}</textarea><button class="secondary" type="button" data-common="select">全选文字</button>`,
    );
  }
  document
    .getElementById("close-panel")
    ?.addEventListener("click", () => document.getElementById("panel").close());
  document.getElementById("panel")?.addEventListener("click", (e) => {
    if (e.target.closest('[data-common="select"]')) {
      const t = document.getElementById("share-text");
      t.focus();
      t.select();
    }
  });
  window.AtlasGames = Object.freeze({
    esc,
    notify,
    dialog,
    sourceURL,
    sources,
    store,
    share,
  });
})();
