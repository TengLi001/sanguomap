(function (r, f) {
  const e = f();
  if (typeof module === "object") module.exports = e;
  else r.MarketGame = e;
})(globalThis, function () {
  "use strict";
  const GOODS = {
      salt: "盐包",
      needle: "针束",
      basket: "竹篮",
      herb: "草药包",
      cloth: "素布",
      thread: "麻线",
      shoes: "草鞋",
      toy: "木鸟",
      fish: "鱼干",
    },
    STALLS = [
      {
        id: "basket",
        name: "编篮阿嫂",
        want: "salt",
        give: ["basket"],
        say: "盐快用完了，拿一只新篮子换。",
      },
      {
        id: "herb",
        name: "采药翁",
        want: "basket",
        give: ["herb"],
        say: "新篮装药方便，拿晒好的草药包谢你。",
      },
      {
        id: "weaver",
        name: "织布娘",
        want: "salt",
        give: ["cloth"],
        say: "家里有多余素布，想换一包盐。",
      },
      {
        id: "dyer",
        name: "理线人",
        want: "cloth",
        give: ["thread"],
        say: "余下的麻线，可换布给孩子裁衣。",
      },
      {
        id: "cobbler",
        name: "补鞋匠",
        want: "thread",
        give: ["shoes"],
        say: "缺一束麻线，换一双新草鞋。",
      },
      {
        id: "wood",
        name: "木作叔",
        want: "needle",
        give: ["toy", "shoes"],
        say: "缺针补衣。木鸟或备用草鞋，你挑一样。",
      },
      {
        id: "fisher",
        name: "江边渔户",
        want: "shoes",
        give: ["fish"],
        say: "旧鞋坏了，换好鞋就把这份鱼干给你。",
      },
    ],
    NEEDS = [
      {
        id: "mother",
        name: "病中的阿娘",
        want: "herb",
        say: "小姑娘来问，谁手上有一包晒好的草药。",
        after: "小姑娘小心收好纸包，说回家先给阿娘报个平安。",
      },
      {
        id: "child",
        name: "初到白帝的孩子",
        want: "toy",
        say: "他一路紧张，一只木鸟能让他笑起来。",
        after: "孩子转动木鸟的翅膀，第一次主动跟街坊打了招呼。",
      },
      {
        id: "elder",
        name: "独居的老伯",
        want: "fish",
        say: "想给今晚的粥添些滋味。",
        after: "老伯把鱼干分成两份，说下回你来，也留一份粥。",
      },
    ];
  function create() {
    return {
      version: 1,
      actions: [],
      bag: { salt: 2, needle: 1 },
      traded: [],
      helped: [],
      log: [],
      ending: null,
    };
  }
  function options(s) {
    if (s.ending) return [];
    return [
      ...STALLS.filter(
        (t) => !s.traded.includes(t.id) && (s.bag[t.want] || 0) > 0,
      ).flatMap((t) =>
        t.give.map((g) => ({ id: "trade:" + t.id + ":" + g, name: t.name })),
      ),
      ...NEEDS.filter(
        (n) => !s.helped.includes(n.id) && (s.bag[n.want] || 0) > 0,
      ).map((n) => ({ id: "give:" + n.id, name: n.name })),
      { id: "finish", name: "收摊" },
    ];
  }
  function ending(s) {
    const n = s.helped.length;
    return {
      id: ["own", "one", "two", "all"][n],
      title: [
        "扁担里仍有余粮",
        "一件小事接上了",
        "两户人家的晚饭",
        "小集上的三声招呼",
      ][n],
      text: [
        "你保住了手里的物件，也记下了邻人的需要。若想让它们流转起来，收摊前还能撤回来试试。",
        "不是每件事都有着落，但有一户人家因你轻松了些。留在肩上的物件，下次也许能找到用处。",
        "两件小事有了回音。交换不是只看眼前得了多少，也是在替下一户留一条路。",
        "草药、木鸟和鱼干各有去处。你肩上的担子轻了，小集却热闹了一点。没有谁记得一笔大买卖，只记得你把几件小事放在心上。",
      ][n],
    };
  }
  function act(s, id) {
    if (!options(s).some((o) => o.id === id)) return s;
    const n = {
      ...s,
      actions: [...s.actions, id],
      bag: { ...s.bag },
      traded: [...s.traded],
      helped: [...s.helped],
      log: [...s.log],
    };
    if (id === "finish") {
      n.ending = ending(n);
      return n;
    }
    const [type, a, b] = id.split(":");
    if (type === "trade") {
      const t = STALLS.find((t) => t.id === a);
      n.bag[t.want]--;
      n.bag[b] = (n.bag[b] || 0) + 1;
      n.traded.push(a);
      n.log.push(t.name + "：" + GOODS[t.want] + " → " + GOODS[b]);
    } else {
      const d = NEEDS.find((d) => d.id === a);
      n.bag[d.want]--;
      n.helped.push(a);
      n.log.push(d.after);
    }
    if (n.helped.length === 3) n.ending = ending(n);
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
      d.actions.length > 11
    )
      throw Error("bad save");
    let s = create();
    for (const a of d.actions) {
      if (typeof a !== "string") throw Error("bad action");
      const n = act(s, a);
      if (n === s) throw Error("illegal action");
      s = n;
    }
    return s;
  }
  function undo(s) {
    return restore({ version: 1, actions: s.actions.slice(0, -1) });
  }
  return { GOODS, STALLS, NEEDS, create, options, act, save, restore, undo };
});
