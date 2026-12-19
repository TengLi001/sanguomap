// One searchable entry per cited scene. Build on the first query, never on the cover.
(function(root){
  const compact=s=>s.replace(/[\s，,。！？!?、「」·：:]/gu,'');
  const hints={
    homemail:['荆州旧影','关羽为什么丢荆州','荆州易主','一封家书','家里都平安关羽身边的人怎么反倒少了','家书到了军心为何散了'],
    lettersback:['营中读信','将士得信'],oath:['桃园三结义','桃园结义']
  };
  function create(model,book,aliases,convert){
    const rows=model.scenes.map(s=>{
      const main=book.byId.get(s.id),g=main?.g||s.groups[0];
      const names=[...s.roles.keys()].map(id=>model.people.get(id));
      const terms=names.flatMap(p=>[p.name,p.style,...(aliases[p.name]||[])]);
      const title=main?.title||s.title;
      const titles=[title,s.title,...(hints[s.id]||[])].map(compact);
      const city=main?.city.name||g.place.split(' · ')[0];
      const year=s.recalled?'追叙':String(s.year);
      const detail=[title===s.title?'':s.title,year,city,g.ids.map(id=>model.people.get(id).name).join('、'),'第 '+g.ref.split('.')[0]+' 回'].filter(Boolean).join(' · ');
      const route='world='+s.year+(main&&!main.approx?'&at='+main.city.id:'')+'&stars='+s.id+(main?'&journey='+s.id+'&flow=0':'');
      const searchable=[...terms,year,city,main?.tie,book.chapters.get(s.id)?.title,...s.groups.map(g=>g.place)].filter(Boolean);
      const quotes=s.groups.map(g=>compact(g.quote));
      return {item:{id:s.id,title,detail,route,main:!!main,ref:g.ref},titles,searchable,quotes};
    });
    const byId=new Map(rows.map(r=>[r.item.id,r.item]));
    const byRef=new Map();
    for(const {item} of rows)if(item.main){
      if(!byRef.has(item.ref))byRef.set(item.ref,[]);
      byRef.get(item.ref).push(item);
    }
    function find(value,limit=5){
      const q=compact(convert(value.trim()));
      if(q.length<2)return [];
      const ready=convert('雲')==='云';
      const matches=[];
      for(const r of rows){
        const exact=r.titles.includes(q);
        const score=exact?0:r.titles.some(t=>t.includes(q))?1:
          r.searchable.includes(q)?2:r.searchable.some(t=>t.includes(q))?3:4;
        if(score===4){
          if(q.length<3)continue;
          if(ready&&!r.simple)r.simple=r.quotes.map(t=>convert(t));
          if(!(r.simple||r.quotes).some(t=>t.includes(q)))continue;
        }
        matches.push({...r.item,score});
      }
      return matches.sort((a,b)=>a.score-b.score||Number(b.main)-Number(a.main)).slice(0,limit);
    }
    function present(names,year){
      const ids=names.map(n=>model.byName.get(n));
      if(!ids.length||ids.some(id=>!id))return [];
      const hits=[];
      for(const s of model.scenes){
        if(s.recalled||(year&&s.year!==year))continue;
        for(const g of s.groups){
          if(!['meet','solo','death'].includes(g.kind)||!ids.every(id=>g.ids.includes(id)))continue;
          hits.push({id:s.id,order:s.order,title:byId.get(s.id).title,year:s.year,ref:g.ref,place:g.place,quote:g.quote});
        }
      }
      return hits;
    }
    return {find,byId,byRef,present};
  }
  let index;
  function get(convert){
    if(!index){
      const {events,locations}=root.SANGUO_DATA;
      const model=StarBook.create(StarLibrary,events);
      index=create(model,StarJourney.create(model,events,locations),AtlasSearch.aliases,convert);
    }
    return index;
  }
  if(typeof module==='object')module.exports={create};
  else root.StarIndex={get};
})(globalThis);
