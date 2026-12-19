// One entrance for the static site and the portable edition. No remote assets.
(function(){
  const scenes=[
    ['spring',184,'涿郡','桃园结义','张飞庄后，桃花正盛。三个人焚香再拜，立下同生共死的誓言。','刘关张','oath','liu',1,14],
    ['river',208,'赤壁','赤壁鏖兵','一簇帆影，自江南而来。此刻，曹操还以为黄盖是来投降的。','曹操与黄盖','sails','cao',49,33,'fire-1'],
    ['dusk',223,'白帝城','白帝托孤','当年，孔明在隆中展开一幅图。如今，刘备握住了那双手。','刘备与孔明','trust','liu',85,14]
  ];
  const seasonIndex=year=>scenes.findIndex(s=>year===String(s[1]));
  function coverHash(year,portable){
    return (portable?'#cover=':'#view=home')+(seasonIndex(String(year))>=0?'&season='+year:'');
  }
  const chapters=[
    ['snow','三顾草庐','入画寻访 · 一封信的回音','visits='],
    ['spring','刘备一生','十七站 · 从桃园到白帝','life=0'],
    ['mist','关羽三篇','三次传信 · 双视角','stories='],
    ['river','大江东去','沿长江 · 顺流六站','river=0'],
    ['baidi-fair','江上人家','虚构番外 · 五十七年','homes='],
    ['city','荆州，谁的家？','五幕 · 一个使者的选择','city']
  ];
  // Both editions and the atlas search open the same first scene.
  const sky='world=184&stars=oath&sky=184&look=oath';
  const starRoutes={sky,journey:sky+'&journey=oath&flow=1',reel:sky+'&reel=oath',ages:sky+'&trail=ages',tide:sky+'&tide=184&flow=1',echoes:sky+'&riverbook=menu',
    duo:'world=208&stars=debate&sky=208&look=debate&duo=chibi'};
  const starSearch=[
    ['journey','英雄如星','从桃园出发 · 44 幕',['山河与星空']],
    ['sky','纵览群星','在星图上找人',['星图','星空','群星']],
    ['reel','百年长卷','从桃园看百年聚散',[]],
    ['tide','时代星空','逐年看群星变迁',[]],
    ['duo','双星记','对读两个人的故事',['双星','两人对读']],
    ['echoes','星河回响','从相遇读到别离',[]],
    ['ages','斗转星移','逐幕看英雄来去',[]]
  ];
  const topics=[
    ...chapters.map(([id,title,detail,to])=>[title,detail,id==='city'?'stories=city':to]),
    ['山河寻踪','循原文找地点','quest='],['无名图','凭线索辨方位','riddle='],
    ['赤壁九幕','九幕看懂赤壁','journey.html'],['众生小传','走进乱世 · 七个番外','games/']
  ];
  const compact=s=>s.replace(/[\s，,？?]/g,'');
  function discover(query,offline=false){
    const q=compact(query).replace('三顾茅庐','三顾草庐');
    if(q.length<2)return {stars:[],stories:[]};
    const stars=starSearch.filter(([,title,,aliases])=>q==='英雄如星'||q==='星河'||title.includes(q)||aliases.includes(q));
    const stories=topics.filter(([title,,to])=>(!offline||to.includes('='))&&
      (compact(title).includes(q)||q==='走进乱世'&&title==='众生小传'||q==='江行六泊'&&title==='大江东去'));
    return {stars,stories};
  }
  window.Frontispiece=function(host,portable=false){
    const path=portable?'':'atlas.html';
    const art=id=>id==='river'?Mountains.source(id):window.Folio?.pics[id]||'images/'+(id==='city'?'jingzhou':'atlas')+'/'+id+'.webp';
    const deferArt=!portable && 'IntersectionObserver' in window;
    host.classList.add('folio-home');
    host.innerHTML='<div class="overture"><div class="vista"></div>'+
      '<div class="mast"><span class="imprint"><i>三国<br>图志</i>山河卷</span><div class="shelves">'+
      (portable?'<button data-act="contents">原著</button><button data-act="search">查找</button>':'<button data-open-book>读原著</button><button data-open-stories>故事目录</button>')+
      '<a href="'+path+'#desk=">我的书斋</a></div></div>'+
      '<div class="front-copy"><div class="folio-date">公元 184 — 280 年</div><h2 id="welcome-title" tabindex="-1">三国图志</h2>'+
      '<p>一百二十回演义，一卷可游的山河。</p>'+
      '<div class="threshold"><div class="gate"><a class="atlas-feature"><span>山河地图<small></small></span><span aria-hidden="true">→</span></a>'+
      '<a class="stars-entry">'+
      '<svg aria-hidden="true" viewBox="0 0 44 44"><path d="M8 26 25 8 35 31Z" fill="none" stroke="currentColor" stroke-opacity=".62"/>'+
      '<path d="M25 0 27 6 33 8 27 10 25 16 23 10 17 8 23 6Z M8 20 10 24 14 26 10 28 8 32 6 28 2 26 6 24Z M35 24 37 29 42 31 37 33 35 38 33 33 28 31 33 29Z" fill="currentColor"/></svg>'+
      '<span>英雄如星<small></small></span></a></div>'+
      '<form class="coverFind" role="search"><input aria-label="查人物、地点、年代或故事" type="search" maxlength="80" placeholder="查人物、地点、年代或故事" required><button type="submit" aria-label="查找"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button></form>'+
      '<div class="screenings">'+
      '<button class="dream-entry" aria-haspopup="dialog" aria-label="入梦，播放山河一梦，时长一分三十秒"><i aria-hidden="true"></i><span>山河一梦<small>入梦　01:30</small></span></button>'+
      '<a class="scroll-entry" href="'+path+'#'+starRoutes.journey+'&via=home"><svg aria-hidden="true" viewBox="0 0 28 28"><path d="M4 6h18a3 3 0 1 1 0 6h-2M4 6a3 3 0 0 1 3 3v13m13-13v13a3 3 0 0 1-3 3H5a3 3 0 1 1 0-6h11M4 6a2 2 0 0 0 0 4h3M12 11v5m3-5v5"/></svg><span>百年长卷<small>从桃园起 · 44 幕</small></span></a></div></div>'+
      '<div id="welcome-resume"></div></div>'+
      '<div class="season"><a class="stop" aria-live="polite"></a><div class="dates" role="group" aria-label="换一年看山河、人物与原文">'+
      scenes.map(([,year,place],i)=>'<button data-season="'+i+'"><b>'+year+'</b>'+place+'</button>').join('')+'</div></div></div>'+
      '<div class="volumes"><section class="riverScroll" aria-label="江行六泊"></section><div class="section-cap">入画选读<span>循着人物与江水，读一段往事</span></div><div class="tomes">'+
      chapters.map(([id,title,detail,to],i)=>'<a class="tome '+(id==='city'?'jz-feature':'')+'" href="'+(id==='city'?(portable?'#stories=city':'jingzhou.html'):path+'#'+to)+'"><img '+(deferArt?'data-src':'src')+'="'+art(id)+'" alt=""><span><small>'+detail+'</small><b>'+title+'</b></span></a>').join('')+
      '</div><div class="colophon"><a class="seek-entry" href="'+path+'#quest=">山河寻踪 ↗</a>'+(portable?'<button data-act="about">图例与资料</button>':'<a href="games/">众生小传 ↗</a><button data-start-chibi>赤壁九幕 ↗</button><button data-explore-atlas>纸本地图 · 查地名与原文 ↗</button>')+
      '<span>据《三国演义》选编　·　地理示意　·　研究用</span></div></div>';
    if(deferArt){
      const approaching=new IntersectionObserver(entries=>{
        for(const entry of entries)if(entry.isIntersecting){
          const img=entry.target;img.src=img.dataset.src;approaching.unobserve(img);
        }
      },{root:host,rootMargin:'90px'});
      host.querySelectorAll('.tome img').forEach(img=>approaching.observe(img));
    }
    const get=s=>host.querySelector(s);
    function show(i){
      const [id,year,place,title,lead,names,scene,who,ch,n,voice]=scenes[i];
      const img=document.createElement('img');img.src=art(id);img.alt='';
      get('.vista').replaceChildren(img);
      host.dataset.scene=id;
      host.dataset.year=year;
      host.dataset.passage=ch+'.'+n;
      const world=path+'#world='+year;
      get('.atlas-feature').href=world;
      get('.atlas-feature small').textContent=year+' 年 · '+place;
      get('.stars-entry').href=world+'&stars='+scene+(voice?'&voices='+voice:'');
      get('.stars-entry small').textContent=names;
      const stop=get('.stop');
      stop.href=world+'&scene='+scene+'&role='+who+'&open=read-'+ch+'-'+n;
      stop.innerHTML='<span>'+title+'</span><em>第 '+ch+' 回原文 ↗</em><small>'+lead+'</small>';
      host.querySelectorAll('[data-season]').forEach((b,n)=>b.setAttribute('aria-pressed',i===n));
    }
    host.querySelectorAll('[data-season]').forEach(b=>b.onclick=()=>{
      const season=+b.dataset.season;
      history.replaceState({...history.state,season},'',coverHash(scenes[season][1],portable));
      show(season);
    });
    hintSearch(get('.coverFind'),q=>path+'#world='+host.dataset.year+'&find='+encodeURIComponent(q));
    get('.dream-entry').onclick=e=>openDream(e.currentTarget);
    host.showSeason=(hash=location.hash)=>{
      const i=seasonIndex(new URLSearchParams(hash.slice(1)).get('season'));
      const chosen=i>=0?i:scenes[history.state?.season]?history.state.season:1;
      if(host.dataset.year!==String(scenes[chosen][1])||!get('.vista img'))show(chosen);
    };
    host.showSeason();
    RiverScroll.mount(host,path);
  };
  // Show syntax only when the reader is looking for it. These links work without a search index.
  function hintSearch(form,link){
    const input=form.querySelector('input');
    const hints=document.createElement('div');
    hints.id='coverHints';hints.hidden=true;
    hints.setAttribute('role','group');hints.setAttribute('aria-label','组合查找示例');
    input.setAttribute('aria-controls',hints.id);
    const examples=[
      ['关羽 曹操','在哪几幕同场？'],
      ['208 刘备 曹操 孙权','这一年身在何处？'],
      ['江陵 209 219','两年间变过几次？'],
      ['两句相证','凭原文推理']
    ];
    for(const [q,why] of examples){
      const a=document.createElement('a');
      a.innerHTML='<span>'+q+'</span><small>'+why+'　›</small>';
      hints.append(a);
    }
    form.append(hints);
    const items=Array.from(hints.children);
    let listeners;
    function position(){
      const screen=window.visualViewport;
      const r=form.getBoundingClientRect(),top=screen?.offsetTop||0;
      const above=r.top-top,below=(screen?.height||innerHeight)+top-r.bottom;
      const up=below<205&&above>below;
      hints.classList.toggle('above',up);
      const space=Math.max(90,Math.floor((up?above:below)-14));
      hints.classList.toggle('compact',space<192);
      hints.style.maxHeight=space+'px';
    }
    function hide(){
      hints.hidden=true;
      listeners?.abort();listeners=null;
    }
    function suggest(){
      if(input.value.trim())return hide();
      if(!hints.hidden)return;
      items.forEach((a,i)=>a.href=link(examples[i][0]));
      hints.hidden=false;position();
      listeners=new AbortController();
      const options={signal:listeners.signal};
      window.visualViewport?.addEventListener('resize',position,options);
      window.visualViewport?.addEventListener('scroll',position,options);
      window.addEventListener('resize',position,options);
      window.addEventListener('pagehide',hide,options);
      window.addEventListener('popstate',hide,options);
      document.addEventListener('pointerdown',e=>{if(!form.contains(e.target))hide()},options);
    }
    input.onfocus=input.onclick=input.oninput=suggest;
    form.onfocusout=e=>{
      if(e.relatedTarget&&!form.contains(e.relatedTarget))hide();
      else if(!e.relatedTarget)setTimeout(()=>{if(!form.contains(document.activeElement))hide()},150);
    };
    form.onkeydown=e=>{
      if(e.isComposing||input.value.trim())return;
      if(e.key==='Escape'&&!hints.hidden){
        e.preventDefault();e.stopPropagation();input.focus();hide();return;
      }
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();suggest();
      const next=items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1);
      (items[next]||(next===-2?items.at(-1):input)).focus();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const q=input.value.trim();
      if(q){hide();location.href=link(q)}
      else suggest();
    };
  }
  Frontispiece.resume=function(cover){
    const host=cover.querySelector('#welcome-resume');
    host.replaceChildren();
    const recent = window.AtlasActivity?.list() || [];
    cover.showSeason?.();
    if (recent.length) {
      const make = (item) => {
        const a = document.createElement('a'); a.className = 'welcome-resume';
        const url = new URL(AtlasActivity.url(item.href));
        if (item.kind === "reader" && !url.search) {
          const params = new URLSearchParams(url.hash.slice(1));
          if (params.has("r") && !params.has("s") && !params.has("j")) {
            params.set("via", "home");
            url.hash = params;
          }
        }
        a.href = url.href;
        const title = document.createElement('strong'); title.textContent = item.title + ' →';
        const detail = document.createElement('span'); detail.textContent = item.detail;
        a.append(title,detail); return a;
      };
      host.append(make(recent[0]));
      if (recent.length > 1) {
        const details = document.createElement('details'); details.className = 'recent-activities';
        const summary = document.createElement('summary'); summary.textContent = '更多足迹　·　'+Math.min(4,recent.length-1)+' 条';
        details.append(summary, ...recent.slice(1,5).map(make)); host.append(details);
      }
      return true;
    }
    return false;
  };
  Frontispiece.coverHash=coverHash;
  Frontispiece.starRoutes=starRoutes;
  Frontispiece.discover=discover;
  Frontispiece.backHome=function(){
    const home=window.Folio?'#cover=':'./#view=home';
    const nav=window.navigation;
    const previous=nav?.currentEntry&&nav.entries().find(entry=>entry.index===nav.currentEntry.index-1);
    if(previous?.url===new URL(home,location.href).href)history.back();
    else location.replace(home);
  };
})();

