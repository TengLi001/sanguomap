// Stable seats make it possible to scrub a century without relearning the sky.
// For a larger library the scene and selected person take priority over background names.
window.StarOverview=function({model,modal,text,popup,jump,save,closePanel,motion,read,enterCircle,rememberSky,leaveReel,cohort=false}){
  const shell=modal.querySelector('.starShell');
  const age=StarAge.create(shell),light=StarPassage(shell,model,motion);
  const people=[...model.people.values()],first=model.first,last=model.last;
  const wide=matchMedia('(min-width:1120px) and (min-height:740px)');
  // Stationary seats on three orbits, from the central cast to the outer rim.
  const principal='liu guan zhang liang yu quan cao shao yi zhao bu gong chan dong jia liao hui wei yan zizhi xun su meng ce pang xu huang ma'.split(' ');
  const fieldOrder=[...new Set([...principal,...people.map(p=>p.id)])];
  function orbit(count,rx,ry,start){
    return Array.from({length:count},(_,i)=>{
      const a=2*Math.PI*(i+start)/count;
      return [50+rx*Math.cos(a),47+ry*Math.sin(a)];
    });
  }
  const field=[...orbit(10,15,15,4.45),...orbit(21,30,30,1.22),...orbit(34,46,45,1.6)];
  const medium=[...orbit(8,18,19,.2),...orbit(16,43,42,.7)];
  const midsize=matchMedia('(min-width:850px) and (min-height:640px)');
  const near=[[10,10],[36,6],[61,13],[87,7],[15,40],[39,45],[65,37],[90,43],[10,75],[35,70],[59,78],[84,72]];
  let camp='',seats;
  const stage=[
    [],[[50,45]],[[33,60],[67,30]],[[50,18],[23,67],[77,67]],
    [[14,45],[40,17],[62,73],[86,35]],
    [[10,53],[29,19],[50,70],[71,19],[90,53]],
    [[8,22],[20,74],[36,23],[62,57],[78,16],[92,76]]
  ];
  const labels={present:'本幕在场',indirect:'本幕间接出现',death:'本幕辞世',fallen:'已写到辞世',off:'本幕未见',future:'尚未读到'};
  const groupKinds=StarBook.kinds;
  const pct=y=>(y-first)/Math.max(1,last-first)*100+'%';
  const create=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;return el};
  const space=create('div','skySpace'),foot=create('div','skyFoot');
  const get=s=>modal.querySelector(s);
  const resize=new ResizeObserver(()=>{if(state)place()});
  let state,interval=0,keys=[],pinned;
  const lens=StarViews({model,modal,popup,text});
  const reel=StarReel({model,shell,motion,age,save,read,popup,closePanel,locate:go});
  const duo=StarDuetView({model,shell,motion,age,save,read,popup,closePanel,locate:go,jump,text});
  const river=StarRiverView({model,shell,motion,age,save,popup,read,closePanel,go,enterCircle,compare,project,reel,text});
  const tide=StarTideView({model,shell,motion,age,save,popup,closePanel,text,read,back(){
    show(state.year,state.scene?.id);get('.skyKey [data-tide]').focus({preventScroll:true});
  }});
  function watch(year=state.year,auto=true,poem=null){
    pause();light.clear();tide.open(year,auto,poem);
  }
  function travel(key,id,k,auto){
    pause();reel.close();duo.close();light.clear();river.open(key,id,k,auto);
  }
  function compare(id,k,eye){pause();light.clear();shell.classList.remove('skyStill');duo.open(id,k,eye)}
  function project(key){pause();light.clear();shell.classList.remove('skyStill');reel.open(key)}
  function modeNames(){
    const film=get('[data-openfilm]'),ages=get('[data-ages]');
    const count=model.trails.get('ages').items.length;
    const full=motion.matches?'逐章读':'看全片',short=motion.matches?'逐幕读':count+' 幕';
    film.innerHTML='<b>百年长卷</b><small>'+full+'</small>';
    film.title='百年长卷 · '+reel.count+' 章，可选章和回看';
    get('[data-openduo]').innerHTML='<b>双星记</b><small>两人对读</small>';
    ages.title=camp==='ages'?'停在这一幕，自由探索星图':'斗转星移 · 按年份读 '+count+' 幕';
    ages.innerHTML=camp==='ages'?'回到星图 ↗':'<b>斗转星移</b><small>'+short+'</small>';
    get('[data-runsky]').hidden=motion.matches;
  }
  const status=id=>groupKinds[state.scene?.roles.get(id)?.kind]||labels[state.states.get(id)];
  function mount(){
    if(!shell.style.getPropertyValue('--panorama'))shell.style.setProperty('--panorama','url("'+Mountains.source('river')+'")');
    space.innerHTML='<section class="skyInfo"><div class="skyKicker"><em>三国</em>纵览群星<span class="eraName"></span></div>'+
      '<div class="skyDate"><b></b> 年<button data-inyear></button></div>'+
      '<div class="skyStory" aria-live="polite"></div></section>'+
      '<div class="skyArea"><div class="skyCamps" role="group" aria-label="按人物分组选读">'+
        [{id:'',title:'全部'},...model.camps.values()].map(c=>'<button data-camp="'+c.id+'">'+text(c.title)+'</button>').join('')+'<button data-cohort aria-pressed="false" title="只看前后五年有在场记录的人，保留本幕与标记人物">同代</button><button data-roster aria-label="查看全部人物在本幕的状态"><small></small> ↗</button></div><div class="ageDial" aria-hidden="true"></div><div class="skyPlot"></div>'+
      '<div class="skyKey"><button data-tide>时代星空</button><button data-openfilm>百年长卷 ▷</button><button data-openduo>双星记</button><button data-rmenu>星河回响</button><button data-ages>斗转星移 ▷</button><span>● 在场</span><span>◎ 间接</span><span>✧ 辞世</span><button data-views hidden>换视角 ↗</button><button data-guide>图例 ↗</button></div></div>';
    foot.innerHTML='<div class="skySteps"><button data-older aria-label="前一幕">←</button><button data-runsky aria-label="播放选读场景">▷</button><button data-newer aria-label="后一幕">→</button></div>'+
      '<button data-trails aria-label="选择漫游故事"></button><div class="skyYears"><div class="skyAxis"><div class="skyMarks"></div>'+
      '<input min="'+first+'" max="'+last+'" step="1" type="range" aria-label="逐年查看星河"></div>'+
      '<div class="skyLabels">'+[first,200,208,223,234,252,last].filter((y,i,a)=>y>=first&&y<=last&&a.indexOf(y)===i).map(y=>'<button data-atyear="'+y+'" style="left:'+pct(y)+'">'+y+'</button>').join('')+'</div></div>';
    shell.append(space,foot);shell.classList.add('skyOpen');
    // Only people in the same documented meeting share a highlight.
    const plot=get('.skyPlot');
    function spotlight(node){
      const id=node?.closest?.('[data-star]')?.dataset.star;
      const group=state?.scene?.roles.get(id);
      for(const star of plot.querySelectorAll('[data-star]')){
        const related=group?.kind==='meet'&&group.ids.includes(star.dataset.star);
        star.toggleAttribute('data-distant',!!id&&!related&&star.dataset.star!==id);
      }
    }
    plot.onpointerover=e=>{if(e.pointerType==='mouse')spotlight(e.target)};
    plot.onpointerleave=()=>spotlight(null);
    plot.onfocusin=e=>spotlight(e.target);
    plot.onfocusout=()=>spotlight(null);
    plot.onpointerdown=e=>{if(e.target.closest('[data-star]')){pause();spotlight(e.target)}};
    plot.onpointercancel=plot.onpointerup=()=>spotlight(null);
    const range=get('.skyAxis input');
    range.onpointerdown=pause;
    range.oninput=()=>{
      pause();
      if(state.scope.trail)go(state.scope.items[+range.value]);
      else show(+range.value);
    };
    const axis=get('.skyAxis');
    const bubble=create('output','skyTip');axis.append(bubble);
    function preview(e){
      const rect=axis.getBoundingClientRect(),t=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
      const scope=state.scope,idx=Math.round(t*(scope.items.length-1));
      const y=scope.trail?scope.items[idx].year:Math.round(first+t*(last-first));
      const items=scope.trail?[scope.items[idx]]:scope.years.get(y)||[];
      bubble.textContent=y+' · '+(items[0]?.title||'留白')+(items.length>1?' 等 '+items.length+' 幕':'');
      bubble.style.left=Math.max(0,Math.min(rect.width-134,rect.width*t-67))+'px';
      bubble.hidden=false;
    }
    bubble.hidden=true;
    range.onpointermove=preview;
    range.onpointerleave=range.onpointerup=range.onpointercancel=()=>{bubble.hidden=true};
    space.onclick=foot.onclick=e=>{
      e.stopPropagation();
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset;
      if('runsky'in d){
        if(interval)return pause();
        if(!state.next)go(state.scope.items[0]);
        shell.classList.remove('skyStill');
        interval=setInterval(()=>advance(1),4200);b.textContent='Ⅱ';b.setAttribute('aria-label','暂停');
        return;
      }
      pause();
      if('tide'in d)return watch();
      if('openfilm'in d){rememberSky();return project('oath')}
      if('rmenu'in d)return river.menu();
      if('openduo'in d)return compare('chibi');
      if('ages'in d){
        if(camp==='ages')return start('');
        start('ages');
        if(!motion.matches)get('[data-runsky]').click();
        return;
      }
      if('trails'in d)return library();
      if(d.atstop)return go(state.scope.items[+d.atstop]);
      if('cohort'in d){cohort=!cohort;place();save();return}
      if('roster'in d)return roster();
      if('camp'in d){
        if(camp===d.camp)return;
        const seq=model.camps.get(d.camp)?.items||model.scenes;
        const target=seq.includes(state.scene)?state.scene:seq.reduce((best,s)=>Math.abs(s.year-state.year)<Math.abs(best.year-state.year)?s:best);
        return show(target.year,target.id,d.camp);
      }
      if('views'in d)return lens.open();
      if(d.fragment)return read(state.scene.roles.get(d.fragment),state.scene);
      if(d.star)return profile(d.star);
      if(d.atyear)return show(+d.atyear);
      if('older'in d||'newer'in d)return advance('older'in d?-1:1);
      if('guide'in d)return guide();
      if('inyear'in d)return popup(state.year+' 年 · 逐幕读',choices(state.items));
      if(d.detail)return jump(model.byId.get(d.detail));
      if(d.near)return go(model.byId.get(d.near));
    };
    keys=[];resize.observe(get('.skyPlot'));
  }
  const choices=items=>items.map(s=>'<button class="starRow" data-skyto="'+s.id+'" aria-current="'+(state.scene===s)+'">'+(s.recalled?'追叙':s.year)+'　'+text(s.title)+'<span>'+(state.scene===s?'此幕':'定位 →')+'</span></button>').join('');
  function library(){
    popup('漫游 · 选一条线索','<button data-views class="starRow">荆州 · 换个视角<span>六人四地 ↗</span></button>'+(state.scope.trail?'<button class="starRow" data-trail="">回到全书年尺<span>保留此幕</span></button>':'')+
      [...model.trails.values()].map(t=>'<button class="starRow trailOption" data-trail="'+t.id+'"><div>'+text(t.title)+'<small>'+text(t.note)+'</small></div><span>'+t.items.length+' 幕 ↗</span></button>').join(''));
  }
  function start(id){
    const route=model.trails.get(id);
    const s=route?route.items[0]:state.scene;
    show(s?.year||state.year,s?.id,id);
  }
  function guide(){
    popup('怎样读这片星空','<p>「双星记」按两个人的故事对读。金、青两线只在同场时相交，点名字切换视角。每一站代表一节，横向距离不表示年数。</p><p>「百年长卷」可选章、暂停、拖动和点星回看。两岸酒药往来按小说顺序附在 278 年，标作追叙，发生年份未详。片中光迹表示传递，交游图只统计同场。</p><p>「斗转星移」播放二十六幕。星盘外的金色菱形指向全书年序，环上每一小点对应一人。点「回到星图」可以停在这一幕。交游图中的人物小传收录同场及分别以后的选段。</p><p>群雄、蜀汉、东吴、魏晋按人物故事分组，方便选读。切换后会定位到最近的相关场景，同场的其他人仍保留。归组不表示人物始终效忠某一方。</p><p>打开「同代」，只保留前后五年在选段中有明确在场记录的人。本幕和标记人物始终保留。追叙没有确切年份，不计入这五年。宽屏最多同时显示 65 人。上方「人物」可查全书。</p>'+'<p>点人物可按姓名或字查找。选中「标记」后，星名下会出现青线，年尺上青色的年份收有此人的选段。再点这颗星可取消。</p>'+'<p>拖动年尺逐年看，左右箭头逐幕读。年尺上金线越长，收录的场景越多。同一年有多幕时，点年份旁的幕数切换。</p>'+
      '<p>金环标出选段里首次在场的英雄。向前跨过多幕时，星火浮起或散落，倒拖时方向随之倒转。亮星表示本幕在场，只有同场有据才连线。空心环表示提名、书信或追忆。带尾光的星表示本幕辞世，之后留下星痕。</p>'+
      '<p>其余星点只区分已读到与未读到。亮度不代表寿命或势力，星位不对应地理。没有原文依据就不补推生卒。</p><button class="starRow" data-dismiss>回到星图</button>');
  }
  function roster(){
    const rest=new Set(model.people.keys());
    function section(title,ids){
      const list=[...ids].filter(id=>rest.delete(id));
      if(!list.length)return '';
      return '<section><h4>'+text(title)+'</h4><div>'+list.map(id=>{
        const p=model.people.get(id);
        return '<button data-member="'+id+'" data-phase="'+state.states.get(id)+'" style="--light:'+p.color+'"><b>'+text(p.name)+'</b><small>'+text(status(id))+'</small></button>';
      }).join('')+'</div></section>';
    }
    const groups=[...model.camps.values()].map(c=>section(c.title,c.ids)).join('')+section('其他',[...rest]);
    popup(state.year+' 年 · '+(state.scene?.title||'此年留白'),'<div class="skyRoster">'+groups+'</div>');
  }
  function profile(id,back=false){
    const p=model.people.get(id),all=model.list(id),g=state.scene?.roles.get(id);
    popup(p.name+(p.style?'　字'+p.style:''),'<small>'+(state.scene?.recalled?'追叙':state.year+' 年')+'　'+text(status(id))+'</small>'+
      (g?'<p>「'+text(g.quote)+'」</p><button class="starRow" data-readsky="'+id+'">核对本幕原段<span>第 '+g.ref.split('.')[0]+' 回 ↗</span></button>':
      '<p>首次选读于 '+(all[0].recalled?'两岸追叙':all[0].year+' 年')+'。'+(state.states.get(id)==='fallen'?'辞世见 '+model.deaths.get(id).year+' 年「'+text(model.deaths.get(id).title)+'」。':'')+'</p>')+
      '<button class="starRow" data-social="'+id+'">查看'+text(p.name)+'的交游图<span>同场 '+model.circle(id).length+' 人 ↗</span></button>'+
      '<button class="starRow" data-pin="'+id+'">'+(pinned===id?'取消标记':'在星图和年尺上标记'+text(p.name))+'<span>◇</span></button>'+
      '<button data-followstar="'+id+'" class="starRow" data-gold>跟随'+text(p.name)+'<span>'+all.length+' 幕 ↗</span></button>'+(back?'<button class="starRow" data-backroster>← 返回本幕名册</button>':'')+choices(all));
  }
  function pin(id){
    pinned=model.people.has(id)?id:null;
    get('[data-people]').textContent=pinned?'◇ '+model.people.get(pinned).name+' ⌄':'人物 ⌄';
    const years=new Set(pinned?model.list(pinned).filter(s=>state.scope.items.includes(s)).map(s=>s.year):[]);
    if(!state.scope.trail)for(const mark of foot.querySelectorAll('[data-year]'))mark.toggleAttribute('data-match',years.has(+mark.dataset.year));
    closePanel();place();save();
  }
  function place(){
    if(!state||tide.active||river.active||duo.active||reel.active||shell.classList.contains('circleOpen'))return;
    const film=camp==='ages',ids=[...state.scene?.roles.keys()||[]];
    const slots=film?(stage[ids.length]||near):wide.matches&&!cohort&&!state.scope.ids?field:midsize.matches?medium:near;
    const large=slots===field;
    const shown=film?ids:model.constellation(state,pinned,slots.length,cohort);
    get('[data-cohort]').setAttribute('aria-pressed',String(cohort));
    get('.eraName').textContent=state.scene?.recalled?'两岸追叙':cohort&&!film?Math.max(first,state.year-5)+' — '+Math.min(last,state.year+5):StarAge.era(state.year)[1];
    const plot=get('.skyPlot');
    plot.classList.toggle('skyWide',large);
    plot.classList.toggle('skyMedium',slots===medium);
    get('.skyCamps small').textContent=shown.length+' / '+people.length+' 人';
    if(keys.join()!==shown.join()||seats!==slots){
      seats=slots;keys=shown;
      const free=slots.map((_,i)=>i);
      const assigned=new Map();
      if(large)for(const id of keys){
        const i=fieldOrder.indexOf(id);
        if(i>=0&&i<slots.length){assigned.set(id,i);free.splice(free.indexOf(i),1)}
      }
      // Preserve the same person's position across adjacent scenes on small screens.
      if(!large&&!film)for(const id of keys){
        const i=+plot.querySelector('[data-star="'+id+'"]')?.dataset.seat;
        if(free.includes(i)){assigned.set(id,i);free.splice(free.indexOf(i),1)}
      }
      plot.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>'+keys.map(id=>{
        const seat=assigned.get(id)??free.shift();
        const p=model.people.get(id),[x,y]=slots[seat];
        return '<button data-star="'+id+'" data-seat="'+seat+'" style="left:'+x+'%;top:'+y+'%;--light:'+p.color+'"><i></i><b>'+text(p.name)+'</b></button>';
      }).join('');
    }
    const points=new Map();
    for(const node of plot.querySelectorAll('[data-star]')){
      const id=node.dataset.star;
      node.removeAttribute('data-distant');
      node.toggleAttribute('data-long',model.people.get(id).name.length>=3);
      node.dataset.phase=state.states.get(id);
      node.toggleAttribute('data-debut',model.debuts.get(id)===state.scene&&!!state.scene);
      node.toggleAttribute('data-pinned',id===pinned);
      const tag=node.querySelector('small');
      if(film){
        const label=document.createElement('small');
        label.textContent=node.hasAttribute('data-debut')?'初登场':status(id);
        if(tag)tag.remove();
        node.append(label);
      }else tag?.remove();
      node.setAttribute('aria-label',model.people.get(id).name+' · '+status(id)+(id===pinned?' · 已标记':''));
      points.set(id,seats[+node.dataset.seat]);
    }
    // Order the outline by angle, so a six-person meeting does not form a knot.
    let lines='';
    for(const g of state.scene?.groups||[]){
      if(g.kind!=='meet')continue;
      const coords=g.ids.filter(id=>points.has(id)).map(id=>points.get(id));
      const avg=j=>coords.reduce((sum,p)=>sum+p[j],0)/coords.length;
      const cx=avg(0),cy=avg(1),angle=p=>Math.atan2(p[1]-cy,p[0]-cx);
      coords.sort((a,b)=>angle(a)-angle(b));
      coords.forEach(([x,y],i)=>{
        if(coords.length<2||coords.length===2&&i)return;
        const [u,v]=coords[(i+1)%coords.length];
        lines+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"/>';
      });
    }
    // Leave a gap behind labels and unrelated stars that a path passes through.
    const svg=plot.querySelector('svg');
    if(!lines){svg.replaceChildren();return}
    const box=plot.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const cuts=[];
    for(const el of plot.querySelectorAll('b,button:not([data-phase=present]) i')){
      const r=el.getBoundingClientRect();
      const margin=el.tagName==='I'?5:1;
      cuts.push('<rect fill="black" x="'+(r.left-box.left-margin)*100/box.width+'" y="'+(r.top-box.top-margin)*100/box.height+'" width="'+(r.width+2*margin)*100/box.width+'" height="'+(r.height+2*margin)*100/box.height+'"/>');
    }
    svg.innerHTML='<defs><mask id="skyClear"><rect width="100" height="100" fill="white"/>'+cuts.join('')+'</mask></defs><g mask="url(#skyClear)">'+lines+'</g>';
  }
  function marks(){
    const {scope}=state,range=get('.skyAxis input'),stops=scope.items;
    for(const b of space.querySelectorAll('[data-camp]'))b.setAttribute('aria-pressed',b.dataset.camp===camp);
    const dots=get('.skyMarks'),labels=get('.skyLabels');
    if(!labels.dataset.normal)labels.dataset.normal=labels.innerHTML;
    foot.classList.toggle('skyTour',!!scope.trail);
    range.min=scope.trail?0:first;range.max=scope.trail?stops.length-1:last;
    range.setAttribute('aria-label',scope.trail?'逐幕漫游':'逐年查看星河');
    if(scope.trail){
      labels.innerHTML=stops.map((s,i)=>'<button data-atstop="'+i+'" style="left:'+i*100/(stops.length-1)+'%">'+s.year+'</button>').join('');
      dots.innerHTML=stops.map((s,i)=>'<i data-year="'+s.year+'" data-ord="'+i+'" style="left:'+i*100/(stops.length-1)+'%"></i>').join('');
    }else{
      labels.innerHTML=labels.dataset.normal;
      dots.innerHTML=[...scope.years].map(([year,items])=>'<i data-year="'+year+'" '+(items.some(s=>s.roles.has(pinned))?'data-match':'')+' style="left:'+pct(year)+';height:'+Math.min(24,6+items.length*1.8)+'px"></i>').join('');
    }
  }
  function show(year,key,lens=camp){
    closePanel();
    shell.classList.remove('skyStill');
    if(reel.active)reel.close();
    if(duo.active)duo.close();
    if(river.active)river.close();
    tide.close();
    if(!state)mount();
    const previous=state?.scope;
    camp=model.camps.has(lens)||model.trails.has(lens)?lens:'';
    const trail=model.trails.get(camp);
    if(trail&&!trail.years.has(+year)){year=trail.items[0].year;key=trail.items[0].id}
    state=model.overview(year,key,camp);
    const film=camp==='ages';
    shell.classList.toggle('ageFilm',film);
    if(previous!==state.scope)modeNames();
    if(film){
      const dial=get('.ageDial');
      if(!dial.childElementCount)dial.innerHTML=people.map((p,i)=>'<i style="--a:'+360*i/people.length+'deg;--light:'+p.color+'"></i>').join('');
      people.forEach((p,i)=>{
        const point=dial.children[i];
        point.dataset.light=state.states.get(p.id);
      });
      if(!dial.querySelector('.ageHand'))dial.append(create('div','ageHand'));
      dial.style.setProperty('--cursor',360*(state.year-first)/(last-first)+'deg');
    }
    age.set(state.year);
    if(previous!==state.scope)marks();
    const {items,scene,prev,next}=state;
    get('.skyDate b').textContent=state.year;
    const picker=get('[data-inyear]');
    picker.disabled=!scene;
    picker.textContent=scene?'第 '+(items.indexOf(scene)+1)+' / '+items.length+' 幕 ⌄':'本年未选录';
    const perspectives=!film&&(camp==='manyeyes'||camp==='twopapers'||model.volumes.get('jing').items.includes(scene));
    get('.skyKey [data-views]').hidden=!perspectives;
    get('.skyKey').classList.toggle('hasViews',perspectives);
    const story=get('.skyStory');
    story.innerHTML=scene?'<h2>'+text(scene.title)+'</h2><p>'+text(scene.note)+'</p><button data-detail="'+scene.id+'">进入这一幕　↗</button>':
      '<h2>此年留白</h2><p>'+(camp?'本年没有这一组的选段。':'本年没有收录场景。')+'可以翻看相邻场景。</p><div>'+[prev,next].filter(Boolean).map(s=>'<button data-near="'+s.id+'">'+s.year+' · '+text(s.title)+'</button>').join('')+'</div>';
    if(scene){
      const g=scene.groups[0];
      const cite=create('button','skyCite');
      cite.dataset.fragment=g.ids[0];
      cite.innerHTML='<span>第 '+g.ref.split('.')[0]+' 回　·　'+text(g.place||'书中往还')+' ↗</span><q>'+text(g.quote)+'</q>';
      story.append(cite);
    }
    get('[data-older]').disabled=!prev;get('[data-newer]').disabled=!next;
    get('[data-runsky]').hidden=motion.matches;
    const slider=get('.skyAxis input'),ordinal=trail?trail.items.indexOf(scene):-1;
    slider.value=trail?ordinal:state.year;
    const mode=get('[data-trails]');
    mode.textContent=trail?trail.title+' '+(ordinal+1)+'/'+trail.items.length+' ⌄':'选路线 ⌄';
    mode.setAttribute('aria-label',trail?mode.textContent+'，更换故事':'选择漫游故事');
    if(trail)for(const tick of foot.querySelectorAll('[data-ord]'))tick.toggleAttribute('data-match',+tick.dataset.ord<=ordinal);
    slider.setAttribute('aria-valuetext',state.year+' 年，'+(scene?.title||'未选录'));
    get('.skyAxis').style.setProperty('--now',trail?ordinal*100/(trail.items.length-1)+'%':pct(state.year));
    place();light.visit(state,camp==='ages');save();
    if(!next)pause();
    if(!interval)get('[data-runsky]').textContent=next?'▷':'↻';
  }
  function go(s){
    if(!s||reel.active&&leaveReel(s))return;
    show(s.year,s.id,state.scope.items.includes(s)?camp:'');
  }
  function advance(d){go(d<0?state.prev:state.next)}
  function pause(){
    if(reel.active)reel.pause();
    if(duo.active)duo.pause();
    if(river.active)river.pause();
    if(tide.active)tide.pause();
    if(!interval)return;
    clearInterval(interval);interval=0;
    shell.classList.add('skyStill');light.clear();
    get('[data-runsky]').textContent='▷';get('[data-runsky]').setAttribute('aria-label','播放选读场景');
  }
  function hide(){
    pause();reel.close();duo.close();river.close();tide.close();age.clear();light.clear();state=null;pinned=null;camp='';resize.disconnect();
    shell.classList.remove('skyOpen','ageFilm','skyStill');space.remove();foot.remove();
  }
  return {show,hide,lens,project,reel,duo,river,tide,watch,travel,compare,start,pause,go,advance,profile,roster,modeNames,get state(){return state},
    pin,get pinned(){return pinned},
    route:()=>state?'&sky='+state.year+(state.scene?'&look='+state.scene.id:'')+(pinned?'&pin='+pinned:'')+(camp?(state.scope.trail?'&trail=':'&camp=')+camp:'')+ (cohort?'&cohort=1':'')+reel.route()+duo.route()+river.route()+tide.route():''};
};
