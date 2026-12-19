/* A small local index. Existing reading positions and game saves remain authoritative. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    let storage;
    try { storage = root.localStorage; } catch {}
    const book = root.Folio ? location.href : null;
    root.AtlasActivity = api.create(storage, new URL('./', book || document.currentScript.src), undefined, book, id=>root.AtlasStoryGame?.id===id?root.AtlasStoryGame.fragment:'');
  }
})(globalThis, function () {
  const KEY = 'sanguo-recent-activity-v1';
  function create(storage, base = 'https://atlas.invalid/', clock = () => Date.now(), book = null, gameOrigin = () => '') {
    base = new URL(base);
    // Keep the single file self-contained when it is renamed or hosted next to the full edition.
    const storageKey = book ? KEY + '-portable' : KEY;
    let memory = [];
    function safeHref(value) {
      if (typeof value !== 'string' || value.length > 2500) return null;
      try {
        const url = new URL(value, base);
        if (url.origin !== base.origin || url.protocol !== base.protocol || url.host !== base.host) return null;
        const route = url.pathname.slice(base.pathname.length);
        if (!url.pathname.startsWith(base.pathname) || !/^(?:|index\.html|journey\.html|jingzhou\.html|atlas\.html|games\/(cart|alleys|ferry|letter|market|planks|register)\/(?:index\.html)?)$/.test(route)) return null;
        if (url.username || url.password) return null;
        if (book && (route !== 'atlas.html' || url.search || !url.hash)) return null;
        return route + url.search + url.hash;
      } catch { return null; }
    }
    function valid(x) {
      return x && ['reader','guide','journey','game'].includes(x.kind) && typeof x.key === 'string' && x.key.length <= 100 && typeof x.title === 'string' && x.title.length <= 200 && typeof x.detail === 'string' && x.detail.length <= 300 && Number.isFinite(x.updatedAt) && x.updatedAt <= clock() + 60000 && safeHref(x.href) !== null;
    }
    function list() {
      try {
        const raw = storage?.getItem(storageKey);
        if (raw && raw.length < 60000) {
          const value = JSON.parse(raw);
          if (value.version === 1 && Array.isArray(value.items)) memory = value.items.filter(valid).slice(0, 12);
        }
      } catch {}
      return memory.filter(valid).sort((a,b) => b.updatedAt - a.updatedAt);
    }
    function record(input) {
      const href = safeHref(input.href);
      if (href === null) return;
      const x = { ...input, href, updatedAt: clock() };
      if (!valid(x)) return;
      memory = [x, ...list().filter(item => item.key !== x.key)].slice(0, 12);
      try { storage?.setItem(storageKey, JSON.stringify({version:1,items:memory})); } catch { storage = undefined; }
      return x;
    }
    function game(id, state, count, title) {
      if (!state) return;
      const done = !!state.ending;
      record({ key:'game:'+id, kind:'game', title:(done?'查看结局 · ':'继续旅程 · ')+title, detail:done ? state.ending.title : (count > 0 ? `已完成 ${count} 次操作 · 进度保存在本浏览器` : '旅程已保存 · 可在本浏览器继续'), href:`games/${id}/?resume=1` + (gameOrigin(id)||'') });
    }
    function url(href) {
      const target = safeHref(href);
      if (!book) return new URL(target ?? '', base).href;
      const page = new URL(book);
      page.hash = target ? new URL(target, base).hash : 'cover=';
      return page.href;
    }
    return { list, record, game, url };
  }
  return { create, KEY };
});
