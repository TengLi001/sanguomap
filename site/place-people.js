// Choose one entry for each name at the selected place and date. A guide
// gives a place to read about. Only a checked scene can assert presence.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PlacePeople=api;
})(globalThis,function(){
  'use strict';
  function create({annual,model,events,thread,book,calendar}){
    const shelves=new Map(),cache=new Map();
    for(const part of book.byId.values()){
      const leads=part.names.filter(name=>part.title.includes(name));
      if(!leads.length)continue;
      for(const {id,role} of part.points){
        if(!['frame','current','character'].includes(role))continue;
        if(!shelves.has(id))shelves.set(id,[]);
        shelves.get(id).push({part,leads});
      }
    }
    function read(year,place){
      const key=year+'/'+place;
      if(cache.has(key))return cache.get(key);
      const records=new Map();
      function add(name,rank,item){
        if((records.get(name)?.rank??-1)<rank)records.set(name,{name,rank,...item});
      }
      for(const a of annual.get(year).actors){
        if(a.id===place)add(a.name,100,{actor:a});
      }
      for(const scene of model.years.get(year)||[]){
        for(const [who,g] of scene.roles){
          const at=thread.anchor(scene,g);
          if(!at.physical||at.approx||at.reported||at.city?.id!==place||g.place?.includes('追叙'))continue;
          add(model.people.get(who).name,70,{scene,who});
        }
      }
      for(const {part,leads} of shelves.get(place)||[]){
        for(const name of leads){
          if(records.get(name)?.rank>=70)continue;
          const s=book.choose(name,part.id,year);
          if(!s||s.aside||calendar.afterword(s,year))continue;
          const point=calendar.yearsFor(book,s).get(year)?.find(r=>r.part===part);
          if(!point)continue;
          const rank=40+Number(part.title.startsWith(name))*5+Number(leads.length===1)*2;
          add(name,rank,{part,point});
        }
      }
      for(const event of events){
        if(event.year!==year||event.locationId!==place)continue;
        for(const name of event.figures)add(name,10,{event});
      }
      const list=new Map([...records].sort((a,b)=>b[1].rank-a[1].rank));
      cache.set(key,list);
      return list;
    }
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
    return {read,closest};
  }
  return {create};
});
