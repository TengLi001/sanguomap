(function () {
  "use strict";
  const E = window.CartGame,
    A = window.AtlasGames,
    C = window.AtlasGameCatalog;
  if (!E || !A || !C) return;
  const meta = C.games.find((g) => g.id === "cart"),
    main = document.getElementById("game-main"),
    panel = document.getElementById("panel");
  const store = A.store("sanguomap-cart-v1", E, 5),
    query = new URLSearchParams(location.search);
  const road = window.CartRoad;
  const previousKey = "sanguomap-cart-comparison-v1";
  let previous = null;
  try {
    const raw = sessionStorage.getItem(previousKey);
    if (raw && raw.length < 1800) previous = E.restore(JSON.parse(raw));
  } catch {}
  function compareWith(last) {
    previous = last;
    try {
      if (last) sessionStorage.setItem(previousKey, JSON.stringify(E.save(last)));
      else sessionStorage.removeItem(previousKey);
    } catch {}
  }
  function smallCart(s) {
    const cells = E.board(s).flat().map(id => {
      const item = E.ITEMS[id];
      return item ? '<span style="background:'+item.color+'">'+item.short+'</span>' : '<span></span>';
    });
    return '<div class="smallCart" aria-hidden="true">'+cells.join('')+'</div>';
  }
  function invitation() {
    if (!invite) return query.has("wagon") && location.search ?
      '<p class="resume" role="status">车厢图样不完整。仍可自己装车或继续原来的进度。</p>' : '';
    const names = invite.placements.map(p=>E.ITEMS[p.id].name).join("、") || "一辆空车";
    return '<section class="wagonInvite">'+smallCart(invite)+'<div><p class="eyebrow">朋友留给你的一车家当　·　'+E.WEATHER[invite.weather].name+
      '</p><h2>同一辆车，你会怎样走？</h2><p>'+names+'</p>'+
      '<button type="button" data-action="accept" class="primary">接过这辆车 →</button>'+
      '<small>可以重新摆放。路上的选择由你来做。</small></div></section>';
  }
  function otherRoad() {
    const comparison = road.compare(previous,state);
    const links = state.log.map((entry,i)=>
      '<button type="button" data-rewind="'+i+'"><span>'+(i+1)+' · '+road.names[i]+'</span>'+
      '<small>上次　'+entry.choice+'</small><b aria-hidden="true">↺</b></button>').join('');
    const side = (name,choice,title,energy)=>'<div><small>'+name+' · '+title+
      '</small><p>'+choice+'</p><span>到最后，余力 '+energy+' 点</span></div>';
    return (comparison ? '<section class="splitRoad"><h2>两次在'+comparison.name+'，走法不同了</h2><div>'+
      side('上次',comparison.before,comparison.oldTitle,comparison.oldEnergy)+
      side('这次',comparison.now,comparison.title,comparison.energy)+'</div></section>' : '')+
      '<section class="otherRoad"><h2>家当不动，回到哪一步？</h2><p>保留到这里之前的选择。已见过的结局仍在。</p>'+
      '<div>'+links+'</div></section>';
  }
  function previousChoice() {
    if(!previous?.ending||previous.weather!==state.weather||road.pack(previous)!==road.pack(state))return '';
    const i=state.choices.length, old=previous.log[i];
    if(!old)return '';
    return '<p class="previousChoice">同一车再走　·　上次在这里，你选了「'+old.choice+'」。</p>';
  }
  let invite = road.unpack(query.get("weather"),query.get("wagon"));
  let weather = Object.hasOwn(E.WEATHER, query.get("weather"))
      ? query.get("weather")
      : "rain",
    state = query.has("weather") || query.has("wagon") ? null : store.current,
    selected = null,
    rotation = 0,
    busy = false,
    unlock = null;
  let packMessage = "";
  const endingNames = {
    company: "同一盏檐灯",
    home: "木牌认得归路",
    settled: "家当不只是物件",
    tired: "先把这一夜过好",
    pause: "先在半途借宿",
  };
  const art =
    '<svg viewBox="0 0 400 270" aria-hidden="true"><path d="M0 230Q130 204 240 235T400 220" fill="none" stroke="#b6c9a7"/><path d="M90 140H315L290 200H125Z" fill="none" stroke="#d3c4a1" stroke-width="3"/><path d="M125 200L83 232M288 200L330 230M305 173L380 149" stroke="#d3c4a1" stroke-width="3"/><circle cx="155" cy="215" r="28" fill="none" stroke="#d3c4a1" stroke-width="3"/><circle cx="273" cy="215" r="28" fill="none" stroke="#d3c4a1" stroke-width="3"/><path d="M155 188V242M128 215H182M273 188V242M246 215H300" stroke="#d3c4a1"/><path d="M131 137V80H190V137M197 137V99H249V137M253 137V58H283V137" fill="none" stroke="#acb88e" stroke-width="2"/></svg>';
  function shapeIcon(id, rot = 0) {
    const cells = E.shape(id, rot),
      w = Math.max(...cells.map((x) => x[1])) + 1,
      h = Math.max(...cells.map((x) => x[0])) + 1;
    return `<svg class="shape-icon" viewBox="0 0 ${w * 10} ${h * 10}" aria-hidden="true">${cells.map(([r, c]) => `<rect x="${c * 10 + 1}" y="${r * 10 + 1}" width="8" height="8" rx="1" fill="${E.ITEMS[id].color}"/>`).join("")}</svg>`;
  }
  function collection() {
    const found = new Set(store.trophies.map((s) => s.ending.id));
    if (!found.size) return "";
    return `<section class="collection">本浏览器已走到 ${found.size} / 5 种结局<div class="ending-tags">${Object.entries(
      endingNames,
    )
      .map(
        ([id, name]) =>
          `<span class="${found.has(id) ? "found" : ""}">${found.has(id) ? name : "尚未抵达"}</span>`,
      )
      .join("")}</div></section>`;
  }
  function home() {
    const saved = store.current;
    main.innerHTML = `<section class="hero"><p class="eyebrow">众生小传 · 黄巾之乱 · 184年</p><h1 tabindex="-1">一车家当</h1><p class="lead">能带走的，到底有多少？</p><p class="copy">涿郡的榜文刚刚传来。你推来家里的小车，娘抱着薄被，阿禾还在找那块旧木牌。<br/>先把家当摆进车厢，再陪他们走一程。</p><p class="hero-bottom">亲手装车 / 三段旅程 / 五种结局</p><div class="hero-art">${art}</div></section>${invitation()}<section class="intro-grid"><div><p class="eyebrow">收纳与取舍 · 约四分钟</p><h2>这次，先用双手做选择</h2><p>选一件物品，旋转后点车格放下。格子只有十六个，摆好后才出发；没有倒计时。</p></div><div><div class="weather-picker" role="group" aria-label="选择路况">${Object.entries(
      E.WEATHER,
    )
      .map(
        ([id, w]) =>
          `<button type="button" data-weather="${id}" aria-pressed="${weather === id}">${w.name}</button>`,
      )
      .join(
        "",
      )}</div><p class="fineprint">${E.WEATHER[weather].text}</p><div class="actions"><button class="primary" type="button" data-action="start">把车推出来 →</button></div>${saved ? `<div class="resume"><p>${E.WEATHER[saved.weather].name} · ${saved.ending ? "已走到「" + saved.ending.title + "」" : saved.phase === "pack" ? "装车中 · 已放 " + saved.placements.length + " 件" : "途中 · 已过 " + saved.choices.length + " 程"}</p><button class="secondary wide" type="button" data-action="resume">${saved.ending ? "查看上次结局" : "继续上次这一程"}</button></div>` : ""}</div></section>${collection()}`;
  }
  function head() {
    return `<div class="run-head"><h1 tabindex="-1">一车家当<small>${E.WEATHER[state.weather].name} · ${state.phase === "pack" ? "把家当装进车厢" : "陪家人走一程"}</small></h1><div class="run-menu"><button class="text-button" type="button" data-action="kit">行囊</button><button class="text-button" type="button" data-action="restart">重来</button></div></div>`;
  }
  function packing() {
    const b = E.board(state),
      sum = E.summary(state);
    main.innerHTML =
      head() +
      `<p class="pack-intro">先选物品，再点绿色车格放下。已装物品可点选取下；出发前可反复整理。</p><div class="packing"><section class="board-wrap"><div class="board-top"><b>家里的小车</b><span>已用 ${sum.cells} / 16 格</span></div><div class="cart-board" role="group" aria-label="四行四列车厢">${b
        .flatMap((row, r) =>
          row.map((id, c) => {
            const why = selected
                ? E.canPlace(state, selected, r, c, rotation)
                : null,
              possible = selected && !why;
            return `<button type="button" class="cell ${id ? "" : "empty"} ${possible ? "placeable" : ""}" style="${id ? "background:" + E.ITEMS[id].color : ""}" data-cell="${r},${c}" aria-label="第${r + 1}行第${c + 1}列，${id ? E.ITEMS[id].name : selected ? why || "可放" + E.ITEMS[selected].name : "空格"}">${id ? E.ITEMS[id].short : possible ? "＋" : "·"}</button>`;
          }),
        )
        .join(
          "",
        )}</div><div class="board-controls"><span>${selected ? "正拿着：" + E.ITEMS[selected].name : packMessage || "点一件家当拿起来"}</span><button type="button" data-action="rotate" ${selected ? "" : "disabled"}>旋转 ↻</button></div><p class="board-caption">装车是形状与空间游戏；摆放位置不影响行路效果。</p></section><section><p class="eyebrow">有些能用，有些舍不得</p><div class="item-grid" role="group" aria-label="可带的家当">${Object.entries(
        E.ITEMS,
      )
        .map(([id, item]) => {
          const loaded = state.placements.some((p) => p.id === id);
          return `<button type="button" class="item ${selected === id ? "selected" : ""} ${loaded ? "loaded" : ""}" data-item="${id}" aria-pressed="${selected === id}" aria-label="${item.name}，占${item.shape.length}格，${loaded ? "已装，点此取下重放" : "未装"}">${shapeIcon(id, selected === id ? rotation : 0)}<strong>${item.name}</strong><small>${loaded ? "已装 · 点此取下" : selected === id ? "拿起了" : "占 " + item.shape.length + " 格"}</small></button>`;
        })
        .join(
          "",
        )}</div><div class="item-detail">${selected ? `<b>${E.ITEMS[selected].name} · ${E.ITEMS[selected].shape.length}格</b>${E.ITEMS[selected].use}` : "<b>小车装不下所有家当</b>点一件看看它能做什么。不必填满十六格，带齐你想带的便能出发。"}</div><p class="load-summary">出发后：口粮 ${sum.food} 份 · 清水 ${sum.water} 份 · 精力 8 点。${!sum.items.includes("grain") || !sum.items.includes("water") ? "粮水少也能上路，但每缺一份会多耗两点精力。" : "粮水有余，可以留些力气应对途中。"}</p><div class="actions"><button class="primary wide" type="button" data-action="depart">装好了，推车上路 →</button></div></section></div>`;
  }
  function kit() {
    return `<p>已装物品：${state.placements.length ? state.placements.map((p) => E.ITEMS[p.id].name).join("、") : "未装物品，只有随身小饼与小壶"}。</p><ul>${state.placements.map((p) => `<li><b>${E.ITEMS[p.id].name}</b>：${E.ITEMS[p.id].use}</li>`).join("")}</ul><p>精力不是健康评估，份数也不是实际口粮建议；都是本关的抽象游戏规则。</p>`;
  }
  function cost(c) {
    const p = c.preview;
    return `${c.food < 0 ? "补粮 " + -c.food : "用粮 " + c.food} · ${c.water < 0 ? "补水 " + -c.water : "用水 " + c.water} · 精力 ${p.delta >= 0 ? "+" : ""}${p.delta}`;
  }
  function journey() {
    const v = E.view(state),
      last = state.log.at(-1);
    main.innerHTML =
      head() +
      `<div class="stats"><div class="${state.energy < 3 ? "low" : ""}">一家人的精力<b>${state.energy} / 10</b></div><div class="${state.food === 0 ? "low" : ""}">余下口粮<b>${state.food} 份</b></div><div class="${state.water === 0 ? "low" : ""}">余下清水<b>${state.water} 份</b></div></div><section class="journey"><div class="route-dots" aria-label="第${state.choices.length + 1}程，共三程">${["村外泥坡", "断沟边", "借宿村舍"].map((s, i) => `<span class="${i === state.choices.length ? "active" : ""}">${i + 1} · ${s}</span>`).join("")}</div>${last ? `<p class="receipt">${last.after}${last.missing ? "粮水不足额外消耗了精力。" : ""}</p>` : ""}<p class="eyebrow" style="margin-top:22px">${v.place}</p><h1 tabindex="-1">${v.title}</h1><p class="story-text">${v.text}</p><div class="choice-list">${v.choices.map((c) => `<button type="button" class="choice" data-choice="${c.id}" ${c.disabled ? "disabled" : ""}><strong>${c.label}</strong><small>${c.disabled ? "暂不可用：" + c.disabled : c.detail}</small><small class="cost">${cost(c)}</small>${!c.disabled && c.preview.missingFood + c.preview.missingWater ? `<small class="warning">粮水不足，已计入额外精力消耗</small>` : ""}${!c.disabled && c.preview.energy <= 0 ? '<small class="warning">将耗尽精力，需要在半途停下来借宿</small>' : ""}</button>`).join("")}</div>${previousChoice()}<p class="sack-line">${state.placements.map((p) => E.ITEMS[p.id].name).join(" · ") || "小车上没有物品"}</p></section>`;
  }
  function result() {
    const e = { ...state.ending, ...road.words(state) };
    main.innerHTML = `<section class="result"><div class="result-card"><p class="eyebrow">${E.WEATHER[state.weather].name} · 这一程的结局</p><h1 tabindex="-1">${e.title}</h1><p class="result-story">${e.text}</p><div class="result-metrics"><span>车上家当<b>${state.placements.length} 件 / ${E.summary(state).cells} 格</b></span><span>走过<b>${state.choices.length} / 3 程</b></span><span>余下精力<b>${Math.max(0, state.energy)} 点</b></span></div></div><p class="result-tip">${e.tip}</p>${otherRoad()}<div class="actions"><button class="primary" type="button" data-action="retry">重新装一车 →</button><button class="secondary" type="button" data-action="share">把这车家当分享给朋友</button></div><div class="actions"><button class="text-button" type="button" data-action="home">换一种路况</button><a class="text-button" href="../">回众生小传</a></div><details class="review"><summary>看看带了什么、怎样走到这里 ▾</summary>${kit()}<ol class="review-list">${state.log.map((l) => `<li><b>${l.title}</b><p>你选择：${l.choice}</p><p>${l.after}</p><small>精力 ${l.energy >= 0 ? "+" : ""}${l.energy}${l.missing ? " · 缺粮水 " + l.missing + " 份" : ""}</small></li>`).join("")}</ol></details>${collection()}${A.sources(meta)}</section>`;
  }
  function render(focus = false) {
    if (state) window.AtlasActivity?.game("cart",state,E.save(state).actions?.length || state.log?.length || 0,meta.title);
    if (!state) home();
    else if (state.phase === "pack") packing();
    else if (state.ending) result();
    else journey();
    if (focus) {
      window.scrollTo({ top: 0, behavior: "instant" });
      (main.querySelector("h1") || main).focus({ preventScroll: true });
    }
  }
  function sync() {
    if (store.sync()) {
      state = store.current;
      selected = null;
      rotation = 0;
      render(true);
      return true;
    }
    return false;
  }
  function start(w, force = false, accept = false) {
    if (sync()) return;
    const old = store.current;
    if (
      old &&
      !old.ending &&
      (old.placements.length || old.choices.length) &&
      !force
    ) {
      A.dialog(
        "重新装车？",
        `<p>这会替换当前未走完的一程，已抵达的结局仍保留。</p><div class="actions"><button type="button" class="secondary" data-panel="cancel">保留进度</button><button type="button" class="primary" data-panel="start" data-accept="${accept}" data-weather="${w}">重新开始</button></div>`,
      );
      return;
    }
    clearTimeout(unlock);
    busy = false;
    weather = w;
    state = accept && invite ? invite : E.create(w);
    compareWith(null);
    invite = null;
    packMessage = "";
    selected = null;
    rotation = 0;
    store.save(state);
    try {
      history.replaceState(null, "", window.AtlasStoryGame?.path || location.pathname);
    } catch {}
    render(true);
  }
  function mutate(fn, focus = false) {
    if (sync()) return;
    try {
      state = fn(state);
      store.save(state);
      render(focus);
    } catch (e) {
      A.notify(e.message || "操作未生效，请重试。");
    }
  }
  main.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.hasAttribute("data-rewind")) {
      if (sync() || !state?.ending) return;
      const completed = state;
      const again = road.rewind(completed, Number(b.dataset.rewind));
      compareWith(completed);
      busy = false;
      clearTimeout(unlock);
      state = again;
      store.save(state);
      render(true);
      return;
    }
    if (b.dataset.weather) {
      weather = b.dataset.weather;
      render();
      main
        .querySelector(`[data-weather="${weather}"]`)
        .focus({ preventScroll: true });
      return;
    }
    if (b.dataset.item) {
      if (sync()) return;
      const id = b.dataset.item;
      if (state.placements.some((p) => p.id === id)) {
        state = E.remove(state, id);
        store.save(state);
      }
      selected = id;
      rotation = 0;
      render();
      main.querySelector(`[data-item="${id}"]`).focus({ preventScroll: true });
      return;
    }
    if (b.dataset.cell) {
      if (!selected) {
        const [r, c] = b.dataset.cell.split(",").map(Number),
          id = E.board(state)[r][c];
        if (id) {
          if (sync()) return;
          state = E.remove(state, id);
          store.save(state);
          selected = id;
          rotation = 0;
          render();
        } else A.notify("先在家当栏里选一件物品。");
        return;
      }
      const [r, c] = b.dataset.cell.split(",").map(Number),
        why = E.canPlace(state, selected, r, c, rotation);
      if (why) {
        A.notify(why + "；可以旋转，或取下别的物品再摆。");
        return;
      }
      const id = selected;
      if (sync()) return;
      state = E.place(state, id, r, c, rotation);
      packMessage = E.ITEMS[id].name + "已装车";
      selected = null;
      rotation = 0;
      store.save(state);
      render();
      main.querySelector(`[data-item="${id}"]`).focus({ preventScroll: true });

      return;
    }
    if (b.dataset.choice) {
      if (busy || sync()) return;
      busy = true;
      mutate((s) => E.choose(s, b.dataset.choice), true);
      unlock = setTimeout(() => {
        busy = false;
      }, 220);
      return;
    }
    switch (b.dataset.action) {
      case "accept":
        if (invite) start(invite.weather, false, true);
        break;
      case "start":
        start(weather);
        break;
      case "resume":
        if (sync()) return;
        state = store.current;
        render(true);
        break;
      case "restart":
        start(state.weather);
        break;
      case "retry":
        start(state.weather);
        break;
      case "home":
        weather = state.weather;
        state = null;
        render(true);
        break;
      case "rotate":
        rotation = (rotation + 1) % 4;
        render();
        main
          .querySelector('[data-action="rotate"]')
          .focus({ preventScroll: true });
        break;
      case "depart":
        selected = null;
        mutate(E.depart, true);
        break;
      case "kit":
        A.dialog("车上的家当", kit());
        break;
      case "share": {
        const url = new URL(location.pathname, location.href);
        url.searchParams.set("weather", state.weather);
        url.searchParams.set("wagon", road.pack(state));
        await A.share(
          `《一车家当》· ${E.WEATHER[state.weather].name}\n我带了${state.placements.length}件家当，走到「${state.ending.title}」。\n把这车家当留给你。走到断沟边，你会怎么选？\n${url.href}`,
        );
        break;
      }
    }
  });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.panel === "cancel") panel.close();
    if (b?.dataset.panel === "start") {
      const w = b.dataset.weather;
      panel.close();
      start(w, true, b.dataset.accept === "true");
    }
  });
  document
    .getElementById("help")
    .addEventListener("click", () =>
      A.dialog(
        "这一车，怎么装",
        `<p>你是一位虚构的农户长女。先装车，再陪家人走过三程。没有倒计时，也没有随机判输赢。</p><ul><li><b>装车：</b>选物品，必要时旋转，再点绿色车格放下。每件只能带一份，不能重叠或越出车沿。点击已装的物品可取下，出发前都能重摆。</li><li><b>旅程：</b>开始有八点精力，一份随身粮、一份水。粮袋与水囊各加三份。每缺一份粮或水会额外少两点精力；选择上的数值已经计入这个消耗。</li><li><b>用处：</b>绳、工具、鞋、被褥和旧物各自提供办法。不必带齐，也不必填满车厢。</li><li><b>借宿：</b>精力耗尽就提前停下，不会突然让家人消失。雨夜需要暖和的歇处；找到门和睡得暖，是两回事。</li><li><b>存档：</b>每次摆放和选择自动保存于本浏览器。分享只带路况，不带个人进度。</li></ul><p>规则、家庭与村路为假想推演。结局可以读第一回相关原文、注释和引申，也能打开主站的涿郡地图。</p>`,
      ),
    );
  render();
  window.CartGameReady = true;
})();
