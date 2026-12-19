(() => {
  'use strict';
  const data = AtlasJourneyData, root = document.getElementById('journey');
  const esc = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const places = new Map(SANGUO_DATA.locations.map(l=>[l.id,l]));
  let step = 0, phase = 'after', atlas = null;
  const address=(map=false)=>ChibiMap.hash(step,phase,map);
  function remember(){
    const s=data.stages[step],last=step===data.stages.length-1;
    AtlasActivity.record({key:'journey:chibi',kind:'journey',title:last?'回看赤壁九幕':'继续赤壁概览 · 第'+(step+1)+'幕',
      detail:s.title+(phase==='before'?' · 转折之前':''),href:'journey.html'+address()});
  }
  function sourceURL(s, original = false) {
    const p = new URLSearchParams({s:String(s.storyIndex),su:s.unit,j:'chibi',js:String(step)});
    if(phase==='before')p.set('jp','before');
    if (original) { p.set('r',String(s.chapter)); p.set('p',s.quote.paragraph); p.set('ru',s.unit); }
    return './#' + p;
  }
  function render(focus = false) {
    const s = data.stages[step], last = step === data.stages.length - 1;
    document.title = `${step+1}/9 · ${s.title} · 三国图志`;
    document.getElementById("header-full-reading").href = sourceURL(s);
    const illustration=['atlas/delivery','atlas/crossing','story/jingzhou-council-v1','landscape/river','story/huanggai-prepares-oil-ships-v1','landscape/river','story/seven-stars-altar-on-nanping-v1','landscape/river','atlas/oldfriend'][step];
    root.style.setProperty('--painting','url(images/'+illustration+'.webp)');
    root.innerHTML = `<div class="route-heading"><div><p class="eyebrow">建安十三年　 · 　长江两岸</p><h1>九幕，看懂赤壁</h1><p>看局势如何改变，读懂人物为何选择。</p></div><label>当前进度<select id="stage-select" aria-label="选择概览场景">${data.stages.map((x,i)=>`<option value="${i}" ${i===step?'selected':''}>${i+1} / 9 · ${esc(x.title)}</option>`).join('')}</select></label></div>
    <div class="stage-dots" aria-label="九幕阅读进度">${data.stages.map((x,i)=>`<button data-step="${i}" aria-label="第${i+1}幕：${esc(x.title)}" aria-current="${i===step?'step':'false'}">${i+1}</button>`).join('')}</div>
    <div class="scene-layout"><section class="scene-map" aria-labelledby="map-title"><div class="map-heading"><span class="eyebrow">演义图解　·　第 ${step+1} 幕</span><h2 id="map-title">${s.compare?'这一步，局势如何变了？':'这一幕，谁在何处'}</h2></div><div class="phase-choice" role="group" aria-label="比较转折前后"><button data-phase="before" aria-pressed="${phase==='before'}">转折之前</button><button data-phase="after" aria-pressed="${phase==='after'}">转折之后</button></div><div id="relation-map"></div><p id="map-description" class="map-description" role="status">${esc(s[phase])}</p><p class="map-credit">点地名看大图　·　虚线表示小说中的联系，水系为今貌示意</p><button class="mobile-jump" data-jump-text>↑ 回到这一幕的故事</button></section>
    <article class="scene-story"><p class="eyebrow">第 ${step+1} / 9 幕 · 原著第 ${s.chapter} 回</p><h2 id="scene-title" tabindex="-1">${esc(s.title)}</h2><p class="scene-question">${esc(s.question)}</p><button class="mobile-jump" data-jump-map>看本幕局势与前后对照 ↓</button><p class="scene-text">${esc(s.text)}</p><div class="cause"><span>这一幕改变了什么</span><p>${esc(s.cause)}</p></div><details class="scene-source"><summary>展开这一处原文依据</summary><blockquote>${esc(s.quote.text)}</blockquote><p>第${s.chapter}回 · 第${Number(s.quote.paragraph.split('p')[1])}段 · 底本原字</p><a href="${sourceURL(s,true)}">打开原文与注释 →</a></details><a class="full-reading" href="${sourceURL(s)}">展开这一幕的完整导读 ↗</a></article></div>
    ${last?`<section class="journey-finish"><p class="eyebrow">九幕读毕 · 把几条线接起来</p><h2>你已从降书，读到华容道</h2><div class="recap"><details><summary>孙刘为什么需要合作？</summary><p>荆州易主与曹军南下，让刘备寻找外援，也迫使孙权作出战或降的决定。鲁肃与孔明的往来、周瑜的分析和孙权的定战，把共同压力变成共同迎敌。</p></details><details><summary>火攻为什么在这一刻奏效？</summary><p>诈降让火船有机会接近，风向使火攻得以发动，连环让曹军难以分散。这些条件与水陆接应共同构成了小说中的战局转折。</p></details><details><summary>大事背后，谁承受了代价？</summary><p>长坂的百姓随队奔走，华容的败兵忍受饥寒与泥泞。带着这些身影再读原文，人物的选择会有不同的重量。</p></details></div><div class="finish-links"><a href="${sourceURL(data.stages[6]).replace('su='+data.stages[6].unit,'su=huanggai-prepares-oil-ships')}">换一个视角 · 从黄盖这一幕走进番外 →</a><a href="./#s=72">接下来 · 读南郡争夺的完整故事 ↗</a></div></section>`:''}
    <nav class="scene-navigation" aria-label="概览导航"><button data-step="${step-1}" ${step===0?'disabled':''}>← 上一幕</button><span>${step+1} / 9 · ${last?'本段已读毕':`还剩 ${8-step} 幕`}</span>${last?'<a href="./#view=home">回到首页 →</a>':`<button class="next" data-step="${step+1}">下一幕 →</button>`}</nav>`;
    drawMap();
    remember();
    if (focus) { window.scrollTo({top:0,behavior:'instant'}); document.getElementById('scene-title').focus({preventScroll:true}); }
  }
  const terrain=new Image();
  terrain.onload=drawMap;
  terrain.src=Mountains.source('relief');
  const spotLink=id=>'atlas.html#world=208&at='+id+'&fromChibi='+step+(phase==='before'?'b':'');
  function drawMap(){
    const scene=data.stages[step];
    const {cx,cy,scale,xy,pins:nodes,lines}=ChibiMap.project(scene,step,places);
    const path=points=>points.map((p,i)=>(i?'L':'M')+xy(p).map(v=>v.toFixed(1)).join(',')).join(' ');
    const waters=(atlas?.rivers||[]).flatMap(f=>f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates)
      .filter(line=>line.some(([lng,lat])=>Math.abs(lng-cx)<550/scale&&Math.abs(lat-cy)<380/scale))
      .map(line=>'<path d="'+path(line)+'"/>').join('');
    const links=lines.map(({curve:[x,y,c,d,a,b]})=>
      `<path class="relation-line" d="M${x},${y} Q${c},${d} ${a},${b}" marker-end="url(#arrow)"/>`).join('');
    const leaders=nodes.map(({point:[x,y],label:[tx,ty]})=>
      `<path class="label-stem" d="M${x},${y} L${tx},${ty}"/>`).join('');
    const marks=nodes.map(n=>{
      const {id,point:[x,y],label:[tx,ty]}=n;
      const icon=step===7&&id==='wulin'?7:Mountains.mini[id]??1;
      return `<g class="map-place ${n.faction}"><a data-pin="${id}" href="${esc(spotLink(id))}" tabindex="-1" aria-hidden="true">
        <circle class="halo" cx="${x}" cy="${y}" r="14"/><circle class="pin" cx="${x}" cy="${y}" r="7"/></a>
        <a data-spot="${id}" href="${esc(spotLink(id))}" aria-label="在天下大势中看${n.loc.name}">
        <rect x="${tx-100}" y="${ty-40}" width="200" height="80" rx="3"/>
        <image class="place-ink" x="${tx-86}" y="${ty-35}" width="51" height="51" href="${Mountains.source(icon)}"/>
        <text class="place-name" x="${tx+21}" y="${ty-3}" text-anchor="middle">${esc(n.loc.name)}</text>
        <text class="place-state" x="${tx}" y="${ty+27}" text-anchor="middle">${esc(n[phase])}</text></a></g>`;
    }).join('');
    const desc=nodes.map(n=>n.loc.name+' · '+n[phase]).join('，');
    document.getElementById('relation-map').innerHTML=`<div class="scene-terrain"><canvas width="1200" height="720" aria-hidden="true"></canvas>
      <svg viewBox="0 0 600 360" aria-labelledby="relation-title relation-desc"><title id="relation-title">${esc(scene.title)}</title><desc id="relation-desc">${esc(desc)}</desc>
      <defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="11" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#ffcc78"/></marker></defs>
      <g class="rivers">${waters}</g><g>${leaders}</g><g class="map-arrows">${links}</g>${marks}<text class="north" x="546" y="21">北 ↑</text></svg></div>
      ${links?'<div class="map-connections">'+scene.links.map(([from,to,label])=>'<span>'+esc(places.get(from).name)+' → '+esc(places.get(to).name)+'　'+esc(label)+'</span>').join('')+'</div>':''}
      <dl class="map-actors">${nodes.map(n=>`<div><dt>${esc(n.loc.name)}</dt><dd>${esc(n[phase])}</dd></div>`).join('')}</dl>`;
    root.dataset.mapPhase=phase;
    if(terrain.naturalWidth){
      const ctx=document.querySelector('.scene-terrain canvas').getContext('2d');
      const {north,west,south,east}=Mountains.bounds;
      const [x,y]=xy([west,north]),[a,b]=xy([east,south]);
      ctx.drawImage(terrain,2*x,2*y,2*(a-x),2*(b-y));
    }
  }

  function go(n){
    if(n<0||n>=data.stages.length||n===step)return;
    step=n;phase='after';history.pushState(null,'',address());render(true);
  }
  function showPhase(next){
    if(next===phase)return;
    phase=next;
    const scene=data.stages[step];
    root.dataset.mapPhase=phase;
    for(const b of root.querySelectorAll('[data-phase]'))b.setAttribute('aria-pressed',String(b.dataset.phase===phase));
    document.getElementById('map-description').textContent=scene[phase];
    document.getElementById('relation-desc').textContent=scene.spots.map(([id,before,after],i)=>{
      const label=phase==='before'?before:after;
      const spot=root.querySelector('[data-spot="'+id+'"]');
      spot.setAttribute('href',spotLink(id));
      root.querySelector('[data-pin="'+id+'"]').setAttribute('href',spotLink(id));
      spot.querySelector('.place-state').textContent=label;
      root.querySelectorAll('.map-actors dd')[i].textContent=label;
      return places.get(id).name+' · '+label;
    }).join('，');
    for(const a of document.querySelectorAll('a[href*="j=chibi"]')){
      const p=new URLSearchParams(a.hash.slice(1));
      if(phase==='before')p.set('jp','before');else p.delete('jp');
      a.hash=p;
    }
    history.replaceState(null,'',address());
    remember();
  }
  function restore(focus=false){
    const saved=ChibiMap.parse(location.hash);
    step=saved.step;phase=saved.phase;render(focus);
    if(saved.map)requestAnimationFrame(()=>{
      root.querySelector('.scene-map').scrollIntoView({block:'start'});
      root.querySelector('[data-phase][aria-pressed=true]').focus({preventScroll:true});
    });
  }
  root.addEventListener('click',event=>{
    if(event.target.closest('[data-jump-map]')){document.querySelector('.scene-map').scrollIntoView({block:'start'});document.querySelector('button[data-phase][aria-pressed=true]').focus({preventScroll:true});}
    if(event.target.closest('[data-jump-text]')){const title=document.getElementById('scene-title');title.scrollIntoView({block:'start'});title.focus({preventScroll:true});}
    const nav=event.target.closest('[data-step]');if(nav)go(Number(nav.dataset.step));
    const toggle=event.target.closest('button[data-phase]');
    if(toggle)showPhase(toggle.dataset.phase);
  });
  root.addEventListener('change',event=>{if(event.target.id==='stage-select')go(Number(event.target.value));});
  addEventListener('popstate',()=>restore(true));
  document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();const title=document.getElementById('scene-title');title.scrollIntoView({block:'start'});title.focus();});
  restore();
  fetch('data/atlas.json').then(r=>{if(!r.ok)throw Error('map');return r.json();}).then(a=>{atlas=a;drawMap();}).catch(()=>{document.querySelector('.map-credit').textContent='水系参考暂未载入 · 点位与故事关系仍可阅读';});
})();
