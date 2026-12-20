// A reading can come from one year and use a different year for the map.
// Only a checked scene in the very same paragraph is a paragraph witness.
// A chapter's list of events supplies context, not a date for every line.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.BookCalendar=api;
})(globalThis,function(){
  'use strict';
  const valid=y=>Number.isInteger(y)&&y>=184&&y<=280;
  const labels={passage:'本段选幕',guide:'同篇选幕',dated:'本段纪年',unit:'同篇纪年',caption:'导读标年',prior:'沿用前图',later:'后文参照',chapter:'同回纪事'};
  function create(model){
    const cache=new Map();
    function timeline(part){
      if(cache.has(part))return cache.get(part);
      const byId=new Map();
      for(const cases of Object.values(part.proofs||{}))for(const [id,[n]] of Object.entries(cases)){
        const scene=model.byId.get(id);
        if(!scene||scene.recalled||!valid(scene.year))continue;
        if(!byId.has(id))byId.set(id,{scene,paragraphs:new Set()});
        byId.get(id).paragraphs.add(n);
      }
      const list=Array.from(byId.values()).sort((a,b)=>a.scene.order-b.scene.order);
      cache.set(part,list);
      return list;
    }
    // Navigation context is deliberately separate from a scene's date. In a
    // long chapter the nearest dated text can be several years away.
    const contexts=new Map();
    function neighbors(part){
      const index=part.ordinal,guide=part.guide;
      if(!guide?.units||index==null)return;
      if(!contexts.has(guide)){
        const points=[];
        for(const [at,unit] of guide.units.entries()){
          const marks=unit.stamps.map(stamp=>({at,unit,year:stamp.year,stamp,n:stamp.n,index:stamp.index}));
          for(const {scene} of timeline(unit)){
            const role=Object.keys(unit.proofs).find(id=>unit.proofs[id][scene.id]);
            const [n,index]=unit.proofs[role][scene.id];
            marks.push({at,unit,year:scene.year,n,index,scene,role});
          }
          marks.sort((a,b)=>a.n-b.n||a.index-b.index);
          points.push(...marks);
        }
        const ordered=points.every((p,i)=>!i||p.year>=points[i-1].year);
        const range=/^\d{3}—\d{3}/.test(guide.period)&&!guide.period.includes('回叙');
        const active=ordered&&points.length&&(points.at(-1).year!==points[0].year||range&&points[0].year!==guide.year);
        contexts.set(guide,active?points:null);
      }
      const points=contexts.get(guide);
      if(!points)return;
      let prior;
      for(const point of points){
        if(point.at<index)prior=point;
        if(point.at>index)return {prior,later:point};
      }
      return {prior};
    }
    function resolve(s,choice){
      const paras=(s.spans||[s.span]).map(a=>a.n),all=timeline(s.part);
      const near=all.filter(w=>paras.some(n=>w.paragraphs.has(n)));
      const entries=near.length?near:all;
      const selected=entries.find(w=>w.scene===s.scene);
      const stamps=s.part.stamps||[];
      const lines=stamps.filter(a=>paras.includes(a.n));
      const exact=lines.filter(a=>a.n===s.span.n&&a.index<=s.span.index).at(-1)||lines[0];
      const shift=s.part.shift;
      const around=!shift&&!stamps.length&&!all.length?neighbors(s.part):null;
      const prior=around?.prior,later=around?.later;
      const years=[...new Set([...s.dates,...all.map(w=>w.scene.year),...stamps.map(a=>a.year),
        ...[prior,later,shift].filter(Boolean).map(a=>a.year)])].sort((a,b)=>a-b);
      const nearest=options=>[...options].sort((a,b)=>Math.abs(a-s.year)-Math.abs(b-s.year)||a-b)[0];
      const chapter=nearest(s.dates);
      // Prefer an actual chapter record between the nearest dated passages.
      // For example, a 223 diplomatic scene must not displace the 224 record
      // for Xu Sheng and Cao Pi later in the same chapter.
      const local=nearest(s.dates.filter(y=>(!prior||y>=prior.year)&&(!later||y<=later.year)));
      const contextual=local??prior?.year??later?.year??chapter;
      // The person may occur on either side of a mid-paragraph change of year.
      // A scene proof only takes precedence on the page where it is attested.
      const preferred=(near.length?(selected?.scene.year??nearest(near.map(w=>w.scene.year))):null)??
        exact?.year??selected?.scene.year??nearest(all.map(w=>w.scene.year))??
        shift?.year??nearest(stamps.map(a=>a.year))??contextual;
      const year=years.includes(choice)?choice:preferred;
      const options=years.map(y=>{
        const witnessed=near.filter(w=>w.scene.year===y);
        const source=witnessed.length?witnessed:all.filter(w=>w.scene.year===y);
        const stamp=stamps.find(a=>a.year===y);
        const section=shift?.year===y?shift:null;
        const kind=witnessed.length?'passage':stamp&&paras.includes(stamp.n)?'dated':
          source.length?'guide':stamp?stamp.ref?'unit':'caption':
          section?'section':prior?.year===y&&y!==chapter?'prior':later?.year===y&&y!==chapter?'later':'chapter';
        const scenes=source.map(w=>w.scene);
        const label=section?.label||labels[kind];
        const citation=stamp||section?.stamp;
        return {year:y,kind,label,scenes,stamp:citation,section,source:kind==='prior'?prior:kind==='later'?later:null};
      });
      return {year,preferred,origin:s.year,custom:year!==preferred,options,around,
        current:options.find(o=>o.year===year)};
    }
    function follow(s,book,print){
      const source=s.period.current.source;
      if(!source)return null;
      const {unit,stamp,scene,role,n,index}=source;
      if(scene){
        return book.choose(model.people.get(role).name,unit.id,s.period.year,true,unit.ch+'.'+n,null,null,scene.id);
      }
      const key=stamp.ref?[unit.ch,n,index,stamp.literal.length].join('.'):unit.opening;
      return book.sample(print.parse(key),s.period.year);
    }
    // Index a reading under one map year only when both extremes of the
    // year slider agree. This classifies text, never where a person stood.
    const readings=new WeakMap();
    function yearsFor(book,s){
      if(!s||s.sample||s.partner)return new Map();
      const items=s.branch?.items||s.corpus;
      if(readings.has(items))return readings.get(items);
      const years=new Map();
      for(const part of items){
        const entry=book.choose(s.name,part.id,184);
        if(!entry||entry.aside)continue;
        const first=resolve(entry);
        if(!first.current||['prior','later'].includes(first.current.kind))continue;
        const year=first.year;
        if(resolve(book.choose(s.name,part.id,280)).year!==year)continue;
        // A scene chosen by the requested year can change which mention
        // is read. Require that opening the exact destination agrees too.
        const actual=book.choose(s.name,part.id,year);
        const period=resolve(actual);
        if(period.year!==year||!period.current||['prior','later'].includes(period.current.kind))continue;
        const tagged=actual.context.some(e=>e.year===year&&e.figures.includes(s.name));
        const span=actual.span;
        const terms=part.terms.filter(t=>t.ref===span.ref);
        const ranking=(part.title.includes(s.name)?10:part.summary.includes(s.name)?3:0)+
          (tagged?8:0)+(period.current.kind==='dated'?5:0)+(terms.length?2:0);
        if(!years.has(year))years.set(year,[]);
        const witness=actual.scene?.roles.get(actual.who)?.ref===span.ref?actual.scene.id:null;
        years.get(year).push({part,span,terms,year,ranking,tagged,witness,basis:period.current});
      }
      readings.set(items,years);
      return years;
    }
    // Later mentions of a dead person are useful precisely because they
    // are not another stop on that person's journey. Require both clocks
    // (the edition's paragraph order and the selected year) to agree.
    function afterword(s,year){
      if(!s||s.sample||s.partner||s.groups?.length>1)return null;
      const who=model.byName.get(s.name),scene=model.deaths.get(who);
      if(!scene||!(scene.year<year))return null;
      const g=scene.roles.get(who);
      if(g.kind!=='death')return null;
      const [ch,n]=g.ref.split('.').map(Number);
      if(s.part.ch<ch||s.part.ch===ch&&s.span.n<=n)return null;
      return {scene,who,ref:g.ref};
    }
    function suggestion(book,s,year,place){
      if(s?.groups?.length>1)return null;
      const readings=yearsFor(book,s).get(year)||[];
      let best=null,score=-1;
      for(const r of readings){
        if(r.basis.kind==='chapter'&&!r.tagged)continue;
        const match=place&&r.terms.some(t=>t.id===place)?60:
          place&&r.part.points.some(p=>p.id===place)?30:0;
        const value=r.ranking+match;
        if(value>score){score=value;best=r}
      }
      return best?{...best,echo:afterword({name:s.name,part:best.part,span:best.span},year)}:null;
    }
    // Keep a regional subject near the same setting when possible. If the
    // novel puts the scene elsewhere, its setting must be named in the link.
    function regional(book,a){
      if(!a?.id)return null;
      const s=book.choose(a.name,null,a.year);
      if(!s||s.groups.length>1)return null;
      const rows=yearsFor(book,s).get(a.year)||[];
      let selected=null,best=-1;
      for(const r of rows){
        // A dated reading can discuss a place before anyone gets there.
        // Only offer it by explicit editorial link, never as a scene marker.
        const paired=a.reading===r.part.id&&r.part.points.find(p=>p.id===a.id);
        if(paired)return {...r,at:paired};
        const points=r.part.points.filter(p=>['frame','current','character'].includes(p.role));
        const at=points.find(p=>p.id===a.id)||points[0];
        if(!at||!a.regional&&at.id!==a.id)continue;
        if(afterword({name:a.name,part:r.part,span:r.span},a.year))continue;
        if(!a.regional&&r.basis.kind==='chapter'&&!r.tagged&&
           !r.part.title.includes(a.name)&&!r.terms.some(t=>t.id===a.id))continue;
        const companions=r.part.names.filter(n=>n!==a.name&&a.note.includes(n));
        // For the general map favour the subject of a passage over
        // someone merely mentioned in a story about their companions.
        const principal=!a.regional&&r.part.names[0]===a.name;
        const score=(at.id===a.id?100:0)+(r.part.title.includes(a.name)?15:0)+(principal?10:0)+
          Math.min(8,companions.length)*3+Number(companions.some(n=>r.part.title.includes(n)))*12;
        if(score>best){
          best=score;
          selected={...r,at};
        }
      }
      return selected;
    }
    // The town's star selection can occur later in a guide than the
    // person's first name. Keep the exact paragraph and the chosen role.
    function fromActor(book,a,lead){
      if(!a)return null;
      const local=regional(book,a);
      const at=lead?.ref&&book.choose(a.name,null,a.year,false,lead.ref,a.id,null,lead.scene?.id);
      const exact=at&&at.span.ref===lead.ref&&(!lead.scene||at.scene===lead.scene)&&
        resolve(at).year===a.year&&!at.aside;
      // A directly placed local passage takes precedence over a remote scene.
      const direct=exact&&(!lead.city||lead.city.id===a.id||local?.at.id!==a.id);
      const s=direct?at:book.choose(a.name,local?.part.id,a.year,false,local?.span.ref,a.id,null,local?.witness);
      if(!s)return null;
      const cue=direct?{title:lead.title,place:!lead.approx&&lead.city?.name,ref:lead.ref}:
        local?{title:local.basis.label,place:local.at.name,ref:s.span.ref}:null;
      return {...s,originActor:a,originCue:cue};
    }
    // The year strip is a view of the same original parts in book order.
    // It can be left by choosing any part from the complete list.
    function strip(book,s,year){
      if(!s||s.sample||s.partner||!valid(year))return [];
      const full=s.branch?.items||s.corpus;
      if(full.length<=5)return [];
      const list=yearsFor(book,s).get(year)||[];
      return list.length>1&&list.length<full.length?list:[];
    }
    function withinYear(book,s,year,partId){
      if(!s||!partId&&s.brief)return null;
      const list=strip(book,s,year);
      const index=list.findIndex(p=>p.part.id===(partId||s.part.id));
      if(index<0)return null;
      // Explicit moves open exactly the passage advertised in the list.
      // On reload or a change of viewpoint keep an existing valid quotation.
      const slot=list[index];
      const selected=partId?book.choose(s.name,partId,s.year,s.land,slot.span.ref,null,null,slot.witness):s;
      if(!selected||resolve(selected).year!==year)return null;
      return {...selected,items:list.map(r=>r.part),inYear:year,index};
    }
    return {resolve,timeline,neighbors,follow,yearsFor,suggestion,regional,fromActor,afterword,strip,withinYear};
  }
  // A world link with no via is an existing bookmark. The reader can still
  // go back to that map after the chapter has been aligned to its sources.
  function from(p,year){
    const v=p.get('via');
    return /^\d{3}$/.test(v)&&valid(+v)?{origin:+v,choice:year}:{origin:year};
  }
  function sync(p,period){
    p.set('world',period.year);
    if(period.origin!==period.year||period.custom)p.set('via',period.origin);
    else p.delete('via');
    return p;
  }
  function address(hash,period){
    return sync(new URLSearchParams(hash),period).toString();
  }
  return {create,from,sync,address};
});
