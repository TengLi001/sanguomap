// A person's selected years on the existing map. Annual notes and novel
// scenes retain independent evidence. Space between stops measures entries,
// not elapsed time or a journey on a known road.
(function(root){
  'use strict';
  const kind=item=>item.kind?PairReading.labels[item.kind]:item.actor?'史事':'演义';
  const place=item=>item.actor?.placeLabel||item.where;
  const text=item=>kind(item)+' · '+item.year+' 年 · '+place(item)+' · '+item.title;
  const sequenceOrder=(a,b)=>a.year-b.year||a.order-b.order;
  const expand=stops=>stops.flatMap(p=>p.actor?[p]:p.scenes.map(scene=>({
    ...p,scene,order:scene.order,title:scene.title,hash:p.hash.replace('&scene='+p.scene.id+'&','&scene='+scene.id+'&')
  }))).sort(sequenceOrder);
  function create(annual,model,thread){
    const cache=new Map();
    function items(name){
      if(cache.has(name))return cache.get(name);
      const dates=(annual.people.get(name)||[]).map(a=>({
        year:a.year,id:a.id,where:a.where||'交趾',title:a.action,actor:a,order:-1
      }));
      const byPlace=new Map(),who=model?.byName.get(name);
      if(who)for(const s of model.scenes){
        if(s.recalled||!s.roles.has(who))continue;
        const a=thread.anchor(s,s.roles.get(who));
        if(!a.physical||a.approx)continue;
        const city=a.city,key=s.year+'/'+city.id;
        if(!byPlace.has(key)){
          const point={year:s.year,id:city.id,where:city.name,title:s.title,scene:s,who,order:s.order,scenes:[]};
          dates.push(point);byPlace.set(key,point);
        }
        byPlace.get(key).scenes.push(s);
      }
      dates.sort(sequenceOrder);
      for(const [index,item] of dates.entries()){
        item.index=index;
        item.hash=item.actor?item.actor.hash:'world='+item.year+'&scene='+item.scene.id+'&role='+who+'&trace=1';
      }
      cache.set(name,dates);
      return dates;
    }
    function locate(actor,moment,scope=''){
      if(!actor&&(!moment||moment.page||moment.certainty!=='scene'))return null;
      const name=(actor||moment).name,corpus=items(name);
      if(corpus.length<2&&!(corpus[0]?.scenes?.length>1))return null;
      const current=corpus.find(p=>actor?p.actor===actor:p.scenes?.includes(moment.scene));
      if(!current)return null;
      if(scope!==(actor?'history':'novel'))scope='';
      const mixed=corpus.some(p=>p.actor)&&corpus.some(p=>!p.actor);
      if(!mixed)scope='';
      // The mixed rail is geographical. When reading the novel alone,
      // every scene has a turn, even when the action stays in one city.
      const sceneSteps=scope==='novel'||!mixed&&!actor;
      const list=sceneSteps?expand(corpus.filter(p=>!p.actor)).map((p,index)=>({...p,index})):
        scope==='history'?corpus.filter(p=>p.actor).map((p,index)=>({...p,index})):corpus;
      const index=sceneSteps?list.findIndex(p=>p.scene===moment.scene):list.findIndex(p=>p.hash===current.hash);
      const sameYear=actor?list.filter(item=>item.actor&&item.year===actor.year&&item.id):[];
      return {name,items:list,corpus,current,scope,sceneSteps,index,point:list[index],selected:moment?.scene,sameYear};
    }
    return {items,locate};
  }
  function sequence(state){
    if(!(state?.sameYear?.length>1))return null;
    const {sameYear,point}=state;
    function caption(a){
      if(a.siteRole)return a.siteRole;
      const withoutPlace=a.action.endsWith(a.where)?a.action.slice(0,-a.where.length):'';
      return withoutPlace.length>=2?withoutPlace:a.action;
    }
    const rest=sameYear.filter(p=>p!==point).map(p=>({
      id:p.id,where:p.where,step:p.index,caption:caption(p.actor),
      actors:[{name:'史 '+p.year,action:p.title,step:p.index}]
    }));
    return [{id:point.id,where:point.where,actors:[point.actor]},...rest];
  }
  function ticks(count,index,width,spacing=84){
    const step=Math.max(1,Math.ceil((count-1)*Math.min(1,spacing/Math.max(width,1))));
    const indices=[index];
    for(const n of [0,count-1,...Array.from({length:count},(_,i)=>i*step)]){
      if(n>=0&&n<count&&indices.every(i=>Math.abs(i-n)>=step))indices.push(n);
    }
    return indices.sort((a,b)=>a-b);
  }
  function mount(track,state,onChange){
    const {name,items}=state;
    const label=state.pair?'两人合读':name+(state.scope==='history'?'史事':state.scope==='novel'?'演义':'年表');
    if(items.length===1&&state.scope){
      track.innerHTML='<button class="compareBtn personList" data-act="personList" aria-haspopup="dialog">'+label+' · 图中 1 处　换读 ⌄</button>';
      return;
    }
    const max=Math.max(1,items.length-1);
    track.innerHTML='<div class="playback"><button data-act="prev" aria-label="上一处">‹</button><button id="play" data-act="play" aria-label="自动播放">▶</button><button data-act="next" aria-label="下一处">›</button></div>'+
      '<div class="rail"><div class="line"></div><div class="ticks">'+items.map((a,i)=>
        '<i class="'+(a.actor?'historical':'literary')+'" style="left:'+(100*i/max)+'%"></i>').join('')+'</div>'+
      '<input id="time" type="range" aria-label="'+label+'" min="0" max="'+max+'" step="1"><div class="ticks names"></div></div>'+
      '<button class="compareBtn personList" data-act="personList" aria-haspopup="dialog">'+label+' <span></span> ⌄</button>';
    if(state.sceneSteps){
      track.querySelector('[data-act=prev]').setAttribute('aria-label','上一幕');
      track.querySelector('[data-act=next]').setAttribute('aria-label','下一幕');
    }
    const input=track.querySelector('#time');
    input.oninput=e=>onChange(+e.target.value);
  }
  function draw(track,state){
    const {items,index,point}=state,max=Math.max(1,items.length-1);
    const input=track.querySelector('#time');
    if(items.length===1)return;
    input.value=index;
    input.setAttribute('aria-valuetext',text(point));
    track.querySelector('[data-act=prev]').disabled=index===0;
    track.querySelector('[data-act=next]').disabled=index===max;
    track.querySelector('.personList span').textContent=(index+1)+' / '+items.length;
    track.style.setProperty('--pos',100*index/max+'%');
    const names=track.querySelector('.names');
    const keyboard=names.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
    const spaced=names.clientWidth>660?102:names.clientWidth<280?84:94;
    const visible=ticks(items.length,index,names.clientWidth,spaced);
    names.innerHTML=visible.map(i=>{
      const a=items[i];
      const same=state.sceneSteps&&visible.some(j=>j!==i&&items[j].year===a.year&&items[j].id===a.id);
      const caption=same?'<span class="sceneTick">'+a.title+'</span>':a.year+' <span>'+(a.tick||a.where)+'</span>';
      return '<button data-person-stop="'+i+'" title="'+text(a)+'" aria-label="'+text(a)+'" '+
        (i===index?'aria-current="step" ':'')+'style="left:'+100*i/max+'%"><small class="'+(a.actor?'chronicle':'')+'">'+(a.actor?'史':'演')+'</small>'+caption+'</button>';
    }).join('');
    if(keyboard)names.querySelector('[aria-current]')?.focus({preventScroll:true});
  }
  function next(state){
    if(state.items.length<2)return '';
    const {index,items}=state,after=items[index+1],tip=after||items[index-1];
    return '<button class="actorNext" data-person-stop="'+tip.index+'">'+
      (after?'下一':'上一')+(state.sceneSteps?'幕':'处')+'　'+kind(tip)+' · '+tip.year+'　'+place(tip)+'　'+tip.title+(after?' →':' ↖')+'</button>';
  }
  function list(state,panel,cn){
    const {name,corpus:stops,current:point,scope}=state;
    const items=expand(stops);
    const current=items.find(a=>a.index===point.index&&(!state.selected||a.scene===state.selected));
    const years=items.filter(a=>a.actor),novel=items.filter(a=>!a.actor);
    const about=years.length&&novel.length?'选「史事」逐地读，选「演义」逐幕读。选「全部」时，同年同地的演义在年尺上合为一处。':
      novel.length?'逐幕读，演义只取有在场与地点依据的片段。':'';
    panel(name+' · 年表','<div id="personStops"></div><p class="referenceScope">'+about+'年尺按选读次序排列。</p>');
    const reading=source=>a=>'<button class="indexEntry stopRow" data-stop-scope="'+source+'" data-person-stop="'+a.index+'" '+
      (a.scene?'data-stop-scene="'+a.scene.id+'" ':'')+(a===current?'aria-current="true"':'')+'>'+
      '<strong>'+a.year+' · '+a.where+'</strong><span>'+kind(a)+' · '+(a.actor?.siteRole?a.actor.siteRole+' · ':'')+a.title+'</span><i>'+(a===current?'●':'›')+'</i></button>';
    root.AtlasChoices.mount(document.getElementById('personStops'),{
      items,active:current,size:5,key:text,format:cn,row:reading(''),search:items.length>5,initialGroup:scope==='history'?1:scope==='novel'?2:0,
      placeholder:'查年份、地点或事件',groups:years.length&&novel.length?[{label:'全部',items},{label:'史事',items:years,row:reading('history')},{label:'演义',items:novel,row:reading('novel')}]:[]
    });
  }
  const api={create,sequence,ticks,mount,draw,next,list,kind};
  if(typeof module==='object')module.exports=api;else root.PersonTrack=api;
})(globalThis);
