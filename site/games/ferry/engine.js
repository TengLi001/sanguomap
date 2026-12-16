(function (r, f) {
  const e = f();
  if (typeof module === "object") module.exports = e;
  else r.FerryGame = e;
})(globalThis, function () {
  "use strict";
  const CAP = [3, 3, 2, 2, 2, 3],
    JOBS = [
      {
        id: "elder",
        bank: "W",
        size: 1,
        ready: 1,
        due: 1,
        name: "老陶投亲",
        text: "赶早班，到对岸侄儿家落脚。",
      },
      {
        id: "grain",
        bank: "W",
        size: 2,
        ready: 1,
        due: 3,
        name: "营边粮袋",
        text: "午前送到，炊夫才好下锅。",
      },
      {
        id: "cloth",
        bank: "W",
        size: 2,
        ready: 3,
        due: 5,
        name: "补帆布",
        text: "第三班时运到西岸，等你捎过河。",
      },
      {
        id: "seed",
        bank: "W",
        size: 2,
        ready: 5,
        due: 5,
        name: "人家种谷",
        text: "第五班才到，收下就是一季的盼头。",
      },
      {
        id: "workers",
        bank: "E",
        size: 2,
        ready: 2,
        due: 2,
        name: "木作匠",
        text: "第二班要过河，西岸的活正等着。",
      },
      {
        id: "tools",
        bank: "E",
        size: 1,
        ready: 2,
        due: 4,
        name: "修车工具",
        text: "体积小，第四班前送到都来得及。",
      },
      {
        id: "home",
        bank: "E",
        size: 1,
        ready: 4,
        due: 4,
        name: "归村的人",
        text: "办完事赶回来，只赶得上第四班。",
      },
      {
        id: "beans",
        bank: "E",
        size: 2,
        ready: 4,
        due: 6,
        name: "豆粮",
        text: "第六班前送到，不必抢最早一船。",
      },
    ];
  const TITLES = {
    complete: "渡簿上没有空行",
    people: "有人赶上归程",
    supplies: "河两岸的炊烟",
    some: "接住几件托付",
    tomorrow: "把明日写在簿上",
  };
  function create() {
    return {
      version: 1,
      manifest: [],
      load: [],
      turn: 1,
      bank: "W",
      delivered: [],
      missed: [],
      ending: null,
    };
  }
  function job(id) {
    return JOBS.find((j) => j.id === id);
  }
  function status(s, j) {
    return s.delivered.includes(j.id)
      ? "送达"
      : s.turn > j.due
        ? "误班"
        : s.turn < j.ready
          ? "未到"
          : j.bank !== s.bank
            ? "对岸"
            : "候船";
  }
  function used(s) {
    return s.load.reduce((n, id) => n + job(id).size, 0);
  }
  function toggle(s, id) {
    const j = job(id);
    if (!j || s.ending || status(s, j) !== "候船") return s;
    if (s.load.includes(id))
      return { ...s, load: s.load.filter((x) => x !== id) };
    if (used(s) + j.size > CAP[s.turn - 1]) return s;
    return { ...s, load: [...s.load, id] };
  }
  function finish(s) {
    const has = (id) => s.delivered.includes(id);
    const id =
      s.delivered.length === 8
        ? "complete"
        : ["elder", "workers", "home"].every(has)
          ? "people"
          : ["grain", "cloth", "tools"].every(has)
            ? "supplies"
            : s.delivered.length >= 4
              ? "some"
              : "tomorrow";
    return {
      id,
      title: TITLES[id],
      text: {
        complete:
          "最后一船靠岸，八处名字旁都落了一个小小的勾。没有壮举，只有一次次把时间让给更急的人。",
        people:
          "老陶、木作匠和归村的人都赶上了约定。货物还有明日，今天的相见已经在岸上等着。",
        supplies:
          "粮袋、补帆布与工具各到了用处。你没有站在军帐里，却也让两岸的日常接了下去。",
        some: "渡簿不算圆满，但已有几件托付安稳落地。错过的那班，可以撤回来重新斟酌。",
        tomorrow:
          "有些名字还留在原岸。你把未完的托付记下，明日再来；这一次先看看哪几班的空位还能用。",
      }[id],
      tip: "船班与到场时间固定。换一种装法，可能就接住另一件托付。",
    };
  }
  function sail(s) {
    if (s.ending) return s;
    const n = {
      ...s,
      manifest: [...s.manifest, [...s.load]],
      delivered: [...s.delivered, ...s.load],
      load: [],
      turn: s.turn + 1,
      bank: s.bank === "W" ? "E" : "W",
    };
    n.missed = JOBS.filter(
      (j) => j.due < n.turn && !n.delivered.includes(j.id),
    ).map((j) => j.id);
    if (n.turn === 7) n.ending = finish(n);
    return n;
  }
  function save(s) {
    return {
      version: 1,
      manifest: s.manifest.map((x) => [...x]),
      load: [...s.load],
    };
  }
  function restore(d) {
    if (
      !d ||
      d.version !== 1 ||
      !Array.isArray(d.manifest) ||
      d.manifest.length > 6 ||
      !Array.isArray(d.load)
    )
      throw Error("invalid save");
    let s = create();
    for (const ids of [...d.manifest, d.load]) {
      if (
        !Array.isArray(ids) ||
        ids.length > 8 ||
        new Set(ids).size !== ids.length
      )
        throw Error("invalid load");
      for (const id of ids) {
        if (typeof id !== "string" || toggle(s, id) === s)
          throw Error("invalid job");
        s = toggle(s, id);
      }
      if (ids !== d.load) s = sail(s);
    }
    return s;
  }
  function undo(s) {
    if (!s.manifest.length) return s;
    const m = s.manifest.slice(0, -1);
    return restore({ version: 1, manifest: m, load: s.manifest.at(-1) });
  }
  return {
    CAP,
    JOBS,
    TITLES,
    create,
    job,
    status,
    used,
    toggle,
    sail,
    save,
    restore,
    undo,
  };
});
