window.StageUI = (function () {
  const E = RegisterGame;
  let selected = "lan";
  const cardName = (id) => E.card(id)?.name || "待配";
  function houses(s, ended = false) {
    return `<div class="register-houses" role="group" aria-label="从西到东的四户排序示意">${E.HOUSES.map((name, i) => `<button class="house ${s.confirmed.includes(i) ? "confirmed" : ""}" data-play="house:${i}" ${ended ? "disabled" : ""} aria-label="第${i + 1}户${name}，人名${cardName(s.houses[i].person)}，旧物${cardName(s.houses[i].object)}"><span class="roof" aria-hidden="true"></span><b>${i + 1} · ${name}</b><span>人名 <strong>${cardName(s.houses[i].person)}</strong></span><span>旧物 <strong>${cardName(s.houses[i].object)}</strong></span>${ended ? `<em>${s.confirmed.includes(i) ? "证据一致 · 已确认" : "仍待核对"}</em>` : ""}</button>`).join("")}</div>`;
  }
  return {
    after(main, s, id) {
      if (id === "check" && !s.ending)
        main
          .querySelector(".audit")
          ?.scrollIntoView({ block: "start", behavior: "instant" });
    },
    lead: "天下归一，名字仍要一户户找回来。",
    story:
      "兵事过去，四户人家的证词和旧物送到了案前。<br>你是一名里巷书吏。先核对，再落笔，不把猜测写成相认。",
    call: "把散开的线索放回同一扇门",
    short:
      "先选一张人名或旧物卡，再点一户配入。四户从西向东排列，每户一个人名、一件旧物。证词互相补足，逐条对照才能确认。",
    start: "摊开归家名簿",
    prompt:
      "四户从左到右为西→东。选线索卡，再点一户；同类卡会替换，重复点同一配对可取回。",
    finish: "收笔暂记",
    confirm:
      "只记下证据一致的完整配对，其余留待核对。之后可以撤回结算继续推理。",
    challenge: "四个人名、四件旧物，能把四扇门都对上吗？",
    rules:
      "<p>四户按西→东排列，编号1至4只是排序示意，并非实际古城地图。每户配一个人名和一件旧物，每张卡只用一次。</p><p>先点卡，再点一户；同类卡会替换，原卡回到待配。把已配卡放到同一户会取回。卡上证词全部可靠，“紧东/紧西”表示相邻，“隔一户”表示编号相差二。</p><p>“逐条对照”会标出已符合、相冲突和待补线索，不扣分、不限次数；全部一致时完成。也可“收笔暂记”，仅将能确认的完整配对写入结局，其他保留待核。可以撤回，自动存档，无倒计时。</p><p>人物、物件与名簿情节为本站虚构。原文见第一百二十回安民与归晋段落，地图回到280年建业。</p>",
    reset() {
      selected = "lan";
    },
    select(x) {
      selected = x;
    },
    resolve(id) {
      return id.startsWith("house:")
        ? "assign:" + selected + ":" + id.split(":")[1]
        : id;
    },
    subtitle(s) {
      return `试配 ${s.houses.reduce((n, h) => n + Boolean(h.person) + Boolean(h.object), 0)} / 8 张 · 先核对，再落笔`;
    },
    feedback(s, id) {
      return id === "check"
        ? s.audit?.tests.some((x) => x === false)
          ? "有证词相冲突。下方已标出，调整后可再核对。"
          : "已有线索未齐，继续把空缺配上再核对。"
        : "暂配已更新，尚未正式写入名簿。";
    },
    metrics(s) {
      return `<div class="result-metrics"><span>已确认<b>${s.confirmed.length} / 4户</b></span><span>未确认<b>${4 - s.confirmed.length}户待核</b></span></div>`;
    },
    review(s) {
      return houses(s, true) + "<p>未确认处只是试排，不作为正式归家结果。</p>";
    },
    running(s) {
      return `<section class="register-desk"><p class="register-axis">西 ← 四户排序示意 → 东</p>${houses(s)}<div class="register-control"><p>已选：<b>${cardName(selected)}</b> · 点一户放入</p><button class="primary" data-play="check">逐条对照证词</button></div></section>${s.audit ? `<ul class="audit">${E.RULES.map((r, i) => `<li class="${s.audit.tests[i] === false ? "conflict" : ""}">${s.audit.tests[i] === true ? "✓ 符合" : s.audit.tests[i] === false ? "! 冲突" : "○ 待补"} · ${r}</li>`).join("")}</ul>` : ""}<h2 class="register-heading">证词与旧物 · 点卡选择</h2><div class="register-cards">${E.CARDS.map(
        (c) => {
          const at = s.houses.findIndex((h) => h[c.type] === c.id);
          return `<button class="evidence ${selected === c.id ? "chosen" : ""}" data-select="${c.id}" aria-pressed="${selected === c.id}"><span>${c.type === "person" ? "证词" : "旧物"} · ${at < 0 ? "待配" : "暂配第" + (at + 1) + "户"}</span><b>${c.name}</b><p>${c.text}</p></button>`;
        },
      ).join("")}</div>`;
    },
  };
})();

(function () {
  "use strict";
  const E = window.RegisterGame,
    U = window.StageUI,
    A = AtlasGames,
    meta = AtlasGameCatalog.games.find((g) => g.id === "register"),
    main = document.getElementById("game-main"),
    panel = document.getElementById("panel"),
    store = A.store("sanguomap-register-v1", E, 4);
  let state = location.search.includes("challenge") ? null : store.current,
    message = "";
  const collection = () =>
    `<p class="fineprint">本浏览器已走到 ${new Set(store.trophies.map((s) => s.ending.id)).size} / 4 种结局</p>`;
  function render(top = false) {
    if (state) window.AtlasActivity?.game("register",state,E.save(state).actions?.length || state.log?.length || 0,meta.title);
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
    U.after?.(main, state, id);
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
