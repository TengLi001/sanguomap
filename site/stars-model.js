// Separate the evidence graph from the atlas's much broader event tags.
(function(root){
  const kinds={meet:'同场',solo:'在场',letter:'来信',reader:'收信',named:'提名',memory:'被追念',echo:'编者回望',death:'辞世'};
  function create(data,events){
    const byEvent=new Map(events.map(e=>[e.id,e]));
    const people=new Map(),byName=new Map(),byId=new Map(),byPerson=new Map(),deaths=new Map();
    const check=(ok,where)=>{if(!ok)throw Error('Star record: '+where)};
    const valid=s=>typeof s==='string'&&/^[a-z][a-z0-9-]*$/.test(s);
    for(const p of data.people){
      check(valid(p.id)&&!people.has(p.id)&&p.name&&!byName.has(p.name)&&/^#[a-f0-9]{6}$/i.test(p.color),p.id);
      people.set(p.id,p);byName.set(p.name,p.id);byPerson.set(p.id,[]);
    }
    let year=0;
    const scenes=data.scenes.map((s,order)=>{
      const event=byEvent.get(s.event),roles=new Map();
      const date=s.year??event?.year;
      check(valid(s.id)&&!byId.has(s.id)&&event&&Number.isInteger(date)&&date>=year&&s.groups.length,s.id);
      year=date;
      const scene={...s,order,year,roles};
      for(const g of s.groups){
        check(Object.hasOwn(kinds,g.kind)&&g.quote&&/^[1-9]\d*\.[1-9]\d*$/.test(g.ref)&&g.ids.length,s.id);
        const physical=['meet','solo','death'].includes(g.kind);
        check(physical===Boolean(g.place)&&(!physical||g.kind==='meet'&&g.ids.length>=2||g.kind!=='meet'&&g.ids.length===1),s.id);
        for(const id of g.ids){
          check(people.has(id)&&!roles.has(id),s.id+'/'+id);
          if(physical)check(!deaths.has(id),s.id+' after death '+id);
          if(['echo','memory'].includes(g.kind))check(deaths.has(id),s.id+' before death '+id);
          if(g.kind==='death')deaths.set(id,scene);
          roles.set(id,g);byPerson.get(id).push(scene);
        }
      }
      byId.set(s.id,scene);
      return scene;
    });
    check(scenes.length&&[...byPerson.values()].every(a=>a.length),'empty');
    const debuts=new Map();
    for(const s of scenes)for(const [id,g] of s.roles){
      if(!debuts.has(id)&&['meet','solo'].includes(g.kind))debuts.set(id,s);
    }
    const volumes=new Map();
    for(const {id,title,ids} of data.volumes||[]){
      const items=ids.map(key=>byId.get(key));
      check(valid(id)&&!volumes.has(id)&&title&&items.length&&items.every((s,i)=>s&&(!i||s.order>items[i-1].order)),id);
      volumes.set(id,{id,title,items});
    }
    function list(id){return byPerson.get(id)||scenes}
    function nearest(id,event,year,order){
      const a=list(id);
      const distance=s=>order==null?Math.abs(s.year-year):Math.abs(s.order-order);
      return a.find(s=>s.event===event)||a.reduce((best,s)=>distance(s)<distance(best)?s:best);
    }
    // Keep a readable neighbourhood, with every participant reachable from the index.
    function visible(s,focus,limit=5){
      const ids=[...s.roles.keys()];
      if(ids.length<=limit)return ids;
      const start=Math.max(0,Math.min(ids.length-limit,ids.indexOf(focus)-Math.floor(limit/2)));
      return ids.slice(start,start+limit);
    }
    function edges(s,ids){
      const shown=new Set(ids),lines=[];
      for(const group of s.groups){
        if(group.kind!=='meet')continue;
        const a=group.ids.filter(id=>shown.has(id));
        for(let i=1;i<a.length;i++)lines.push({a:a[i-1],b:a[i],group});
        if(a.length>2)lines.push({a:a.at(-1),b:a[0],group});
      }
      return lines;
    }
    // A year may hold several successive scenes. Never merge their participants.
    function index(items){
      const years=new Map();
      for(const scene of items){
        if(!years.has(scene.year))years.set(scene.year,[]);
        years.get(scene.year).push(scene);
      }
      return {items,years};
    }
    const full=index(scenes),camps=new Map();
    for(const [id,title,members] of data.camps||[]){
      const ids=new Set(members.split(' '));
      check(valid(id)&&title&&!camps.has(id)&&[...ids].every(k=>people.has(k)),id);
      camps.set(id,{id,title,ids,...index(scenes.filter(s=>[...s.roles.keys()].some(k=>ids.has(k))))});
    }
    const trails=new Map();
    for(const [id,title,note,keys] of data.trails||[]){
      const sequence=keys.split(' ').map(k=>byId.get(k));
      check(valid(id)&&!trails.has(id)&&!camps.has(id)&&sequence.length>1&&
        sequence.every((s,i)=>s&&(!i||s.order>sequence[i-1].order)),id);
      trails.set(id,{id,title,note,trail:true,...index(sequence)});
    }
    const first=scenes[0].year,last=scenes.at(-1).year;
    function overview(year,key,camp){
      year=Math.min(last,Math.max(first,Math.round(+year)||first));
      const scope=camps.get(camp)||trails.get(camp)||full,sequence=scope.items;
      const items=scope.years.get(year)||[],scene=items.find(s=>s.id===key)||items[0];
      const next=scene?sequence[sequence.indexOf(scene)+1]:sequence.find(s=>s.year>year);
      const prev=scene?sequence[sequence.indexOf(scene)-1]:sequence.findLast(s=>s.year<year);
      // The chronology is global, even when earlier scenes were filtered out.
      const states=new Map(),order=scene?.order??scenes.findLast(s=>s.year<=year)?.order??-1;
      for(const id of people.keys()){
        const group=scene?.roles.get(id);
        const status=group?.kind==='death'?'death':group?(['meet','solo'].includes(group.kind)?'present':'indirect'):
          deaths.get(id)?.order<=order?'fallen':list(id)[0].order>order?'future':'off';
        states.set(id,status);
      }
      return {year,order,items,scene,prev,next,states,scope};
    }
    // Reserve seats for the current scene and pin. Fill remaining space with
    // nearby readings, using the same order for the same year in either direction.
    // Cohorts use dated appearances in the selection, never inferred lifespans.
    const appearances=new Map([...people.keys()].map(id=>[id,list(id).filter(s=>!s.recalled&&s.roles.get(id).place)]));
    function constellation(view,pin,limit,cohort=false){
      const ids=new Set(view.scene?.roles.keys());
      if(people.has(pin))ids.add(pin);
      const distance=id=>Math.min(...(cohort?appearances.get(id):list(id)).map(s=>Math.abs(s.year-view.year)));
      const extras=[...people.keys()].filter(id=>!ids.has(id)&&(!view.scope.ids||view.scope.ids.has(id)));
      extras.sort((a,b)=>distance(a)-distance(b));
      for(const id of extras){
        if(ids.size>=limit||cohort&&distance(id)>5)break;
        ids.add(id);
      }
      return [...people.keys()].filter(id=>ids.has(id));
    }
    // The display outline is sparse, but every person in a documented meeting
    // can look up the others. Never equate separate groups within an event.
    const meetings=new Map([...people.keys()].map(id=>[id,new Map()]));
    for(const s of scenes)for(const group of s.groups)if(group.kind==='meet'){
      for(const id of group.ids)for(const peer of group.ids)if(id!==peer){
        const index=meetings.get(id);
        if(!index.has(peer))index.set(peer,[]);
        index.get(peer).push({scene:s,group});
      }
    }
    function circle(id){
      const peers=[...meetings.get(id)].map(([peer,items])=>({peer,items}));
      return peers.sort((a,b)=>b.items.length-a.items.length||a.items[0].scene.order-b.items[0].scene.order);
    }
    const bonds=new Map();
    for(const [ids,title,kind,keys,labels,note] of data.bonds||[]){
      const [a,b]=ids.split(' '),id=[a,b].sort().join('-');
      const chain=keys.split(' ').map(k=>byId.get(k)),beats=labels.split(' ');
      check(!bonds.has(id)&&a!==b&&people.has(a)&&people.has(b)&&beats.length===chain.length&&
        chain.every((s,i)=>s&&(!i||chain[i-1].order<s.order)&&(s.roles.has(a)||s.roles.has(b))),title);
      bonds.set(id,{id,a,b,title,kind,chain,beats,note});
    }
    const pairs=(data.pairs||[]).map(([title,note,...panes])=>{
      check(panes.length===2&&title&&note,title);
      return {title,note,panes:panes.map(([key,id,label,quote])=>{
        const scene=byId.get(key),role=scene?.roles.get(id);
        check(role&&label&&quote,title+'/'+id);
        return {scene,id,label,quote,ref:role.ref};
      })};
    });
    return {people,bonds,debuts,circle,trails,volumes,pairs,byName,scenes,byId,deaths,list,nearest,visible,edges,overview,years:full.years,first,last,camps,constellation};
  }
  const api={create,kinds};
  if(typeof module==='object')module.exports=api;else root.StarBook=api;
})(globalThis);
