// Exact, bounded combinations. Do not infer attendance from event tags.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.Inquiry=api;
})(globalThis,function(){
  function parse(value,index,convert,defaultYear=null){
    const input=convert(value.normalize('NFKC').trim());
    if(input.length>80)return null;
    const dates=input.match(/\d+/g)||[];
    let year=Number(dates[0])||null;
    if(dates.length&&(dates.length>1||dates[0].length!==3||year<184||year>280))return null;
    const raw=input.replace(/(?:公元)?\d{3}\s*年?/,' ').trim()
      .replace(/(?:(?:分别|各自|各)?(?:身在何处|在何处|在哪里|在哪儿|在哪)|(?:一共)?(?:有过|有)哪些(?:重要)?交集|(?:的|是何|是什么)?(?:关系|交集))?[?？。]*$/,'');
    const chunks=raw.split(/[\s、,，和与及·/＋+&]+/).filter(Boolean);
    if(!chunks.length||chunks.length>4)return null;
    // Longest matching name first, with a fallback for overlapping courtesy names.
    function names(s,left){
      if(!s)return [];
      if(!left)return null;
      for(let i=Math.min(s.length,8);i>=2;i--){
        const n=index.normalize(s.slice(0,i));
        if(!n)continue;
        const rest=names(s.slice(i),left-1);
        if(rest)return [n,...rest];
      }
      return null;
    }
    const who=[];
    for(const chunk of chunks){
      const part=names(chunk,4-who.length);
      if(!part)return null;
      who.push(...part);
    }
    if(!year&&who.length>2&&Number.isInteger(defaultYear)&&defaultYear>=184&&defaultYear<=280)year=defaultYear;
    if(new Set(who).size!==who.length||(!year&&who.length!==2))return null;
    return {who,year};
  }
  // Match an exact gazetteer entry, with one year or the two sides of a comparison.
  function locate(value,locations,convert){
    const q=convert(value.normalize('NFKC').trim());
    if(q.length>80)return null;
    const dates=q.match(/\d+/g)||[];
    if(dates.length>2||dates.some(y=>y.length!==3||+y<184||+y>280))return null;
    const term=q.replace(/(?:从\s*)?(?:公元)?\s*\d{3}\s*年?\s*(?:(?:到|至|与|和)\s*(?=(?:公元)?\d{3}))?/g,' ')
      .replace(/[\s、，,。?？—–\-~～/]+/g,'').replace(/(?:的?归属|属谁|归谁|属于谁|是谁的|在谁手中)$/,'');
    if(!term)return null;
    const exact=locations.find(p=>p.name.normalize('NFKC')===term);
    const aliases=locations.filter(p=>p.alias?.includes(term)||p.name.split(/[（）]/).includes(term));
    const place=exact||(aliases.length===1&&aliases[0]);
    if(!place)return null;
    return {id:place.id,dates:[...new Set(dates.map(Number))]};
  }
  function answer(query,index,sky){
    const {who,year}=query;
    const people=who.map(name=>{
      const all=index.names.get(name);
      const events=year?all.filter(e=>e.year===year):all;
      const scenes=year?sky.present([name],year):[];
      return {name,events,scenes,nearest:events.length?null:index.select(name,null,null,year).e};
    });
    const common=who.length<2?[]:people[0].events.filter(e=>who.every(n=>e.figures.includes(n)));
    const meetings=who.length<2?[]:sky.present(who,year);
    return {people,common,meetings};
  }
  // A shared paragraph is a textual connection, never a claim of simultaneity.
  function parallel(people){
    const refs=new Map();
    for(const person of people)for(const scene of person.scenes){
      if(!refs.has(scene.ref))refs.set(scene.ref,[]);
      const group=refs.get(scene.ref);
      const existing=group.find(x=>x.id===scene.id&&x.place===scene.place);
      if(existing)existing.names.push(person.name);
      else group.push({...scene,names:[person.name]});
    }
    return [...refs.values()].filter(group=>new Set(group.flatMap(x=>x.names)).size>1&&
      new Set(group.map(x=>x.place)).size>1).map(group=>group.sort((a,b)=>a.order-b.order));
  }
  // A query without a shared reading still deserves a clear result. The
  // original tagged events can be opened, without listing all their titles.
  function separate(who,common,row){
    const message=common?.length?'这些纪事里都提到了两人，可能在不同地点。':'现有选读中没有找到两人同场或同篇的依据。';
    const list=common?.length?row('data-who="'+who[0]+'" data-with-person="'+who[1]+'" data-item="'+common[0].id+'"',
      '共同纪事',common.length+' 件 · 从 '+common[0].year+' 年读起'):'';
    return '<p class="localNote">'+message+'</p>'+list+
      who.map(n=>row('data-find="'+n+'"','单独查',n)).join('');
  }
  // The examples are real queries. Prefer the selected year and people,
  // never fill an empty map year by borrowing an unmarked person's name.
  function examples({year,priority=[],place,annual,model,groups,ends,duet,locations,normalize,cn}){
    const subjects=annual.get(year).actors;
    const fromScenes=(model.years.get(year)||[]).flatMap(s=>[...s.roles.keys()].map(k=>model.people.get(k).name));
    const selected=priority.filter(Boolean);
    const featured=year===208?['刘备','曹操','孙权']:[];
    const names=[...new Set([...selected,...featured,...subjects.map(a=>a.name),...fromScenes])];
    const limit=Math.min(4,Math.max(2,selected.length,featured.length));
    const marked=[];
    for(const n of names){
      if(marked.length===limit)break;
      if(!groups.index(n).get(year)?.some(p=>p.id))continue;
      if(!model.byName.has(n)&&!ends.entry(n))continue;
      const test=parse(year+' '+n,{normalize},cn);
      if(test?.who.length===1&&test.who[0]===n)marked.push(n);
    }
    const joined=marked.length>1;
    const when=joined?year+' 年'+marked.join('、')+'分别在哪里？':
      marked.length?year+' 年'+marked[0]+'在哪里？':year+' 年';
    // A character's chapter and the map year may be far apart. Say so in
    // the row's label. Prefer a witnessed scene over a name-only record.
    const subject=selected.find(n=>ends.entry(n))||
      names.find(n=>ends.entry(n)?.scene)||names.find(n=>ends.entry(n))||
      model.scenes.filter(s=>!s.recalled).sort((a,b)=>Math.abs(a.year-year)-Math.abs(b.year-year))
        .map(s=>model.people.get(s.roles.keys().next().value)?.name).find(n=>ends.entry(n)?.scene)||'关羽';
    const which=[place,...subjects.map(a=>a.id)].filter(Boolean);
    const candidates=[...duet.readings];
    for(const id of new Set(which)){
      const {stages,current}=duet.evidence(id,year);
      if(!current)continue;
      const other=stages.filter(p=>p.group!==current.group).sort((a,b)=>Math.abs(a.start-year)-Math.abs(b.start-year))[0];
      if(other)candidates.push({id,a:Math.min(other.start,year),b:Math.max(other.start,year)});
    }
    const rank=p=>(which.includes(p.id)?which.indexOf(p.id)*4:22)+Math.min(Math.abs(p.a-year),Math.abs(p.b-year));
    const {id,a,b}=candidates.sort((a,b)=>rank(a)-rank(b))[0];
    const city=locations.find(p=>p.id===id).name;
    return [[joined?'同图':marked.length?'当年':'编年',when],['全书',subject+'最后一次出现在哪里？'],
      ['对照',city+'从 '+a+' 年到 '+b+' 年归谁？']];
  }
  return {parse,locate,answer,parallel,separate,examples};
});
