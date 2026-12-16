(function () {
  "use strict";
  const E = FerryGame,
    A = AtlasGames,
    meta = AtlasGameCatalog.games.find((g) => g.id === "ferry"),
    main = document.getElementById("game-main"),
    panel = document.getElementById("panel"),
    store = A.store("sanguomap-ferry-v1", E, 5);
  let state = location.search.includes("challenge") ? null : store.current,
    bank = null,
    message = "今天的托付都写在簿上，先看看最急的是哪一件。",
    anim = false;
  function allJobs() {
    return `<table class="schedule"><thead><tr><th>托付</th><th>岸 / 占位</th><th>到场 → 最晚</th></tr></thead><tbody>${E.JOBS.map((j) => `<tr><th>${j.name}</th><td>${j.bank === "W" ? "西" : "东"} / ${j.size}</td><td>第${j.ready} → ${j.due}班</td></tr>`).join("")}</tbody></table><p>六班容量：${E.CAP.join("、")}格；每班一趟单程，两岸交替。到场与期限不会中途改变。占位是抽象玩法，不是实际载重。</p>`;
  }
  function river() {
    return `<div class="river ${anim ? "crossing" : ""}"><span>西岸</span><svg viewBox="0 0 500 76" role="img" aria-label="木舟与两岸示意，非真实河道"><path d="M0 20 Q40 0 80 20 T160 20 T240 20 T320 20 T400 20 T480 20 M0 56 Q40 36 80 56 T160 56 T240 56 T320 56 T400 56 T480 56" fill="none" stroke="currentColor" opacity=".25"/><g class="boat" style="--bank:${state.bank === "W" ? 0 : 1}"><path d="M15 31H105L90 48H31Z" fill="currentColor"/><path d="M60 30V5M60 7L94 27H60" stroke="currentColor" fill="none"/></g></svg><span>东岸</span></div>`;
  }
  function collection() {
    return `<p class="fineprint">本浏览器已走到 ${new Set(store.trophies.map((s) => s.ending.id)).size} / 5 种结局</p>`;
  }
  function intro() {
    main.innerHTML = `<section class="hero"><p class="eyebrow">众生小传 · 官渡之战 · 200年</p><h1>渡口排班</h1><p class="lead">一条船，接住两岸的八件托付。</p><p class="copy">你不是军帐里的谋士，只是河边撑船的渡夫。<br>粮袋要赶炊烟，人要赶相见。今天六班船，怎么排？</p><p class="hero-bottom">日间调度 / 六趟单程 / 随时撤回</p></section><section class="intro-grid"><div><h2>先看期限，再让谁上船</h2><p>点托付装船，再点可卸下；装满不一定最好。未来到场时间全部公开，没有倒计时。</p></div><div><button class="primary wide" data-action="start">打开今日渡簿 →</button>${store.current ? '<button class="secondary wide" data-action="resume">继续上次排班</button>' : ""}</div></section>${collection()}`;
  }
  function running() {
    bank = bank || state.bank;
    main.innerHTML = `<div class="run-head"><h1>渡口排班<small>第${state.turn}班 · ${state.bank === "W" ? "西 → 东" : "东 → 西"}</small></h1><div class="run-menu"><button class="text-button" data-action="undo" ${state.manifest.length ? "" : "disabled"}>撤回上一班</button><button class="text-button" data-action="restart">重来</button></div></div><ol class="ferry-timeline">${E.CAP.map((c, i) => `<li class="${i + 1 === state.turn ? "current" : i + 1 < state.turn ? "done" : ""}"><b>${i + 1}</b><span>${i + 1 < state.turn ? state.manifest[i].length + "件" : c + "格"}</span></li>`).join("")}</ol>${river()}<p class="ferry-message" role="status">${A.esc(message)}</p><div class="ferry-layout"><section><div class="bank-tabs">${["W", "E"].map((b) => `<button class="secondary ${bank === b ? "selected" : ""}" data-bank="${b}" aria-pressed="${bank === b}">${b === "W" ? "西" : "东"}岸${b === state.bank ? " · 船在此" : ""}</button>`).join("")}</div><div class="job-list">${E.JOBS.filter(
      (j) => j.bank === bank,
    )
      .map((j) => {
        const status = E.status(state, j),
          selected = state.load.includes(j.id),
          full = !selected && E.used(state) + j.size > E.CAP[state.turn - 1];
        return `<button class="job ${selected ? "loaded" : ""}" data-job="${j.id}" ${status !== "候船" ? "disabled" : ""} aria-pressed="${selected}"><b>${j.name}<span>${j.size}格</span></b><small>${j.text}</small><em>${selected ? "已上船 · 点此卸下" : status === "候船" ? (full ? "本班余位不足" : "第" + j.due + "班前 · 点此上船") : status === "未到" ? "第" + j.ready + "班才到" : status}</em></button>`;
      })
      .join(
        "",
      )}</div></section><aside class="ferry-console"><p class="eyebrow">这一船</p><h2>已占 ${E.used(state)} / ${E.CAP[state.turn - 1]} 格</h2><p>${state.load.map((id) => E.job(id).name).join("、") || "还没有托付上船。空船也会消耗一班。"}</p><button class="primary wide" data-action="sail">${state.load.length ? "起篙开船 →" : "空船过河 →"}</button><button class="text-button" data-action="schedule">看今日全部托付与班次</button><p>已送 ${state.delivered.length} / 8 件${state.missed.length ? "；误班 " + state.missed.length + " 件" : ""}</p><p class="fineprint">误班者留在原岸，等次日再安排。可撤回上一班重新装船。</p></aside></div>`;
    anim = false;
  }
  function result() {
    const e = state.ending;
    main.innerHTML = `<section class="result"><div class="result-card"><p class="eyebrow">官渡 · 渡夫的一日</p><h1>${e.title}</h1><p class="result-story">${e.text}</p><div class="result-metrics"><span>已送达<b>${state.delivered.length} / 8件</b></span><span>留待明日<b>${8 - state.delivered.length}件</b></span></div></div><p class="result-tip">${e.tip}</p><div class="actions"><button class="primary" data-action="restart">再排一次 →</button><button class="secondary" data-action="undo">撤回末班</button><button class="secondary" data-action="share">请朋友来排班</button></div><details class="review"><summary>展开今日渡簿 ▾</summary><ol>${state.manifest.map((ids, i) => `<li>第${i + 1}班 · ${i % 2 ? "东→西" : "西→东"}：${ids.map((id) => E.job(id).name).join("、") || "空船"}</li>`).join("")}</ol>${allJobs()}</details>${collection()}${A.sources(meta)}</section>`;
  }
  function render(top = false) {
    if (state) window.AtlasActivity?.game("ferry",state,E.save(state).actions?.length || state.log?.length || 0,meta.title);
    if (!state) intro();
    else if (state.ending) result();
    else running();
    A.notify("");
    if (top) {
      scrollTo(0, 0);
      const h = main.querySelector("h1");
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
  function sync() {
    if (store.sync()) {
      state = store.current;
      bank = null;
      message = "另一页面已更新，重新确认这一班。";
      render();
      return true;
    }
    return false;
  }
  function start(force = false) {
    if (sync()) return;
    if (
      !force &&
      store.current &&
      !store.current.ending &&
      (store.current.manifest.length || store.current.load.length)
    ) {
      A.dialog(
        "重新排班？",
        '<p>会替换未完成的一日，已收集结局保留。</p><button class="secondary" data-panel="cancel">保留</button><button class="primary" data-panel="start">重新开始</button>',
      );
      return;
    }
    state = E.create();
    bank = null;
    store.save(state);
    history.replaceState(null, "", location.pathname);
    render(true);
  }
  function depart() {
    state = E.sail(state);
    bank = null;
    anim = true;
    message = "这一船靠岸了。下一班从另一岸出发。";
    store.save(state);
    render(Boolean(state.ending));
  }
  main.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (sync()) return;
    if (b.dataset.bank) {
      bank = b.dataset.bank;
      render();
      return;
    }
    if (b.dataset.job) {
      const n = E.toggle(state, b.dataset.job);
      message =
        n === state
          ? "余位不足，先卸下一件或换一班。"
          : n.load.includes(b.dataset.job)
            ? "已上船。开船前还可以调整。"
            : "已卸回岸上。";
      state = n;
      store.save(state);
      render();
      return;
    }
    switch (b.dataset.action) {
      case "start":
      case "restart":
        start();
        break;
      case "resume":
        state = store.current;
        history.replaceState(null, "", location.pathname);
        render(true);
        break;
      case "undo":
        state = E.undo(state);
        bank = null;
        message = "已撤回上一班，原载货也回到了船上。";
        store.save(state);
        render(true);
        break;
      case "sail":
        if (!state.load.length)
          A.dialog(
            "这一班空船过河？",
            '<p>空船也消耗一班。可先看看本岸有没有要赶时间的托付。</p><button class="secondary" data-panel="cancel">再看看</button><button class="primary" data-panel="sail">确认空船过河</button>',
          );
        else depart();
        break;
      case "schedule":
        A.dialog("今日全部托付", allJobs());
        break;
      case "share":
        await A.share(
          `《渡口排班》\n我送达${state.delivered.length}件，走到「${state.ending.title}」。\n八件托付，你能全接住吗？\n${new URL(location.pathname + "?challenge=1", location.href).href}`,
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
    if (a === "sail") {
      panel.close();
      if (!sync() && state && !state.ending) depart();
    }
  });
  document.getElementById("help").onclick = () =>
    A.dialog(
      "六班船，怎样排",
      `<p>船从西岸出发，每班过河一次，六班后结算。任务按到场班次出现，必须在最晚班次结束前送达。只有本岸候船任务可装载；点已上船任务可卸回。没有实际倒计时。每次装船与开船自动存档，随时可撤回上一船。</p>${allJobs()}<p>这是官渡背景下的虚构渡口，不是可考黄河渡口或真实航运复原。结局附第三十回原文与官渡地图。</p>`,
    );
  render();
  window.FerryGameReady = true;
})();
