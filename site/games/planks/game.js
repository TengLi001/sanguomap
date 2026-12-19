window.StageUI = (function () {
  const E = PlankGame;
  let selected = "S:0";
  const label = (t, r) =>
    (t === "S" ? "直板" : "角板") +
    " · " +
    (t === "S" ? ["上下", "左右"][r] : ["上右", "右下", "下左", "左上"][r]);
  function svg(ports) {
    const ends = [
      [30, 0],
      [60, 30],
      [30, 60],
      [0, 30],
    ];
    return `<svg viewBox="0 0 60 60" aria-hidden="true">${ports.map((d) => `<path d="M30 30L${ends[d].join(" ")}"/>`).join("")}<circle cx="30" cy="30" r="3"/></svg>`;
  }
  function board(s, ended = false) {
    return `<div class="plank-board" role="group" aria-label="四行五列断路拼接图">${Array.from(
      { length: 20 },
      (_, i) => {
        const fixed = i === E.START || i === E.EXIT,
          rock = E.ROCKS.includes(i),
          placed = s.board[i],
          tag =
            i === E.START
              ? "粮车"
              : i === E.EXIT
                ? "对岸"
                : i === E.CHECK
                  ? "检查"
                  : i === E.TOOL
                    ? "工具"
                    : rock
                      ? "岩壁"
                      : "";
        return `<button class="plank-cell ${fixed ? "fixed" : ""} ${rock ? "rock" : ""} ${placed ? "placed" : ""} ${s.route.includes(i) ? "route" : ""}" data-play="cell:${i}" ${fixed || rock || ended ? "disabled" : ""} aria-label="第${Math.floor(i / 5) + 1}行第${(i % 5) + 1}列，${tag || "断路"}${placed ? "，" + label(placed.type, placed.rot) + "，点此取下" : ""}">${svg(E.port(s, i))}<b>${tag}</b><small>${Math.floor(i / 5) + 1}·${(i % 5) + 1}</small></button>`;
      },
    ).join("")}</div>`;
  }
  return {
    lead: "把一段断路，接成明日能走的路。",
    story:
      "粮车还没来。你借着营边灯火，把师傅留下的板材搬到断路旁。<br>先经过检查点，若有余力，再绕工具棚捎上明日的家什。",
    call: "选板、转角、试着接起来",
    short:
      "五块直板、三块角板。点一种朝向，再点空格放下；点已放的板可取回。粮车和对岸为固定路头。无倒计时，可以反复试走。",
    start: "铺开断路图",
    prompt: "板端要彼此接上。先找检查点，再决定走哪一边。点已放板可取回。",
    finish: "推粮车试走",
    confirm: "按当前板路试走并结算。试走后仍可返回继续修订，不消耗板材。",
    challenge: "五块直板、三块角板，能经过检查点并捎上工具吗？",
    rules:
      "<p>四行五列抽象断路图，岩壁不可铺板。粮车为起点，对岸为终点。先选直板或角板的朝向，再点空格；点已放的板可取回。板端相接才通行，不能跨过空格。</p><p>板材最多五直三角。通路经过“检查”才完成基本托付，再经过“工具”可完成额外托付。点击“推粮车试走”结算，之后可撤回结算继续搭。没有倒计时，每次修改自动存档。图示与板材限制是拼接题，不表示栈道施工、真实承重或木牛流马结构。</p>",
    reset() {
      selected = "S:0";
    },
    select(x) {
      selected = x;
    },
    resolve(id, s) {
      if (!id.startsWith("cell:")) return id;
      const i = id.split(":")[1];
      return s.board[i]
        ? "remove:" + i
        : "place:" +
            selected.split(":")[0] +
            ":" +
            i +
            ":" +
            selected.split(":")[1];
    },
    subtitle(s) {
      return `余直板 ${5 - E.used(s, "S")} · 余角板 ${3 - E.used(s, "L")}`;
    },
    feedback(s, id) {
      return id.startsWith("remove")
        ? "板材已取回，可以换个朝向再放。"
        : "已放下。相邻板端接上时，线会连成通路。";
    },
    metrics(s) {
      return `<div class="result-metrics"><span>直板<b>${E.used(s, "S")} / 5</b></span><span>角板<b>${E.used(s, "L")} / 3</b></span><span>通路<b>${s.route.length ? "已连通" : "待修订"}</b></span></div>`;
    },
    review(s) {
      return (
        board(s, true) +
        "<p>绿色板路是粮车实际能走过的路线。检查点与工具棚均为虚构规则点。</p>"
      );
    },
    running(s) {
      return `<section class="plank-layout"><div>${board(s)}<p class="fineprint">粮车 → 检查点 → 对岸；额外托付：途中经过工具棚。板材取回后可重复用。</p></div><aside><p class="eyebrow">选一块板与朝向</p><div class="plank-rack">${["S", "L"].flatMap((t) => E.PORTS[t].map((p, r) => `<button class="secondary ${selected === t + ":" + r ? "chosen" : ""}" data-select="${t}:${r}" aria-pressed="${selected === t + ":" + r}">${svg(p)}<span>${label(t, r)}</span></button>`)).join("")}</div><p class="plank-stock">直板余 <b>${5 - E.used(s, "S")}</b> · 角板余 <b>${3 - E.used(s, "L")}</b></p><p>空格放板，已有板取回。不必拖拽，键盘 Tab 与回车也可搭完。</p></aside></section>`;
    },
  };
})();

