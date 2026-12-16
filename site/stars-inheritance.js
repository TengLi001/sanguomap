// Editorial links are independent of co-presence. Each step reuses one cited group.
(function(root){
 const ties={
  screen:'刘表欲言又止',welcome:'兄弟迎客',stairs:'长子求计',waiting:'父子隔门',
  writeletter:'刘琮落笔',receipt:'曹操收书',news:'刘备闻讯',crowd:'去留之间',cross:'鲁肃引路',
  watch:'故人接任',sealjing:'托守荆州',ill:'探病',relay:'举荐',young:'接任陆口',
  homemail:'家眷托信',lettersback:'使者回营',smallcity:'父子相依',escort:'廖化求援',
  followfather:'关平救父',brothersagain:'折箭结义',nephews:'并肩赴援',command:'再授重任'
 };
 function enrich(book,model){
  const {main,frames}=book;
  const byId=new Map(main.map(f=>[f.scene.id,f]));
  for(const f of main){
   if(!f.g||f.ids.some(id=>!f.g.ids.includes(id)))throw Error('Missing group for '+f.title);
   f.tie=ties[f.scene.id];
   if(f.tie&&!f.fall)f.seconds=8;
  }
  // Consecutive or distant meetings share an edge only if both witnesses are present.
  function encounters(f,id){
   if(!f.meet||!f.g.ids.includes(id))return [];
   return model.circle(id).filter(p=>f.g.ids.includes(p.peer)).map(({peer,items})=>{
    const i=items.findIndex(x=>x.group===f.g);
    return {peer,before:items[i-1]?.scene,after:items[i+1]?.scene};
   });
  }
  const first=key=>byId.get(key)||frames.find(f=>f.scene.id===key&&f.g.place);
  // In these sequences each heading is the thing being passed on, not a list
  // of cities. A viewpoint only borrows actors from the group it cites.
  const threads=[
   ['荆州家事','screen:屏后 welcome:兄弟 stairs:求计 waiting:隔门'],
   ['一封降书','writeletter:刘琮写 receipt:曹操收 news:刘备知'],
   ['江上同盟','crowd:渡江 cross:同舟 debate:引见 fog:借雾'],
   ['谁守荆州','watch:问计 sealjing:交印 intheinn:索地 pavilion:赴宴'],
   ['陆口之任','ill:探病 relay:荐人 young:接任 command:拜将'],
   ['一封家书','courtesy:樊城 homemail:在城里 lettersback:回营中 smallcity:向麦城'],
   ['父子同行','escort:求援 followfather:救父 autumn:诀别'],
   ['桃园两代','oath:刘关张 brothersagain:关兴张苞 nephews:赴援'],
   ['两次托付','cottage:初见 trust:托孤 pages:传书 wind:星落']
  ];
  const chapters=new Map();
  for(const [title,spec] of threads){
   const steps=spec.split(' ').map(item=>{
    const [key,label]=item.split(':');
    if(!byId.has(key))throw Error('Unknown beat '+key);
    return {key,label};
   });
   for(const {key} of steps)if(!chapters.has(key))chapters.set(key,{title,steps});
  }
  const cities=new Map();
  for(const [id,title,spec] of [
   ['jingzhou','荆州','screen:刘表 waiting:父子 watch:问计 sealjing:交印 homemail:家书'],
   ['chengdu','成都','intheinn:索地 home:迎父 capitalshu:迎客 north:出降'],
   ['luoyang','洛阳','remember:托孤 assist:辅政 palace:父子 tremble:易位 chair:留席']
  ]){
   const items=spec.split(' ').map(item=>{
    const [key,label]=item.split(':'),f=first(key);
    if(!f||f.city.id!==id)throw Error('Unlocated episode '+key);
    return {...f,chapterLabel:label};
   });
   cities.set(id,{title,items});
  }
  // Find the last and next dated appearances with a different place.
  // Recollected episodes, letters and imprecise event anchors never form a route.
  function itinerary(list,index){
   const here=list[index];
   if(!here||here.approx||here.scene.recalled)return here?[here]:[];
   const exact=f=>!f.scene.recalled&&!f.approx&&f.city!==here.city;
   const left=list.slice(0,index).reverse().find(exact),right=list.slice(index+1).find(exact);
   return [left,here,right?.city===left?.city?null:right].filter(Boolean);
  }
  // Each of these stops is an event viewpoint, not a traveller.
  const panels=new Map();
  for(const keys of [['writeletter','receipt','news'],['courtesy','homemail','lettersback']]){
   const scenes=keys.map(first);
   for(const f of scenes)panels.set(f.scene.id,scenes);
  }
  const handovers=[
   ['荆州旧影','screen:刘表 sealjing:关羽 homemail:吕蒙'],
   ['陆口荐任','baqiu:周瑜 pavilion:鲁肃 ill:吕蒙 young:陆逊'],
   ['桃园两代','oath:关羽、张飞 brothersagain:关兴、张苞']
  ].map(([title,spec])=>({title,items:spec.split(' ').map(entry=>{
   const [key,label]=entry.split(':'),f=first(key);
   const ids=label.split('、').map(n=>model.byName.get(n));
   if(!ids.every(id=>f.g.ids.includes(id)))throw Error('Missing witness '+key);
   return {key,label,ids,year:f.scene.year};
  })}));
  const inherit=new Map();
  for(const line of handovers)line.items.forEach((item,i)=>inherit.set(item.key,{...line,i}));
  inherit.set('waiting',inherit.get('screen'));
  inherit.set('relay',inherit.get('ill'));
  inherit.set('nephews',inherit.get('brothersagain'));
  inherit.set('command',inherit.get('young'));
  for(const id of ['relay','young','brothersagain','sealjing','homemail'])byId.get(id).seconds=10;
  // Build a short excursion from the actual group the reader selected. A named
  // or remembered person cannot be used to infer a meeting. No global history.
  const paths=new Map();
  const leads=new Map([
   ['screen','waiting'],['waiting','watch'],['watch','sealjing'],['sealjing','pavilion'],
   ['pavilion','ill'],['ill','relay'],['relay','young'],['young','command'],
   ['courtesy','lettersback'],['homemail','lettersback'],['lettersback','smallcity'],
   ['smallcity','escort'],['escort','followfather'],['brothersagain','nephews'],
   ['stairs','crowd'],['crowd','cross'],['cross','debate'],['debate','fog'],
   ['cottage','trust'],['trust','home'],['home','north'],['phoenix','pages'],
   ['remember','assist'],['assist','tremble'],['intheinn','letterfromwu']
  ]);
  const actual=frames.filter(f=>f.g.place&&!f.scene.recalled);
  function walk(anchor,id){
   const code='walk-'+id+'-'+anchor;
   if(paths.has(code))return paths.get(code);
   const start=actual.find(f=>f.scene.id===anchor&&f.g.ids.includes(id));
   if(!start)return;
   const items=[{...start,reason:'从'+model.people.get(id).name+'说起',ids:[id,...start.ids.filter(k=>k!==id)].slice(0,3)}];
   const seen=new Set([start.scene.event]);
   while(items.length<5){
    const f=items.at(-1);
    let best,weight=0;
    for(const next of actual){
     if(next.scene.order<=f.scene.order)continue;
     const key=next.scene.id,pick=leads.get(f.scene.id)===key;
     const shared=f.ids.filter(k=>next.ids.includes(k));
     const town=next.city===f.city&&!next.approx&&!f.approx;
     const mail=f.scene.id==='homemail'&&key==='lettersback';
     if(!shared.length&&!town&&!mail)continue;
     const years=next.scene.year-f.scene.year;
     if(years>20&&!pick)continue;
     let score=(items.length===1&&shared.includes(id)?104:0)+(pick?110:0)+(shared.length>=2?30:0)+(shared.includes(id)?16:0)+
      (shared.length?14:0)+(town?13:0)+(byId.has(key)?9:0)+(next.meet?4:0)-
      (seen.has(next.scene.event)?19:0)-Math.min(years,12)-.03*(next.scene.order-f.scene.order);
     if(score<=weight)continue;
     weight=score;
     const names=shared.slice(0,2).map(k=>model.people.get(k).name).join('、');
     const reason=mail?'家书送回营中':shared.length>=2?names+(years?'再会':'同场'):
       names?'接着看'+names:'仍在'+next.city.name;
     best={...next,reason};
    }
    if(!best)break;
    items.push(best);seen.add(best.scene.event);
   }
   if(items.length<2)return;
   const path={code,items,title:'漫游'};paths.set(code,path);return path;
  }
  function pathFor(code){
   if(!code?.startsWith('walk-'))return;
   const [,id,key]=code.split('-');
   if(!id||!key||!model.people.has(id)||!model.byId.has(key))return;
   return walk(key,id);
  }
  Object.assign(book,{walk,pathFor,byId,encounters,chapters,cityPaths:cities,itinerary,panels,inherit});

 }
 const api={enrich};if(typeof module==='object')module.exports=api;else root.StarInheritance=api;
})(globalThis);
