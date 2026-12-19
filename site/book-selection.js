// A short way through a long concordance. The source is the same as
// the full list, in the same order. We never infer travel between quotes.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.BookSelection=api;
})(globalThis,function(){
  'use strict';
  const limit=5;
  function create({book,model,references,thread,annual}){
    const cache=new Map();
    function candidates(name,items){
      const who=model.byName.get(name);
      const end=model.deaths.get(who)?.roles.get(who)?.ref;
      const [ch,n]=end?end.split('.').map(Number):[];
      const terms=[...(references.terms.get(name)||[name])].filter(t=>t.length>=2);
      const mentions=line=>terms.some(t=>line.includes(t));
      const annualScenes=new Map(),relations=new Set();
      for(const actor of annual.people.get(name)||[]){
        const reading=thread.fromActor(actor);
        if(reading?.kind==='scene')annualScenes.set(reading.scene,reading);
      }
      for(const {a,b,chain} of model.bonds.values()){
        if(a===who||b===who)for(const s of chain)relations.add(s);
      }
      for(const {panes} of model.pairs){
        for(const pane of panes)if(pane.id===who)relations.add(pane.scene);
      }
      const priority=scene=>(annualScenes.has(scene)?5:0)+(annualScenes.get(scene)?.voice?4:0)+(relations.has(scene)?2:0);
      const list=[];
      for(const [i,part] of items.entries()){
        const span=part.spans.get(name);
        if(!span||ch&&part.ch>ch)continue;
        const quotes=Object.keys(part.proofs[who]||{}).map(id=>{
          const scene=model.byId.get(id);
          return thread.anchor(scene,scene.roles.get(who));
        });
        const witnessed=quotes.filter(a=>a.physical);
        witnessed.sort((a,b)=>priority(b.scene)-priority(a.scene)||Number(a.approx)-Number(b.approx));
        const end=witnessed.find(a=>a.g.kind==='death');
        // One paragraph can contain a conversation followed by a death.
        // Keep the year map's encounter when both anchors are on that line.
        const shared=end&&witnessed.find(a=>a.g.ref===end.g.ref&&a.scene.year===end.scene.year&&annualScenes.has(a.scene));
        const at=shared||end||witnessed[0];
        // The first literal occurrence can follow an identified quotation
        // in the same guide (notably Sun Ce, 29.22 and Shen Pei, 32.29).
        if(!at&&(quotes.some(a=>a.reported)||part.ch===ch&&span.n>n))continue;
        const title=mentions(part.title),summary=mentions(part.summary);
        const more=[...part.extra.keys()].filter(k=>k.startsWith(name+'/')).length;
        const cue=at?'选幕':span.speaker?'导读辨人':title?'篇题':summary?'导读':more?'多段提名':'提名';
        const hint=!at&&book.readable(part,name);
        const ref=at?.g.ref||hint?.span.ref||span.ref;
        const city=at&&!at.approx?at.city:null;
        const strength=(at?6+priority(at.scene):0)+(city?1:0)+(title?3:0)+(summary?2:0)+Math.min(2,more)+(span.speaker?1:0)+(hint?.weight||0);
        list.push({part,at,ref,city,cue,strength,i,annual:annualScenes.get(at?.scene)});
      }
      return list;
    }
    function pick(list){
      const witnessed=list.filter(a=>a.at);
      const primary=list.filter(a=>a.strength);
      const pool=witnessed.length>=limit?witnessed:primary;
      if(pool.length<2)return [];
      if(pool.length<=limit)return pool;
      // Anchor both ends. Spread the other readings across the book
      // instead of letting a long chapter or one city fill the shelf.
      const first=pool[0],last=pool.at(-1);
      // When the closing item has only incidental evidence, a nearby
      // active passage makes a better exit. Preserve a witnessed ending.
      const edge=(steps)=>{
        const part=steps[0];
        if(part.at)return part;
        return steps.slice(0,Math.min(4,Math.ceil(steps.length/5))).reduce((best,a)=>
          a.strength>best.strength+1?a:best,part);
      };
      const chosen=new Set([edge(pool),edge(pool.slice().reverse())]);
      const chapters=Math.max(1,last.part.ch-first.part.ch);
      const distance=(a,b)=>Math.abs(a.i-b.i)/(last.i-first.i)+Math.abs(a.part.ch-b.part.ch)/chapters;
      while(chosen.size<limit){
        let best,score=-Infinity;
        for(const a of pool){
          if(chosen.has(a))continue;
          const others=Array.from(chosen);
          const gap=Math.min(...others.map(b=>distance(a,b)));
          const newChapter=!others.some(b=>b.part.ch===a.part.ch);
          const newPlace=a.city&&!others.some(b=>b.city===a.city);
          const rank=gap*17+a.strength+(newChapter?2:0)+(newPlace?2:0);
          if(rank>score){score=rank;best=a}
        }
        chosen.add(best);
      }
      return Array.from(chosen).sort((a,b)=>a.i-b.i);
    }
    function stops(s){
      if(!s||s.partner||s.sample)return [];
      // Supplementary letters and recollections have a place in the
      // complete reading only. They carry no weight in a short selection.
      const items=s.branch?.items||book.byName.get(s.name);
      if(items.length<=limit)return [];
      const key=s.name+'/'+(s.branch?.label||'');
      if(!cache.has(key))cache.set(key,pick(candidates(s.name,items)));
      return cache.get(key);
    }
    function read(s,partId,restore=false){
      const brief=stops(s);
      const index=brief.findIndex(p=>p.part.id===partId);
      if(index<0)return null;
      const {part,at,ref}=brief[index];
      // An existing share may identify the other quotation on that line.
      const direct=restore&&s.part===part&&s.witness&&s.span.ref===ref&&s.scene?.year===at?.scene.year&&
        thread.anchor(s.scene,s.scene.roles.get(s.who)).physical;
      const selected=direct?s:book.choose(s.name,part.id,s.year,s.land,ref,null,null,at?.scene.id);
      if(!selected||selected.span.ref!==ref)return null;
      return {...selected,items:brief.map(p=>p.part),brief,index};
    }
    return {stops,read};
  }
  return {create};
});
