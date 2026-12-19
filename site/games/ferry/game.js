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
    const time=['晨雾','日升','正午','午后','斜阳','暮色'][state.turn-1];
    const place=state.bank==='W'?'西':'东';
    const load=state.load.map(id=>E.job(id).name).join('、')||'空船';
    return '<div class="river" data-bank-now="'+state.bank+'"><span>西岸</span>'+
      '<canvas role="img" aria-label="'+time+' · 木舟停在'+place+'岸，'+load+'。渡口示意。"></canvas><span>东岸</span></div>';
  }
  function collection() {
    return `<p class="fineprint">本浏览器已走到 ${new Set(store.trophies.map((s) => s.ending.id)).size} / 5 种结局</p>`;
  }
  function intro() {
    main.innerHTML = `<section class="hero"><p class="eyebrow">众生小传 · 官渡之战 · 200年</p><h1>渡口排班</h1><p class="lead">一条船，接住两岸的八件托付。</p><p class="copy">你不是军帐里的谋士，只是河边撑船的渡夫。<br>粮袋要赶炊烟，人要赶相见。今天六班船，怎么排？</p><p class="hero-bottom">日间调度 / 六趟单程 / 随时撤回</p></section><section class="intro-grid"><div><h2>先看期限，再让谁上船</h2><p>点托付装船，再点可卸下；装满不一定最好。未来到场时间全部公开，没有倒计时。</p></div><div><button class="primary wide" data-action="start">打开今日渡簿 →</button>${store.current ? '<button class="secondary wide" data-action="resume">继续上次排班</button>' : ""}</div></section>${collection()}`;
  }
  const plan=FerryPlanner;
  const shore=code=>code==='W'?'西':'东';
  const direction=i=>i%2?'东 → 西':'西 → 东';
  function timeline(){
    return '<ol class="ferry-timeline" aria-label="今日六班，箭头指向到达岸">'+E.CAP.map((cap,i)=>{
      const past=state.manifest[i],now=i+1===state.turn;
      const used=plan.loadSize(past||(now?state.load:[]));
      const load=(past||now?used+'/':'')+cap+'格';
      return '<li class="'+(past?'done':now?'current':'')+'" aria-label="第 '+(i+1)+' 班，'+direction(i)+'，'+load+'"'+
        (now?' aria-current="step"':'')+'><b>'+(i+1)+(i%2?' ←':' →')+'</b><span>'+load+'</span></li>';
    }).join('')+'</ol>';
  }
  const notes={tools:'一捆工具，第二班和第四班都能搭。',beans:'第四班才到，留到第六班也赶得上。'};
  function jobCard(j){
    const status=E.status(state,j),selected=state.load.includes(j.id);
    const full=!selected&&E.used(state)+j.size>E.CAP[state.turn-1];
    const urgent=j.due===state.turn&&status==='候船'&&!selected;
    const text=selected?'已上船 · 点此卸下':status==='候船'?
      (urgent?'只剩本班':'最晚第 '+j.due+' 班')+(full?' · 余位不足':' · 点此上船'):
      status==='未到'?'第 '+j.ready+' 班才到':status==='对岸'?'船在对岸 · 最晚第 '+j.due+' 班':status;
    return '<button class="job '+(selected?'loaded':urgent?'urgent':'')+'" data-job="'+j.id+'" '+
      (status!=='候船'?'disabled':'')+' aria-pressed="'+selected+'"><b>'+j.name+'<span>'+j.size+'格</span></b>'+
      '<small>'+(notes[j.id]||j.text)+'</small><em>'+text+'</em></button>';
  }
  function running(){
    bank=bank||state.bank;
    const pending=[],past=[];
    for(const j of E.JOBS.filter(j=>j.bank===bank)){
      const status=E.status(state,j);
      if(status==='送达'||status==='误班')past.push(j);else pending.push(j);
    }
    const call=plan.finalCall(state).map(j=>j.name).join('、');
    const cargo=state.load.map(id=>E.job(id).name).join('、');
    const free=E.CAP[state.turn-1]-E.used(state);
    const summary=past.length?'<details class="earlierTrips"><summary>已送或误班 · '+past.length+' 件</summary>'+
      past.map(jobCard).join('')+'</details>':'';
    const count='已送 '+state.delivered.length+' / 8 件'+(state.missed.length?' · 误班 '+state.missed.length+' 件':'');
    main.innerHTML='<div class="run-head"><h1>渡口排班<small>第 '+state.turn+' 班 · '+direction(state.turn-1)+'</small></h1>'+
      '<div class="run-menu"><button class="text-button" data-action="undo" '+(state.manifest.length?'':'disabled')+
      '>撤回上一班</button><button class="text-button" data-action="restart">重来</button></div></div>'+
      timeline()+river()+'<p class="ferry-message" role="status">'+A.esc(message)+'</p>'+
      '<div class="ferry-layout"><section><div class="bank-tabs">'+['W','E'].map(b=>
        '<button class="secondary '+(bank===b?'selected':'')+'" data-bank="'+b+'" aria-pressed="'+(bank===b)+'">'+
        shore(b)+'岸'+(b===state.bank?' · 船在此':'')+'</button>').join('')+'</div>'+
      '<div class="job-list">'+(pending.length?pending.map(jobCard).join(''):'<p>这一岸已没有候船的托付。</p>')+summary+
      '</div></section><aside class="ferry-console"><div class="loadStatus"><h2>'+(free?'余 '+free+' 格':'已满船')+'</h2><span>'+count+'</span></div>'+
      '<p>'+(cargo||'尚未装船。空船也会消耗一班。')+'</p>'+
      (call?'<p class="lastChance">'+call+'还在岸上，错过这班就得等明天。</p>':'')+
      '<button class="primary wide" data-action="sail">'+(cargo?'起篙开船':'空船过河')+(state.bank==='W'?' →':' ←')+'</button>'+
      '<button class="text-button" data-action="schedule">看今日全部托付与班次</button>'+
      '<p class="fineprint">已送或误班的托付收在岸边簿里。可撤回上一班重新装船。</p></aside></div>';
    FerryRiver.show(main.querySelector('.river canvas'),state);
  }
  function manifest(){
    const tip=plan.review(state);
    const late=state.missed.map(id=>{
      const job=E.job(id);
      return job.name+'（第 '+plan.eligible(job).join('、')+' 班）';
    });
    return '<section class="shiftBook"><h2>今日渡簿</h2><p>点一班重排，保留此前的船次。已见过的结局仍在。</p>'+
      '<div>'+state.manifest.map((load,i)=>'<button data-shift="'+(i+1)+'"><small>第 '+(i+1)+' 班　'+direction(i)+'　·　'+
        plan.loadSize(load)+' / '+E.CAP[i]+' 格</small><span>'+(load.length?load.map(id=>E.job(id).name).join('、'):'空船')+'</span></button>').join('')+
      '</div>'+(late.length?'<p>未赶上船　'+late.join('、')+'</p>':'')+
      '<details><summary>'+(late.length?'最晚从哪班改起，才能接齐八件？':'再想一想，还有别的排法吗？')+'</summary>'+
      '<h3>'+tip.heading+'</h3><p>'+tip.text+'</p><button class="secondary" data-shift="'+tip.turn+'">回到第 '+tip.turn+' 班 ↺</button></details></section>';
  }
  function result() {
    const e = state.ending;
    main.innerHTML = `<section class="result"><div class="result-card"><p class="eyebrow">官渡 · 渡夫的一日</p><h1>${e.title}</h1><p class="result-story">${e.text}</p><div class="result-metrics"><span>已送达<b>${state.delivered.length} / 8件</b></span><span>留待明日<b>${8 - state.delivered.length}件</b></span></div></div>${manifest()}<div class="actions"><button class="primary" data-action="restart">再排一次 →</button><button class="secondary" data-action="undo">撤回末班</button><button class="secondary" data-action="share">请朋友来排班</button></div>${collection()}${A.sources(meta)}</section>`;
  }
  function render(top = false) {
    if (state) window.AtlasActivity?.game("ferry",state,state.manifest.length,meta.title);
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
    message = "今天的托付都写在簿上，先看看最急的是哪一件。";
    bank = null;
    store.save(state);
    history.replaceState(null, "", window.AtlasStoryGame?.path || location.pathname);
    render(true);
  }
  function depart() {
    if(anim||!state||state.ending)return;
    const leaving=state;
    state=E.sail(state);
    bank=null;anim=true;
    store.save(state);
    main.setAttribute('aria-busy','true');
    const boat=main.querySelector('.river canvas');
    const bounds=boat.getBoundingClientRect();
    if(bounds.top<0||bounds.bottom>innerHeight)main.querySelector('.ferry-timeline').scrollIntoView({block:'start',behavior:'instant'});
    const cargo=leaving.load.map(id=>E.job(id).name).join('、')||'空船';
    const direction=state.bank==='W'?'西':'东';
    main.querySelector('.ferry-message').textContent=cargo+'，正在渡向'+direction+'岸。';
    main.querySelector('[data-action=sail]').textContent='过河中…';
    FerryRiver.cross(boat,leaving,()=>{
      anim=false;
      main.removeAttribute('aria-busy');
      if(sync())return;
      message=cargo+'已到'+direction+'岸。';
      render(Boolean(state.ending));
      if(!state.ending){
        const title=main.querySelector('h1');
        title.tabIndex=-1;
        title.focus({preventScroll:true});
      }
    });
  }
  main.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled || anim) return;
    if (sync()) return;
    if (b.dataset.shift && state?.ending) {
      const turn=Number(b.dataset.shift);
      state=plan.rewind(state,turn);
      bank=state.bank;
      message='回到第 '+turn+' 班。'+(state.load.length?'上次的托付还在船上，可以点选卸下。':'上回这一班是空船。');
      store.save(state);render(true);return;
    }
    if (b.dataset.bank) {
      bank = b.dataset.bank;
      render();
      main.querySelector('[data-bank="'+bank+'"]').focus({preventScroll:true});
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
      main.querySelector('[data-job="'+b.dataset.job+'"]')?.focus({preventScroll:true});
      return;
    }
    switch (b.dataset.action) {
      case "start":
      case "restart":
        start();
        break;
      case "resume":
        state = store.current;
        history.replaceState(null, "", window.AtlasStoryGame?.path || location.pathname);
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
    if(anim)return;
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
