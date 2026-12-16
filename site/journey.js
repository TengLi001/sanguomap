(() => {
  'use strict';
  const data = AtlasJourneyData, root = document.getElementById('journey');
  const esc = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const places = new Map(SANGUO_DATA.locations.map(l=>[l.id,l]));
  let step = 0, phase = 'after', atlas = null;
  function getStep() {
    const n = Number(new URLSearchParams(location.hash.slice(1)).get('step'));
    return Number.isInteger(n) && n >= 0 && n < data.stages.length ? n : 0;
  }
  function sourceURL(s, original = false) {
    const p = new URLSearchParams({s:String(s.storyIndex),su:s.unit,j:'chibi',js:String(step)});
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
    <div class="scene-layout"><section class="scene-map" aria-labelledby="map-title"><div class="map-heading"><span class="eyebrow">山河之间 · 看这一幕的关系</span><h2 id="map-title">${s.compare?'转折之前与之后':'这一幕，谁在何处'}</h2></div><div class="phase-choice" role="group" aria-label="比较转折前后"><button data-phase="before" aria-pressed="${phase==='before'}">转折之前</button><button data-phase="after" aria-pressed="${phase==='after'}">转折之后</button></div><div id="relation-map"></div><p id="map-description" class="map-description" role="status">${esc(s[phase])}</p><p class="map-credit">点地名在大图中查看　·　虚线表示叙事关系</p><button class="mobile-jump" data-jump-text>↑ 回到这一幕的故事</button></section>
    <article class="scene-story"><p class="eyebrow">第 ${step+1} / 9 幕 · 原著第 ${s.chapter} 回</p><h2 id="scene-title" tabindex="-1">${esc(s.title)}</h2><p class="scene-question">${esc(s.question)}</p><button class="mobile-jump" data-jump-map>看本幕局势与前后对照 ↓</button><p class="scene-text">${esc(s.text)}</p><div class="cause"><span>这一幕改变了什么</span><p>${esc(s.cause)}</p></div><details class="scene-source"><summary>展开这一处原文依据</summary><blockquote>${esc(s.quote.text)}</blockquote><p>第${s.chapter}回 · 第${Number(s.quote.paragraph.split('p')[1])}段 · 底本原字</p><a href="${sourceURL(s,true)}">打开原文与注释 →</a></details><a class="full-reading" href="${sourceURL(s)}">展开这一幕的完整导读 ↗</a></article></div>
    ${last?`<section class="journey-finish"><p class="eyebrow">九幕读毕 · 把几条线接起来</p><h2>你已从降书，读到华容道</h2><div class="recap"><details><summary>孙刘为什么需要合作？</summary><p>荆州易主与曹军南下，让刘备寻找外援，也迫使孙权作出战或降的决定。鲁肃与孔明的往来、周瑜的分析和孙权的定战，把共同压力变成共同迎敌。</p></details><details><summary>火攻为什么在这一刻奏效？</summary><p>诈降让火船有机会接近，风向使火攻得以发动，连环让曹军难以分散。这些条件与水陆接应共同构成了小说中的战局转折。</p></details><details><summary>大事背后，谁承受了代价？</summary><p>长坂的百姓随队奔走，华容的败兵忍受饥寒与泥泞。带着这些身影再读原文，人物的选择会有不同的重量。</p></details></div><div class="finish-links"><a href="${sourceURL(data.stages[6]).replace('su='+data.stages[6].unit,'su=huanggai-prepares-oil-ships')}">换一个视角 · 从黄盖这一幕走进番外 →</a><a href="./#s=72">接下来 · 读南郡争夺的完整故事 ↗</a></div></section>`:''}
    <nav class="scene-navigation" aria-label="概览导航"><button data-step="${step-1}" ${step===0?'disabled':''}>← 上一幕</button><span>${step+1} / 9 · ${last?'本段已读毕':`还剩 ${8-step} 幕`}</span>${last?'<a href="./#view=home">回到首页 →</a>':`<button class="next" data-step="${step+1}">下一幕 →</button>`}</nav>`;
    drawMap();
    AtlasActivity.record({key:'journey:chibi',kind:'journey',title:last?'回看赤壁九幕':'继续赤壁概览 · 第'+(step+1)+'幕',detail:s.title,href:'journey.html#step='+step});
    if (focus) { window.scrollTo({top:0,behavior:'instant'}); document.getElementById('scene-title').focus({preventScroll:true}); }
  }
  const terrain=new Image();
  terrain.onload=drawMap;
  terrain.src=Mountains.source('relief');
  function drawMap(){
    const scene=data.stages[step], nodes=scene.spots.map(([id,before,after,faction])=>({loc:places.get(id),before,after,faction}));
    const lats=nodes.map(x=>x.loc.lat),lngs=nodes.map(x=>x.loc.lng);
    const cx=(Math.min(...lngs)+Math.max(...lngs))/2,cy=(Math.min(...lats)+Math.max(...lats))/2;
    const scale=Math.min(860,340/((Math.max(...lngs)-Math.min(...lngs))*.85),166/(Math.max(...lats)-Math.min(...lats)));
    const xy=([lng,lat])=>[300+(lng-cx)*.85*scale,184+(cy-lat)*scale];
    const point=id=>{const p=places.get(id);return xy([p.lng,p.lat])};
    const path=points=>points.map((p,i)=>(i?'L':'M')+xy(p).map(v=>v.toFixed(1)).join(',')).join(' ');
    const waters=(atlas?.rivers||[]).flatMap(f=>f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates)
      .filter(line=>line.some(([lng,lat])=>Math.abs(lng-cx)<550/scale&&Math.abs(lat-cy)<380/scale))
      .map(line=>'<path d="'+path(line)+'"/>').join('');
    const links=phase==='after'?scene.links.map(([from,to],i)=>{
      const [x,y]=point(from),[a,b]=point(to);
      const side=i===0?1:-1;
      return '<path class="relation-line" d="M'+x+','+y+' Q'+((x+a)/2+(b-y)*.33*side)+','+((y+b)/2-(a-x)*.33*side)+' '+a+','+b+'" marker-end="url(#arrow)"/>';
    }).join(''):'';
    // Anchor all dots geographically. Assign callout slots independent of their proximity.
    const slots=step===0?[[481,59],[125,284],[127,132]]:step===7?[[481,141],[290,305],[123,146]]:null;
    const used=new Set();
    const marks=nodes.map((n,i)=>{
      const id=n.loc.id,[x,y]=point(id);
      const side=x>300?1:-1;
      const [tx,ty]=slots?slots[i]:[300+side*173,y>178?309:68];
      const art=Mountains.mini[id]??1;
      const icon=step===7&&id==='wulin'?7:art;
      const size=step===7?48:63;
      const near=Array.from(used).some(p=>Math.hypot(x-p[0],y-p[1])<size);
      used.add([x,y]);
      const iconX=x-size/2+(near?-size*.4:0);
      const shift=(ty<y&&Math.abs(tx-x)<55)?9:-size-6;
      return `<g class="map-place ${n.faction}"><path class="label-stem" d="M${x},${y} L${tx},${ty}"/>
        <image x="${iconX}" y="${y+shift}" width="${size}" height="${size}" href="${Mountains.source(icon)}"/>
        <circle cx="${x}" cy="${y}" r="6"/>
        <a href="atlas.html#world=208&amp;at=${id}" aria-label="在天下大势中看${n.loc.name}">
        <rect x="${tx-94}" y="${ty-29}" width="188" height="65" rx="2"/>
        <text x="${tx}" y="${ty-2}" text-anchor="middle"><tspan class="place-name" x="${tx}">${esc(n.loc.name)}</tspan>
        <tspan class="place-state" x="${tx}" dy="23">${esc(n[phase])}</tspan></text></a></g>`;
    }).join('');
    const desc=nodes.map(n=>n.loc.name+' · '+n[phase]).join('，');
    document.getElementById('relation-map').innerHTML=`<div class="scene-terrain"><canvas width="1200" height="720" aria-hidden="true"></canvas>
      <svg viewBox="0 0 600 360" aria-labelledby="relation-title relation-desc"><title id="relation-title">${esc(scene.title)}</title><desc id="relation-desc">${esc(desc)}</desc>
      <defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="10" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#ffcc78"/></marker></defs>
      <g class="rivers">${waters}</g><g>${links}</g>${marks}<text class="north" x="546" y="21">北 ↑</text></svg></div>
      ${links?'<div class="map-connections">'+scene.links.map(([from,to,label])=>'<span>'+esc(places.get(from).name)+' → '+esc(places.get(to).name)+'　'+esc(label)+'</span>').join('')+'</div>':''}
      <dl class="map-actors">${nodes.map(n=>`<div><dt>${esc(n.loc.name)}</dt><dd>${esc(n[phase])}</dd></div>`).join('')}</dl>`;
    if(terrain.naturalWidth){
      const ctx=document.querySelector('.scene-terrain canvas').getContext('2d');
      const {north,west,south,east}=Mountains.bounds;
      const [x,y]=xy([west,north]),[a,b]=xy([east,south]);
      ctx.drawImage(terrain,2*x,2*y,2*(a-x),2*(b-y));
    }
  }

  function go(n) { if(n<0||n>=data.stages.length||n===step)return; step=n;phase='after';history.pushState(null,'','#step='+step);render(true); }
  root.addEventListener('click',event=>{
    if(event.target.closest('[data-jump-map]')){document.querySelector('.scene-map').scrollIntoView({block:'start'});document.querySelector('[data-phase=before]').focus({preventScroll:true});}
    if(event.target.closest('[data-jump-text]')){const title=document.getElementById('scene-title');title.scrollIntoView({block:'start'});title.focus({preventScroll:true});}
    const nav=event.target.closest('[data-step]');if(nav)go(Number(nav.dataset.step));
    const toggle=event.target.closest('[data-phase]');if(toggle){phase=toggle.dataset.phase;for(const b of root.querySelectorAll('[data-phase]'))b.setAttribute('aria-pressed',String(b.dataset.phase===phase));document.getElementById('map-description').textContent=data.stages[step][phase];drawMap();}
  });
  root.addEventListener('change',event=>{if(event.target.id==='stage-select')go(Number(event.target.value));});
  addEventListener('popstate',()=>{step=getStep();phase='after';render(true);});
  document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();const title=document.getElementById('scene-title');title.scrollIntoView({block:'start'});title.focus();});
  step=getStep();render();
  fetch('data/atlas.json').then(r=>{if(!r.ok)throw Error('map');return r.json();}).then(a=>{atlas=a;drawMap();}).catch(()=>{document.querySelector('.map-credit').textContent='水系参考暂未载入 · 点位与故事关系仍可阅读';});
})();