(function () {
  "use strict";
  const E = window.PlankGame,
    U = window.StageUI,
    A = AtlasGames,
    meta = AtlasGameCatalog.games.find((g) => g.id === "planks"),
    main = document.getElementById("game-main"),
    panel = document.getElementById("panel"),
    store = A.store("sanguomap-planks-v1", E, 4);
  let state = location.search.includes("challenge") ? null : store.current,
    message = "";
  const collection = () =>
    `<p class="fineprint">本浏览器已走到 ${new Set(store.trophies.map((s) => s.ending.id)).size} / 4 种结局</p>`;
  function render(top = false) {
    if (state) window.AtlasActivity?.game("planks",state,E.save(state).actions?.length || state.log?.length || 0,meta.title);
    if (!state)
      main.innerHTML = `<section class="hero"><p class="eyebrow">众生小传 · ${meta.eraName} · ${meta.year}年</p><h1>${meta.title}</h1><p class="lead">${U.lead}</p><p class="copy">${U.story}</p><p class="hero-bottom">${meta.role} / ${meta.mechanic}</p></section><section class="intro-grid"><div><h2>${U.call}</h2><p>${U.short}</p></div><div><button class="primary wide" data-action="start">${U.start} →</button>${store.current ? '<button class="secondary wide" data-action="resume">继续上次进度</button>' : ""}</div></section>${collection()}`;
    else if (state.ending) {
      const e = state.ending;
      main.innerHTML = `<section class="result"><div class="result-card"><p class="eyebrow">${meta.eraName} · ${meta.role}的一程</p><h1>${e.title}</h1><p class="result-story">${e.text}</p>${U.metrics(state)}</div><div class="actions"><button class="primary" data-action="restart">再试一次 →</button><button class="secondary" data-action="undo">返回结算前</button><button class="secondary" data-action="share">把这一局给朋友</button></div><details class="review"><summary>展开这一程的复盘 ▾</summary>${U.review(state)}</details>${collection()}${A.sources(meta)}</section>`;
    } else
      main.innerHTML = `<div class="run-head"><h1>${meta.title}<small>${U.subtitle(state)}</small></h1><div class="run-menu"><button class="text-button" data-action="undo" ${E.save(state).actions.length ? "" : "disabled"}>撤回</button><button class="text-button" data-action="restart">重来</button></div></div><p class="stage-message" role="status">${A.esc(message || U.prompt)}</p>${U.running(state)}<div class="stage-bottom"><button class="secondary" data-action="finish">${U.finish}</button><button class="text-button" data-action="rules">再看玩法</button></div>`;
    A.notify("");
    if (top) {
      scrollTo(0, 0);
      const h = main.querySelector("h1");
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
  function sync() {
    if (!store.sync()) return false;
    state = store.current;
    message = "另一页面已更新进度，请重新确认操作。";
    render();
    return true;
  }
  function start(force = false) {
    if (sync()) return;
    if (
      !force &&
      store.current &&
      !store.current.ending &&
      E.save(store.current).actions.length
    ) {
      A.dialog(
        "重新开始？",
        '<p>会替换未完成的进度，已收集结局保留。</p><button class="secondary" data-panel="cancel">保留进度</button><button class="primary" data-panel="start">重新开始</button>',
      );
      return;
    }
    state = E.create();
    U.reset();
    message = "";
    store.save(state);
    history.replaceState(null, "", window.AtlasStoryGame?.path || location.pathname);
    render(true);
  }
  function play(id) {
    if (!state || state.ending || sync()) return;
    const n = E.act(state, id);
    message =
      n === state
        ? "这一步暂时不合条件。可以先检查手上的物件与线索。"
        : U.feedback(n, id);
    state = n;
    store.save(state);
    render(Boolean(state.ending));
  }
  main.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.select !== undefined) {
      if (sync()) return;
      U.select(b.dataset.select);
      render();
      return;
    }
    if (b.dataset.play !== undefined) {
      play(U.resolve(b.dataset.play, state));
      return;
    }
    switch (b.dataset.action) {
      case "start":
      case "restart":
        start();
        break;
      case "resume":
        if (sync()) return;
        state = store.current;
        history.replaceState(null, "", window.AtlasStoryGame?.path || location.pathname);
        render(true);
        break;
      case "undo":
        if (sync() || !state) return;
        state = E.undo(state);
        message = "已撤回，物件、记录与结果一起还原。";
        store.save(state);
        render(true);
        break;
      case "finish":
        if (sync()) return;
        A.dialog(
          U.finish + "？",
          `<p>${U.confirm}</p><button class="secondary" data-panel="cancel">再看看</button><button class="primary" data-panel="finish">确认结算</button>`,
        );
        break;
      case "rules":
        rules();
        break;
      case "share":
        await A.share(
          `《${meta.title}》\n我走到「${state.ending.title}」。\n${U.challenge}\n${new URL(location.pathname + "?challenge=1", location.href).href}`,
        );
    }
  });
  panel.addEventListener("click", (e) => {
    const a = e.target.closest("button")?.dataset.panel;
    if (a === "cancel") panel.close();
    if (a === "start") {
      panel.close();
      start(true);
    }
    if (a === "finish") {
      panel.close();
      play("finish");
    }
  });
  function rules() {
    A.dialog(meta.title + " · 玩法", U.rules);
  }
  document.getElementById("help").onclick = rules;
  render();
  window.StageReady = true;
})();
