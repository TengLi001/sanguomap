// Exact, bounded combinations. Do not infer attendance from event tags.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.Inquiry=api;
})(globalThis,function(){
  function parse(value,index,convert){
    const input=convert(value.normalize('NFKC').trim());
    if(input.length>80)return null;
    const dates=input.match(/\d+/g)||[];
    const year=Number(dates[0])||null;
    if(dates.length&&(dates.length>1||dates[0].length!==3||year<184||year>280))return null;
    const raw=input.replace(/(?:公元)?\d{3}\s*年?/,' ').trim()
      .replace(/(?:分别|各)?(?:在哪里|在哪儿|在哪|有过哪些交集|有哪些交集|的关系|的交集|关系|交集)?[?？。]*$/,'');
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
  function render(query,index,sky,row,eventRow){
    const {who,year}=query;
    const {people,common,meetings}=answer(query,index,sky);
    const together=who.join(' · ');
    const intro='<div class="queryHead"><small>演义选读　／　'+(year?year+' 年':'两人合读')+'</small><strong>'+together+'</strong></div>';
    const echoes=parallel(people).slice(0,2).map(group=>{
      const [c,n]=group[0].ref.split('.');
      return '<section class="parallelText"><h3>同段对读 · 人在何处？</h3>'+
        group.map(x=>'<button data-starhit="'+x.id+'"><b>'+x.names.join('、')+' · '+x.place+' ↗</b><span>'+x.quote+'</span></button>').join('')+
        row('data-ref="'+group[0].ref+'"','连起来读','第 '+c+' 回 · 第 '+n+' 段')+'</section>';
    }).join('');
    const sceneRow=({id,place,year,ref,title})=>row('data-starhit="'+id+'"',year+' · 第 '+ref.split('.')[0]+' 回',place+' · '+title);
    const shared=who.length>1&&(!year||meetings.length||common.length)?'<h3>原文同场 · '+meetings.length+' 幕</h3>'+
      (meetings.length?meetings.map(sceneRow).join(''):'<p class="localNote">本次选幕没有收录他们同场的段落。</p>')+
      '<h3>共同关联 · '+common.length+' 条纪事</h3><p class="localNote">同列一条纪事，可能只是提及或传信。条数不代表见面次数。</p>'+
      (who.length===2&&common.length?'<button class="matchName" data-who="'+who[0]+'" data-with-person="'+who[1]+'" data-item="'+common[0].id+'">从 '+common[0].year+' 年起合读两人　→</button>':'')+
      (common.length?'<details class="yearRoute"><summary>按年看共同纪事</summary>'+common.map(eventRow).join('')+'</details>':''):'';
    const sections=people.map(({name,events,scenes,nearest})=>{
      const byPlace=new Map();
      for(const g of scenes){
        if(!byPlace.has(g.place))byPlace.set(g.place,[]);
        byPlace.get(g.place).push(g);
      }
      const marks=[...byPlace].map(([place,group])=>group.length===1?
        '<button data-starhit="'+group[0].id+'">'+place+' ↗</button>':
        '<details><summary>'+place+' · '+group.length+' 幕</summary>'+group.map(sceneRow).join('')+'</details>').join('');
      const entry=events[0]||nearest;
      return '<section class="queryPerson"><h3>'+name+'</h3>'+
        (year?(marks?'<div class="queryMarks">'+marks+'</div>':'<p class="localNote">本年选幕暂无可定位的在场原句。</p>'):'')+
        (year&&events.length?'<details class="yearRoute"><summary>相关纪事 · '+events.length+' 条</summary>'+events.map(eventRow).join('')+'</details>':'')+
        row('data-who="'+name+'" data-item="'+entry.id+'"','人物纪事',nearest?'本年未收录，转读 '+entry.year+' 年':name+' · 从 '+entry.year+' 年读起')+'</section>';
    }).join('');
    return intro+echoes+(year?'<p class="localNote">地名据星图选录的在场原句，依书中场景排列。各人未必同时，地点也不构成完整行程。</p>'+sections+
      row('data-world="'+year+'"','看山河',year+' 年天下大势')+shared:shared+sections);
  }
  return {parse,locate,answer,parallel,render};
});
