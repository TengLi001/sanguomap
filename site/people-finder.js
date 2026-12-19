// Exact person searches start at one place or one passage. The rest of
// the index stays searchable but does not compete with the first reading.
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object')module.exports=api;
  else root.PeopleFinder=api;
})(globalThis,function(root){
  'use strict';
  function start(years,year,place){
    const available=[...years.keys()];
    if(!available.length)return null;
    const distance=y=>Math.abs(y-year);
    const y=available.sort((a,b)=>distance(a)-distance(b)||a-b)[0];
    const rows=years.get(y);
    return rows.find(a=>place&&a.id===place)||rows[0];
  }
  function excerpt(raw,span){
    const {index:i,length:n}=span;
    if(!raw||!Number.isInteger(i)||!n||i<0||i+n>raw.length)return;
    const prefix=raw.slice(Math.max(0,i-15),i);
    const before=prefix.split(/[。！？]/).at(-1).replace(/^[」』”]+/u,'');
    const left=i-before.length;
    const right=raw.slice(i+n,i+n+39);
    const end=right.search(/[。！？]/);
    const last=i+n+(end>=0?end+1:right.length);
    return [(left>0&&left===i-15?'…':'')+before,raw.slice(i,i+n),
      raw.slice(i+n,last)+(last<raw.length&&end<0?'…':'')];
  }
  function create({index,references,book,calendar,groups,load,cn,text,places,row,eventRow}){
    const info=(attrs,head,title,description)=>'<button class="groupPrompt findPerson" '+attrs+'><small>'+text(head)+'</small><strong>'+text(title)+'</strong>'+
      '<span>'+text(description)+'</span><i aria-hidden="true">→</i></button>';
    function origin(point,wanted){
      const where=point.where?' · '+point.where:'';
      const from=(point.year===wanted?'':'最近 · ')+point.year+' 年　'+
        (point.actor?'史事相关地':'演义第 '+point.ref.split('.')[0]+' 回');
      return info('data-find-person="'+point.name+'" data-at-year="'+point.year+'" data-reading-key="'+point.key+'"',
        from,point.name+where,point.actor?point.actor.note:cn(point.quote));
    }
    function nearby(name,point){
      return row('data-find-person="'+name+'" data-at-year="'+point.year+'" data-reading-key="'+point.key+'"',
        point.actor?'近年史事':'近年选幕',point.year+' 年 · '+(point.where||point.title));
    }
    function sameYear(name,item){
      const {part,span,year,basis}=item;
      return info('data-hero="'+name+'" data-hero-part="'+part.id+'" data-hero-year="'+year+'" data-year-reading',
        year+' 年读图 · '+(item.echo?'身后提及':basis.label)+' · 演义',name+' · 第 '+part.ch+' 回第 '+span.n+' 段',cn(part.title));
    }
    function original(s,y){
      const head='英雄如星 · 第 '+s.part.ch+' 回 · 第 '+s.span.n+' 段';
      return info('data-hero="'+s.name+'" data-hero-part="'+s.part.id+'" data-hero-year="'+y+'"',head,s.name,cn(s.part.title));
    }
    async function witness(el,s){
      try{
        const part=await load('reading/'+String(s.part.ch).padStart(3,'0'));
        if(!el.isConnected)return;
        const pieces=excerpt(part.paragraphs[s.span.n-1]?.text,s.span);
        if(!pieces)return;
        el.innerHTML=pieces.map((t,i)=>i===1?'<b>'+text(cn(t))+'</b>':text(cn(t))).join('');
      }catch{/* Keep the checked-in chapter title if the edition is offline. */}
    }
    function contexts(name,s,year){
      return '<div class="queryHead findNames"><small>同名分读 · 按原著上下文</small><strong>'+name+'</strong></div>'+
        s.groups.map(g=>row('data-hero="'+name+'" data-hero-part="'+g.items[0].id+'" data-hero-year="'+year+'"',
          '第 '+g.items[0].ch+' 回起',g.label+' · '+g.items.length+' 篇')).join('');
    }
    function more(host,list,hits,dates,features,year,literal){
      const items=[
        {label:'编年',items:dates.map(([y,,title])=>({y,key:y+' '+title,draw:()=>row('data-world="'+y+'"',y+' 年',title)}))},
        {label:'纪事',items:list.map(e=>({y:e.year,key:e.year+' '+e.title+' '+places[e.locationId].name+' '+e.figures.join(' '),draw:()=>eventRow(e)}))},
        {label:'星幕',items:hits.map(h=>({key:h.title+' '+h.detail,draw:()=>row('data-starhit="'+h.id+'"',h.main?'长卷':'单幕',h.title+' · '+h.detail)}))}
      ].filter(g=>g.items.length);
      if(!items.length&&!features){
        if(literal)host.insertAdjacentHTML('beforeend',literal);
        return;
      }
      const tip=items.map(g=>g.label);
      if(features)tip.push('专题');
      if(literal)tip.push('原字');
      const fold=document.createElement('details');
      fold.className='moreResults profileMore';
      fold.innerHTML='<summary>更多 · '+tip.join('　')+'</summary>'+(literal||'')+'<div class="findList"></div>'+features;
      host.append(fold);
      if(!items.length)return;
      const active=items[0].items.find(t=>t.y===year);
      const entries=items.flatMap(g=>g.items);
      root.AtlasChoices.mount(fold.querySelector('.findList'),{
        items:entries,groups:items,active,row:t=>t.draw(),key:t=>t.key,size:4,format:cn,
        search:entries.length>4,placeholder:'在这些记录中查年份、地名'
      });
    }
    function show(host,{name,year,explicit,place,hits,featured,dates,list,literal}){
      const reading=book().choose(name,null,year,false,null,place);
      const position=start(groups().index(name),year,place);
      const tagged=index.names.has(name)&&index.select(name,'',null,year);
      if(!reading&&!position&&!tagged)return false;
      const branch=reading?.groups?.length>1;
      const same=position?.year!==year&&reading&&!branch&&calendar().suggestion(book(),reading,year,place);
      const mapped=!same&&position&&(!explicit||position.year===year||!tagged?.all.some(a=>a.year===year));
      const standalone=!branch&&!mapped&&reading;
      const missing=explicit&&!same&&position?.year!==year?'<p class="localNote">'+year+' 年图暂未标出'+name+'。'+
        (standalone?'下方按原著回次查阅。':'')+'</p>':'';
      const head=same?sameYear(name,same):branch?contexts(name,reading,year):mapped?origin(position,year):
        standalone?original(reading,year):info('data-who="'+name+'" data-item="'+tagged.e.id+'"',tagged.e.year+' 年 · 演义纪事',name,tagged.e.title);
      const local=mapped&&position.actor?.regional&&calendar().regional(book(),position.actor);
      const profile=local?row('data-year-reading data-hero="'+name+'" data-hero-part="'+local.part.id+'" data-hero-year="'+position.year+'"',
        '英雄如星','第 '+local.part.ch+' 回 · '+local.at.name+' · '+cn(local.part.title)):
        same&&position?nearby(name,position):mapped&&reading&&!branch?row('data-hero="'+name+'" data-hero-part="'+reading.part.id+'" data-hero-year="'+year+'"',
        '英雄如星',(references.count(name)?'沿原著读':'限定选段')+' · '+reading.corpus.length+' 篇'):'';
      const pair=reading&&references.count(name)&&!branch?row('data-partners="'+name+'"','两人合读','与谁同场，又和谁同篇'):'';
      const entries=tagged&&(mapped||reading)&&!branch?row('data-who="'+name+'" data-item="'+tagged.e.id+'"',
        '关联纪事',tagged.all.length+' 件 · 从 '+tagged.e.year+' 年读起'):'';
      const ref=reading?references.entry([name],row):'';
      host.innerHTML=missing+head+profile+pair+entries+ref;
      if(standalone)witness(host.querySelector('.findPerson span'),same||reading);
      const extras=(name==='刘备'?row('data-life="0"','行迹','刘备一生'):name==='关羽'?row('data-mode="stories"','画卷','关羽三篇'):'')+featured;
      more(host,list,hits,dates,extras,year,literal);
      return true;
    }
    return {show};
  }
  return {start,excerpt,create};
});
