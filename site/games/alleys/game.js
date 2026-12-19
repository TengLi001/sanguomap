(function () {
  "use strict";
  const E = window.AlleyGame,
    A = window.AtlasGames,
    C = window.AtlasGameCatalog;
  if (!E || !A || !C) return;
  const meta = C.games.find((g) => g.id === "alleys"),
    main = document.getElementById("game-main"),
    panel = document.getElementById("panel"),
    store = A.store("sanguomap-alleys-v1", E, 5);
  const query = new URLSearchParams(location.search);
  let shared = AlleyReplay.decode(query.get("walk")), pauseReplay;
  let state = shared || (query.has("challenge") || query.has("walk") ? null : store.current),
    message = "先看图，决定要接谁，再迈出第一步。";
  const names = {
    together: "巷口的三声回应",
    companion: "有人跟上了你",
    ledger: "布头里的一页旧账",
    escaped: "先走出这一条巷",
    unfinished: "留在图上的岔路",
  };
  function collection() {
    const found = new Set(store.trophies.map((s) => s.ending.id));
    return found.size
      ? `<section class="collection">本浏览器已走到 ${found.size} / 5 种结局<div class="ending-tags">${Object.entries(
          names,
        )
          .map(
            ([id, title]) =>
              `<span class="${found.has(id) ? "found" : ""}">${found.has(id) ? title : "尚未抵达"}</span>`,
          )
          .join("")}</div></section>`
      : "";
  }
  function intro() {
    const saved = store.current;
    main.innerHTML = `<section class="hero alley-hero"><p class="eyebrow">众生小传 · 群雄逐鹿 · 190年</p><h1 tabindex="-1">洛阳<span>最后一夜</span></h1><p class="lead">先接谁？从哪一条巷出去？</p><p class="copy">师傅把后门钥匙塞进你手里。秦婶还在西巷，小满在另一头，布坊的旧账也没带走。<br/>把图摊开。每走一步，身后的通路都可能改变。</p><p class="hero-bottom">亲手走图 / 十四回合 / 可随时撤回</p></section><section class="intro-grid"><div><p class="eyebrow">街巷撤离 · 无倒计时</p><h2>这一回，用路线作答</h2><p>点相邻格移动，或用方向键。封路次序固定，下一回合会变化的位置提前标出。接人、取旧账、出城，不必一次拿齐。</p></div><div><button type="button" class="primary wide" data-action="start">摊开巷道图 →</button>${saved ? `<div class="resume"><p>${saved.ending ? "已走到「" + saved.ending.title + "」" : "已走 " + saved.turn + " / 14 回合"}</p><button type="button" class="secondary wide" data-action="resume">${saved.ending ? "查看上次结局" : "继续上次路线"}</button></div>` : ""}</div></section>${collection()}`;
  }
  function cellInfo(s, index) {
    const f = E.fire(s.turn),
      next = E.fire(s.turn + 1),
      person = E.PEOPLE.find((p) => p.cell === index && !(s.rescued & p.id));
    if (index === s.pos) return { text: "你", cls: "you", label: "你在这里" };
    if (E.WALLS.includes(index))
      return { text: "墙", cls: "wall", label: "墙，不能通过" };
    if (f.has(index)) return { text: "封", cls: "smoke", label: "烟火已封住" };
    if (index === E.EXIT) return { text: "出城", cls: "exit", label: "出城口" };
    if (index === s.box)
      return { text: "箱", cls: "box", label: "木箱，可向空地推" };
    if (index === E.DOOR)
      return {
        text: s.door ? "门" : "锁",
        cls: s.door ? "door open" : "door",
        label: s.door ? "已开的侧门" : "锁着的侧门，相邻可花一回合打开",
      };
    if (person)
      return {
        text: person.name,
        cls: "person",
        label: person.name + "在等你",
      };
    if (index === E.BOOK && !s.book)
      return {
        text: "旧账",
        cls: "ledger",
        label: "布坊旧账，走到这里自动收好",
      };
    return {
      text: "·",
      cls: s.trail.includes(index) ? "visited" : "street",
      label: "可走的巷道",
    };
  }
  function board(s, ended = false) {
    const v = ended ? null : E.view(s),
      future = new Set(v?.nextFire || []);
    return `<div class="alley-board" role="group" aria-label="${ended ? "街巷回看，金线为已走路线" : "五行五列的虚构街巷图，点相邻格移动"}">${Array.from(
      { length: 25 },
      (_, i) => {
        const info = cellInfo(s, i),
          d = E.directionTo(s, i),
          available = !ended && d && !E.option(s, d).disabled;
        return `<button type="button" class="alley-tile ${info.cls} ${future.has(i) ? "incoming" : ""} ${available ? "reachable" : ""}" data-tile="${i}" ${ended ? "disabled" : ""} aria-label="第${Math.floor(i / 5) + 1}行第${(i % 5) + 1}列，${info.label}${future.has(i) ? "，下一回合将封住" : ""}">${info.text}<span class="coordinate" aria-hidden="true">${Math.floor(i / 5) + 1}·${(i % 5) + 1}</span>${future.has(i) ? '<small aria-hidden="true">将封</small>' : ""}</button>`;
      },
    ).join("")}</div>`;
  }
  function running(focus = false) {
    const v = E.view(state),
      count = E.PEOPLE.filter((p) => state.rescued & p.id).length,
      next = v.nextWave;
    main.innerHTML = `<div class="run-head"><h1 tabindex="-1">洛阳最后一夜<small>只画在纸上的一条撤离路线</small></h1><div class="run-menu"><button type="button" class="text-button" data-action="undo" ${state.path.length ? "" : "disabled"}>撤回</button><button type="button" class="text-button" data-action="restart">重来</button></div></div><div class="stats"><div class="${state.turn >= 11 ? "low" : ""}">已走回合<b>${state.turn} / 14</b></div><div>同行邻人<b>${count} / 2 人</b></div><div>布坊旧账<b>${state.book ? "已取" : "未取"}</b></div></div><section class="alley-layout"><div><p class="alley-message" role="status">${A.esc(message)}</p><div class="alley-wave"><span>${next ? "下批封路：第 " + next.turn + " 回合" : "不再新增封路"}</span><button type="button" class="text-button" data-action="schedule">看封路次序</button></div>${board(state)}<div class="alley-pad" role="group" aria-label="移动方向">${Object.entries(
      E.DIRS,
    )
      .map(([d, info]) => {
        const o = E.option(state, d);
        return `<button type="button" class="secondary" data-direction="${d}" ${o.disabled ? "disabled" : ""} aria-label="${info.label}${o.disabled ? "，" + o.disabled : "，" + o.label}">${{ up: "↑", right: "→", down: "↓", left: "←" }[d]}</button>`;
      })
      .join(
        "",
      )}</div><p class="fineprint">点相邻格或用方向键。误走可撤回；点远处不会自动赶路。</p></div><aside class="alley-notes"><p class="eyebrow">还在图上的人</p><p>${E.PEOPLE.map((p) => `<span class="person-chip ${state.rescued & p.id ? "found" : ""}">${p.name} · ${state.rescued & p.id ? "已同行" : "待接"}</span>`).join("")}</p><h2>接下来怎样变化</h2><p>${next ? `第 ${next.turn} 回合结束时，${next.cells.map((i) => `${Math.floor(i / 5) + 1}行${(i % 5) + 1}列`).join("、")}将封住。` : "接下来没有新一批封路，但十四回合的约定仍在。"}</p><p>红色虚线格：下一回合就会封住。<br/>绿色边线格：现在可以走。<br/>锁：先花一回合开门，再走进去。<br/>箱：身后有空地才能推。</p><p class="fineprint">接到的人自动同行，不另加移动消耗。街巷与顺序完全虚构，不对应真实洛阳道路。</p></aside></section>`;
    if (focus)
      main
        .querySelector(`[data-tile="${state.pos}"]`)
        .focus({ preventScroll: true });
  }
  function branch(index,force=false) {
    if(sync()||!state?.ending||index<0||index>=state.turn)return;
    if(!force&&shared&&store.current&&!store.current.ending&&store.current.path.length){
      A.dialog("从第 "+index+" 步重走？",
        '<p>这会替换你还没有走完的路线，已见过的结局仍保留。</p><div class="actions"><button class="secondary" data-panel="cancel">保留原路线</button>'+
        '<button class="primary" data-panel="branch" data-step="'+index+'">从这里重走</button></div>');
      return;
    }
    const piece=AlleyReplay.frames(state)[index];
    state=piece;
    shared=null;
    message="回到第 "+index+" 步。邻人、木箱、侧门和封路也已还原。";
    store.save(state);
    history.replaceState(null,"",window.AtlasStoryGame?.path || location.pathname);
    render(true);
  }
  function shareWalk(){
    const url=new URL(location.pathname,location.href);
    url.searchParams.set('walk',AlleyReplay.code(state));
    return A.share('《洛阳最后一夜》　我走过的巷道\n可以一步步看，也可以从岔路接着走。\n'+url.href);
  }
  function result() {
    const late=state.turn===E.LIMIT;
    const tip=state.rescued===3&&state.book?
      "十四个回合里，两位邻人和旧账不能一起带出城。你愿意把时间留给谁？":
      late?"走到第十四步，出城的时间已经用完。回拨几步，看看哪一条巷子还通向城门。":
      "前后都没有可走的格子了。往回看，哪一处封路挡住了退路？";
    const e = state.ending,
      people = E.PEOPLE.filter((p) => state.rescued & p.id).map((p) => p.name);
    main.innerHTML = `<section class="result"><div class="result-card"><p class="eyebrow">${shared ? "朋友的路线 · 只看不改本机进度" : "群雄逐鹿 · 这一条路线的结局"}</p><h1 tabindex="-1">${e.title}</h1><p class="result-story">${e.text}</p><div class="result-metrics"><span>已走<b>${state.turn} / 14 回合</b></span><span>同行<b>${people.join("、") || "独自"}</b></span><span>旧账<b>${state.book ? e.success ? "带出来了" : "带在身上" : "留在巷里"}</b></span></div></div><p class="result-tip">${e.success ? e.tip : tip}</p><section class="nightReplay" aria-label="回看这条路线"></section><div class="actions"><button type="button" class="primary" data-action="retry">重新走这张图 →</button><button type="button" class="secondary" data-action="share">让朋友来排路线</button></div><div class="actions"><button type="button" class="text-button" data-action="home">回开场</button><a class="text-button" href="../">回众生小传</a></div><details class="review"><summary>逐步行程记录 ▾</summary><ol class="review-list">${state.log.map((l) => `<li><b>第${l.turn}回合 · ${Math.floor(l.from / 5) + 1}行${(l.from % 5) + 1}列 → ${Math.floor(l.to / 5) + 1}行${(l.to % 5) + 1}列</b>${l.after}</li>`).join("")}</ol></details>${collection()}${A.sources(meta)}</section>`;
    pauseReplay=AlleyPlayer({host:main.querySelector(".nightReplay"),state,board,branch,share:shareWalk});
  }
  function stopReplay(){pauseReplay?.()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReplay()});
  window.addEventListener('pagehide',stopReplay);
  function render(top = false, focus = false) {
    stopReplay();pauseReplay=null;
    if (state&&!shared) window.AtlasActivity?.game("alleys",state,E.save(state).actions?.length || state.log?.length || 0,meta.title);
    document.body.classList.toggle(
      "alley-running",
      Boolean(state && !state.ending),
    );
    if (!state) intro();
    else if (state.ending) result();
    else running(focus);
    if (top) {
      window.scrollTo({ top: 0, behavior: "instant" });
      (main.querySelector("h1") || main).focus({ preventScroll: true });
    }
  }
  function sync() {
    if (store.sync()) {
      shared=null;
      state = store.current;
      message = "已读取另一页面的最新路线，请重新确认下一步。";
      render(true);
      return true;
    }
    return false;
  }
  function start(force = false) {
    if (sync()) return;
    const saved = store.current;
    if (saved && !saved.ending && saved.path.length && !force) {
      A.dialog(
        "重新摊图？",
        '<p>这会替换当前未走完的路线，已走到的结局仍会保留。</p><div class="actions"><button type="button" class="secondary" data-panel="cancel">保留路线</button><button type="button" class="primary" data-panel="start">重新开始</button></div>',
      );
      return;
    }
    shared=null;
    state = E.create();
    message = "先看图，决定要接谁，再迈出第一步。";
    store.save(state);
    try {
      history.replaceState(null, "", window.AtlasStoryGame?.path || location.pathname);
    } catch {}
    render(true);
  }
  function move(direction) {
    if (!state || state.ending || sync()) return;
    const o = E.option(state, direction);
    if (o.disabled) {
      message = o.disabled + "。可以选别的相邻格，或撤回。";
      running(true);
      return;
    }
    state = E.step(state, direction);
    message = state.log.at(-1).after;
    store.save(state);
    render(Boolean(state.ending), true);
  }
  main.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.tile) {
      if (!state || state.ending) return;
      const cell = Number(b.dataset.tile),
        dir = E.directionTo(state, cell);
      if (!dir) {
        message =
          cell === state.pos
            ? "你已在这里。点相邻格，或者用方向键。"
            : "这里只能一步步走，先点相邻的格子。";
        running(true);
        return;
      }
      move(dir);
      return;
    }
    if (b.dataset.direction) {
      move(b.dataset.direction);
      return;
    }
    switch (b.dataset.action) {
      case "schedule":
        A.dialog(
          "这张图的封路次序",
          `<p>这是抽象回合规则，不对应真实火势传播。坐标按格子左下角标注读。</p><ul>${E.WAVES.map((w) => `<li><b>${w.turn ? "第 " + w.turn + " 回合结束" : "出发前"}</b>：${w.cells.map((i) => `${Math.floor(i / 5) + 1}行${(i % 5) + 1}列`).join("、")}</li>`).join("")}</ul><p>已封位置不会重新开放。撤回一步时，回合和封路也一同还原。</p>`,
        );
        break;
      case "start":
      case "retry":
      case "restart":
        start();
        break;
      case "resume":
        if (sync()) return;
        state = store.current;
        render(true);
        break;
      case "home":
        shared=null;
        history.replaceState(null,"",window.AtlasStoryGame?.path || location.pathname);
        state = null;
        render(true);
        break;
      case "undo":
        if (sync()) return;
        state = E.undo(state);
        message = "撤回到上一步。封路与同行状态也已还原。";
        store.save(state);
        render(false, true);
        break;
      case "share":
        await A.share(
          `《洛阳最后一夜》\n我用了${state.turn}回合，走到「${state.ending.title}」。\n同一张巷道图，你会先接谁？\n${new URL(location.pathname + "?challenge=1", location.href).href}`,
        );
        break;
    }
  });
  main.addEventListener("keydown", (e) => {
    const d = {
      ArrowUp: "up",
      ArrowRight: "right",
      ArrowDown: "down",
      ArrowLeft: "left",
    }[e.key];
    if (!d || !state || state.ending || panel.open) return;
    e.preventDefault();
    if (!e.repeat) move(d);
  });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.panel === "cancel") panel.close();
    if (b?.dataset.panel === "branch") {
      panel.close();branch(Number(b.dataset.step),true);
    }
    if (b?.dataset.panel === "start") {
      panel.close();
      start(true);
    }
  });
  document
    .getElementById("help")
    .addEventListener("click", () =>
      A.dialog(
        "这张图，怎样走",
        "<p>你是一名虚构的布坊学徒。图上有两位等你接的邻人、一页旧账和一处出城口。十四回合是抽象规则，没有实际倒计时。</p><ul><li>每次点相邻格走一步，用一回合；方向键也可以操作。点墙或远处不会耗回合。</li><li>烟火封路顺序固定。右侧或下方写着下一批时间与位置，红色虚线格表示下一回合就会封住；不能走入将封的格。</li><li>侧门先花一回合用钥匙打开，再花一回合穿过。木箱只能推向空地，不能压住人、账本或出口。</li><li>走到人或旧账所在格，自动接人或收好旧账。同行者不额外拖慢速度。</li><li>到达出城口结算。十四回合用完，或已无合法下一步，会结束这次路线推演。可在游玩中撤回一步，不必因误触整局重来。</li><li>每一步自动存档于本浏览器；五种结局可反复探索，分享不带你的存档。</li></ul><p>游戏街巷、人物和烟火次序为虚构，不表示洛阳真实城门位置，也不是现实逃生指引。结局可读第六回相关原文，并看190年洛阳地图。</p>",
      ),
    );
  render();
  if(query.has('walk')&&!shared)A.notify('这条路线不完整，已回到开场。');
  window.AlleyGameReady = true;
})();
