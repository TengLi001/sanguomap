(function () {
  "use strict";
  const E = window.LetterGame, signals=window.LetterSignals;
  if (!E) return;
  const $ = (s) => document.querySelector(s);
  const main = $("#game-main"),
    panel = $("#panel"),
    notice = $("#notice");
  const KEY = "sanguomap-letter-game-v1";
  const endingNames = {
    lanterns: "两岸灯明",
    truth: "把疑点送进灯下",
    company: "有人与你一同抵岸",
    delivered: "一封信的分量",
    quiet: "信到，疑云未散",
    late: "差一步天明",
    misled: "高灯下的空岸",
  };
  const params = new URLSearchParams(location.search);
  let selectedNight = Object.hasOwn(E.NIGHTS, params.get("night"))
    ? params.get("night")
    : "wind";
  let state = null,
    current = null,
    collection = [],
    persistent = true,
    lastRaw = null,
    busy = false,
    unlockTimer = null;
  const esc = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  function notify(text) {
    notice.textContent = text;
    notice.hidden = !text;
  }
  function load() {
    try {
      lastRaw = localStorage.getItem(KEY);
      if (!lastRaw) return;
      const data = JSON.parse(lastRaw);
      if (
        !data ||
        data.version !== E.VERSION ||
        !Array.isArray(data.collection) ||
        data.collection.length > 7
      )
        throw new Error("bad store");
      current = data.current ? E.restore(data.current) : null;
      collection = data.collection
        .map((raw) => E.restore(raw))
        .filter((s) => s.ending);
      collection = [
        ...new Map(collection.map((s) => [s.ending.id, s])).values(),
      ];
    } catch (err) {
      current = null;
      collection = [];
      if (err.name === "SecurityError") {
        persistent = false;
        notify(
          "此浏览器不允许保存进度，本页仍可完整游玩；关闭或刷新后进度会丢失。",
        );
      } else notify("旧进度未能读取，已安全回到开场。开始新局即可建立新存档。");
    }
  }
  function changedElsewhere() {
    if (!persistent) return false;
    try {
      if (localStorage.getItem(KEY) !== lastRaw) {
        load();
        state = current;
        notify("另一页面更新了存档，已载入最新进度。请重新确认选择。");
        render(true);
        return true;
      }
    } catch {
      persistent = false;
      notify(
        "浏览器暂时不允许保存进度，本页仍可继续；关闭或刷新后，这次进度可能丢失。",
      );
    }
    return false;
  }
  function persist() {
    current = state;
    if (state) window.AtlasActivity?.game("letter",state,state.path.length,"一封军报");
    if (
      state?.ending &&
      !collection.some((s) => s.ending.id === state.ending.id)
    )
      collection.push(state);
    if (!persistent) return;
    try {
      const raw = JSON.stringify({
        version: E.VERSION,
        current: state ? E.save(state) : null,
        collection: collection.map(E.save),
      });
      localStorage.setItem(KEY, raw);
      lastRaw = raw;
    } catch {
      persistent = false;
      notify(
        "进度暂时无法写入浏览器，本页可以继续玩；关闭或刷新后，这次进度可能丢失。",
      );
    }
  }
  function showPanel(title, html) {
    $("#panel-title").textContent = title;
    $("#panel-body").innerHTML = html;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }
  function closePanel() {
    panel.close();
  }
  function help() {
    showPanel(
      "这一夜，怎么走",
      `<p>你是一名虚构的传令兵。目标是在天亮前，将军报送进接应营。每局最多八次选择，通常三到五分钟。</p><ul><li><b>十二刻余裕：</b>时间只随选择流逝，可以慢慢读。累计花费超过十二刻就会误时；恰好十二刻仍可送达。</li><li><b>体力：</b>出发时六点，上限八点；不足以支付的选择会注明原因。总有不耗体力的办法，但可能更慢。</li><li><b>线索：</b>原信、传言和核实结果并不等价。随时打开「行囊·手记」回看。</li><li><b>后果：</b>同一夜的条件固定，没有暗骰；换一个风雾条件，路线代价也会变化。</li><li><b>存档：</b>仅存于本浏览器，不需登录。支持时会自动保存每一步；链接只分享夜况，不包含你的进度。</li></ul><p>这是据赤壁背景创作的假想推演。人物、军报、渡口与路线均为虚构；结局后可以回到原著与编注。</p>`,
    );
  }
  const riverArt = `<svg viewBox="0 0 600 360" aria-hidden="true"><g fill="none" stroke="#b6c9b5" stroke-width="1"><path d="M0 260Q100 200 240 258T600 235M0 287Q130 230 280 287T600 270M50 310Q190 270 360 315T600 300"/><path d="M45 206L155 99L245 182L310 124L445 228L530 168L600 217" opacity=".5"/><path d="M155 99L176 160L204 153M310 124L337 185L356 177" opacity=".35"/></g><circle cx="475" cy="60" r="27" fill="#cbbf91" opacity=".55"/><path d="M190 261Q245 287 312 261L290 279H212Z" fill="#ced3b8"/><path d="M256 260V210M254 212L285 251H254Z" fill="#b7c6af" stroke="#b7c6af"/><path d="M373 218V170M385 221V178" stroke="#a6b59b"/><g fill="#d9b876"><circle cx="373" cy="168" r="4"/><circle cx="385" cy="176" r="3"/></g></svg>`;
  function renderHome() {
    const saved = current;
    main.innerHTML = `<section class="hero"><div class="hero-kicker">三国图志 · 独立文字冒险</div><h1 tabindex="-1">一封军报</h1><p class="subtitle">天亮前，你能把信送到吗？</p><p class="hero-copy">江上还没有起火。你只是一个传令兵。<br />有人递来改令，有人等你开船。<br />这一夜，什么值得你慢一步？</p><div class="hero-bottom">八次抉择 / 三条路线 / 七种结局</div><div class="hero-art">${riverArt}</div></section>
      <section class="start-area"><div class="start-copy"><div class="eyebrow">一局三五分钟 · 无倒计时</div><h2>先选这一夜的风</h2><p>风雾会改变赶路与渡水的代价。条件固定，输赢由选择决定，可以放心慢慢读。</p><a class="small-link" href="../../">继续看地图与原文 ↗</a></div><div><div class="night-picker" role="group" aria-label="选择夜况">${Object.entries(
        E.NIGHTS,
      )
        .map(
          ([id, n]) =>
            `<button type="button" data-night="${id}" aria-pressed="${id === selectedNight}">${n.name}</button>`,
        )
        .join(
          "",
        )}</div><p class="night-detail">${E.NIGHTS[selectedNight].detail}</p><button class="primary wide" type="button" data-action="start">今夜出发 <span aria-hidden="true">→</span></button>${saved ? `<div class="resume"><p>${E.NIGHTS[saved.night].name} · ${saved.ending ? `上次抵达「${saved.ending.title}」` : `已作 ${saved.path.length} 次选择 · 用时 ${saved.time}/12 刻`}</p><button class="secondary wide" type="button" data-action="resume">${saved.ending ? "查看上次结局" : "继续上次旅程"}</button></div>` : ""}</div></section>${collectionHTML()}`;
  }
  function collectionHTML() {
    if (!collection.length) return "";
    const ids = new Set(collection.map((s) => s.ending.id));
    return `<div class="section-rule"><span>这一夜的回声</span><span class="collection">本浏览器已抵达 ${ids.size} / 7 个结局</span></div><div class="ending-tags">${Object.entries(
      endingNames,
    )
      .map(
        ([id, title]) =>
          `<span class="${ids.has(id) ? "found" : ""}">${ids.has(id) ? title : "尚未抵达"}</span>`,
      )
      .join("")}</div>`;
  }
  function itemsHTML(s) {
    const items = Object.entries(E.ITEMS).filter(([id]) => s.flags[id]);
    return `<ul class="item-list">${items.length ? items.map(([, label]) => `<li>${label}</li>`).join("") : "<li>一封军报</li>"}</ul>`;
  }
  function journalHTML(s) {
    return `<p class="eyebrow">出发时读到的原信 · 游戏虚构</p><p class="original-order">接应仍在旧柳渡，以两盏低灯为记。<br />没有另换渡口的命令。</p><p class="eyebrow">行囊与线索</p>${itemsHTML(s)}<ul class="journal-list">${s.log.length ? s.log.map((l) => `<li><h3>${l.step}. ${l.title}</h3><p>你选择：${l.choice}</p><p>${l.after}</p><small>${costText(l.time, l.strength)} · 累计 ${l.total}/12 刻${l.letter ? " · 原信受潮" : ""}</small></li>`).join("") : "<li>故事刚开始，尚未作出选择。</li>"}</ul>`;
  }
  function costText(time, strength) {
    return (
      (time ? `用时 ${time} 刻` : "不额外耗时") +
      (strength ? ` / 体力 ${strength > 0 ? "+" : ""}${strength}` : "")
    );
  }
  function routeHTML(s) {
    const reed = s.route === "reed",
      town = s.route === "town",
      ridge = s.route === "ridge";
    const step = s.ending ? Math.min(8,s.log.at(-1).step+1) : E.view(s).step;
    const atCamp = step >= 7 && (!s.flags.wrongbank || s.flags.corrected);
    const dots = [
      [35, 100, "出发营", step > 1],
      [155, 38, "芦苇滩", reed],
      [155, 100, "荒集", town],
      [155, 153, "山脊道", ridge],
      [280, 100, "哨棚", step >= 4],
      [380, 100, "旧柳渡", step >= 5],
      [470, 153, "江面", step >= 6],
      [555, 100, "接应营", atCamp],
      [650, 100, "交信", s.ending?.success],
      [
        555,
        35,
        s.flags.wrongbank ? "新渡·空哨" : "新渡·传言",
        s.flags.wrongbank,
      ],
    ];
    return `<details class="route-box"><summary>这一夜的路 <small>${s.route ? E.ROUTES[s.route] : "尚未选路"}</small></summary>
      <svg viewBox="0 0 680 200" role="img" aria-label="虚构路线示意：出发营经三条支路之一到旧柳渡，再渡水辨认接应灯号。不是实际地理地图。">
      <path d="M0 157Q80 142 180 165T400 155T680 170" fill="none" stroke="#cad5ca" stroke-width="16"/>
      <g class="map-line">
        <path class="${reed ? "map-visited" : ""}" d="M35 100L155 38L280 100"/>
        <path class="${town ? "map-visited" : ""}" d="M35 100H280"/>
        <path class="${ridge ? "map-visited" : ""}" d="M35 100L155 153L280 100"/>
        <path class="${step >= 4 ? "map-visited" : ""}" d="M280 100H380"/>
        <path class="${step >= 6 ? "map-visited" : ""}" d="M380 100L470 153"/>
        <path class="${atCamp&&!s.flags.wrongbank ? "map-visited" : ""}" d="M470 153L555 100"/>
        <path class="${s.ending?.success ? "map-visited" : ""}" d="M555 100H650"/>
        <path d="M470 153Q500 65 555 35" stroke-dasharray="4 5" style="stroke:${s.flags.wrongbank ? "#9c493c" : "#b9c1b0"}"/>
        ${s.flags.corrected ? '<path d="M555 35Q604 65 555 100" class="map-visited" stroke-dasharray="4 5"/>' : ""}
      </g>${dots.map(([x, y, name, active]) => `<circle cx="${x}" cy="${y}" r="4" fill="${active ? "#315b4b" : "#b6bfaf"}"/><text class="map-label ${active ? "map-active" : ""}" x="${x}" y="${y - 13}" text-anchor="middle">${name}</text>`).join("")}</svg>
      <small>虚构路线示意，不对应实际地理位置。</small></details>`;
  }
  function clueList(s){
    return `<dl class="signalClues">${signals.evidence(s).map(([who,what])=>
      `<div><dt>${esc(who)}</dt><dd>${esc(what)}</dd></div>`).join('')}</dl>`;
  }
  function riverPanel(s){
    return `<section class="riverLook" aria-label="江上辨灯，虚构情境">
      <div class="lookOut">
        ${signals.picture(s.night)}
        <button type="button" data-signal="low" aria-pressed="false" aria-label="察看水边的两盏低灯"><span>看低灯</span></button>
        <button type="button" data-signal="high" aria-pressed="false" aria-label="察看岸上的一盏高灯"><span>看高灯</span></button>
      </div>
      <p role="status" class="lampReading">${signals.observe(s)}</p>
      <details><summary>对照原信和沿途见闻</summary>${clueList(s)}</details>
    </section>`;
  }
  function storyText(v){
    if(state.node==='river'){
      const [,second,third]=v.paragraphs;
      return riverPanel(state)+`<div class="story-text"><p>船底又涌上水，船夫腾不出手辨灯。${second}</p><p>${third}</p></div>`;
    }
    const record=state.node==='report'?`<details class="reportNotes"><summary>交信前，再核对一遍消息来处</summary>${clueList(state)}</details>`:'';
    return `<div class="story-text">${v.paragraphs.map(p=>`<p>${p}</p>`).join('')}</div>`+record;
  }
  function orderHTML(){
    const q=signals.order(state);
    if(!q)return '';
    return `<section class="readOrder" aria-labelledby="orderTitle">
      <div class="eyebrow">换到演义里 · 第四十九回</div>
      <h2 id="orderTitle">${q.question}</h2>
      <p>小说里周瑜给各路兵马约了不同的信号。任选一个，看看他怎么说。</p>
      <div class="pickOrder">${signals.orders.map((a,i)=>`<button type="button" class="secondary" data-order="${i}" aria-pressed="false">${a.answer}</button>`).join('')}</div>
      <div class="orderResponse" role="status"></div>
      <a href="../../?from=reflection&game=letter#r=49&p=c049-p019">读周瑜排兵布阵的原段 →</a>
    </section>`;
  }
  function chooseOrder(button){
    const q=signals.order(state),picked=signals.orders[Number(button.dataset.order)];
    if(!q||!picked)return;
    main.querySelectorAll('[data-order]').forEach(b=>b.setAttribute('aria-pressed',b===button));
    const right=q===picked;
    const note=right?picked.detail:'这是给'+picked.who+'的信号。再找找给'+q.who+'的那一道。';
    main.querySelector('.orderResponse').innerHTML=`<p>${note}</p><blockquote>“${picked.quote}”</blockquote>`;
  }
  function renderRun() {
    const v = E.view(state),
      last = state.log.at(-1);
    main.innerHTML = `<div class="run-head"><div class="run-name">一封军报<small>${E.NIGHTS[state.night].name} · ${state.route ? E.ROUTES[state.route] : "尚未选路"}</small></div><div class="run-menu"><button class="text-button" type="button" data-action="journal">行囊·手记</button><button class="text-button" type="button" data-action="restart">重开</button></div></div><div class="stats" aria-label="当前状况"><div class="stat ${state.time >= 10 ? "urgent" : ""}">天亮前还剩<b>${12 - state.time} <small>/ 12 刻</small></b></div><div class="stat">体力<b>${state.strength} <small>/ 8</small></b></div><div class="stat">原信<b>${state.letter === 2 ? "完好" : "受潮"}</b></div></div><div class="progress" aria-label="第 ${v.step} 次选择，共八次">${Array.from({ length: 8 }, (_, i) => `<i class="${i + 1 < v.step ? "done" : i + 1 === v.step ? "current" : ""}"></i>`).join("")}</div><p class="scene-meta">第 ${v.step} / 8 抉择 · ${state.node==="gate"&&state.flags.wrongbank?"新渡 · 空哨":v.place}</p><div class="story-layout"><section class="story">${last ? `<div class="receipt">${last.after}<span>${costText(last.time, last.strength)}${last.letter ? " · 原信受潮" : ""}</span></div>` : ""}<h1 tabindex="-1">${v.title}</h1>${storyText(v)}<div class="choices" aria-label="作出选择">${v.choices.map((c, i) => `<button class="choice" type="button" data-choice="${c.id}" ${c.disabled ? "disabled" : ""}><span class="choice-number" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><strong>${c.label}</strong>${c.disabled||c.hint!==costText(c.time,c.strength)?`<span class="choice-hint">${c.disabled ? `暂不可选：${c.disabled}` : c.hint}</span>`:""}<span class="cost"><span>${costText(c.time, c.strength)}</span>${c.late && !c.disabled ? '<span class="late">将超过时限，本局会结束</span>' : ""}</span></button>`).join("")}</div></section><aside class="side-notes"><h2>原信里写着</h2><p>旧柳渡<br />两盏低灯<br />没有换渡口的命令</p><h2>随身携带</h2>${itemsHTML(state)}</aside></div>${routeHTML(state)}`;
  }
  function reflectionHTML() {
    const cards = window.LetterReflection?.build(state) || [];
    return `<details class="personal-reflection"><summary>从渡口到军报 · 对读第四十一、四十九回</summary>${cards.map(c => `<article><h3>${esc(c.title)}</h3><p class="chosen">你选择：${esc(c.choice)} · 用时 ${c.cost} 刻</p><p>${esc(c.consequence)}</p><p>${esc(c.connection)}</p><blockquote>“${esc(c.quote)}”</blockquote><a class="secondary" href="../../?from=reflection&game=letter#r=${c.chapter}&p=${c.paragraph}">读第${c.chapter}回这一段 →</a></article>`).join('')}</details>`;
  }
  function renderEnding() {
    const e = state.ending,
      savedOriginal = state.flags.copy ? "有抄件" : "无抄件";
    main.innerHTML = `<section class="result"><div class="result-card"><p class="eyebrow">${E.NIGHTS[state.night].name} · 这一夜，你的结局</p><span class="seal">${e.seal}</span><h1 tabindex="-1">${e.title}</h1><p class="result-story">${e.text}</p><div class="result-metrics"><span>累计用时<b>${state.time} / 12 刻</b></span><span>途经<b>${E.ROUTES[state.route] || "出发营"}</b></span><span>原信<b>${state.letter === 2 ? "完好" : "受潮"} · ${savedOriginal}</b></span></div></div><p class="result-tip">${e.lesson}</p>${signals.beforeRiver(state)?'<button class="text-button returnRiver" type="button" data-action="river">保留前五次选择，回江心重选 ↺</button>':''}${orderHTML()}${reflectionHTML()}<div class="actions"><button class="primary" type="button" data-action="retry">再走这一夜 →</button><button class="secondary" type="button" data-action="share">邀朋友走同一夜</button></div><div class="actions"><button class="text-button save-image" type="button" data-action="image">保存结局卡</button><button class="text-button" type="button" data-action="home">换一夜风雾</button></div><details class="result-review"><summary>复盘这 ${state.path.length} 次选择</summary>${journalHTML(state)}</details>${routeHTML(state)}${collectionHTML()}<details class="source-note"><summary>从东风到油布 · 小说与番外的差别</summary><blockquote>“将近三更时分，忽听风声响，旗旛转动。”</blockquote><small>第四十九回原文节选，简体显示。</small><p>小说把风向的变化与军队调动接在一起。游戏里的十二刻，是让你体会传令取舍的规则；并非原著中的计时，也不对应实际古代时长。</p><p>本回还写到火船以“青布油单”遮盖引火之物，油布在小说中有具体用途。游戏把它改作护信、补船的物品。传令兵、真假改令、候渡人家和七种结局均为本站虚构，不是小说佚文。</p><div class="source-links"><a href="../../?from=letter&r=49&p=c049-p012#s=4&r=49&p=c049-p012" target="_blank" rel="noopener">读东风起处原文 ↗</a><a href="../../?from=letter&r=49&p=c049-p009#s=4&r=49&p=c049-p009" target="_blank" rel="noopener">读火船与油单原文 ↗</a><a href="../../?from=letter&r=49&p=c049-p030#s=4&r=49&rp=chibi-05&p=c049-p030" target="_blank" rel="noopener">读赤壁选段与编注 ↗</a></div><small>在新页面打开三国图志；本页结局保留。</small></details></section>`;
  }
  function render(focus = false) {
    if (!state) renderHome();
    else if (state.ending) renderEnding();
    else renderRun();
    if (state) window.AtlasActivity?.game("letter",state,state.path.length,"一封军报");
    if (focus) {
      window.scrollTo({ top: 0, behavior: "instant" });
      (main.querySelector("h1") || main).focus({ preventScroll: true });
    }
  }
  function start(night, replace = false) {
    if (changedElsewhere()) return;
    if (current && !current.ending && current.path.length && !replace) {
      showPanel(
        "重新启程？",
        `<p>当前的${E.NIGHTS[current.night].name}已作 ${current.path.length} 次选择。新局会替换这一次未完成的进度；已抵达的结局仍会保留。</p><div class="actions"><button class="secondary" type="button" data-dialog="cancel">保留这次进度</button><button class="primary" type="button" data-dialog="confirm-start" data-night="${night}">开始新局</button></div>`,
      );
      return;
    }
    selectedNight = night;
    state = E.create(night);
    clearTimeout(unlockTimer);
    busy = false;
    persist();
    // A shared challenge is consumed on start, so reload resumes this run.
    try {
      history.replaceState(null, "", window.AtlasStoryGame?.path || location.pathname);
    } catch {
      /* file previews */
    }
    render(true);
  }
  function shareText() {
    const url = new URL(location.pathname, location.href);
    url.searchParams.set("night", state.night);
    return `《一封军报》${E.NIGHTS[state.night].name}\n我走过${E.ROUTES[state.route]}，用时${state.time}刻，抵达「${state.ending.title}」。\n同一夜，没有暗骰。换你，能把信送到吗？\n${url.href}`;
  }
  async function share() {
    const text = shareText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "一封军报 · 三国图志", text });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        notify("挑战文字和链接已复制，可以发给朋友。链接不含你的存档。");
        return;
      } catch {
        /* HTTP or browser permission: manual copy */
      }
    }
    showPanel(
      "把这一夜留给朋友",
      `<p>长按或全选下方文字复制。朋友会从同一夜况的开场出发，不会读取你的存档。</p><label for="share-text" class="eyebrow">挑战文字与链接</label><textarea id="share-text" readonly>${esc(text)}</textarea><button class="secondary wide" type="button" data-dialog="select-share">全选文字</button>`,
    );
  }
  async function saveImage() {
    const snapshot=state;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1420;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas unavailable");
      ctx.fillStyle = "#f5f0e4";
      ctx.fillRect(0, 0, 1080, 1420);
      const sky={wind:'#122c36',mist:'#49606a',cold:'#17243c'}[state.night];
      ctx.fillStyle=sky;
      ctx.fillRect(55,55,970,490);
      try{
        const view=new Image();
        const svg=signals.picture(snapshot.night).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="500" ');
        view.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
        await view.decode();
        ctx.drawImage(view,55,242,970,304);
      }catch{
        ctx.fillStyle="#f5f0e4";
        ctx.font="38px serif";
        ctx.fillText("接应仍在旧柳渡，以两盏低灯为记。",105,423);
      }
      if(state!==snapshot)return;
      ctx.fillStyle="#efe9d3";
      ctx.font="25px sans-serif";
      ctx.fillText("三国图志 · 江上短篇",105,123);
      ctx.font="80px serif";
      ctx.fillText("一封军报",100,225);
      ctx.font="30px serif";
      ctx.textAlign="right";
      ctx.fillText(E.NIGHTS[state.night].name+"　/　"+state.path.length+" 次抉择",965,223);
      ctx.textAlign="left";
      ctx.fillStyle = "#9c493c";
      ctx.font = "26px sans-serif";
      ctx.fillText("这一夜，我抵达了", 100, 650);
      ctx.fillStyle = "#20393b";
      ctx.font = "54px serif";
      let y = 750;
      function wrap(text, x, width, lineHeight) {
        let line = "";
        for (const c of text) {
          if (ctx.measureText(line + c).width > width) {
            ctx.fillText(line, x, y);
            y += lineHeight;
            line = "";
          }
          line += c;
        }
        if (line) {
          ctx.fillText(line, x, y);
          y += lineHeight;
        }
      }
      wrap(state.ending.title, 100, 850, 78);
      ctx.font = "28px sans-serif";
      y += 30;
      wrap(
        `途经${E.ROUTES[state.route]} · 用时${state.time}/12刻`,
        100,
        850,
        48,
      );
      y += 35;
      ctx.font = "32px serif";
      wrap(state.flags.wrongbank
        ?"我追过一盏高灯。你会信那张没有来处的改令吗？"
        :state.flags.rescued?"我替一家人留了船位。换你，会让谁同渡？"
        :"两盏低灯，一道改令。换你，会把信送到哪里？",100,850,54);
      ctx.strokeStyle = "#bdc9b7";
      ctx.beginPath();
      ctx.moveTo(100, 1110);
      ctx.lineTo(980, 1110);
      ctx.stroke();
      ctx.font = "22px sans-serif";
      ctx.fillStyle = "#657271";
      const local=['localhost','127.0.0.1','[::1]',''].includes(location.hostname);
      ctx.fillText(local?"同一夜，再走一条路":"挑战同一夜况（可复制页面中的挑战链接）",100,1170);
      ctx.font = "21px monospace";
      y = 1220;
      const link = new URL(location.pathname, location.href);
      link.searchParams.set("night", state.night);
      wrap(local?"《三国图志》 / 众生小传 / 一封军报 / "+E.NIGHTS[state.night].name:link.href,100,860,32);
      ctx.font = "19px sans-serif";
      ctx.fillText("赤壁背景假想推演 · 人物与路线虚构", 100, 1350);
      const a = document.createElement("a");
      a.download = `一封军报-${state.ending.title}.png`;
      a.href = canvas.toDataURL("image/png");
      a.textContent = "打开结局卡";
      a.target = "_blank";
      a.rel = "noopener";
      a.className = "secondary wide";
      showPanel(
        "结局卡已生成",
        "<p>点击下方按钮保存。手机若在新页面打开图片，可长按图片保存。</p>",
      );
      const preview=new Image();
      preview.alt="一封军报 · "+state.ending.title+" 结局卡预览";
      preview.className="letterPreview";
      preview.src=a.href;
      $("#panel-body").append(preview,a);
    } catch {
      notify(
        "此浏览器暂不支持生成图片，可以使用「邀朋友走同一夜」复制挑战文字。",
      );
    }
  }
  main.addEventListener("click", async (event) => {
    const btn = event.target.closest("button");
    if (!btn || btn.disabled) return;
    if(btn.dataset.signal&&state?.node==='river'){
      const which=btn.dataset.signal;
      main.querySelectorAll('[data-signal]').forEach(b=>b.setAttribute('aria-pressed',b===btn));
      main.querySelector('.lookOut').dataset.look=which;
      main.querySelector('.lampReading').textContent=signals.observe(state,which);
      return;
    }
    if(btn.dataset.order!==undefined&&state?.ending){chooseOrder(btn);return}
    if(btn.dataset.action==='river'&&state?.ending){
      if(changedElsewhere())return;
      const earlier=signals.beforeRiver(state);
      if(earlier){state=earlier;persist();render(true)}
      return;
    }
    if (btn.dataset.choice) {
      if (busy || !state || changedElsewhere()) return;
      busy = true;
      try {
        state = E.choose(state, btn.dataset.choice);
        persist();
        render(true);
      } catch {
        notify("这一步没有生效，请重新选择。你的进度已保留。");
      } finally {
        unlockTimer = setTimeout(() => {
          busy = false;
        }, 220);
      }
      return;
    }
    if (btn.dataset.night) {
      selectedNight = btn.dataset.night;
      render();
      main
        .querySelector(`[data-night="${selectedNight}"]`)
        .focus({ preventScroll: true });
      return;
    }
    switch (btn.dataset.action) {
      case "start":
        start(selectedNight);
        break;
      case "resume":
        if (changedElsewhere()) return;
        state = current;
        render(true);
        break;
      case "restart":
        start(state.night);
        break;
      case "retry":
        start(state.night);
        break;
      case "home":
        state = null;
        selectedNight = current.night;
        render(true);
        break;
      case "journal":
        showPanel("行囊 · 手记", journalHTML(state));
        break;
      case "share":
        await share();
        break;
      case "image":
        saveImage();
        break;
    }
  });
  panel.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    if (btn.dataset.dialog === "cancel") closePanel();
    if (btn.dataset.dialog === "confirm-start") {
      const night = btn.dataset.night;
      closePanel();
      start(night, true);
    }
    if (btn.dataset.dialog === "select-share") {
      $("#share-text").focus();
      $("#share-text").select();
    }
  });
  $("#close-panel").addEventListener("click", closePanel);
  $("#help").addEventListener("click", help);
  load();
  if (current && !params.has("night")) state = current;
  render();
  window.LetterGameReady = true;
})();