// A film has its own document so its animation loop and audio never outlive it.
(function(){
  let screen;
  const args=(url=location.href)=>new URLSearchParams(new URL(url,location.href).hash.slice(1));
  const stamp=t=>Math.max(0,Math.min(90,Math.round(t*100)/100));
  const valid=t=>t!==null&&/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/.test(t)&&Number(t)<=90;
  Frontispiece.isCover=url=>{
    const p=args(url);
    return p.get('view')==='home'&&[...p.keys()].every(k=>k==='view'||k==='dream'||k==='season');
  };
  window.openDream=function(button,at=0,resume=false){
    if(screen)return;
    const port=button.classList.contains('dream-port');
    const base=args();
    const fromCover=button.closest('#welcome');
    base.delete('dream');
    if(!base.toString())base.set(fromCover?'view':'cover',fromCover?'home':'');
    const address=sec=>'#'+base+'&dream='+stamp(sec);
    if(!resume)history.pushState({...history.state,dreamParent:true},'',address(at));
    const modal=document.createElement('dialog'),frame=document.createElement('iframe');
    screen=frame;
    modal.className='dream-theatre';
    modal.setAttribute('aria-label','山河一梦');
    modal.style.setProperty('--still','url("'+Mountains.source('river')+'")');
    modal.innerHTML='<div><strong>滾滾長江東逝水</strong><p role="status">山河一梦 · 展卷中…</p><button>← '+(port?'回到赤壁':'回卷首')+'</button></div>';
    frame.title='山河一梦 · 九幕';
    frame.className='dream-screen';frame.style.visibility='hidden';
    frame.dataset.back=port?'回到赤壁':'回卷首';
    frame.dataset.at=at;frame.dataset.start=resume?'pause':'play';
    const timer=setTimeout(()=>{
      modal.querySelector('p').textContent='暂未能展开山河，可以先回去读图。';
    },12000);
    frame.checkpoint=sec=>{
      if(screen===frame&&args().has('dream')&&Number.isFinite(sec)&&location.hash!==address(sec))
        history.replaceState(history.state,'',address(sec));
    };
    if(!window.Folio)frame.share=sec=>new URL('./#view=home&dream='+stamp(sec),location.href).href;
    frame.loaded=()=>{
      if(screen!==frame)return;
      clearTimeout(timer);modal.firstElementChild.hidden=true;
      frame.style.visibility='visible';frame.dataset.ready='';frame.contentWindow.focus();
    };
    frame.teardown=()=>{
      if(screen!==frame)return;
      clearTimeout(timer);screen=null;
      frame.dispose?.();
      // Break references across the frame boundary even if a browser keeps the
      // detached element in its inspector or accessibility history.
      frame.dispose=frame.loaded=frame.leave=frame.teardown=frame.checkpoint=frame.share=null;
      modal.oncancel=modal.querySelector('button').onclick=null;
      modal.close();modal.remove();modal.replaceChildren();frame.removeAttribute('srcdoc');
      button.focus({preventScroll:true});
    };
    frame.leave=(hash,seconds,range)=>{
      if(screen!==frame)return;
      frame.checkpoint(seconds);
      frame.teardown();
      if(hash&&/^#(?:world=\d{3}(?:&at=[a-z0-9_-]+)?|river=\d+|read=\d+\.\d+)$/.test(hash)&&
          !(port&&hash==='#river=3')){
        // Leave the exact, paused shot in the history entry just behind the new page.
        if(hash.startsWith('#read=')&&Number.isFinite(seconds)){
          hash+='&fromDream='+stamp(seconds);
          if(/^\d{1,3}\.\d{1,3}\.\d{1,5}\.\d{1,3}$/.test(range))hash+='&clip='+range;
        }
        location.href=new URL((fromCover?'atlas.html':'')+hash,location.href).href;
        return;
      }
      if(history.state?.dreamParent&&history.length>1)history.back();
      else history.replaceState(history.state,'','#'+base);
    };
    modal.querySelector('button').onclick=()=>frame.leave();
    modal.oncancel=e=>{e.preventDefault();frame.leave()};
    if(window.Folio)frame.srcdoc=Folio.dream;
    else frame.src='dream/index.html';
    modal.append(frame);document.body.append(modal);modal.showModal();
  };
  function restore(){
    const p=args(),time=p.get('dream');
    if(screen||!valid(time))return;
    const port=p.get('river')==='3';
    if(!port&&!p.has('cover')&&!Frontispiece.isCover())return;
    requestAnimationFrame(()=>{
      if(screen||args().get('dream')!==time)return;
      const button=document.querySelector(port?'.dream-port':'.dream-entry');
      if(button?.offsetWidth)openDream(button,Number(time),true);
    });
  }
  Frontispiece.restoreDream=restore;
  Frontispiece.fromDream=()=>valid(args().get('fromDream'));
  Frontispiece.returnDream=()=>{
    const time=args().get('fromDream');
    if(!valid(time))return;
    const nav=window.navigation;
    const prior=nav?.currentEntry&&nav.entries().find(e=>e.index===nav.currentEntry.index-1);
    if(prior?.url&&new URL(prior.url).origin===location.origin&&args(prior.url).get('dream')===time){
      history.back();return;
    }
    // A pasted reading link need not have a preceding film in this browser.
    location.replace((window.Folio?'#cover=':'./#view=home')+'&dream='+time);
  };
  addEventListener('pageshow',restore);
  addEventListener('pageshow',e=>{if(e.persisted)document.querySelector('.folio-home')?.refreshRiver?.()});
  addEventListener('storage',e=>{
    if(!e.key||['sanguomap-river-v1','atlas-life'].includes(e.key))document.querySelector('.folio-home')?.refreshRiver?.();
  });
  addEventListener('popstate',()=>{screen?.teardown();restore()});
  addEventListener('pagehide',()=>screen?.teardown());
})();
