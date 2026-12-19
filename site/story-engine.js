/* 原文情节索引与跟随状态：无DOM、无网络，可由浏览器或校验工具共用。 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AtlasStoryEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const ROLES = Object.freeze({
    current: "发生地",
    frame: "叙述背景",
    character: "人物所在",
    departure: "出发地",
    destination: "去向",
    history: "旧事提及",
    message: "消息来源",
  });
  const KINDS = new Set(["scene", "aside", "transition"]);
  const validId = (id) =>
    typeof id === "string" && /^[a-z][a-z0-9-]{0,79}$/.test(id);
  function createIndex(source, locations) {
    if (
      !source ||
      source.version !== 1 ||
      !source.edition ||
      !Array.isArray(source.groups)
    )
      throw new Error("情节资料不完整");
    const locs = new Map(locations.map((l) => [l.id, l]));
    const reaches = locations.filter(p => p.readingId && Array.isArray(p.readingChapters));
    const additions = new Map();
    for (const p of locations) for (const [id, role] of Object.entries(p.inGuide || {})) {
      if (!additions.has(id)) additions.set(id, []);
      additions.get(id).push({...role, id: p.id});
    }
    const units = new Map(),
      groups = new Map(),
      compiled = new WeakMap();
    for (const group of source.groups) {
      if (
        group.reviewed === false ||
        !Number.isInteger(group.year) ||
        !validId(group.id) ||
        groups.has(group.id) ||
        !Number.isInteger(group.chapter) ||
        group.chapter < 1 ||
        group.chapter > 120 ||
        !group.units?.length
      )
        throw new Error("情节分组无效");
      groups.set(group.id, group);
      for (const unit of group.units) {
        if (
          !validId(unit.id) ||
          units.has(unit.id) ||
          typeof unit.title !== "string" ||
          !unit.title.trim() ||
          typeof unit.summary !== "string" ||
          !unit.summary.trim() ||
          !KINDS.has(unit.kind) ||
          !Array.isArray(unit.places)
        )
          throw new Error("情节条目无效：" + unit.id);
        const seen = new Set();
        const readingPlaces = unit.places.concat(additions.get(unit.id) || []);
        for (const place of readingPlaces) {
          if (!locs.has(place.id) || !ROLES[place.role] || seen.has(place.id))
            throw new Error("情节地点无效：" + unit.id);
          seen.add(place.id);
        }
        if (
          unit.focus !== null &&
          (!seen.has(unit.focus) ||
            !unit.places.some(
              (p) =>
                p.id === unit.focus && ["current", "frame"].includes(p.role),
            ))
        )
          throw new Error("发生地须有明确角色：" + unit.id);
        for (const link of unit.links || []) {
          if (
            !["message", "movement"].includes(link.kind) ||
            !seen.has(link.from) ||
            !seen.has(link.to) ||
            link.from === link.to ||
            !link.label
          )
            throw new Error("地点关系无效：" + unit.id);
        }
        // Several chapters can refer to different reaches of the same
        // river. Keep the author's wording and the original roles.
        const reach = reaches.find(p => p.readingChapters.includes(group.chapter));
        const fix = id => reach && id === reach.readingId ? reach.id : id;
        const geographic = {
          focus: fix(unit.focus),
          places: readingPlaces.map(p => ({...p, id: fix(p.id)})),
          links: unit.links?.map(l => ({...l, from: fix(l.from), to: fix(l.to)})),
        };
        units.set(unit.id, {
          ...unit,
          ...geographic,
          chapter: group.chapter,
          passage: group.passage,
          group: group.id,
          year: group.year,
          edition: source.edition,
        });
      }
    }
    function compile(chapter) {
      if (compiled.has(chapter)) return compiled.get(chapter);
      if (chapter.edition !== source.edition)
        throw new Error("情节与底本版本不符");
      let total = 0;
      const paragraphs = new Map(
        chapter.paragraphs.map((p) => {
          const value = { ...p, absolute: total };
          total += p.text.length + 1;
          return [p.id, value];
        }),
      );
      function anchor(value) {
        const p = paragraphs.get(value?.paragraph);
        if (!p || !value.quote || ![undefined, "after"].includes(value.edge))
          throw new Error("情节锚点无效");
        const at = p.text.indexOf(value.quote);
        if (at < 0 || p.text.indexOf(value.quote, at + 1) >= 0)
          throw new Error("情节锚句缺失或不唯一：" + value.paragraph);
        const offset = at + (value.edge === "after" ? value.quote.length : 0);
        return Object.freeze({
          paragraph: p.id,
          offset,
          absolute: p.absolute + offset,
        });
      }
      const list = [];
      for (const group of groups.values()) {
        if (group.chapter !== chapter.number) continue;
        const starts = group.units.map((u) => anchor(u.anchor)),
          tail = anchor(group.end);
        starts.forEach((start, i) => {
          const end = starts[i + 1] || tail;
          if (end.absolute <= start.absolute)
            throw new Error("情节锚点次序错误：" + group.id);
          const u = units.get(group.units[i].id);
          list.push(Object.freeze({ ...u, start, end }));
        });
      }
      list.sort((a, b) => a.start.absolute - b.start.absolute);
      for (let i = 1; i < list.length; i++)
        if (list[i].start.absolute < list[i - 1].end.absolute)
          throw new Error("情节区间重叠");
      const byId = new Map(list.map((u) => [u.id, u]));
      const result = Object.freeze({
        units: Object.freeze(list),
        get: (id) => byId.get(id) || null,
        locate(paragraph, offset = 0) {
          const p = paragraphs.get(paragraph);
          if (!p || !Number.isFinite(offset)) return null;
          const point =
            p.absolute + Math.max(0, Math.min(p.text.length, offset));
          let lo = 0,
            hi = list.length - 1,
            found = null;
          while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            if (list[mid].start.absolute <= point) {
              found = list[mid];
              lo = mid + 1;
            } else hi = mid - 1;
          }
          return found && point < found.end.absolute ? found : null;
        },
        related: (id) => list.filter((u) => u.places.some((p) => p.id === id)),
      });
      compiled.set(chapter, result);
      return result;
    }
    return Object.freeze({
      compile,
      get: (id) => units.get(id) || null,
      forChapter: (number) =>
        [...units.values()].filter((u) => u.chapter === number),
      forPassage: (id) => [...units.values()].filter((u) => u.passage === id),
      roles: ROLES,
    });
  }
  function createFollower() {
    let current = null,
      preview = null,
      following = true;
    return Object.freeze({
      read(unit) {
        current = unit || null;
        if (following) preview = null;
      },
      inspect(id) {
        preview = id || null;
        following = false;
      },
      pause() {
        following = false;
      },
      resume() {
        following = true;
        preview = null;
      },
      reset() {
        current = preview = null;
        following = true;
      },
      state: () => ({ current, preview, following }),
    });
  }
  return Object.freeze({ createIndex, createFollower, roles: ROLES });
});
