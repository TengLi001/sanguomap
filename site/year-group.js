// Read one attested entry per person inside a calendar year. An annual
// association and a physical scene have different, visible provenance.
// Do not fill gaps with a nearby year, a character tag or a mere name match.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.YearGroup=api;
})(globalThis,function(){
  'use strict';
  function create(tracks,known){
    const cache=new Map();
    function index(name){
      if(cache.has(name))return cache.get(name);
      const years=new Map();
      for(const stop of tracks.items(name)){
        const {year,id,title,where,who,actor,hash}=stop;
        if(!years.has(year))years.set(year,[]);
        const list=years.get(year);
        if(actor)list.push({name,year,id,where,title,hash,actor,key:actor.key||'annal'});
        else for(const scene of stop.scenes){
          const g=scene.roles.get(who);
          list.push({name,year,id,where,title:scene.title,who,scene,order:scene.order,ref:g.ref,quote:g.quote,
            key:scene.id,hash:hash.replace('&scene='+stop.scene.id+'&','&scene='+scene.id+'&')});
        }
      }
      for(const entries of years.values())entries.sort((a,b)=>(a.order??-1)-(b.order??-1));
      cache.set(name,years);
      return years;
    }
    // Prefer a single paragraph if it contains more than one reader's
    // subject. Break ties by closeness in book order, never by distance on
    // the ground. Keep the exact paragraph for every chosen person.
    function defaults(rows){
      const novel=rows.map(r=>r.items.filter(a=>a.scene));
      const annual=rows.map(r=>r.items.find(a=>a.actor));
      let best,score=0;
      for(const pivot of novel.flat()){
        let share=0,spread=0;
        const items=novel.map((entries,i)=>{
          if(!entries.length)return annual[i];
          const same=entries.filter(a=>a.ref===pivot.ref);
          if(same.length)share++;
          const near=(same.length?same:entries).reduce((a,b)=>Math.abs(b.order-pivot.order)<Math.abs(a.order-pivot.order)?b:a);
          spread+=Math.abs(near.order-pivot.order);
          return near;
        });
        const value=share*10000-spread;
        if(value>score){score=value;best=items}
      }
      // If no passage is shared, use whichever source covers more people.
      // A tie favours the annual map from which the reader entered.
      if(!best||score<=10000&&annual.filter(Boolean).length>=novel.filter(v=>v.length).length)
        return rows.map((r,i)=>annual[i]||novel[i][0]);
      return best;
    }
    function valid(names){
      return Array.isArray(names)&&names.length>=2&&names.length<=4&&new Set(names).size===names.length&&
        names.every(n=>typeof n==='string'&&/^\p{Script=Han}{1,10}$/u.test(n)&&known(n));
    }
    function choose(names,year,pick){
      if(!valid(names)||!Number.isInteger(year)||year<184||year>280)return null;
      const rows=names.map(name=>({name,items:index(name).get(year)||[]}));
      const fallback=defaults(rows);
      const raw=typeof pick==='string'&&pick.length<=110?pick.split('.'):[];
      const manual=raw.length===rows.length&&raw.every((key,i)=>key==='_'||rows[i].items.some(a=>a.key===key));
      const sites=new Map(),proofs=new Map();
      for(const [i,r] of rows.entries()){
        r.index=i;
        r.initial=fallback[i];
        const a=r.point=manual&&r.items.find(a=>a.key===raw[i])||r.initial;
        if(!a)continue;
        if(a.id){
          if(!sites.has(a.id))sites.set(a.id,{id:a.id,where:a.where,actors:[]});
          const at={name:r.name,action:a.title,group:i};
          if(a.actor?.siteRole)at.siteRole=a.actor.siteRole;
          sites.get(a.id).actors.push(at);
        }
        if(a.ref){
          if(!proofs.has(a.ref))proofs.set(a.ref,[]);
          proofs.get(a.ref).push(a);
        }
      }
      const sources=rows.filter(r=>r.point?.id).map(r=>!!r.point.actor);
      if(sources.includes(true)&&sources.includes(false)){
        for(const site of sites.values())for(const marker of site.actors)
          marker.origin=rows[marker.group].point.actor?'史':'演';
      }
      const shared=[...proofs.values()].filter(v=>v.length>=2).sort((a,b)=>b.length-a.length)[0];
      const years=new Map();
      for(const n of names)for(const y of index(n).keys())years.set(y,(years.get(y)||0)+1);
      const all=[...years.keys()].sort((a,b)=>a-b);
      const several=all.filter(y=>years.get(y)>=2);
      const stops=several.length>=2?several:all;
      return {names,year,rows,sites:[...sites.values()],shared,years,stops,
        count:rows.filter(r=>r.point?.id).length,
        before:stops.filter(y=>y<year).at(-1),after:stops.find(y=>y>year)};
    }
    function compose(names,year,origin,preferred=[],place=null){
      const current=choose(names,year);
      if(!current)return null;
      const prior=origin?.year===year?origin.rows.map(r=>r.point).filter(Boolean):preferred;
      const keys=current.rows.map(r=>{
        const p=prior.find(a=>a.name===r.name&&a.year===year&&r.items.some(t=>a.key===t.key));
        // A person's exact entry survives first. When starting at a town,
        // avoid taking everyone to an unrelated passage just because it
        // mentions two of them. A global comparison keeps that behaviour.
        const local=place&&r.point?.id!==place&&r.items.find(a=>a.id===place);
        return p?.key||local?.key||'_';
      });
      return choose(names,year,keys.join('.'));
    }
    // Selection is restricted to subjects that can actually place a mark.
    // The full person directory separately includes textual mentions.
    function roster(year,candidates,priority=[],place){
      const now=[],other=[];
      for(const name of new Set([...priority,...candidates])){
        const byYear=index(name);
        const dates=[...byYear.keys()].filter(y=>byYear.get(y).some(a=>a.id));
        if(!dates.length)continue;
        const nearest=dates.sort((a,b)=>Math.abs(a-year)-Math.abs(b-year)||a-b)[0];
        const dated=byYear.get(nearest).filter(t=>t.id);
        const point=dated.find(a=>a.id===place)||dated[0];
        const first=priority.indexOf(name);
        const rank=first>=0?first:priority.length+(place&&point.id===place?0:1);
        (nearest===year?now:other).push({name,point,rank});
      }
      now.sort((a,b)=>Number(b.point.id===place)-Number(a.point.id===place)||a.rank-b.rank);
      other.sort((a,b)=>Math.abs(a.point.year-year)-Math.abs(b.point.year-year)||a.point.year-b.point.year);
      return {now,all:[...now,...other]};
    }
    return {choose,valid,index,compose,roster};
  }
  function picks(state,row,point){
    const keys=state.rows.map(r=>{
      const a=r===row?point:r.point;
      return a&&a!==r.initial?a.key:'_';
    });
    return keys.every(k=>k==='_')?'':keys.join('.');
  }
  function address(state,layer='relief',row,point){
    const key=picks(state,row,point);
    return 'world='+state.year+'&co='+encodeURIComponent(state.names.join('.'))+
      (key?'&pick='+key:'')+(layer==='relief'?'':'&layer='+layer);
  }
  function quotes(state,ref){
    const entries=state?.rows.map(r=>r.point).filter(a=>a?.ref===ref&&a.quote);
    if(!entries?.length)return;
    return [...new Set(entries.map(a=>a.quote))];
  }
  return {create,address,quotes,picks};
});
