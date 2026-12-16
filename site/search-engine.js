/* Search aliases affect discovery only; original names and source text stay intact. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AtlasSearch = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const aliases = Object.freeze({
    诸葛亮: ["孔明", "诸葛孔明", "卧龙"],
    刘备: ["玄德", "刘玄德", "刘皇叔"],
    关羽: ["云长", "关云长", "关公", "美髯公"],
    张飞: ["翼德", "张翼德"],
    赵云: ["子龙", "赵子龙", "常山赵子龙"],
    曹操: ["孟德", "曹孟德"],
    孙权: ["仲谋", "孙仲谋"],
    周瑜: ["公瑾", "周公瑾", "周郎"],
    庞统: ["士元", "庞士元", "凤雏"],
    鲁肃: ["子敬", "鲁子敬"],
    司马懿: ["仲达", "司马仲达"],
    姜维: ["伯约", "姜伯约"],
    马超: ["孟起", "马孟起"],
    黄忠: ["汉升", "黄汉升"],
    吕蒙: ["子明", "吕子明"],
    陆逊: ["伯言", "陆伯言"],
    张辽: ["文远", "张文远"],
    徐晃: ["公明", "徐公明"],
    黄盖: ["公覆", "黄公覆"],
    吕布: ["奉先", "吕奉先"],
    孙策: ["伯符", "孙伯符", "小霸王"],
  });
  function create(data, convert = (text) => text) {
    const normalize = (text) => convert(String(text ?? "").normalize("NFKC"))
      .toLowerCase().replace(/\s+/g, "").trim();
    const figures = new Map();
    for (const event of data.events) {
      for (const name of event.figures || []) {
        if (!figures.has(name)) figures.set(name, []);
        figures.get(name).push(event);
      }
    }
    const rank = (values, query) => values.reduce((best, value) => {
      const text = normalize(value);
      return Math.min(best, text === query ? 0 : text.startsWith(query) ? 1 : text.includes(query) ? 2 : Infinity);
    }, Infinity);
    const figureTerms = (name) => [name, ...(aliases[name] || [])];
    const find = (query) => {
      const q = normalize(query);
      if (!q) return { locations: [], figures: [], events: [] };
      const expanded = [q, ...Object.entries(aliases)
        .filter(([, values]) => values.some((value) => normalize(value) === q))
        .map(([name]) => normalize(name))];
      function sorted(items, terms, tie = () => 0) {
        return items.map((value) => ({ value, score: rank(terms(value), q) }))
          .filter((item) => Number.isFinite(item.score))
          .sort((a, b) => a.score - b.score || tie(a.value, b.value))
          .map((item) => item.value);
      }
      return {
        locations: sorted(data.locations, (l) => [l.name, l.modern, l.id, ...(l.alias || [])]).slice(0, 8),
        figures: sorted([...figures], ([name]) => figureTerms(name), (a, b) => b[1].length - a[1].length).slice(0, 8),
        events: data.events.map((event) => ({ event, score: Math.min(...expanded.map((term) => rank([event.title, event.summary], term))) }))
          .filter((item) => Number.isFinite(item.score))
          .sort((a, b) => a.score - b.score || b.event.importance - a.event.importance || a.event.year - b.event.year)
          .slice(0, 10).map(({ event }) => event),
      };
    };
    return { find, normalize, matchesFigure: (name, q) => Number.isFinite(rank(figureTerms(name), normalize(q))) };
  }
  return { create, aliases };
});
