(function (r, f) {
  const e = f();
  if (typeof module === "object") module.exports = e;
  else r.RegisterGame = e;
})(globalThis, function () {
  "use strict";
  const HOUSES = ["柳门", "石井", "染巷", "东埠"],
    CARDS = [
      {
        id: "lan",
        type: "person",
        name: "兰娘",
        text: "阿砚就住在我家紧西边。",
      },
      {
        id: "yan",
        type: "person",
        name: "阿砚",
        text: "几家从西到东依次排开，每家只住一户。",
      },
      {
        id: "he",
        type: "person",
        name: "小禾",
        text: "我家就在四户里最东的一户。",
      },
      {
        id: "tao",
        type: "person",
        name: "陶伯",
        text: "我与兰娘之间，恰好隔着一户人家。",
      },
      {
        id: "comb",
        type: "object",
        name: "木梳",
        text: "记事人说，这把梳子不属于东西两端的人家。",
      },
      {
        id: "fish",
        type: "object",
        name: "鱼形坠",
        text: "它的主人住在木梳主人紧东边。",
      },
      {
        id: "cord",
        type: "object",
        name: "青绳",
        text: "青绳主人住在兰娘以西。",
      },
      {
        id: "seal",
        type: "object",
        name: "陶印",
        text: "陶印主人住在鱼形坠主人以东，而且不是陶伯。",
      },
    ],
    RULES = [
      "阿砚在兰娘紧西边",
      "小禾在最东一户",
      "陶伯与兰娘之间恰隔一户",
      "木梳不在两端",
      "鱼形坠在木梳紧东边",
      "青绳在兰娘以西",
      "陶印在鱼形坠以东，且不是陶伯家",
    ];
  function create() {
    return {
      version: 1,
      actions: [],
      houses: HOUSES.map(() => ({ person: null, object: null })),
      audit: null,
      ending: null,
      confirmed: [],
    };
  }
  function card(id) {
    return CARDS.find((c) => c.id === id);
  }
  function audit(s) {
    const at = (id) =>
        s.houses.findIndex((h) => h.person === id || h.object === id),
      known = (...ids) => ids.every((id) => at(id) >= 0);
    const tests = [
      known("yan", "lan") ? at("yan") + 1 === at("lan") : null,
      known("he") ? at("he") === 3 : null,
      known("tao", "lan") ? Math.abs(at("tao") - at("lan")) === 2 : null,
      known("comb") ? at("comb") !== 0 && at("comb") !== 3 : null,
      known("fish", "comb") ? at("fish") === at("comb") + 1 : null,
      known("cord", "lan") ? at("cord") < at("lan") : null,
      known("seal", "fish", "tao")
        ? at("seal") > at("fish") && at("seal") !== at("tao")
        : null,
    ];
    return {
      tests,
      full: s.houses.every((h) => h.person && h.object),
      valid: tests.every((t) => t === true),
    };
  }
  // Unique solution derived from the displayed seven constraints; verified by all 24×24 bijections.
  const SOLUTION = [
    ["tao", "cord"],
    ["yan", "comb"],
    ["lan", "fish"],
    ["he", "seal"],
  ];
  function conclude(s) {
    const confirmed = s.houses.flatMap((h, i) =>
        h.person === SOLUTION[i][0] && h.object === SOLUTION[i][1] ? [i] : [],
      ),
      n = confirmed.length,
      id =
        n === 4 ? "complete" : n >= 2 ? "several" : n === 1 ? "one" : "waiting";
    return {
      confirmed,
      ending: {
        id,
        title: {
          complete: "门前，终于有人应声",
          several: "几扇门先开了",
          one: "先把一个名字安下",
          waiting: "留白，也是一种认真",
        }[id],
        text: {
          complete:
            "四户的证词与旧物终于对上。你把借住的小名写回完整的名字，巷里传来久违的招呼。天下归于一统，人的日子还要一户户接起来。",
          several:
            "有几户可以确认了，其余仍写作待核。书吏没有替不清楚的事草草落笔，明日还有人带着线索来。",
          one: "先有一户的证词与旧物对上。你记下这次确认，把其余空白留给下一次相认。",
          waiting:
            "这一次没有足够一致的配对。你把试排收好，名簿上的未确认仍然留白；不把猜测写成归家，也是一份照顾。",
        }[id],
      },
    };
  }
  function options(s) {
    return s.ending
      ? []
      : [
          ...CARDS.flatMap((c) =>
            HOUSES.map((_, i) => ({ id: `assign:${c.id}:${i}` })),
          ),
          { id: "check" },
          { id: "finish" },
        ];
  }
  function act(s, id) {
    if (typeof id !== "string" || !options(s).some((o) => o.id === id))
      return s;
    const n = {
      ...s,
      actions: [...s.actions, id],
      houses: s.houses.map((h) => ({ ...h })),
      audit: null,
    };
    if (id === "finish") {
      Object.assign(n, conclude(n));
      return n;
    }
    if (id === "check") {
      n.audit = audit(n);
      if (n.audit.full && n.audit.valid) Object.assign(n, conclude(n));
      return n;
    }
    const [, cid, hi] = id.split(":"),
      c = card(cid),
      i = Number(hi),
      already = n.houses[i][c.type] === cid;
    for (const h of n.houses) if (h[c.type] === cid) h[c.type] = null;
    n.houses[i][c.type] = already ? null : cid;
    return n;
  }
  function save(s) {
    return { version: 1, actions: [...s.actions] };
  }
  function restore(d) {
    if (
      !d ||
      d.version !== 1 ||
      !Array.isArray(d.actions) ||
      d.actions.length > 10000
    )
      throw Error("bad save");
    let s = create();
    for (const a of d.actions) {
      const n = act(s, a);
      if (n === s) throw Error("illegal step");
      s = n;
    }
    return s;
  }
  function undo(s) {
    return restore({ version: 1, actions: s.actions.slice(0, -1) });
  }
  return {
    HOUSES,
    CARDS,
    RULES,
    SOLUTION,
    create,
    card,
    audit,
    conclude,
    options,
    act,
    save,
    restore,
    undo,
  };
});
