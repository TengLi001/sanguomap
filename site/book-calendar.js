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
  const labels={passage:'本段选幕',guide:'同篇选幕',dated:'本段纪年',unit:'同篇纪年',caption:'导读标年',chapter:'同回纪事'};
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
    function resolve(s,choice){
      const paras=(s.spans||[s.span]).map(a=>a.n),all=timeline(s.part);
      const near=all.filter(w=>paras.some(n=>w.paragraphs.has(n)));
      const entries=near.length?near:all;
      const selected=entries.find(w=>w.scene===s.scene);
      const stamps=s.part.stamps||[];
      const lines=stamps.filter(a=>paras.includes(a.n));
      const exact=lines.filter(a=>a.n===s.span.n&&a.index<=s.span.index).at(-1)||lines[0];
      const years=[...new Set([...s.dates,...all.map(w=>w.scene.year),...stamps.map(a=>a.year)])].sort((a,b)=>a-b);
      const nearest=options=>[...options].sort((a,b)=>Math.abs(a-s.year)-Math.abs(b-s.year)||a-b)[0];
      // The person may occur on either side of a mid-paragraph change of year.
      // A scene proof only takes precedence on the page where it is attested.
      const preferred=(near.length?(selected?.scene.year??nearest(near.map(w=>w.scene.year))):null)??
        exact?.year??selected?.scene.year??nearest(all.map(w=>w.scene.year))??
        nearest(stamps.map(a=>a.year))??nearest(s.dates);
      const year=years.includes(choice)?choice:preferred;
      const options=years.map(y=>{
        const witnessed=near.filter(w=>w.scene.year===y);
        const source=witnessed.length?witnessed:all.filter(w=>w.scene.year===y);
        const stamp=stamps.find(a=>a.year===y);
        const kind=witnessed.length?'passage':stamp&&paras.includes(stamp.n)?'dated':
          source.length?'guide':stamp?stamp.ref?'unit':'caption':'chapter';
        const scenes=source.map(w=>w.scene);
        return {year:y,kind,label:labels[kind],scenes,stamp};
      });
      return {year,preferred,origin:s.year,custom:year!==preferred,options,
        current:options.find(o=>o.year===year)};
    }
    return {resolve,timeline};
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
