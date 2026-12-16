(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AlleyGame = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";
  const VERSION = 1,
    SIZE = 5,
    LIMIT = 14,
    START = 20,
    EXIT = 4,
    DOOR = 12,
    BOOK = 1;
  const WALLS = [6, 8, 16],
    PEOPLE = [
      { cell: 5, id: 1, name: "秦婶" },
      { cell: 18, id: 2, name: "小满" },
    ];
  const WAVES = [
    { turn: 0, cells: [24] },
    { turn: 5, cells: [23, 19] },
    { turn: 8, cells: [20, 21, 15] },
    { turn: 11, cells: [10, 11] },
    { turn: 13, cells: [17, 18] },
  ];
  const DIRS = {
    up: { dr: -1, dc: 0, label: "往上" },
    right: { dr: 0, dc: 1, label: "往右" },
    down: { dr: 1, dc: 0, label: "往下" },
    left: { dr: 0, dc: -1, label: "往左" },
  };
  function fire(turn) {
    return new Set(WAVES.filter((w) => w.turn <= turn).flatMap((w) => w.cells));
  }
  function create() {
    return {
      version: VERSION,
      turn: 0,
      pos: START,
      box: 22,
      door: false,
      rescued: 0,
      book: false,
      path: [],
      trail: [START],
      log: [],
      ending: null,
    };
  }
  function option(s, direction) {
    if (s.ending) return { direction, disabled: "这一程已经结束" };
    if (typeof direction !== "string" || !Object.hasOwn(DIRS, direction))
      return { direction, disabled: "方向无效" };
    const d = DIRS[direction],
      r = Math.floor(s.pos / SIZE) + d.dr,
      c = (s.pos % SIZE) + d.dc;
    const blocked = (why) => ({ direction, label: d.label, disabled: why });
    if (r < 0 || c < 0 || r >= SIZE || c >= SIZE)
      return blocked("巷道之外没有通路");
    const target = r * SIZE + c,
      nextFire = fire(s.turn + 1);
    if (WALLS.includes(target)) return blocked("这里是墙，不能通过");
    if (nextFire.has(target))
      return blocked(
        fire(s.turn).has(target) ? "烟火已封住这里" : "下一回合烟火将封住这里",
      );
    if (target === DOOR && !s.door) {
      if (nextFire.has(s.pos)) return blocked("开门会停留一回合，脚下将被封住");
      return {
        direction,
        label: "打开侧门",
        kind: "door",
        target: s.pos,
        disabled: null,
      };
    }
    if (target === s.box) {
      const br = r + d.dr,
        bc = c + d.dc,
        beyond = br * SIZE + bc;
      if (
        br < 0 ||
        bc < 0 ||
        br >= SIZE ||
        bc >= SIZE ||
        WALLS.includes(beyond) ||
        nextFire.has(beyond) ||
        (beyond === DOOR && !s.door) ||
        beyond === EXIT ||
        (beyond === BOOK && !s.book) ||
        PEOPLE.some((p) => p.cell === beyond && !(s.rescued & p.id))
      )
        return blocked("木箱后面不是空地，推不动");
      return {
        direction,
        label: "推箱并前进",
        kind: "push",
        target,
        box: beyond,
        disabled: null,
      };
    }
    return { direction, label: d.label, kind: "walk", target, disabled: null };
  }
  function outcome(s, failed = false) {
    if (failed)
      return {
        id: "unfinished",
        title: "留在图上的岔路",
        success: false,
        text: "这一条撤离路线没有走通。你们没能沿图中画出的巷道到达城门，先退到一处院落等人引路。图上没走完的岔路，还可以重新推敲。",
        tip: "看清下一批封路的位置，试着先定要接谁。侧门会花一回合打开；也可以撤回一步，重新安排。",
      };
    if (s.rescued === 3)
      return {
        id: "together",
        title: "巷口的三声回应",
        success: true,
        text: "城门边有人回头喊。你应了一声，秦婶应了一声，小满也应了一声。远处仍在起烟，三个人却终于走在同一条出城的路上。",
        tip: "你把两位邻人都带出来了。另一条路上，还留着布坊的一页旧账；这张图无需把一切都拿到，才算走过。",
      };
    if (s.rescued)
      return {
        id: "companion",
        title: "有人跟上了你",
        success: true,
        text:
          (s.rescued & 1 ? "秦婶" : "小满") +
          "跟着你走出了巷口。你们回头望了一眼，没有立刻说话。" +
          (s.book
            ? "怀里的旧账还在，纸上留着几户人家的名字。"
            : "身上带出来的东西不多，至少还有一个人能彼此应声。"),
        tip: "你接到了一位同行的人。回看巷道与封路次序，也许能为另一个人留出时间。",
      };
    if (s.book)
      return {
        id: "ledger",
        title: "布头里的一页旧账",
        success: true,
        text: "你在城门外解开包布。旧账上的名字已经被汗水浸得有些模糊，那些赊过布、送过线的人家，仍在纸上相邻。",
        tip: "你保住了一页日常。下一次可以试着少绕一段，去找还留在巷里的邻人。",
      };
    return {
      id: "escaped",
      title: "先走出这一条巷",
      success: true,
      text: "踏出巷口时，你才发觉自己一直攥着布坊的门钥匙。眼前是一条陌生的路，身后那条熟悉的路却再也不同了。",
      tip: "先找到出口，也是一种开始。可以回头看图，再安排一次接人或取账本的路线。",
    };
  }
  function view(s) {
    if (s.ending) return null;
    return {
      options: Object.keys(DIRS).map((d) => option(s, d)),
      fire: [...fire(s.turn)],
      nextFire: [...fire(s.turn + 1)].filter((c) => !fire(s.turn).has(c)),
      nextWave: WAVES.find((w) => w.turn > s.turn) || null,
      people: PEOPLE.filter((p) => !(s.rescued & p.id)),
    };
  }
  function step(s, direction) {
    const o = option(s, direction);
    if (o.disabled) throw Error(o.disabled);
    const n = JSON.parse(JSON.stringify(s));
    n.turn++;
    n.path.push(direction);
    const from = n.pos;
    if (o.kind === "door") n.door = true;
    else {
      n.pos = o.target;
      n.trail.push(n.pos);
      if (o.kind === "push") n.box = o.box;
    }
    const newPeople = PEOPLE.filter(
      (p) => p.cell === n.pos && !(n.rescued & p.id),
    );
    for (const p of newPeople) n.rescued |= p.id;
    const newBook = n.pos === BOOK && !n.book;
    if (newBook) n.book = true;
    const after =
      o.kind === "door"
        ? "侧门开了，下一步可以穿过去。"
        : o.kind === "push"
          ? "你把木箱推开，走进原先堵着的路。"
          : newPeople.length
            ? newPeople[0].name + "认出了你，跟上来一起走。"
            : newBook
              ? "你把布坊的旧账裹好，收进怀里。"
              : "你穿过这段巷道。";
    n.log.push({ turn: n.turn, from, to: n.pos, kind: o.kind, after });
    if (n.pos === EXIT) n.ending = outcome(n);
    else if (
      n.turn >= LIMIT ||
      !Object.keys(DIRS).some((d) => !option(n, d).disabled)
    )
      n.ending = outcome(n, true);
    return n;
  }
  function save(s) {
    return { version: VERSION, path: s.path.slice() };
  }
  function restore(raw) {
    if (
      !raw ||
      raw.version !== VERSION ||
      !Array.isArray(raw.path) ||
      raw.path.length > LIMIT
    )
      throw Error("存档损坏或版本不兼容");
    let s = create();
    for (const d of raw.path) {
      if (typeof d !== "string") throw Error("方向记录无效");
      s = step(s, d);
    }
    return s;
  }
  function undo(s) {
    if (!s.path.length) throw Error("还没有可撤回的一步");
    return restore({ version: VERSION, path: s.path.slice(0, -1) });
  }
  function directionTo(s, cell) {
    if (!Number.isInteger(cell) || cell < 0 || cell >= SIZE * SIZE) return null;
    const dr = Math.floor(cell / SIZE) - Math.floor(s.pos / SIZE),
      dc = (cell % SIZE) - (s.pos % SIZE);
    return (
      Object.entries(DIRS).find(([, d]) => d.dr === dr && d.dc === dc)?.[0] ||
      null
    );
  }
  return Object.freeze({
    VERSION,
    SIZE,
    LIMIT,
    START,
    EXIT,
    DOOR,
    BOOK,
    WALLS,
    PEOPLE,
    WAVES,
    DIRS,
    fire,
    create,
    option,
    view,
    step,
    save,
    restore,
    undo,
    directionTo,
  });
});
