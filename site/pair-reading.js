// Reading two names at once. Only memberships in a single 'meet' group
// count as meetings. The map separately checks each person against the place.
(function(root){
  'use strict';
  const labels={meet:'同场',apart:'同幕分读',letter:'书信',memory:'追述',named:'提及',annual:'同年史事'};
  function kind(left,right){
    if(left===right&&left.kind==='meet')return 'meet';
    const groups=[left,right];
    if(groups.some(g=>g.kind==='echo'||g.kind==='memory'))return 'memory';
    if(groups.some(g=>g.kind==='letter'||g.kind==='reader'))return 'letter';
    return groups.every(g=>g.place)?'apart':'named';
  }
  // Two witnesses often occur in one paragraph. Highlight both, once,
  // including after a cold reopen. A longer passage may contain the other.
  function quotes(point,ref){
    const list=[...new Set(point?.proofs.filter(g=>g.ref===ref).map(g=>g.quote))];
    if(!list.length)return null;
    return list.filter(a=>!list.some(b=>b!==a&&b.includes(a)));
  }
  function create({annual,model,thread,references,places}){
    const name=id=>model.people.get(id).name;
    const pairs=new Map();
    function index(a,b,value){
      const key=[a,b].sort().join('.');
      if(!pairs.has(key))pairs.set(key,[]);
      pairs.get(key).push(value);
    }
    function combine(list,visit){
      for(const [i,a] of list.entries())for(const b of list.slice(i+1))visit(a,b);
    }
    for(const scene of model.scenes)if(!scene.recalled){
      combine([...scene.roles.keys()],(a,b)=>index(name(a),name(b),{scene,year:scene.year,order:scene.order}));
    }
    for(const [year,item] of annual.years){
      const localized=item.actors.filter(a=>a.id);
      combine(localized,(a,b)=>{
        if(references.contexts(a.name).length||references.contexts(b.name).length)return;
        index(a.name,b.name,{actors:[a,b],year,order:-1});
      });
    }
    // A point is the place affected by an annual action, or a location
    // of a character verified from the selected novel. If neither is known,
    // put the event on the map without assigning a character's location.
    function frame(input,names,bond){
      const {year,scene}=input;
      const sites=[];
      function add(city,actor){
        let site=sites.find(s=>s.id===city.id);
        if(!site){site={id:city.id,where:city.name.split('（')[0],actors:[]};sites.push(site)}
        site.actors.push(actor);
      }
      if(input.actors){
        const actors=names.map(n=>input.actors.find(a=>a.name===n));
        for(const a of actors)add(places[a.id],a);
        return {year,actors,actor:true,sites,id:sites[0].id,where:sites.map(s=>s.where).join('、'),kind:'annual',key:'y'+year,
          title:actors.map(a=>a.name+a.action).join('，'),tick:sites.length===1?sites[0].where:'同年',proofs:[]};
      }
      const sides=names.map(n=>{
        const who=model.byName.get(n),g=scene.roles.get(who),at=thread.anchor(scene,g);
        const exact=at.physical&&!at.approx;
        if(exact)add(at.city,{story:who,name:n,action:scene.title});
        return {who,name:n,g,city:exact?at.city:null,context:at.context};
      });
      const [left,right]=sides,type=kind(left.g,right.g);
      const proofs=[...new Set(sides.map(s=>s.g))];
      const fallback=!sites.length;
      if(fallback){
        const event=left.context;
        add(places[event.locationId],{event:event.id,name:'纪事',action:event.title});
      }
      const beat=bond?.beats[bond.chain.indexOf(scene)];
      const where=type==='meet'?left.g.place:sites.map(p=>p.where).join('、');
      return {year,scene,sites,where,sides,fallback,kind:type,key:scene.id,title:scene.title,proofs,id:sites[0].id,
        tick:beat||({apart:'分读',memory:'追述',letter:'书信',named:'提及'})[type]||where.split(' · ')[0]};
    }
    const cache=new Map();
    function collect(names){
      if(!Array.isArray(names)||names.length!==2||names.some(n=>typeof n!=='string'||!/^\p{Script=Han}{1,10}$/u.test(n))||names[0]===names[1])return null;
      const code=names.join('.');
      if(cache.has(code))return cache.get(code);
      const inputs=pairs.get([...names].sort().join('.'));
      if(!inputs)return null;
      const ids=names.map(n=>model.byName.get(n));
      const bond=ids.every(Boolean)&&model.bonds.get([...ids].sort().join('-'));
      const items=[...inputs].sort((a,b)=>a.year-b.year||a.order-b.order).map((r,index)=>({...frame(r,names,bond),index}));
      for(const point of items){
        // Avoid repeating an uninformative place several times in a single year.
        if(point.tick.length>3||items.some(other=>other!==point&&other.year===point.year&&other.tick===point.tick)){
          const shorter=point.title.replace(/^[一二三四五六七八九十]个/,'');
          point.tick=shorter.length<=3?shorter:labels[point.kind].slice(0,2);
        }
        point.hash='world='+point.year+'&pair='+encodeURIComponent(code)+'&when='+point.key;
      }
      const meetings=items.filter(p=>p.kind==='meet');
      const scenes=items.filter(p=>p.scene),years=items.filter(p=>p.actors);
      const pair={names,code,ids,bond,items,meetings,scenes,years,count:references.lookup(names).length};
      cache.set(code,pair);
      return pair;
    }
    function choose(names,year,key){
      const pair=collect(names);
      if(!pair)return null;
      const score=p=>Math.abs(p.year-year)*5+(p.kind==='meet'?0:p.scene?1:2);
      const point=key?pair.items.find(p=>p.key===key):pair.items.reduce((a,b)=>score(a)<=score(b)?a:b);
      return point?{...pair,name:names.join('与'),pair:true,point,index:point.index}:null;
    }
    const read=(code,year,key)=>typeof code==='string'&&code.length<=21?choose(code.split('.'),year,key):null;
    return {collect,choose,read,pairs};
  }
  const api={create,kind,labels,quotes};
  if(typeof module==='object')module.exports=api;else root.PairReading=api;
})(globalThis);
