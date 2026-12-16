/* Ordinary lives, chapter 1: a packing board and a short, deterministic journey. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CartGame = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";
  const VERSION = 1,
    SIZE = 4;
  const WEATHER = {
    rain: {
      name: "雨路",
      text: "路上有泥，借宿的棚屋漏风。绳、工具和被褥会有用。",
    },
    clear: {
      name: "晴路",
      text: "泥坡较易走，夜里也不太冷。可腾出位置，试着多带一件牵挂。",
    },
  };
  const ITEMS = {
    grain: {
      name: "粮袋",
      short: "粮",
      color: "#b89052",
      shape: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
      use: "加三份口粮，沿途吃饭或分给别人。",
    },
    water: {
      name: "水囊",
      short: "水",
      color: "#5e8c91",
      shape: [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      use: "加三份清水，缺水时会更费精力。",
    },
    quilt: {
      name: "薄被",
      short: "被",
      color: "#a56654",
      shape: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
      use: "雨夜留住暖意，不必另找被褥。",
    },
    shoes: {
      name: "草鞋",
      short: "鞋",
      color: "#788968",
      shape: [
        [0, 0],
        [0, 1],
      ],
      use: "绕坡和独行时，少耗一点精力。",
    },
    rope: {
      name: "长绳",
      short: "绳",
      color: "#8e7d5a",
      shape: [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      use: "牵车过坡，也能拉人过沟。",
    },
    tools: {
      name: "木作工具",
      short: "具",
      color: "#6b8075",
      shape: [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      use: "垫路省力，或替人修屋换借宿。",
    },
    token: {
      name: "旧木牌",
      short: "牌",
      color: "#8a6d65",
      shape: [
        [0, 0],
        [0, 1],
      ],
      use: "家人的旧物，上面刻着姨母家的门记。",
    },
    salt: {
      name: "盐包",
      short: "盐",
      color: "#8c9390",
      shape: [[0, 0]],
      use: "可换草席与干处，得额外分出一份粮。",
    },
    lamp: {
      name: "灯油",
      short: "灯",
      color: "#b17a45",
      shape: [
        [0, 0],
        [1, 0],
      ],
      use: "夜里借灯找到看门人，不必摸黑找棚。",
    },
  };
  const clone = (s) => JSON.parse(JSON.stringify(s));
  function shape(id, rotation = 0) {
    if (
      !Object.hasOwn(ITEMS, id) ||
      !Number.isInteger(rotation) ||
      rotation < 0 ||
      rotation > 3
    )
      throw Error("物品或方向无效");
    let cells = ITEMS[id].shape.map(([r, c]) => [r, c]);
    for (let i = 0; i < rotation; i++) cells = cells.map(([r, c]) => [c, -r]);
    const minR = Math.min(...cells.map((x) => x[0])),
      minC = Math.min(...cells.map((x) => x[1]));
    return cells
      .map(([r, c]) => [r - minR, c - minC])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  function create(weather = "rain") {
    return {
      version: VERSION,
      weather: Object.hasOwn(WEATHER, weather) ? weather : "rain",
      phase: "pack",
      placements: [],
      choices: [],
      energy: 8,
      food: 1,
      water: 1,
      flags: {},
      log: [],
      ending: null,
    };
  }
  function board(s) {
    const b = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    for (const p of s.placements)
      for (const [dr, dc] of shape(p.id, p.rotation))
        b[p.row + dr][p.col + dc] = p.id;
    return b;
  }
  function canPlace(s, id, row, col, rotation = 0) {
    if (s.phase !== "pack") return "已经上路，不能重新装车";
    if (!Object.hasOwn(ITEMS, id)) return "没有这件物品";
    if (s.placements.some((p) => p.id === id))
      return "这件物品已装车，可先取下";
    if (!Number.isInteger(row) || !Number.isInteger(col)) return "位置无效";
    let cells;
    try {
      cells = shape(id, rotation);
    } catch {
      return "方向无效";
    }
    const b = board(s);
    for (const [dr, dc] of cells) {
      const r = row + dr,
        c = col + dc;
      if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return "车沿外放不下";
      if (b[r][c]) return "这里已有别的物品";
    }
    return null;
  }
  function place(s, id, row, col, rotation = 0) {
    const why = canPlace(s, id, row, col, rotation);
    if (why) throw Error(why);
    const n = clone(s);
    n.placements.push({ id, row, col, rotation });
    return n;
  }
  function remove(s, id) {
    if (s.phase !== "pack" || !s.placements.some((p) => p.id === id))
      throw Error("不能取下这件物品");
    const n = clone(s);
    n.placements = n.placements.filter((p) => p.id !== id);
    return n;
  }
  const has = (s, id) => s.placements.some((p) => p.id === id);
  function summary(s) {
    return {
      cells: s.placements.reduce(
        (n, p) => n + shape(p.id, p.rotation).length,
        0,
      ),
      food: has(s, "grain") ? 4 : 1,
      water: has(s, "water") ? 4 : 1,
      items: s.placements.map((p) => p.id),
    };
  }
  function depart(s) {
    if (s.phase !== "pack") throw Error("已在路上");
    const n = clone(s),
      p = summary(s);
    n.phase = "journey";
    n.food = p.food;
    n.water = p.water;
    return n;
  }
  const option = (
    id,
    label,
    detail,
    energy,
    food = 1,
    water = 1,
    requires = null,
    flag = null,
    after = "",
  ) => ({ id, label, detail, energy, food, water, requires, flag, after });
  function scene(s) {
    const rain = s.weather === "rain",
      shoes = has(s, "shoes"),
      rope = has(s, "rope"),
      quilt = has(s, "quilt");
    switch (s.choices.length) {
      case 0:
        return {
          title: "车轮陷在坡下",
          place: "第一程 · 村外泥坡",
          text: "娘扶住车把，阿禾抱着小包袱等你。坡顶能看见下一处人家的炊烟。车上装了什么，这时才算有了分量。",
          choices: [
            option(
              "detour",
              "沿高处慢慢绕坡",
              "路远些，鞋合脚会省力。",
              -(shoes ? 1 : 2) - (rain ? 1 : 0),
              1,
              1,
              null,
              null,
              "你们沿坡脊绕过去。车轮终于重新转动，脚下的路也清楚起来。",
            ),
            option(
              "plank",
              "用工具垫稳车轮",
              "有工具便能省下力气。",
              0,
              1,
              1,
              "tools",
              null,
              "你削好两片垫木，车轮一点点离开烂泥。娘说，这些手艺比看起来有用。",
            ),
            option(
              "pull",
              "拴长绳，一起牵车",
              "不走远路，稳稳拖过泥坡。",
              -1,
              1,
              1,
              "rope",
              null,
              "长绳套住车架。你和娘前后使力，把车牵过最后一段泥。",
            ),
            option(
              "spring",
              "先沿溪补水，再绕坡",
              "补回两份水，会多费些力气。",
              -(shoes ? 2 : 3),
              1,
              -2,
              null,
              "spring",
              "你找到了溪边的取水处。水囊或随身小壶都装满一些，腿脚却比刚才沉了。",
            ),
          ],
        };
      case 1:
        return {
          title: "沟那边，少了一只鞋",
          place: "第二程 · 断沟边",
          text: "一个独行的老妇站在沟边，鞋陷在泥里。她说自己也要往前面的村舍走。阿禾望着你，没有催。",
          choices: [
            option(
              "help",
              "把她接到这一边",
              rope ? "用长绳接人，少费力气。" : "没有长绳，需要下沟扶人。",
              rope ? -1 : -3,
              1,
              1,
              null,
              "rescued",
              "老妇跨过沟，把丢下的鞋重新穿好。接下来这段路，你们不再只是三个人。",
            ),
            option(
              "share",
              "分一份粮，替她叫来附近的人",
              "多分一份口粮，不下沟搬扶。",
              0,
              2,
              1,
              null,
              "shared",
              "你把粮包放在干石上，又喊来不远处修篱笆的人。老妇远远向你摆手。",
            ),
            option(
              "continue",
              "把她的位置告诉路口的人，继续赶路",
              "先顾家人的这一程。",
              shoes ? 0 : -1,
              1,
              1,
              null,
              "reported",
              "你在路口说清了老妇的位置，继续推车。阿禾走了一会儿，才又牵住你的衣角。",
            ),
          ],
        };
      case 2:
        return {
          title: "檐下还留着一盏灯",
          place: "第三程 · 借宿村舍",
          text: "天色暗下来了。村口有人收草席，也有人找会修门的人。旧木牌上的门记，若还带着，也许能认出姨母住的那一家。",
          choices: [
            option(
              "family",
              "照木牌上的记号，去寻姨母",
              "投亲可歇口气；雨夜仍需要自带被褥。",
              2 - (rain && !quilt ? 2 : 0),
              1,
              1,
              "token",
              "family",
              "门开了一条缝，娘先叫出了熟悉的名字。你把木牌放在灯下，终于不必再解释从哪里来。",
            ),
            option(
              "barter",
              "拿盐与一份粮，换干处和草席",
              "少留一份口粮，换来暖和的歇处。",
              -1,
              2,
              1,
              "salt",
              "warm",
              "主人接过盐和粮，挪出一块干处，又铺好草席。这一夜，可以先放下车把了。",
            ),
            option(
              "repair",
              "替人修好门闩，换一夜借宿",
              "花两点精力，换干处与被褥。",
              -2,
              1,
              1,
              "tools",
              "warm",
              "你用带来的工具修好门闩。主人把一床旧被抱出来：今晚就住下吧。",
            ),
            option(
              "light",
              "借灯找到看门人，住进背风棚",
              "不再摸黑找屋；雨夜仍要自带被褥。",
              1 - (rain && !quilt ? 2 : 0),
              1,
              1,
              "lamp",
              "shelter",
              "灯亮起来，看门人认出你们是在找住处。他指了指背风的棚屋，替你们留了门。",
            ),
            option(
              "shed",
              "先住路边空棚",
              "有被褥可避寒；晴夜也能凑合。",
              rain && !quilt ? -2 : 0,
              1,
              1,
              null,
              "shelter",
              "你把车靠进棚内，铺好还能铺的东西。阿禾蜷在娘身边，终于不再问还有多远。",
            ),
          ],
        };
      default:
        throw Error("旅程已经走完");
    }
  }
  function preview(s, c) {
    const missingFood = Math.max(0, c.food - s.food),
      missingWater = Math.max(0, c.water - s.water);
    const energy = Math.min(
      10,
      s.energy + c.energy - 2 * (missingFood + missingWater),
    );
    return {
      food: Math.max(0, s.food - c.food),
      water: Math.max(0, s.water - c.water),
      energy,
      delta: energy - s.energy,
      missingFood,
      missingWater,
    };
  }
  function view(s) {
    if (s.phase !== "journey") return null;
    const v = scene(s);
    return {
      ...v,
      choices: v.choices.map((c) => ({
        ...c,
        disabled:
          c.requires && !has(s, c.requires)
            ? "需要" + ITEMS[c.requires].name
            : null,
        preview: preview(s, c),
      })),
    };
  }
  function ending(s) {
    const warm = s.flags.warm || has(s, "quilt") || s.weather === "clear";
    if (s.energy <= 0)
      return {
        id: "pause",
        title: "先在半途借宿",
        success: false,
        text: "家人的精力已经耗尽。你停下车，向沿途的人家说明来意。这一程没有如愿走完，但你们还在一起。",
        tip: "缺少一份粮或水会多耗两点精力。可以少带几件、带足粮水，或利用绳和工具省力；不必把每一个问题都独自扛下来。",
      };
    if (s.energy >= 3 && warm) {
      if (s.flags.rescued)
        return {
          id: "company",
          title: "同一盏檐灯",
          success: true,
          text: "车停进檐下时，同行的老妇也坐了下来。阿禾给她让出一点位置。你们带来的东西不算多，这一夜却多了一位能说话的人。",
          tip: "绳与工具能把省下的力气留给别人。换个天气、换几件家当，这一程也许会不同。",
        };
      if (s.flags.family)
        return {
          id: "home",
          title: "木牌认得归路",
          success: true,
          text: "门上的旧记号还在。娘和姨母相对坐下，半晌才说出一句平常话。那块占了车厢位置的木牌，终于有了放回桌上的地方。",
          tip: "有些物件不能换来更多粮水，却能让这一程有一个熟悉的落脚处。",
        };
      return {
        id: "settled",
        title: "家当不只是物件",
        success: true,
        text:
          "你把粮和水收在干处，又把车轮边的泥刮去。能用的家什、路上得到的援手，都一起撑过了这段路。明日的事，明日再想。" +
          (s.flags.shared ? "门外有人捎话来：沟边的老妇已经有人接走。" : ""),
        tip: "这一局顺利安顿。可以看看另一件没带上的物品，会让哪一步多出一种办法。",
      };
    }
    return {
      id: "tired",
      title: "先把这一夜过好",
      success: true,
      text: "你们赶到了村舍附近，却累得连整理家当都想缓一缓。娘让阿禾先坐下，把还剩的口粮分开。这一夜走得不漂亮，但一家人已经走到了这里。",
      tip: !warm
        ? "雨夜需要被褥，或用盐、粮、手艺换一个暖和的歇处。能找到门，也未必能睡暖。"
        : "可以从装车或过坡的办法里省些精力；粮水不足时的额外消耗，也会一路累积。",
    };
  }
  function choose(s, id) {
    if (s.phase !== "journey") throw Error("现在不能作旅程选择");
    const v = scene(s),
      c = v.choices.find((c) => c.id === id);
    if (!c || (c.requires && !has(s, c.requires)))
      throw Error("这个办法暂不可用");
    const p = preview(s, c),
      n = clone(s);
    n.food = p.food;
    n.water = p.water;
    n.energy = p.energy;
    if (c.flag) n.flags[c.flag] = true;
    n.choices.push(id);
    n.log.push({
      title: v.title,
      choice: c.label,
      after: c.after,
      food: c.food,
      water: c.water,
      energy: p.delta,
      missing: p.missingFood + p.missingWater,
    });
    if (n.energy <= 0 || n.choices.length === 3) {
      n.ending = ending(n);
      n.phase = "end";
    }
    return n;
  }
  function save(s) {
    return {
      version: VERSION,
      weather: s.weather,
      placements: clone(s.placements),
      departed: s.phase !== "pack",
      choices: s.choices.slice(),
    };
  }
  function restore(raw) {
    if (
      !raw ||
      raw.version !== VERSION ||
      !Object.hasOwn(WEATHER, raw.weather) ||
      !Array.isArray(raw.placements) ||
      raw.placements.length > Object.keys(ITEMS).length ||
      typeof raw.departed !== "boolean" ||
      !Array.isArray(raw.choices) ||
      raw.choices.length > 3 ||
      (!raw.departed && raw.choices.length)
    )
      throw Error("存档损坏或版本不兼容");
    let s = create(raw.weather);
    for (const p of raw.placements) {
      if (!p || typeof p !== "object") throw Error("装车记录无效");
      s = place(s, p.id, p.row, p.col, p.rotation);
    }
    if (raw.departed) s = depart(s);
    for (const id of raw.choices) {
      if (typeof id !== "string") throw Error("选择无效");
      s = choose(s, id);
    }
    return s;
  }
  return Object.freeze({
    VERSION,
    SIZE,
    WEATHER,
    ITEMS,
    create,
    shape,
    board,
    canPlace,
    place,
    remove,
    summary,
    depart,
    view,
    choose,
    save,
    restore,
  });
});
