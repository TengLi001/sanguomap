// Choose one entry for each name at the selected place and date. A guide
// gives a place to read about. Only a checked scene can assert presence.
(function(root,factory){
  const api=factory(typeof module==='object'?require('./localities'):root.Localities);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PlacePeople=api;
})(globalThis,function(localities){
  'use strict';
  const {canonical}=localities;
  function create({annual,model,events,thread,book}){
    const cache=new Map(),empty=new Map();
    function places(year){
      if(cache.has(year))return cache.get(year);
      const sites=new Map();
      function add(id,name,rank,item){
        if(!id)return;
        id=canonical(id);
        if(!sites.has(id))sites.set(id,new Map());
        const records=sites.get(id);
        if((records.get(name)?.rank??-1)<rank){
          // Resolve ties in the order of the selected source, even where
          // a weaker entry had mentioned the same person several rows ago.
          records.delete(name);
          records.set(name,{name,rank,...item});
        }
      }
      for(const a of annual.get(year).subjects)add(a.id,a.name,100,{actor:a});
      for(const event of events){
        if(event.year!==year)continue;
        for(const name of event.figures)add(event.locationId,name,10,{event});
      }
      for(const scene of model.years.get(year)||[]){
        for(const [who,g] of scene.roles){
          const at=thread.anchor(scene,g);
          if(!at.physical||at.approx||at.reported||g.place?.includes('追叙'))continue;
          add(at.city?.id,model.people.get(who).name,70,{scene,who});
        }
      }
      for(const {part,name} of book.localLeads(year)){
        const only=part.names.filter(n=>part.title.includes(n)).length===1;
        const rank=40+Number(part.title.startsWith(name))*5+Number(only)*2;
        for(const p of part.points){
          if(['frame','current','character'].includes(p.role))add(p.id,name,rank,{part});
        }
      }
      for(const [id,records] of sites){
        sites.set(id,new Map([...records].sort((a,b)=>b[1].rank-a[1].rank)));
      }
      cache.set(year,sites);
      return sites;
    }
    const read=(year,place)=>places(year).get(canonical(place))||empty;
    // Keep the annual list open if this particular year has no local
    // reading. Only the second tab may offer a different, explicit year.
    function closest(year,place){
      for(let delta=1;year-delta>=184||year+delta<=280;delta++){
        for(const at of [year-delta,year+delta]){
          if(at<184||at>280)continue;
          const records=read(at,place);
          if(records.size)return {year:at,records};
        }
      }
      return null;
    }
    // Keep a row's names and caption on the same piece of evidence. The
    // total counts the whole place, including people on other pages.
    function card(year,id){
      const records=read(year,id);
      if(!records.size)return null;
      const all=[...records.values()];
      const featured=events.filter(e=>e.year===year&&canonical(e.locationId)===canonical(id)&&e.figures.length);
      const value=e=>e.figures.reduce((n,name)=>n+(records.get(name)?.actor?8:0)+(e.title.includes(name)?2:0),0);
      const event=featured.sort((a,b)=>value(b)-value(a))[0];
      const scene=all.find(r=>r.scene)?.scene;
      const part=all.find(r=>r.part)?.part;
      if(event){
        const rank=n=>(event.title.includes(n)?200:0)+(records.get(n)?.actor?100:0);
        const names=[...new Set(event.figures)].sort((a,b)=>rank(b)-rank(a));
        return {event,names:names.slice(0,3),title:'演义 · '+event.title};
      }
      if(scene){
        const names=all.filter(r=>r.scene===scene).map(r=>r.name);
        return {scene,names:names.slice(0,3),title:'选幕 · '+scene.title};
      }
      if(part){
        const names=part.names.filter(n=>records.has(n)&&part.title.includes(n));
        return {part,names:names.slice(0,3),title:'导读 · '+part.title};
      }
      if(all.some(r=>r.actor.regional)){
        return {actor:all[0].actor,names:all.slice(0,3).map(r=>r.name),title:'史事 · '+all[0].actor.action};
      }
      return null;
    }
    return {places,read,closest,card};
  }
  return {create};
});
