window.StageUI = (function () {
  const E = MarketGame;
  let selected = "salt";
  return {
    lead: "挑担来，留几声招呼再走。",
    story:
      "白帝城外的小集重新开了。你肩上只有两包盐、一束针。<br>摊主们各有缺与余，街坊们也有几件挂心的小事。",
    call: "把余下的，送到缺少的地方",
    short:
      "先点肩担里的物件，再点摊位交换；点邻人可以赠予。每摊只换一次，木作叔有两种回礼。无倒计时，随时撤回。",
    start: "挑担进小集",
    prompt: "先选一种物件，看看谁正需要它。所有交换条件都写在摊上。",
    finish: "收摊",
    confirm: "现在收摊，按已接住的三户托付结算。还可撤回继续交换。",
    challenge: "两包盐、一束针，你能接住三户人家的托付吗？",
    rules:
      "<p>初始两包盐、一束针。点物件，再点需要它的摊位；每摊只交易一次。木作叔可回赠木鸟或草鞋，但只能选一件。点三户邻人可赠出他们需要的物件；三户都收到后自动结算。也可随时收摊，无倒计时、无金币排名。每次操作存档，可撤回。</p><p>交换比例、药包、人物均为文学背景下的虚构，不涉及实际药方或史实物价。原文读第八十五回，地图看223年白帝城。</p>",
    reset() {
      selected = "salt";
    },
    select(x) {
      selected = x;
    },
    resolve(id) {
      return id;
    },
    subtitle(s) {
      return `已交换 ${s.traded.length} 摊 · 已帮 ${s.helped.length} / 3 户`;
    },
    feedback(s) {
      return s.log.at(-1) || "已记下。";
    },
    metrics(s) {
      return `<div class="result-metrics"><span>托付<b>${s.helped.length} / 3户</b></span><span>走访<b>${s.traded.length}摊</b></span></div>`;
    },
    review(s) {
      return `<ol>${s.log.map((l) => "<li>" + l + "</li>").join("")}</ol>`;
    },
    running(s) {
      if (!(s.bag[selected] > 0))
        selected = Object.keys(s.bag).find((k) => s.bag[k] > 0) || null;
      return `<section class="market-bag"><p class="eyebrow">肩担里的物件 · 点一种再找摊主</p><div>${
        Object.entries(s.bag)
          .filter(([k, n]) => n > 0)
          .map(
            ([k, n]) =>
              `<button class="secondary ${selected === k ? "chosen" : ""}" data-select="${k}" aria-pressed="${selected === k}">${E.GOODS[k]} × ${n}</button>`,
          )
          .join("") || "肩担空了。"
      }</div></section><section class="market-needs" aria-label="三户托付">${E.NEEDS.map((n) => `<article class="${s.helped.includes(n.id) ? "met" : ""}"><h2>${n.name}</h2><p>${s.helped.includes(n.id) ? n.after : n.say}</p><button class="secondary" data-play="give:${n.id}" ${s.helped.includes(n.id) || selected !== n.want || !s.bag[n.want] ? "disabled" : ""}>${s.helped.includes(n.id) ? "已收到" : "赠一份" + E.GOODS[n.want]}</button></article>`).join("")}</section><h2 class="market-section">沿街的摊位</h2><section class="market-stalls">${E.STALLS.map((t, i) => `<article class="stall ${s.traded.includes(t.id) ? "visited" : ""}"><span class="stall-sign">${["篮", "药", "布", "线", "履", "木", "鱼"][i]}</span><div><h3>${t.name}</h3><p>${t.say}</p><small>要 ${E.GOODS[t.want]} · ${s.traded.includes(t.id) ? "已经换过" : "一摊限换一次"}</small><div class="actions">${t.give.map((g) => `<button class="secondary" data-play="trade:${t.id}:${g}" ${s.traded.includes(t.id) || selected !== t.want || !s.bag[t.want] ? "disabled" : ""}>换${E.GOODS[g]}</button>`).join("")}</div></div></article>`).join("")}</section>`;
    },
  };
})();

(function () {
  "use strict";
  const E = window.MarketGame,
    U = window.StageUI,
    A = AtlasGames,
    meta = AtlasGameCatalog.games.find((g) => g.id === "market"),
    main = document.getElementById("game-main"),
    panel = document.getElementById("panel"),
    store = A.store("sanguomap-market-v1", E, 4);
  let state = location.search.includes("challenge") ? null : store.current,
    message = "";
  const collection = () =>
    `<p class="fineprint">本浏览器已走到 ${new Set(store.trophies.map((s) => s.ending.id)).size} / 4 种结局</p>`;
  function render(top = false) {
    if (state) window.AtlasActivity?.game("market",state,E.save(state).actions?.length || state.log?.length || 0,meta.title);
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
    history.replaceState(null, "", location.pathname);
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
        history.replaceState(null, "", location.pathname);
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
