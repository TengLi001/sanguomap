// A person's selected years on the existing map. Annual notes and novel
// scenes retain independent evidence. Space between stops measures entries,
// not elapsed time or a journey on a known road.
(function(root){
  'use strict';
  const kind=item=>item.kind?PairReading.labels[item.kind]:item.actor?'史事':'演义';
  const place=item=>item.actor?.placeLabel||item.where;
  const text=item=>kind(item)+' · '+item.year+' 年 · '+place(item)+' · '+item.title;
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
      dates.sort((a,b)=>a.year-b.year||a.order-b.order);
      for(const [index,item] of dates.entries()){
        item.index=index;
        item.hash=item.actor?item.actor.hash:'world='+item.year+'&scene='+item.scene.id+'&role='+who+'&trace=1';
      }
      cache.set(name,dates);
      return dates;
    }
    function locate(actor,moment){
      if(!actor&&(!moment||moment.page||moment.certainty!=='scene'))return null;
      const name=(actor||moment).name,list=items(name);
      if(list.length<2)return null;
      const index=list.findIndex(p=>actor?p.actor===actor:p.scenes?.includes(moment.scene));
      if(index<0)return null;
      const sameYear=actor?list.filter(item=>item.actor&&item.year===actor.year&&item.id):[];
      return {name,items:list,index,point:list[index],selected:moment?.scene,sameYear};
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
    const max=Math.max(1,items.length-1);
    track.innerHTML='<div class="playback"><button data-act="prev" aria-label="上一处">‹</button><button id="play" data-act="play" aria-label="自动播放">▶</button><button data-act="next" aria-label="下一处">›</button></div>'+
      '<div class="rail"><div class="line"></div><div class="ticks">'+items.map((a,i)=>
        '<i class="'+(a.actor?'historical':'literary')+'" style="left:'+(100*i/max)+'%"></i>').join('')+'</div>'+
      '<input id="time" type="range" aria-label="'+name+'年表" min="0" max="'+max+'" step="1"><div class="ticks names"></div></div>'+
      '<button class="compareBtn personList" data-act="personList" aria-haspopup="dialog">'+(state.pair?'两人合读':name+'年表')+' <span></span> ⌄</button>';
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
    names.innerHTML=ticks(items.length,index,names.clientWidth,spaced).map(i=>{
      const a=items[i];
      return '<button data-person-stop="'+i+'" title="'+text(a)+'" aria-label="'+text(a)+'" '+
        (i===index?'aria-current="step" ':'')+'style="left:'+100*i/max+'%"><small class="'+(a.actor?'chronicle':'')+'">'+(a.actor?'史':'演')+'</small>'+a.year+' <span>'+(a.tick||a.where)+'</span></button>';
    }).join('');
    if(keyboard)names.querySelector('[aria-current]')?.focus({preventScroll:true});
  }
  function next(state){
    const {index,items}=state,after=items[index+1],tip=after||items[index-1];
    return '<button class="actorNext" data-person-stop="'+tip.index+'">'+
      (after?'下一处':'上一处')+'　'+kind(tip)+' · '+tip.year+'　'+place(tip)+'　'+tip.title+(after?' →':' ↖')+'</button>';
  }
  function list(state,panel,cn){
    const {name,items:stops,point}=state;
    // The rail groups by year and city. Its index still opens each reading,
    // including a second encounter in the same place.
    const items=stops.flatMap(a=>a.actor?[a]:a.scenes.map(scene=>({...a,scene,title:scene.title})));
    const current=items.find(a=>a.index===point.index&&(!state.selected||a.scene===state.selected));
    const years=items.filter(a=>a.actor),novel=items.filter(a=>!a.actor);
    const about=years.length&&novel.length?'每年先列史事，再按回次列演义。':'';
    panel(name+' · 年表','<div id="personStops"></div><p class="referenceScope">'+about+
      '按选读次序排列，间隔长短不代表相隔年数。'+(novel.length?'演义只取有在场与地点依据的片段。下方年尺将同年同地合为一处。':'')+'</p>');
    const row=a=>'<button class="indexEntry stopRow" data-person-stop="'+a.index+'" '+
      (a.scene?'data-stop-scene="'+a.scene.id+'" ':'')+(a===current?'aria-current="true"':'')+'>'+
      '<strong>'+a.year+' · '+a.where+'</strong><span>'+kind(a)+' · '+(a.actor?.siteRole?a.actor.siteRole+' · ':'')+a.title+'</span><i>'+(a===current?'●':'›')+'</i></button>';
    root.AtlasChoices.mount(document.getElementById('personStops'),{
      items,active:current,size:5,key:text,format:cn,row,search:items.length>5,
      placeholder:'查年份、地点或事件',groups:years.length&&novel.length?[{label:'全部',items},{label:'史事',items:years},{label:'演义',items:novel}]:[]
    });
  }
  const api={create,sequence,ticks,mount,draw,next,list,kind};
  if(typeof module==='object')module.exports=api;else root.PersonTrack=api;
})(globalThis);
