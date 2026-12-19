// A town has one calendar, but several sorts of evidence. A guide may show
// news, an old memory or a destination. It never adds a stop to the calendar.
(function(root){
  'use strict';
  const unique=items=>[...new Set(items)];
  const years=list=>unique(list).sort((a,b)=>a-b);
  function create({local,annual,course,history,evidence,book}){
    const cache=new Map();
    let geography;
    function passages(record){
      if(!geography){
        geography=new Map();
        for(const part of book().byId.values())for(const point of part.points){
          if(!geography.has(point.id))geography.set(point.id,[]);
          geography.get(point.id).push({part,point});
        }
      }
      const list=new Map();
      for(const id of record.ids){
        for(const r of geography.get(id)||[])if(!list.has(r.part))list.set(r.part,r);
      }
      return [...list.values()].sort((a,b)=>a.part.ch-b.part.ch);
    }
    function read(id){
      if(cache.has(id))return cache.get(id);
      const region=local.read(id),ids=[id,region.pair?.id].filter(Boolean);
      const dates=new Map();
      const at=year=>{
        if(!dates.has(year))dates.set(year,{year,actors:[],events:[],chapters:[]});
        return dates.get(year);
      };
      for(const [y,entry] of history){
        if(ids.includes(entry.id))at(y).annual=entry;
        for(const a of annual.get(y).subjects)if(ids.includes(a.id))at(y).actors.push(a);
      }
      for(const t of course.steps)if(t.pins.some(p=>ids.includes(p.id)))at(t.year).chapters.push(t);
      for(const e of region.list)at(e.year).events.push(e);
      for(const stage of evidence(id).stages)at(stage.start).proof=stage;
      const keys=years([...dates.keys()]);
      const rows=keys.flatMap(y=>{
        const day=dates.get(y),out=[];
        for(const actor of day.actors)out.push({year:y,actor});
        for(const event of day.events)out.push({year:y,event});
        if(!out.length){
          const {proof,annual,chapters}=day;
          if(annual||chapters.length)out.push({year:y,annual,turn:chapters[0]});
          else if(proof)out.push({year:y,proof});
        }
        return out;
      });
      function between(year){
        const prev=keys.findLast(y=>y<year),next=keys.find(y=>y>year);
        const closest=keys.includes(year)?year:prev===undefined?next:next===undefined?prev:year-prev<=next-year?prev:next;
        return {prev,next,closest,today:dates.get(year)};
      }
      const entry={region,ids,dates,keys,rows,between};
      cache.set(id,entry);
      return entry;
    }
    return {read,passages};
  }
  // Choose readable labels without rounding or collapsing the individual ticks.
  function labels(keys,year,width,gap=49){
    const shown=[],candidates=unique([year,184,280,...keys.slice(0,1),...keys.slice(-1),...keys,208,234,263]);
    for(const y of candidates){
      if(shown.every(a=>Math.abs(y-a)*width/96>=gap))shown.push(y);
    }
    return years(shown);
  }
  const api={create,labels};
  if(typeof module==='object')module.exports=api;else root.CityBook=api;
})(globalThis);
