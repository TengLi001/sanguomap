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
    const shelves=new Map((segments.shelves||[]).map(([id,index,year,period,title])=>[id,{index,year,period,title,units:[]}]));
    let guide,shift;
    const stampFor=(ch,[year,n,index,literal])=>({year,n,index,literal,ref:n?ch+'.'+n:null});
    for(const [id,ch,title,summary,geo,hits,opening,toponyms=[],later=[]] of segments.entries){
      if(shelves.has(id)){
        guide=shelves.get(id);
        shift=null;
      }
      if(segments.shifts?.[id]){
        const [year,key,label,note,mark]=segments.shifts[id];
        shift={year,key,label,note,stamp:mark&&stampFor(ch,mark)};
      }
      const stamps=(segments.anchors?.[id]||[]).map(a=>stampFor(ch,a));
      const names=[],spans=new Map(),points=geo.map(([key,role,label])=>({
        id:key,name:places[key].name,role:segments.roles[role],kind:roles[segments.roles[role]],label
      }));
      const proofs=segments.proofs[id]||{};
      const terms=toponyms.map(([id,n,index,length,start,end,word=places[id].name])=>{
        const p=places[id];
        const name=p.readingWord===word&&p.readingChapters?.includes(ch)?p.name+word:p.name;
        return {id,n,index,length,start,end,ref:ch+'.'+n,name,word,regional:p.type==='region'};
      });
      const extra=new Map();
      for(let i=0;i<later.length;i+=4){
        const name=segments.people[later[i]],n=later[i+1],ref=ch+'.'+n;
        extra.set(name+'/'+ref,{ref,n,index:later[i+2],length:later[i+3],verified:false});
      }
      const speakers=segments.speakers?.[id]||[],speech=new Map();
      const part={id,ch,title,summary,points,names,spans,proofs,opening,terms,extra,speech,guide,stamps,shift};
      part.ordinal=guide?.units.length;
      guide?.units.push({id,ch,title,opening,stamps,proofs});
      byId.set(id,part);
      if(!byChapter.has(ch))byChapter.set(ch,[]);
      byChapter.get(ch).push(part);
      function include(name,span){
        names.push(name);
        spans.set(name,span);
        if(!byName.has(name))byName.set(name,[]);
        byName.get(name).push(part);
      }
      for(let i=0;i<hits.length;i+=4){
        const n=hits[i+1];
        include(segments.people[hits[i]],{ref:ch+'.'+n,n,index:hits[i+2],length:Math.abs(hits[i+3]),verified:hits[i+3]<0});
      }
      // A reading inferred from dialogue never replaces an earlier explicit
      // anchor, nor does it enter the list of witnessed roles in a scene.
      for(let i=0;i<speakers.length;i+=3){
        const name=segments.people[speakers[i]],n=speakers[i+1],ref=ch+'.'+n;
        const span={ref,n,index:speakers[i+2],length:2,verified:false,speaker:true};
        speech.set(name+'/'+ref,span);
        if(!spans.has(name))include(name,span);
      }
    }
    // Some subjects are only addressed by a title or recalled much
    // later. Their own reading can include the citation, but the shared
    // name index, guide cast, pairs and geography must stay untouched.
    const asides=new Map(),byPart=new Map(),personal=new Map(),order=new Map([...byId.values()].map((p,i)=>[p,i]));
    for(const [id,name,scene,n,index,length] of segments.asides||[]){
      if(!asides.has(name))asides.set(name,[]);
      const part=byId.get(id),ref=part.ch+'.'+n;
      const note={part,name,scene,ref,n,index,length};
      asides.get(name).push(note);
      if(!byPart.has(part))byPart.set(part,[]);
      byPart.get(part).push(note);
    }
    function readingList(name){
      const list=byName.get(name);
      if(!list||!asides.has(name))return list;
      if(!personal.has(name)){
        const extra=asides.get(name).filter(a=>!a.part.spans.has(name)).map(a=>a.part);
        personal.set(name,extra.length?[...new Set([...list,...extra])].sort((a,b)=>order.get(a)-order.get(b)):list);
      }
      return personal.get(name);
    }
    // Use only ranges compiled inside this exact guide. The boundary
    // between adjacent scenes can run through the middle of a paragraph.
    function atLine(part,name,ref){
      const first=part.spans.get(name);
      if(!ref||!first)return null;
      if(first.ref===ref)return first;
      const other=part.extra.get(name+'/'+ref);
      if(other)return other;
      const who=stars?.()?.byName.get(name);
      for(const [n,index,length] of Object.values(part.proofs[who]||{}))
        if(part.ch+'.'+n===ref)return {ref,n,index,length,verified:true};
      return part.speech.get(name+'/'+ref)||null;
    }
    // This hint can choose among existing literal passages. It cannot
    // identify a speaker or put anyone on the map.
    function readable(part,name){
      const rows=segments.readingCues?.[part.id];
      if(!rows)return null;
      for(let i=0;i<rows.length;i+=3)if(segments.people[rows[i]]===name){
        const span=atLine(part,name,part.ch+'.'+rows[i+1]);
        if(span&&!span.speaker&&!span.verified)return {span,weight:rows[i+2]};
      }
      return null;
    }
    const nameIndex=new Map(segments.people.map((name,i)=>[name,i]));
    function occurrences(part,name,ref){
      const first=atLine(part,name,ref);
      if(!first||first.verified||first.speaker)return [];
      const extra=segments.repetitions?.[part.id]||[];
      const list=[first],code=nameIndex.get(name);
      for(let i=0;i<extra.length;i+=4){
        if(extra[i]===code&&extra[i+1]===first.n)
          list.push({ref,n:first.n,index:extra[i+2],length:extra[i+3],verified:false});
      }
      return list;
    }
    // A paragraph may span a whole banquet. Offer the successive spellings
    // in this one editorial unit, without claiming a meeting or a journey.
    function mentions(s){
      if(!s||s.sample||s.partner||s.aside||s.witness||s.span.speaker||s.span.verified||
        s.span.clip||Object.values(s.part.proofs[s.who]||{}).some(([n])=>n===s.span.n))return null;
      const entries=occurrences(s.part,s.name,s.span.ref);
      // A paragraph can cross a new year, e.g. 109.29. A reader who
      // specifically chose one year's strip should only step within it.
      const stamps=s.inYear?s.part.stamps.filter(a=>a.n===s.span.n):[];
      if(entries.length<2)return null;
      // A formal introduction can contain an alias already indexed inside it.
      // Keep the original anchor and never step twice across the same word.
      const spans=[];
      for(const t of entries){
        if(stamps.length>1&&(stamps.filter(a=>a.index<=t.index).at(-1)||stamps[0]).year!==s.inYear)continue;
        if(!spans.some(p=>p.index<t.index+t.length&&t.index<p.index+p.length))spans.push(t);
      }
      if(spans.length<2)return null;
      spans.sort((a,b)=>a.index-b.index);
      const index=spans.findIndex(a=>a.index===s.span.index&&a.length===s.span.length);
      return index<0?null:{spans,index};
    }
    function mention(s,offset){
      if(!/^(0|[1-9][0-9]{0,4})$/.test(String(offset)))return s;
      const span=mentions(s)?.spans.find(p=>p.index===Number(offset));
      if(!span)return s;
      return {...s,hit:String(span.index),span,near:null,within:span.ref};
    }
    const gap=(a,b)=>Math.max(0,a.index-(b.index+b.length),b.index-(a.index+a.length));
    function closest(part,name,span){
      const options=occurrences(part,name,span.ref);
      return options.reduce((best,p)=>!best||gap(span,p)<gap(span,best)?p:best,null);
    }
    // A source name and offset can select an existing literal mention. It
    // cannot introduce new text, a new identity or a new historical meeting.
    function beside(s,value){
      if(!s||!s.within||s.sample||s.partner||s.aside||s.witness||s.brief||
        s.span.clip||s.span.speaker||s.span.verified||s.scene?.roles.get(s.who)?.ref===s.span.ref)return s;
      const match=typeof value==='string'&&/^([\p{Script=Han}]{1,10})\.(0|[1-9]\d{0,4})$/u.exec(value);
      if(!match||match[1]===s.name)return s;
      const peer=occurrences(s.part,match[1],s.span.ref).find(a=>a.index===+match[2]);
      if(!peer)return s;
      const target=closest(s.part,s.name,peer);
      if(!target)return s;
      const near=gap(peer,target)<=32;
      if(!near&&target.index===s.span.index)return s;
      const span=near?{...target,beside:peer}:target;
      return {...s,span,near:value};
    }
    function literalPeers(s){
      const primary=[],secondary=[];
      for(const name of s.part.names){
        if(name===s.name)continue;
        const range=atLine(s.part,name,s.span.ref);
        if(range)primary.push({name,same:true,span:range});
        else secondary.push({name,same:false,span:s.part.spans.get(name)});
      }
      return [...primary.sort((a,b)=>a.span.index-b.span.index),...secondary];
    }
    function peers(s){
      const list=literalPeers(s),notes=byPart.get(s.part);
      const model=stars?.();
      for(const {name,scene,ref,n,index,length} of notes||[]){
        if(name===s.name||ref!==s.span.ref)continue;
        const prior=list.findIndex(p=>p.name===name);
        if(prior!==-1&&list[prior].same&&s.scene?.id!==scene)continue;
        const selected=model?.byId.get(scene),aside=selected?.roles.get(model.byName.get(name));
        if(!aside)continue;
        const peer={name,same:true,span:{ref,n,index,length,aside:true},witness:scene,aside,scene:selected};
        if(prior!==-1)list[prior]=peer;
        else list.push(peer);
      }
      if(s.series){
        // A result can start well inside a paragraph. Prefer the subjects
        // named by this guide and the words nearest the selected occurrence.
        const near=p=>Math.abs(p.span.index-s.span.index);
        return list.sort((a,b)=>Number(b.same)-Number(a.same)||
          Number(s.part.title.includes(b.name))-Number(s.part.title.includes(a.name))||
          (a.same?near(a)-near(b):0));
      }
      // The two names above the fold should be close to the reader's
      // passage. The star chart still gives precedence to witnessed roles.
      for(const p of list)if(p.same){
        const word=!p.aside&&closest(s.part,p.name,s.span);
        p.distance=gap(s.span,word||p.span);
      }
      return list.sort((a,b)=>Number(b.same)-Number(a.same)||(a.same?a.distance-b.distance||a.span.index-b.span.index:0));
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
        const value=(ref?atLine(part,name,ref)?3000:0:span.ref===preferred?1000:0)+
          (event&&matching.some(e=>e.id===event)?190:0)+
          (scene&&part.proofs[who]?.[scene]?2000:0)+
          (matching.some(e=>e.figures.includes(name))?80:matching.length?18:0)+
          (place&&part.points.some(p=>p.id===place)?20:0)+
          (part.title.includes(name)?10:part.summary.includes(name)?5:0);
        if(value>score){score=value;best=part}
      }
      return score<18?list[0]:best;
    }
    function choose(name,partId,year,land=false,ref=null,city=null,event=null,witness=null){
      const corpus=readingList(name);
      if(!corpus)return null;
      // Two different quoted scenes can occupy the very same paragraph.
      // Accept a scene hint only if the role, paragraph and guide all agree.
      const model=stars?.(),who=model?.byName.get(name);
      const source=witness&&ref&&model?.byId.get(witness);
      const notes=asides.get(name)||[];
      const direct=source&&source.roles.get(who)?.ref===ref;
      const annotated=direct&&notes.find(a=>a.scene===witness&&a.ref===ref);
      const exact=direct&&(annotated?.part||corpus.find(p=>p.proofs[who]?.[witness]));
      const part=partId?byId.get(partId):exact||nearest(name,year,ref,city,event);
      const supplemental=part&&!part.spans.has(name)&&notes.find(a=>a.part===part);
      const aside=annotated?.part===part?annotated:supplemental;
      if(!part||!part.spans.has(name)&&!aside)return null;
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
      // A shared paragraph alone cannot select one of several sub-scenes.
      // The compiler verifies that the original quotation is inside this range.
      const proof=who&&part.proofs[who];
      const matches=Object.keys(proof||{}).map(id=>model.byId.get(id));
      const a=annual.find(year,name);
      const preferred=a&&thread?.().fromActor(a)?.scene;
      const pinned=aside?model.byId.get(aside.scene):exact===part?source:null;
      const scene=pinned||matches.find(s=>ref===part.ch+'.'+proof[s.id][0])||
        (matches.includes(preferred)?preferred:null)||matches.find(s=>s.event===related?.id)||
        matches.find(s=>s.year===year)||matches[0]||null;
      if(scene&&!aside&&(span.verified||scene===preferred)){
        const [n,index,length]=proof[scene.id];
        span={ref:part.ch+'.'+n,n,index,length,verified:true};
      }
      const range=aside?null:atLine(part,name,ref);
      if(aside){
        const {ref,n,index,length}=aside;
        span={ref,n,index,length,verified:false,aside:true};
      }else if(range){
        span=range;
        // A person's name may first occur earlier in this paragraph. When a
        // verified scene contains the same name, open at its wording.
        const line=proof?.[scene?.id];
        if(line?.length===5&&line[0]===span.n)
          span={ref,n:line[0],index:line[3],length:line[4],clip:[line[1],line[2]],verified:false};
        else if(pinned)
          span={ref,n:line[0],index:line[1],length:line[2],verified:true};
      }
      const context=years.get(part.ch)||[];
      const dates=[...new Set(context.map(e=>e.year))].sort((a,b)=>a-b);
      const within=aside?.ref||range?.ref;
      const reported=scene&&thread?.()?.anchor(scene,scene.roles.get(who)).reported;
      const index=items.indexOf(part);
      return {name,part,items,corpus,groups,branch,index,span,within,aside:aside?scene.roles.get(who):null,witness:pinned?.id,year,land,context,dates,related,scene,reported,matches,who,count:references.count(name,part.ch),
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
    function consecutive(s,series,i=series?.positions.get(s?.span?.key)){
      if(!s?.sample||!series?.rows[i])return null;
      const r=series.rows[i],state=sample(r,s.year,s.land);
      if(!state)return null;
      const items=series.rows.map(a=>byId.get(a.part));
      if(items.some(p=>!p))return null;
      return {...state,series,repeat:true,items,corpus:items,index:i};
    }
    // Keep a pair in the common reading guide, never in an inferred year.
    // A name with documented homonyms keeps its own reading branch.
    // Existing two-name links store the original two readings by omission.
    // New selections can retain the current paragraph or find the earliest
    // paragraph with both spellings. A supplied scene quote ranks second.
    function sharedLine(part,names,wanted){
      const onPage=ref=>{
        const spans=names.map(n=>atLine(part,n,ref));
        return spans.every(Boolean)?spans:null;
      };
      if(wanted){
        const preferred=onPage(wanted);
        if(preferred)return preferred;
      }
      const first=names.map(n=>part.spans.get(n));
      if(first[0].ref===first[1].ref)return first;
      const numbers=new Set(first.map(s=>s.n));
      for(const a of part.extra.values())numbers.add(a.n);
      for(const a of part.speech.values())numbers.add(a.n);
      for(const name of names){
        const who=stars?.()?.byName.get(name);
        for(const [n] of Object.values(part.proofs[who]||{}))numbers.add(n);
      }
      let fallback,dialogue;
      for(const n of [...numbers].sort((a,b)=>a-b)){
        const both=onPage(part.ch+'.'+n);
        if(!both)continue;
        if(both.some(r=>r.speaker)){dialogue??=both;continue}
        if(!both.some(r=>r.verified))return both;
        fallback??=both;
      }
      return fallback||dialogue;
    }
    function both(name,partner,partId,year,wanted){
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
      const first=names.map(n=>part.spans.get(n));
      const common=sharedLine(part,names,wanted);
      // If both explicit passages are available, keep their separate
      // geography. An inferred speech can be read together on request.
      const inferred=!!common?.some(p=>p.speaker);
      const retain=inferred&&!first.some(p=>p.speaker)&&common[0].ref!==wanted;
      const spans=wanted===null||retain?first:common||first;
      const shared=spans[0].ref===spans[1].ref;
      const within=shared&&first.some(r=>r.ref!==spans[0].ref)?spans[0].ref:undefined;
      const scenes=left.matches.filter(s=>right.matches.includes(s));
      const joint=scenes.find(scene=>names.every((n,i)=>scene.roles.get(stars().byName.get(n))?.ref===spans[i].ref))||scenes[0]||null;
      return {...left,names,partner,corpus,items,branch,groups,index:items.indexOf(part),
        span:spans[0],spans,shared,within,inferred,common:common?.[0].ref,scene:joint,count:references.lookup(names,part.ch).length};
    }
    // A shared quotation is stronger than a shared paragraph. It may
    // describe a room or a boat without giving a precise geographic point.
    // Keep such groups in the sky even when they cannot be placed on a map.
    function staging(s){
      const {scene,period,part}=s;
      if(!scene||s.aside||scene.recalled||!period||scene.year!==period.year)return null;
      const model=stars?.(),who=model?.byName.get(s.name),primary=scene.roles.get(who);
      if(!primary||s.within&&s.within!==primary.ref)return null;
      const groups=[];
      for(const g of scene.groups){
        const at=thread?.().anchor(scene,g);
        if(!at?.physical||at.reported||g.place?.includes('追叙'))continue;
        const people=[];
        for(const id of g.ids){
          const q=part.proofs[id]?.[scene.id];
          if(!q||scene.roles.get(id)!==g||g.ref!==part.ch+'.'+q[0]||q[2]!==g.quote.length)continue;
          const name=model.people.get(id).name;
          if(part.spans.has(name))people.push({name,role:id,action:scene.title,witness:scene.id});
        }
        if(people.length)groups.push({at,g,people,ref:g.ref,n:+g.ref.split('.')[1]});
      }
      const main=groups.find(b=>b.g===primary);
      if(!main?.people.some(p=>p.role===who))return null;
      return {scene,groups,main};
    }
    // A verified scene in the same guide can be several paragraphs away.
    // Keep its references separate from the two passages currently on screen.
    function pairStage(s,stage=staging(s)){
      if(!stage||!s.partner||s.names?.length!==2||s.spans?.length!==2)return null;
      const groups=s.names.map(n=>stage.groups.find(g=>g.people.some(p=>p.name===n)));
      if(!groups.every(Boolean))return null;
      const meet=groups[0]===groups[1]&&groups[0].g.kind==='meet';
      return {groups,meet,exact:groups.every((g,i)=>g.ref===s.spans[i].ref)};
    }
    function witnesses(s,stage=staging(s)){
      if(!stage)return null;
      const {scene,main:{at,people,n,ref}}=stage;
      if(at.approx||!at.city||!(s.names||[s.name]).every(n=>people.some(p=>p.name===n)))return null;
      return {city:at.city,ref,n,people,scene};
    }
    function sky(s,stage=staging(s)){
      const main=stage?.main;
      const items=peers(s).map(p=>{
        const group=stage?.groups.find(g=>g.people.some(q=>p.name===q.name));
        const relation=group?group===main?'meet':'parallel':p.same?'line':'part';
        return {...p,group,relation};
      });
      const rank={meet:0,parallel:1,line:2,part:3};
      items.sort((a,b)=>rank[a.relation]-rank[b.relation]);
      return {main,items};
    }
    function base(s){
      if(s.sample)return 'world='+s.year+'&sample='+s.span.key+(s.repeat?'&repeat=1':'')+(s.land?'':'&names=1');
      if(s.partner)return 'world='+s.year+'&hero='+encodeURIComponent(s.name)+'&with='+encodeURIComponent(s.partner)+'&part='+s.part.id+(s.within?'&within='+s.within:'');
      return 'world='+s.year+'&hero='+encodeURIComponent(s.name)+'&part='+s.part.id+(s.within?'&within='+s.within:'')+(s.witness?'&witness='+s.witness:'')+(s.land?'&land=1':'');
    }
    function address(s){
      const state=s.geography;
      return base(s)+(s.hit?'&hit='+s.hit:s.near?'&near='+encodeURIComponent(s.near):'')+(s.brief?'&brief=1':s.inYear?'&inYear=1':'')+(s.land&&state&&state.page!==state.initial?'&marks='+state.page:'');
    }
    function localLeads(year){
      const leads=segments.placesByYear?.[year]||[];
      const choices=[];
      for(let i=0;i<leads.length;i+=2){
        const part=byId.get(segments.entries[leads[i]][0]);
        choices.push({name:segments.people[leads[i+1]],part});
      }
      return choices;
    }
    return {byId,byName,byChapter,localLeads,readingList,choose,both,sample,consecutive,address,nearest,listed,atLine,readable,occurrences,mentions,mention,beside,literalPeers,peers,staging,pairStage,sky,witnesses};
  }
  function excerpt(raw,span,limit=56){
    if(!raw||span.index<0||span.index+span.length>raw.length)return null;
    const {index,length}=span,end=index+length;
    if(span.clip){
      const [from,size]=span.clip;
      if(from>=0&&from<=index&&end<=from+size&&from+size<=raw.length)
        return {before:raw.slice(from,index),word:raw.slice(index,end),after:raw.slice(end,from+size)};
    }
    const stop=/[。！？；]/;
    let start=index,ahead=end;
    const peer=span.beside;
    if(peer&&peer.index>=0&&peer.index+peer.length<=raw.length){
      // Include the intervening sentences in one continuous excerpt.
      start=Math.min(index,peer.index);
      ahead=Math.max(end,peer.index+peer.length);
      const first=start;
      limit=Math.max(limit,ahead-start+18);
      while(start>0&&!stop.test(raw[start-1])&&first-start<10)start--;
      while(ahead<raw.length&&ahead-start<limit-2&&!stop.test(raw[ahead-1]))ahead++;
      // Let the reply after the second name finish when it fits.
      const reply=raw.slice(ahead,ahead+Math.max(0,limit+9-(ahead-start))).match(/^[^。！？；]{1,18}[。！？；][」』”]?/);
      if(reply&&/[：曰]/.test(reply[0]))ahead+=reply[0].length;
    }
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
    const initial=s.partner&&max&&!s.preferSetting?1:0;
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
