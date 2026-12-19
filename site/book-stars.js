// One label is a literal reading of the installed novel. A second label in
// the same guide is never, by itself, an encounter or a person's location.
(function(root){
  'use strict';
  const roles={current:'发生地',frame:'叙述背景',character:'人物所在',departure:'出发地',destination:'去向',history:'旧事',message:'消息来源'};
  function create(segments,{events,links,places,references,annual,stars,thread}){
    const byName=new Map(),byId=new Map(),byChapter=new Map();
    const years=new Map();
    for(const e of events)for(const ch of links[e.id]?.chapters||[]){
      if(!years.has(ch))years.set(ch,[]);
      years.get(ch).push(e);
    }
    for(const [id,ch,title,summary,geo,hits,opening,toponyms=[]] of segments.entries){
      const names=[],spans=new Map(),points=geo.map(([key,role,label])=>({
        id:key,name:places[key].name,role:segments.roles[role],kind:roles[segments.roles[role]],label
      }));
      const proofs=segments.proofs[id]||{};
      const terms=toponyms.map(([id,n,index,length,start,end,word=places[id].name])=>{
        const p=places[id];
        const name=p.readingWord===word&&p.readingChapters?.includes(ch)?p.name+word:p.name;
        return {id,n,index,length,start,end,ref:ch+'.'+n,name,word,regional:p.type==='region'};
      });
      const part={id,ch,title,summary,points,names,spans,proofs,opening,terms};
      byId.set(id,part);
      if(!byChapter.has(ch))byChapter.set(ch,[]);
      byChapter.get(ch).push(part);
      for(let i=0;i<hits.length;i+=4){
        const name=segments.people[hits[i]];
        names.push(name);
        spans.set(name,{ref:ch+'.'+hits[i+1],n:hits[i+1],index:hits[i+2],length:Math.abs(hits[i+3]),verified:hits[i+3]<0});
        if(!byName.has(name))byName.set(name,[]);
        byName.get(name).push(part);
      }
    }
    function listed(person,part){
      return (years.get(part.ch)||[]).filter(e=>e.figures.includes(person));
    }
    function nearest(name,year,ref,city,event){
      const list=byName.get(name);
      if(!list)return null;
      const actor=annual.find(year,name);
      const source=actor&&thread?.().fromActor(actor);
      const preferred=ref||(!event&&source?.ref);
      const scene=!ref&&!event&&source?.scene?.id,who=stars?.()?.byName.get(name);
      const place=city||actor?.id;
      let best,score=-1;
      for(const part of list){
        const span=part.spans.get(name);
        const matching=(years.get(part.ch)||[]).filter(e=>e.year===year);
        const value=(span.ref===preferred?1000:0)+
          (event&&matching.some(e=>e.id===event)?190:0)+
          (scene&&part.proofs[who]?.[scene]?2000:0)+
          (matching.some(e=>e.figures.includes(name))?80:matching.length?18:0)+
          (place&&part.points.some(p=>p.id===place)?20:0)+
          (part.title.includes(name)?10:part.summary.includes(name)?5:0);
        if(value>score){score=value;best=part}
      }
      return score<18?list[0]:best;
    }
    function choose(name,partId,year,land=false,ref=null,city=null,event=null){
      const corpus=byName.get(name);
      if(!corpus)return null;
      const part=partId?byId.get(partId):nearest(name,year,ref,city,event);
      if(!part?.spans.has(name))return null;
      const groups=(references.contexts?.(name)||[]).map(([label,chapters])=>({
        label,items:corpus.filter(p=>chapters.includes(p.ch))
      })).filter(g=>g.items.length);
      const branch=groups.find(g=>g.items.includes(part));
      const items=branch?.items||corpus;
      let span=part.spans.get(name);
      const candidates=listed(name,part);
      const related=candidates.find(e=>e.year===year&&part.points.some(p=>p.id===e.locationId))||
        candidates.find(e=>e.year===year)||candidates.find(e=>part.points.some(p=>p.id===e.locationId))||
        (new Set(candidates.map(e=>e.year)).size===1?candidates[0]:null);
      const model=stars?.(),who=model?.byName.get(name);
      // A shared paragraph alone cannot select one of several sub-scenes.
      // The compiler verifies that the original quotation is inside this range.
      const proof=who&&part.proofs[who];
      const matches=Object.keys(proof||{}).map(id=>model.byId.get(id));
      const a=annual.find(year,name);
      const preferred=a&&thread?.().fromActor(a)?.scene;
      const scene=matches.find(s=>ref===part.ch+'.'+proof[s.id][0])||
        (matches.includes(preferred)?preferred:null)||matches.find(s=>s.event===related?.id)||
        matches.find(s=>s.year===year)||matches[0]||null;
      if(scene&&(span.verified||scene===preferred)){
        const [n,index,length]=proof[scene.id];
        span={ref:part.ch+'.'+n,n,index,length,verified:true};
      }
      const context=years.get(part.ch)||[];
      const dates=[...new Set(context.map(e=>e.year))].sort((a,b)=>a-b);
      const index=items.indexOf(part);
      return {name,part,items,corpus,groups,branch,index,span,year,land,context,dates,related,scene,matches,who,count:references.count(name),
        yearActor:related&&annual.find(related.year,name)};
    }
    // An excerpt keeps its chapter and reading location. The search term
    // itself does not become a new member of the roster or enter the URL.
    function sample(span,year,land=true){
      const part=byId.get(span?.part);
      if(!part||span.ch!==part.ch)return null;
      if(!part.names.length)land=true;
      const context=years.get(part.ch)||[];
      const dates=[...new Set(context.map(e=>e.year))].sort((a,b)=>a-b);
      return {sample:true,name:'第'+part.ch+'回',part,span,items:[part],corpus:[part],index:0,year,land,context,dates};
    }
    // Keep a pair in the common reading guide, never in an inferred year.
    // A name with documented homonyms keeps its own reading branch.
    function both(name,partner,partId,year){
      if(name===partner||!byName.has(name)||!byName.has(partner))return null;
      const corpus=byName.get(name).filter(p=>p.spans.has(partner));
      if(!corpus.length)return null;
      function score(p){
        const nearby=(years.get(p.ch)||[]).filter(e=>e.year===year);
        return Number(nearby.length>0)+2*Number(nearby.some(e=>[name,partner].every(n=>e.figures.includes(n))))+
          Number(p.spans.get(name).ref===p.spans.get(partner).ref)*.5;
      }
      const part=partId?byId.get(partId):corpus.reduce((a,b)=>score(a)>=score(b)?a:b);
      if(!part||!corpus.includes(part))return null;
      const names=[name,partner];
      const grouped=new Map();
      for(const p of corpus){
        const label=names.map(n=>references.context(n,p.ch)).filter(Boolean).join(' · ');
        if(!label)continue;
        if(!grouped.has(label))grouped.set(label,{label,items:[]});
        grouped.get(label).items.push(p);
      }
      const groups=[...grouped.values()];
      const branch=groups.find(g=>g.items.includes(part));
      const items=branch?.items||corpus;
      const left=choose(name,part.id,year,true),right=choose(partner,part.id,year,true);
      const joint=left.matches.find(s=>right.matches.includes(s))||null;
      const spans=names.map(n=>part.spans.get(n));
      const shared=spans[0].ref===spans[1].ref;
      return {...left,names,partner,corpus,items,branch,groups,index:items.indexOf(part),
        span:spans[0],spans,shared,scene:joint,count:references.lookup(names).length};
    }
    function base(s){
      if(s.sample)return 'world='+s.year+'&sample='+s.span.key+(s.land?'':'&names=1');
      if(s.partner)return 'world='+s.year+'&hero='+encodeURIComponent(s.name)+'&with='+encodeURIComponent(s.partner)+'&part='+s.part.id;
      return 'world='+s.year+'&hero='+encodeURIComponent(s.name)+'&part='+s.part.id+(s.land?'&land=1':'');
    }
    function address(s){
      const state=s.geography;
      return base(s)+(s.land&&state&&state.page!==state.initial?'&marks='+state.page:'');
    }
    return {byId,byName,byChapter,choose,both,sample,address,nearest,listed};
  }
  function excerpt(raw,span,limit=56){
    if(!raw||span.index<0||span.index+span.length>raw.length)return null;
    const {index,length}=span,end=index+length;
    const stop=/[。！？；]/;
    let start=index,ahead=end;
    while(start>0&&!stop.test(raw[start-1])&&index-start<Math.floor(limit*.43))start--;
    while(ahead<raw.length&&ahead-start<limit&&!stop.test(raw[ahead-1]))ahead++;
    while(ahead<raw.length&&/[」』”]/.test(raw[ahead]))ahead++;
    if(start&&/[」』”]/.test(raw[start])&&start<index)start++;
    return {before:(start&&!stop.test(raw[start-1])?'…':'')+raw.slice(start,index),
      word:raw.slice(index,end),after:raw.slice(end,ahead)+(ahead<raw.length&&!/[。！？；」』”]/.test(raw[ahead-1])?'…':'')};
  }
  // Prefer the sentence that contains a selected name or quote. A line
  // can contain two different guides, so start with the exact guide's terms.
  function geography(s,request){
    const spans=s.spans||[s.span],candidates=[];
    for(const term of s.part.terms){
      for(const span of spans){
        if(span.ref!==term.ref)continue;
        const same=term.end>span.index&&term.start<span.index+span.length;
        const distance=Math.min(Math.abs(term.index-span.index),Math.abs(term.index-span.index-span.length));
        candidates.push({...term,same,distance});
      }
    }
    candidates.sort((a,b)=>Number(b.same)-Number(a.same)||a.distance-b.distance||a.n-b.n);
    const unique=new Map();
    for(const p of candidates)if(!unique.has(p.id))unique.set(p.id,p);
    const mentions=[...unique.values()];
    // At most four marks go into a portable reader citation.
    const size=4-spans.length;
    const max=Math.ceil(mentions.length/size);
    const initial=s.partner&&max?1:0;
    const page=/^(?:0|[1-9]\d?)$/.test(request)&&+request<=max?+request:initial;
    const visible=page?mentions.slice((page-1)*size,page*size):[];
    return {page,max,initial,mentions,visible};
  }
  function bounds(s,ref){
    if(!s)return null;
    const showing=s.land&&s.geography?.page;
    if(!showing&&!s.partner)return null;
    return ranges([...(s.spans||[s.span]),...(showing?s.geography.visible:[])],ref);
  }
  function ranges(spans,ref){
    const out=[];
    const hits=spans.filter(p=>p.ref===ref).sort((a,b)=>a.index-b.index);
    for(const p of hits){
      const last=out.at(-1);
      if(last&&last[0]+last[1]>p.index)last[1]=Math.max(last[1],p.index+p.length-last[0]);
      else out.push([p.index,p.length]);
    }
    return out;
  }
  function lines(raw,bounds,limit=64){
    if(!raw||!bounds.length||bounds.some(([i,n])=>i<0||!n||i+n>raw.length))return [];
    const words=[];
    let end=0;
    for(const [j,[i,length]] of bounds.entries()){
      const first=!words.length;
      const before=first?Math.floor(limit*.25):Math.floor(limit*.35);
      const from=!first&&i-end<=limit*.45?end:Math.max(end,i-before);
      if(from>end)words.push(['…']);
      if(from<i)words.push([raw.slice(from,i)]);
      words.push([raw.slice(i,i+length),true]);
      const next=bounds[j+1];
      end=i+length;
      if(!next||next[0]-end>limit*.45){
        const tail=Math.min(end+Math.floor(limit*.3),raw.length);
        words.push([raw.slice(end,tail)]);end=tail;
      }
    }
    if(raw.length>end)words.push(['…']);
    return words;
  }
  const api={create,excerpt,roles,ranges,lines,geography,bounds};
  if(typeof module==='object')module.exports=api;else root.BookStars=api;
})(globalThis);
