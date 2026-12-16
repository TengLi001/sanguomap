(function (r, f) {
  const e = f();
  if (typeof module === "object") module.exports = e;
  else r.PlankGame = e;
})(globalThis, function () {
  "use strict";
  const COLS = 5,
    ROWS = 4,
    START = 15,
    EXIT = 14,
    CHECK = 7,
    TOOL = 3,
    ROCKS = [6, 8, 11, 18, 19],
    STOCK = { S: 5, L: 3 },
    PORTS = {
      S: [
        [0, 2],
        [1, 3],
      ],
      L: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
      ],
    },
    DIRS = [
      [-1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
    ];
  function create() {
    return { version: 1, actions: [], board: {}, ending: null, route: [] };
  }
  function used(s, t) {
    return Object.values(s.board).filter((x) => x.type === t).length;
  }
  function port(s, i) {
    return i === START
      ? [0, 1, 3]
      : i === EXIT
        ? [0, 1, 3]
        : s.board[i]
          ? PORTS[s.board[i].type][s.board[i].rot]
          : [];
  }
  function neighbor(i, d) {
    const r = Math.floor(i / 5) + DIRS[d][0],
      c = (i % 5) + DIRS[d][1];
    return r < 0 || r >= 4 || c < 0 || c >= 5 ? -1 : r * 5 + c;
  }
  function routes(s) {
    const found = [];
    function walk(i, path) {
      if (i === EXIT) {
        found.push(path);
        return;
      }
      for (const d of port(s, i)) {
        const n = neighbor(i, d);
        if (n < 0 || path.includes(n) || !port(s, n).includes((d + 2) % 4))
          continue;
        walk(n, [...path, n]);
      }
    }
    walk(START, [START]);
    return found;
  }
  function evaluate(s) {
    const rs = routes(s),
      rank = (p) => (p.includes(CHECK) ? (p.includes(TOOL) ? 3 : 2) : 1);
    const route = rs.sort((a, b) => rank(b) - rank(a))[0] || [],
      score = route.length ? rank(route) : 0;
    return {
      route,
      ending: {
        id: ["unfinished", "bypass", "connected", "all"][score],
        title: [
          "先在图上留一道记号",
          "路通了，还差一次停靠",
          "一车粮，稳稳过了",
          "工具与粮车一起到达",
        ][score],
        text: [
          "粮车还走不通。看看相邻板端是否接上、弯角是否转对；可以回到试走前继续搭。",
          "两岸接通了，但车没有经过标记的检查点。通路之外，也要记得途中停靠的约定。",
          "这条路接上了，粮车经过检查点再到对岸。你把一段难走的路，变成了可以反复走的路。",
          "经过检查点，也经过工具棚。车到了，修补用的工具也捎到了。木匠的本事，是让明日的路仍能继续。",
        ][score],
      },
    };
  }
  function options(s) {
    if (s.ending) return [];
    const a = [];
    for (let i = 0; i < 20; i++) {
      if (i === START || i === EXIT || ROCKS.includes(i)) continue;
      if (s.board[i]) a.push({ id: "remove:" + i });
      else
        for (const t of ["S", "L"])
          if (used(s, t) < STOCK[t])
            for (let rot = 0; rot < PORTS[t].length; rot++)
              a.push({ id: `place:${t}:${i}:${rot}` });
    }
    a.push({ id: "finish" });
    return a;
  }
  function act(s, id) {
    if (typeof id !== "string" || !options(s).some((o) => o.id === id))
      return s;
    const n = { ...s, actions: [...s.actions, id], board: { ...s.board } };
    const [kind, type, cell, rot] = id.split(":");
    if (kind === "place") n.board[cell] = { type, rot: Number(rot) };
    else if (kind === "remove") delete n.board[type];
    else Object.assign(n, evaluate(n));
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
      throw Error("invalid save");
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
    COLS,
    ROWS,
    START,
    EXIT,
    CHECK,
    TOOL,
    ROCKS,
    STOCK,
    PORTS,
    DIRS,
    create,
    used,
    port,
    neighbor,
    routes,
    evaluate,
    options,
    act,
    save,
    restore,
    undo,
  };
});
