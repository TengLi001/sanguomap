window.StageUI = (function () {
  const E=MarketGame, G=MarketGoods;
  const name=id=>E.GOODS[id];
  const image=G.image;
  let selected='salt';
  function things(s){
    const ids=Object.keys(s.bag).filter(k=>s.bag[k]>0);
    return `<section class="market-bag" aria-label="肩担">
      <div class="bagHeader"><h2>肩担里的物件</h2><button class="text-button" data-action="street">看七个摊 ↗</button></div>
      <div class="merchandise">${ids.map(k=>`<button data-select="${k}" type="button" aria-pressed="${selected===k}">
        ${image(k)}<span>${name(k)}${s.bag[k]>1?' × '+s.bag[k]:''}</span></button>`).join('')||'担子空了。'}</div></section>`;
  }
  function customers(s){
    const trade=G.stalls(s,selected);
    const recipient=E.NEEDS.find(n=>n.want===selected&&!s.helped.includes(n.id));
    const offers=trade.map(t=>t.give.map(g=>`<button type="button" class="offer" data-play="trade:${t.id}:${g}">
      ${image(g)}<span><b>${t.name}</b><small>${t.say}</small></span><strong>换${name(g)}</strong></button>`).join('')).join('');
    return `<section class="market-counter" aria-label="下一笔">
      ${recipient?`<h2>${name(selected)}，可以送到这户</h2>
        <button type="button" class="offer" data-play="give:${recipient.id}">${image(selected)}
        <span><b>${recipient.name}</b><small>${recipient.say}</small></span><strong>送${name(selected)}</strong></button>`:
        offers?`<h2>${name(selected)}，可以换什么？</h2>${offers}`:
        `<p>今天没人再收${name(selected)}了。${s.bag[G.nextSelection(s)]&&G.nextSelection(s)!==selected?'换件物品看看。':'可以撤回上一步，或收摊看看这一程。'}</p>`}
    </section>`;
  }
  function households(s){
    return `<section class="market-needs" aria-label="三户托付"><h2>街坊的托付</h2>
      ${E.NEEDS.map(n=>{
        const done=s.helped.includes(n.id),blocked=n.id==='child'&&!s.bag.toy&&!done&&s.traded.includes('wood');
        const text=done?n.after:blocked?'木作叔已换过东西，今天小集上找不到第二只木鸟了。':n.say;
        const give=!done&&s.bag[n.want]>0&&n.want!==selected;
        return `<article class="${done?'met':blocked?'missed':''}">${image(n.want)}
          <div><h3>${n.name}</h3><p>${text}</p></div>
          ${give?`<button class="secondary" data-play="give:${n.id}">送${name(n.want)}</button>`:
            `<em>${done?'已收到':blocked?'等木鸟':s.bag[n.want]?'待送出':'缺'+name(n.want)}</em>`}</article>`;
      }).join('')}</section>`;
  }
  function street(s){
    return `<p class="fineprint">各摊只能换一次。木作叔的两件回礼只能挑一件。</p>
      <ol class="wholeStreet">${E.STALLS.map(t=>{
        const played=s.actions.find(id=>id.startsWith('trade:'+t.id+':'));
        const available=!played&&s.bag[t.want]>0;
        return `<li>${image(t.give[0])}<div><b>${t.name}</b><span>${name(t.want)} 换 ${t.give.map(name).join(' 或 ')}</span><small>${t.say}</small></div>
        ${available?`<button class="secondary" data-bring="${t.want}">拿${name(t.want)}</button>`:
          `<em>${played?'已换'+name(played.split(':')[2]):'缺'+name(t.want)}</em>`}</li>`;
      }).join('')}</ol>`;
  }
  function change(s){
    const plan=G.swap(s);
    if(!plan)return '';
    const labels={'trade:fisher:fish':'拿草鞋换鱼干','give:elder':'把鱼干送给老伯','give:child':'把木鸟送给孩子'};
    const rejected=plan.skipped.map(id=>labels[id]).join('、');
    return `<section class="market-change">${image(plan.choice)}<div>
      <h2>若拿针束改换${name(plan.choice)}呢？</h2>
      <p>${rejected?'另作安排的事是“'+rejected+'”。':plan.reordered?'先拿到补鞋匠的草鞋，再去换鱼干，原来的托付仍能送到。':'后面的事都还办得成。'}已收集的结局会保留。</p>
      <button class="secondary" data-action="swap">改换${name(plan.choice)}，保留其余可行的交换</button></div></section>`;
  }
  return {
    lead:'挑担来，留几声招呼再走。',
    story:'白帝城外的小集重新开了。你肩上只有两包盐、一束针。<br>摊主们各有缺与余，街坊们也有几件挂心的小事。',
    call:'把余下的，送到缺少的地方',
    short:'点肩担里的物件，看谁需要它。每摊只换一次。木作叔的两种回礼只能选一件。能接住三户人家的托付吗？',
    start:'挑担进小集',
    prompt:'点一件货，看看谁需要它。每个摊只能换一次。',
    finish:'收摊',confirm:'按已经收到物件的户数结算。还可以返回这一刻继续。',
    challenge:'两包盐、一束针，你能接住三户人家的托付吗？',
    rules:'<p>初始两包盐、一束针。点物件，看谁收它。再点摊主交换，或把需要的物件赠给街坊。每摊只交易一次。木作叔可回赠木鸟或草鞋，只能选一件。可随时看七个摊的所有条件。</p><p>三户都收到后自动结算。也可随时收摊，无倒计时。每步自动存档，随时撤回。</p><p>交换比例、药包、人物均属虚构，不涉及实际药方或史实物价。可读第八十五回，地图看 223 年白帝城。</p>',
    reset(){selected='salt'},
    select(id){selected=id},
    follow(s,pref){selected=G.nextSelection(s,pref)},
    street,change,
    subtitle:s=>`已交换 ${s.traded.length} 摊 · 已帮 ${s.helped.length} / 3 户`,
    feedback:s=>s.log.at(-1)||'已记下。',
    metrics:s=>`<div class="result-metrics"><span>托付<b>${s.helped.length} / 3户</b></span><span>走访<b>${s.traded.length}摊</b></span></div>`,
    review:s=>`<ol>${s.log.map(l=>'<li>'+l+'</li>').join('')||'<li>这次没有交换。</li>'}</ol>`,
    running(s){
      if(!s.bag[selected])selected=G.nextSelection(s);
      return `<div class="marketScene"><div class="stallTable">${things(s)}${customers(s)}</div>${households(s)}</div>`;
    }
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
  if(state&&!state.ending)U.follow(state,state.actions.at(-1)?.split(":")[2]);
  function render(top = false) {
    if (state) window.AtlasActivity?.game("market",{...state,ending:MarketGoods.farewell(state)},state.actions.length,meta.title);
    if (!state)
      main.innerHTML = `<section class="hero"><p class="eyebrow">众生小传 · ${meta.eraName} · ${meta.year}年</p><h1>${meta.title}</h1><p class="lead">${U.lead}</p><p class="copy">${U.story}</p><p class="hero-bottom">${meta.role} / ${meta.mechanic}</p></section><section class="intro-grid"><div><h2>${U.call}</h2><p>${U.short}</p></div><div><button class="primary wide" data-action="start">${U.start} →</button>${store.current ? '<button class="secondary wide" data-action="resume">继续上次进度</button>' : ""}</div></section>${collection()}`;
    else if (state.ending) {
      const e = MarketGoods.farewell(state);
      main.innerHTML = `<section class="result"><div class="result-card"><p class="eyebrow">${meta.eraName} · ${meta.role}的一程</p><h1>${e.title}</h1><p class="result-story">${e.text}</p>${U.metrics(state)}</div>${U.change(state)}<div class="actions"><button class="primary" data-action="restart">再试一次 →</button><button class="secondary" data-action="undo">返回结算前</button><button class="secondary" data-action="share">把这一局给朋友</button></div><details class="review"><summary>展开这一程的复盘 ▾</summary>${U.review(state)}</details>${collection()}${A.sources(meta)}</section>`;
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
    if(state&&!state.ending)U.follow(state);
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
    if(!n.ending)U.follow(n,id.split(":")[2]);
    store.save(state);
    render(Boolean(state.ending));
    if(!state.ending)focusBag(true);
  }
  function focusBag(move){
    const item=main.querySelector('[data-select][aria-pressed=true]');
    if(!item)return;
    item.focus({preventScroll:true});
    const head=main.querySelector('.stage-message');
    if(move&&(head.getBoundingClientRect().top<0||item.getBoundingClientRect().bottom>innerHeight)){
      head.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  let lastTrade=-Infinity;
  main.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.select !== undefined) {
      if (sync()) return;
      U.select(b.dataset.select);
      render();focusBag(false);
      return;
    }
    if (b.dataset.play !== undefined) {
      if(e.detail&&performance.now()-lastTrade<215)return;
      lastTrade=performance.now();
      play(b.dataset.play);
      return;
    }
    switch (b.dataset.action) {
      case "street":
        if(!sync())A.dialog("沿街七个摊",U.street(state));
        break;
      case "swap": {
        if(sync()||!state?.ending)return;
        const plan=MarketGoods.swap(state);
        if(!plan)return;
        state=plan.state;
        U.follow(state,plan.choice);
        message='针束换成了'+E.GOODS[plan.choice]+'。其余能办的事都记在账上。';
        store.save(state);
        render(true);
        break;
      }
      case "start":
      case "restart":
        start();
        break;
      case "resume":
        if (sync()) return;
        state = store.current;
        if(!state.ending)U.follow(state,state.actions.at(-1)?.split(":")[2]);
        history.replaceState(null, "", window.AtlasStoryGame?.path || location.pathname);
        render(true);
        break;
      case "undo":
        if (sync() || !state) return;
        const previous=state.actions.at(-1)?.split(':');
        state = E.undo(state);
        const id=previous?.[1];
        U.follow(state,[...E.STALLS,...E.NEEDS].find(t=>t.id===id)?.want);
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
          `《${meta.title}》\n我走到「${MarketGoods.farewell(state).title}」。\n${U.challenge}\n${new URL(location.pathname + "?challenge=1", location.href).href}`,
        );
    }
  });
  panel.addEventListener("click", (e) => {
    const bring=e.target.closest('button')?.dataset.bring;
    if(bring){
      panel.close();
      if(sync()||!state||state.ending||!state.bag[bring])return;
      U.select(bring);
      render();focusBag(true);
      return;
    }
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
