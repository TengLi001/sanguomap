window.StarJourneyView=function({model,events,load,modal,popup,closePanel,read,jump,save,motion,text}){
 const shell=modal.querySelector('.starShell'),music=StarSound.player();
 const year=f=>f.scene.recalled?'追叙':f.scene.year;
 const name=id=>model.people.get(id).name;
 let through,bookmark,stay=false,book,view,art,map,observer,list,index,hero,home,frame=0,time=0,last=0,playing=false,pending=false,locked=false,ended=false;
 const ties={
  oath:'结义',seats:'同席',wine:'试探',cottage:'初见',debate:'鲁肃引见',fog:'同舟',wake:'赤壁之战',
  baqiu:'遗书荐鲁肃',intheinn:'兄弟分仕',courtesy:'故友相逢',pavilion:'盟友索荆州',escort:'父子相护',autumn:'父子同殁',night:'追念关羽',
  trust:'托孤',echo:'桃园旧誓',phoenix:'相知',pages:'传书',wind:'丞相辞世',late:'归降',fall:'兵变',loose:'受降',chair:'两位君主'
 };
 const get=k=>view.querySelector(k),now=()=>list[index];
 const easing=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};
 const sceneButton=(s,id)=>'<button class="starRow" data-visit="'+s.scene.id+'" data-guide="'+id+'">'+year(s)+'　'+text(s.title)+'<span>'+text(s.city.name)+'</span></button>';
 const byKey=k=>book.byId.get(k);
 const cityPath=()=>book.cityPaths.get(hero);
 const walkPath=()=>book.pathFor(hero);
 const personal=()=>hero&&!cityPath()&&!walkPath();
 const routeName=()=>cityPath()?.title||walkPath()?.title||name(hero);
 const regional=()=>!locked&&view.clientHeight>=510&&!now().approx&&
   (cityPath()||['screen','waiting','watch','sealjing','homemail','pavilion','ill','relay','brothersagain','nephews','news','writeletter','receipt'].includes(now().scene.id));
 function sequence(){
  const f=now(),k=f.scene.id,element=get('.jSequence');
  let chapter=book.chapters.get(k);
  if(walkPath())chapter={title:'顺线漫游',steps:list.map(c=>({key:c.scene.id,label:c.title.slice(0,3)}))};
  else if(cityPath())chapter={title:routeName()+'往事',steps:list.map(c=>({key:c.scene.id,label:c.chapterLabel}))};
  else if(personal()){
   const selected=list.slice(Math.max(0,Math.min(index-1,list.length-3)),Math.max(0,Math.min(index-1,list.length-3))+3);
   chapter={title:name(hero)+'行迹',steps:selected.map(c=>({key:c.scene.id,label:c.scene.title.slice(0,5)}))};
  }
  element.hidden=!chapter;view.classList.toggle('hasSequence',!!chapter);
  if(!chapter){element.replaceChildren();return}
  element.innerHTML='<span>'+chapter.title+'</span>'+chapter.steps.map(({key,label})=>{
   const c=list.find(a=>a.scene.id===key);
   return '<button data-beatkey="'+key+'" aria-current="'+(k===key)+'" aria-label="'+year(c)+' '+text(c.title)+'">'+text(label)+'</button>';
  }).join('');
 }
 function lineage(f){
  const box=get('.jLegacy'),line=book.inherit.get(f.scene.id);
  box.hidden=!line||line.i===0||!!personal();
  box.replaceChildren();delete box.dataset.focus;
  if(box.hidden)return;
  box.innerHTML='<span>'+line.title+'</span>'+line.items.slice(0,line.i+1).map(({key,label,year},i)=>
   '<button data-originbeat="'+key+'" aria-current="'+(i===line.i)+'"><i></i>'+text(label)+(line.title==='陆口荐任'?'':'<small>'+year+'</small>')+'</button>').join('');
 }
 function locations(){
  const f=now();
  if(cityPath())return [f];
  if(personal())return book.itinerary(list,index);
  const parallel=!hero&&book.panels.get(f.scene.id);
  if(parallel)return parallel;
  if(!hero&&f.scene.id==='echo')return ['autumn','night','echo'].map(byKey);
  if(!hero&&f.scene.id==='trust')return [byKey('cottage'),f];
  if(!hero&&f.scene.id==='pages')return [byKey('phoenix'),f];
  if(!hero&&f.scene.id==='chair')return [byKey('seats'),f];
  if(list[index+1]&&list[index+1].city!==f.city)return [f,list[index+1]];
  return [f];
 }
 function label(f){
  if(f.approx&&f.g.place.includes('途中'))return f.g.place.split(' · ')[0]+' · 据纪事';
  return (f.approx?'纪事地 · ':'')+f.city.name.split('（')[0];
 }
 function render(){
  if(!view)return;
  const f=now(),t=time/f.seconds,stops=locations(),memory=stops.at(-1)===f&&stops.length>1;
  // A shared still can show the map without enabling animation on the receiving device.
  const autoMap=!stay&&(!motion.matches||!playing);
  const perspective=!hero&&['writeletter','homemail'].includes(f.scene.id)&&autoMap;
  const panorama=!!regional()&&(!perspective||t<.64);
  const dissolve=perspective?easing((.64-t)/.085):1;
  const showMap=locked||perspective&&!panorama||(autoMap&&!panorama&&(personal()?stops.length>1&&stops.at(-1)!==f:
   ['seats','cottage','cross','baqiu','young','night','command','trust','echo','pages','wind','loose','chair'].includes(f.scene.id)));
  if(showMap&&playing)map.warm();
  const arrive=perspective?.64:memory?(f.fall?.62:.46):.62;
  const fade=locked?1:showMap?easing((t-arrive)/.13):0;
  const zoom=locked||!showMap?1:1+.18*(1-easing((t-arrive)/.32));
  const actors=f.ids.map(k=>model.people.get(k));
  if(fade<1)art.draw(f,t,actors,true,panorama,motion.matches?null:{previous:list[index-1],next:list[index+1]});
  if(panorama)map.region(f,SANGUO_DATA.locations,t);
  view.classList.toggle('panorama',panorama);
  get('.jSite').hidden=!panorama;get('.jSite').style.opacity=dissolve;
  const chain=get('.jLegacy');
  if(!chain.hidden){
   const steps=chain.querySelectorAll('button');
   const focus=motion.matches||!playing?steps.length-1:Math.min(steps.length-1,Math.floor(t*steps.length*1.75));
   if(chain.dataset.focus!==String(focus)){
    chain.dataset.focus=focus;
    steps.forEach((btn,i)=>btn.classList.toggle('glowing',i===focus));
   }
  }
  const layer=get('.jAtlas');
  layer.style.transform='scale('+zoom+')';layer.style.opacity=panorama?dissolve:fade;
  const stage=get('.jArt');
  stage.style.transform='scale('+(1+fade*.06)+')';layer.style.visibility=panorama||fade?'visible':'hidden';
  const pins=get('.jPins');
  const m=fade>.48;
  if(get('[data-mapstory]').textContent!==(m?'看星空':'看地图'))get('[data-mapstory]').textContent=m?'看星空':'看地图';
  if(m!==view.classList.contains('mapped')){
   view.classList.toggle('mapped',m);
   get('.jLine').textContent=m&&f.bridge&&(!memory||f.scene.id==='chair')?f.bridge:f.line;
   get('.jGuide').textContent=m&&stops.length>1?(personal()?'在场行迹':book.panels.has(f.scene.id)?'同一件事，三处看':memory?'前尘回望':'下一幕 · '+stops.at(-1).scene.title):guide(f);
  }
  const pts=fade?map.draw(stops,locked?1:easing((t-arrive-.08)/.24),list.slice(0,index),f,!hero&&book.panels.has(f.scene.id)):null;
  if(pts)pts.forEach(({x,y},i)=>{
   const el=pins.children[i];el.style.left=x+'px';el.style.top=y+'px';
  });
  const positions=art.points;
  get('.jNames').hidden=m;
  if(fade&&!m&&!locked)get('.jPins').style.pointerEvents='none';
  else get('.jPins').style.pointerEvents='';
  for(const [i,p] of positions.entries()){
   const el=get('.jNames').children[i];if(!el)continue;
   el.style.left=p.x+'px';el.style.top=p.y+'px';
   el.style.opacity=.28+.72*p.light;
  }

  get('.jClock').style.setProperty('--done',100*(index+t)/list.length+'%');
 }
 function tick(ts){
  if(!playing)return;
  if(last)time+=(ts-last)/1000;
  last=ts;
  if(time>=now().seconds){step(1,true);return}
  render();frame=requestAnimationFrame(tick);
 }
 // A bookmark is a paused, shareable destination, independent of the opening portrait.
 function snapshot(){
  return {frame:Math.min(1000,Math.round(time/now().seconds*1000)),viewpoint:locked?'map':stay?'sky':''};
 }
 function cursor(on){
  const {frame,viewpoint}=snapshot();
  return '&journey='+now().scene.id+(hero?'&guide='+hero+'&returnto='+home:'')+(through?'&through='+through:'')+
    '&flow='+Number(on)+(on?'':'&frame='+frame)+(viewpoint?'&viewpoint='+viewpoint:'');
 }
 function destination(){
  const f=now();
  return 'world='+f.scene.year+(!f.approx?'&at='+f.city.id:'')+'&stars='+f.scene.id+cursor(false);
 }
 function remember(){
  if(!view||!window.AtlasActivity)return;
  const f=now(), progress=(index+1)+' / '+list.length;
  AtlasActivity.record({kind:'journey',key:'journey:stars',
   title:(ended?'回看':'继续看')+' · '+(hero?routeName()+' · ':'')+f.scene.title+'　'+progress,
   detail:year(f)+' · '+label(f)+(f.title===f.scene.title?'':'　'+f.title),
   href:'atlas.html#'+destination()+'&via=home'});
 }
 function play(on){
  cancelAnimationFrame(frame);playing=on;last=0;music.stop();
  if(!view)return;
  view.classList.toggle('inMotion',on);
  const finale=!hero&&index===list.length-1&&!on;
  get('.jFinal').hidden=!finale;
  get('.jSequence').hidden=on||finale||!view.classList.contains('hasSequence');
  const btn=get('[data-playstory]');
  btn.textContent=ended?'重看':on?'Ⅱ':'▶';
  btn.setAttribute('aria-label',ended?'从头重看':on?'暂停':'继续');
  if(!on)render();
  if(on){
   music.play(now(),now().seed,now().seconds,time);
   frame=requestAnimationFrame(tick);
  }
  save();
  if(!on||index>0||hero||ended)remember();
 }
 function guide(f){
  if(walkPath())return f.reason;
  if(cityPath())return f.tie||ties[f.scene.id]||'故城重访';
  if(!hero)return index===0?'点星随人，点地看城':f.tie||ties[f.scene.id];
  const peer=f.ids.slice(1).map(name).join('、');
  return peer?'与'+peer+'同场':f.g.kind==='death'?'星落':'循 '+name(hero)+' 的足迹';
 }
 function paint(on,still){
  const f=now(),stops=locations();
  if(hero||!['homemail','lettersback'].includes(f.scene.id))through=null;
  if(still)locked=still.viewpoint==='map';
  stay=still?.viewpoint==='sky';
  const position=Number(still?.frame);
  const valid=still?.frame!=null&&/^(0|[1-9]\d{0,3})$/.test(still.frame)&&position<=1000;
  time=on?0:f.seconds*(valid?position/1000:.32);
  ended=!on&&!hero&&index===list.length-1&&valid&&position===1000;
  view.classList.remove('mapped');view.dataset.scene=f.scene.id;
  get('.jTitle').textContent=f.title;get('.jLine').textContent=f.line;
  get('.jCaption [data-here]').textContent=(f.scene.recalled?'追叙 · 年份未详　':year(f)+' 年　')+label(f)+'  ⌄';
  get('[data-peoplemap]').textContent=hero?routeName()+'  ⌄':'寻人访地';
  get('[data-returnstory]').hidden=!hero;
  get('.jNames').innerHTML=f.ids.map(id=>'<button data-personstar="'+id+'">'+text(name(id))+'</button>').join('');
  get('.jPins').innerHTML=stops.map(s=>{
   const parallel=!hero&&book.panels.has(f.scene.id);
   const chapter=book.chapters.get(s.scene.id);
   const role=chapter?.steps.find(a=>a.key===s.scene.id)?.label;
   const note=parallel?({courtesy:'关羽见故友',homemail:'吕蒙迎使',lettersback:'将士读信'}[s.scene.id]||role):personal()?s.scene.title.slice(0,5):!hero&&stops.at(-1)===f&&stops.length>1&&f.scene.id!=='echo'?ties[s.scene.id]:s.ids.slice(0,2).map(name).join('、');
   const action=(parallel||personal())&&f!==s?'data-beatkey="'+s.scene.id+'"':'data-placepin="'+s.city.id+'"';
   return '<button '+action+' aria-current="'+(f===s)+'"><b>'+text(label(s))+'</b><small>'+year(s)+' · '+text(note)+'</small></button>';
  }).join('');
  get('.jGuide').textContent=guide(f);
  get('.jSite').textContent=f.city.name+'  ⌄';
  sequence();lineage(f);
  const slider=get('input');slider.max=list.length-1;slider.value=index;slider.setAttribute('aria-valuetext',year(f)+' '+f.title);
  get('.jCount').textContent=(index+1)+' / '+list.length;
  get('[data-backstory]').disabled=index===0;
  get('[data-nextstory]').disabled=index===list.length-1&&!hero;
  if(on)render();
  play(on);
 }
 function choose(id,key,on,still){
  const items=book.cityPaths.get(id)?.items||book.pathFor(id)?.items||(id&&book.track(id));
  hero=items?.length?id:'';list=hero?items:book.main;
  index=Math.max(0,list.findIndex(f=>f.scene.id===key));
  if(!hero)home=now().scene.id;
  paint(on,now().scene.id===key?still:null);
 }
 function step(n,auto=false){
  if(auto&&through&&now().scene.id===through){
   through=null;time=now().seconds*.65;play(false);return;
  }
  if(index+n>=list.length){
   if(hero){locked=false;return choose('',home,playing)}
   ended=true;time=now().seconds;play(false);render();return;
  }
  if(index+n<0)return;
  index+=n;if(!hero)home=now().scene.id;
  paint(playing);
 }
 function walkButton(path){
  if(!path||hero===path.code)return '';
  return '<button class="starRow jWalk" data-visit="'+path.items[0].scene.id+'" data-guide="'+path.code+'">▶ 顺着看 '+path.items.length+' 幕<span>看完自动回来</span><small>'+
    text(path.items.slice(0,3).map(s=>s.scene.title).join(' → '))+'</small></button>';
 }
 function person(id){
  const path=book.track(id),f=now(),i=path.findIndex(s=>s.scene===f.scene);
  const wander=book.walk(path[Math.max(0,i)].scene.id,id);
  const drift=walkButton(wander);
  const other=book.encounters(f,id);
  const shared=other.map(({peer,before,after})=>{
   const both=[before,after].filter(Boolean);
   if(!both.length)return '';
   return '<p>与'+name(peer)+'的前缘与再会</p>'+both.map(s=>sceneButton(path.find(x=>x.scene===s),id)).join('');
  }).join('');
  popup(name(id)+' · '+path.length+' 幕', drift+'<button class="starRow" data-guide="'+id+'" data-visit="'+path[Math.max(0,i)].scene.id+'">▶ 跟随'+name(id)+'　<span>全部 '+path.length+' 幕</span></button>'+shared+
    '<div class="journeyClips"></div>');
  moments(path,s=>sceneButton(s,id));
 }
 function moments(rows,row){
  const year=now().scene.year;
  const here=rows.filter(f=>f.scene.year===year);
  AtlasChoices.mount(modal.querySelector('.journeyClips'),{items:rows,row,size:4,
    key:f=>[f.scene.year,f.scene.title,f.city.name,...f.ids.map(name)].join(' '),
    groups:here.length&&here.length<rows.length?[{label:year+' 年',items:here},{label:'全部',items:rows}]:[],
    placeholder:'查年份、人物、地点',search:rows.length>4,active:rows.find(f=>f.scene===now().scene)});
 }
 function city(key){
  const rows=book.cities.get(key)||[];
  if(!rows.length)return;
  const path=book.cityPaths.get(key);
  const start=path?'<button class="starRow" data-guide="'+key+'" data-visit="'+path.items[0].scene.id+'">▶ 看'+path.title+'几代人<span>'+path.items[0].scene.year+' — '+path.items.at(-1).scene.year+'</span></button>':'';
  const seed=rows.find(s=>s.scene===now().scene)||rows.find(s=>s.scene.order>=now().scene.order)||rows[0];
  const drift=walkButton(book.walk(seed.scene.id,seed.ids[0]));
  const here=key===now().city.id&&!now().scene.recalled?
    '<button class="starRow" data-openworld="1">在山河地图看 '+now().scene.year+' 年<span>'+(now().approx?'纪事关联地 · ':'')+text(rows[0].city.name)+' ↗</span></button>':'';
  popup(rows[0].city.name+' · '+rows[0].city.modern,here+start+drift+'<div class="journeyClips"></div>');
  moments(rows,s=>{
   const id=s.ids.includes(hero)?hero:s.ids[0];
   return '<button class="starRow" data-guide="'+id+'" data-visit="'+s.scene.id+'">'+year(s)+'　'+text(s.scene.title)+'<span>'+text(s.ids.map(name).join('、'))+(s.approx?' · 纪事关联':'')+'</span></button>';
  });
 }
 function find(){
  const who=[...model.people.values()].filter(p=>book.track(p.id).length).map(p=>({id:p.id,name:p.name,style:p.style,person:true}));
  const cities=[...book.cities].map(([id,rows])=>({id,name:rows[0].city.name}));
  const items=[...who,...cities];
  const here=items.filter(a=>a.person?now().ids.includes(a.id):now().city.id===a.id);
  popup('寻人访地','<div class="journeyFind"></div>');
  const host=modal.querySelector('.journeyFind');
  AtlasChoices.mount(host,{items,size:5,placeholder:'查姓名、表字或地名',
    groups:[{label:'本幕',items:here},{label:'人物',items:who},{label:'地点',items:cities}],
    key:a=>[a.name,a.style,...AtlasSearch.aliases[a.name]||[]].join(' '),
    row:a=>'<button class="starRow" '+(a.person?'data-personstar':'data-placepin')+'="'+a.id+'">'+text(a.name)+
      '<span>'+(a.person?'人物 · '+book.track(a.id).length:'地点 · '+book.cities.get(a.id).length)+' 幕　↗</span></button>'});
 }
 function share(){
  const f=now(),url=new URL('atlas.html',location.href);
  url.hash=destination();
  const question=['homemail','lettersback'].includes(f.scene.id)?'家里都平安，关羽身边的人怎么反倒少了？':'';
  const title=question||f.title;
  popup('分享这一幕','<p>'+text(title)+'</p><small>'+text(year(f)+' · '+label(f)+' · '+(hero?routeName():'英雄如星'))+
    '</small><input class="jLink" readonly aria-label="这一幕的链接"><button class="starRow" data-copybeat>复制链接<span role="status">从这里开始看</span></button>'+
    (question?'<button class="starRow" data-copybeat="question">连同问题一起复制</button>':''));
  const input=modal.querySelector('.jLink');
  input.value=url.href;input.onclick=()=>input.select();
  for(const b of modal.querySelectorAll('[data-copybeat]'))b.onclick=async()=>{
   const pair=new URL('atlas.html',location.href);
   pair.hash='world=219&at=jingzhou&stars=homemail&journey=homemail&through=lettersback&flow=1';
   const value=b.dataset.copybeat?title+' '+pair.href:url.href;
   try{await navigator.clipboard.writeText(value);b.textContent='已复制'}
   catch{input.value=value;input.focus();input.select();b.textContent='请手动复制上方文字'}
  };
 }
 function handle(d){
  if(!view)return false;
  if('playstory'in d)ended?choose('',null,true):play(!playing);
  else if('sharebeat'in d)share();
  else if('revisitseats'in d){locked=false;choose('','seats',false)}
  else if('soundstory'in d){
   const on=music.toggle();get('[data-soundstory]').textContent=on?'静音':'开声';
   if(on&&playing)music.play(now(),now().seed,now().seconds,time);
  }
  else if('mapstory'in d){
   stay=view.classList.contains('mapped');locked=!stay;render();save();remember();
  }
  else if('readstory'in d){
   const f=now();
   if(f.more||f.scene.groups.length>1){
    popup(f.title,[f.scene,...(f.more?[model.byId.get(f.more)]:[])].map(s=>s.groups.map((g,i)=>'<button class="starRow" data-tideread="'+s.id+'" data-part="'+i+'">'+text(g.ids.map(name).join('、'))+' · '+text(StarBook.kinds[g.kind])+'<span>'+g.ref+'</span></button>').join('')).join(''));
   }else read(f.g,f.scene);
  }
  else if('peoplemap'in d)find();
  else if(d.personstar)person(d.personstar);
  else if('here'in d||'sitehere'in d)city(now().city.id);
  else if(d.placepin)city(d.placepin);
  else if(d.originbeat)choose(list.some(s=>s.scene.id===d.originbeat)?hero:'',d.originbeat,playing);
  else if(d.beatkey)choose(hero,d.beatkey,playing);
  else if(d.visit){pending=false;closePanel();locked=false;choose(d.guide,d.visit,!motion.matches)}
  else if('returnstory'in d){locked=false;choose('',home,playing)}
  else if('backstory'in d)step(-1);
  else if('nextstory'in d)step(1);
  else if('detailstory'in d){
   const s=now().scene;bookmark={key:s.id,hero,home,playing,still:snapshot(),through};
   close();jump(s);shell.querySelector('.starHead [data-exit]').textContent='← 续看';
  }
  else return false;
  return true;
 }
 function open(key,id,back,flow=true,lastBeat,still){
  through=!id&&['homemail','lettersback'].includes(key)&&lastBeat==='lettersback'?lastBeat:null;
  if(view)return;
  book??=StarJourney.create(model,events,SANGUO_DATA.locations);
  const source=model.byId.get(key);
  const next=source&&book.main.find(f=>f.scene.order>=source.order);
  home=byKey(back)?.scene.id||next?.scene.id||'oath';locked=false;
  view=document.createElement('section');view.className='jStory';
  view.innerHTML='<div class="jFrame"><canvas class="jArt" aria-hidden="true"></canvas><div class="jAtlas"><canvas aria-hidden="true"></canvas><div class="jPins"></div></div></div><button class="jSite" data-sitehere hidden></button><div class="jNames"></div><aside class="jLegacy" hidden></aside>'+
   '<header><button data-exit>← 返回</button><strong>英雄如星</strong><div><button data-peoplemap>寻人访地</button><button data-soundstory>开声</button><button data-mapstory>看地图</button><button data-sharebeat aria-label="分享这一幕" title="分享这一幕"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="M9 10.5 15.5 6.5M9 13.5l6.5 4"/></svg></button></div></header>'+
   '<div class="jCaption"><div><button data-here></button><span class="jGuide"></span></div><h2 class="jTitle"></h2><p class="jLine"></p></div>'+
   '<footer><div class="jFinal" hidden><button data-revisitseats>再看当年坐在末席的人　↶</button><button data-beatkey="oath">回桃园</button></div><nav class="jSequence" aria-label="故事脉络"></nav><div class="jClock"><input type="range" aria-label="选幕，拖动后暂停" min="0" step="1"></div><div class="jBar"><div><button data-backstory aria-label="上一幕">←</button><button data-playstory></button><button data-nextstory aria-label="下一幕">→</button><small class="jCount"></small></div><div><button data-returnstory>回主线</button><button data-readstory title="核对这一段原文">读原文</button><button data-detailstory title="看同场人物与出处">看同场</button></div></div></footer>';
  shell.classList.add('journeyOpen');shell.append(view);
  if(window.Folio)get('[data-sharebeat]').hidden=true;
  const origin=new URLSearchParams(location.hash.slice(1)).get('via');
  get('[data-exit]').textContent='← '+(origin==='home'?'首页':origin==='library'?'目录':origin==='paper'?'纸本地图':origin==='reader'?'原著':'返回');
  art=StarLandscape.create(get('.jArt'));map=StarGeography(get('.jAtlas canvas'),load,render);
  art.resize();
  observer=new ResizeObserver(()=>{if(view&&art.resize()){map.resize();render()}});observer.observe(view);
  get('input').oninput=e=>{index=+e.target.value;if(!hero)home=now().scene.id;paint(false)};
  choose(id,key,flow&&!motion.matches,still);
 }
 function close(){
  if(!view)return;
  observer.disconnect();music.close();cancelAnimationFrame(frame);pending=playing=false;
  shell.classList.remove('journeyOpen');view.remove();view=null;art=null;map=null;
 }
 function key(e){
  if(e.target.type==='range')return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();handle({playstory:''})}
 }
 function restore(){
  if(!bookmark||view)return false;
  const b=bookmark;bookmark=null;
  open(b.key,b.hero,b.home,false,b.through,b.still);
  if(b.playing&&!motion.matches)play(true);
  return true;
 }
 return {open,close,handle,key,restore,destination,current:now,focus:()=>now().scene.roles.has(hero)?hero:now().ids[0],get saved(){return !!bookmark&&!view},get active(){return !!view},
  interrupt(){if(view&&playing){pending=true;play(false)}},
  pause(){if(view&&playing)play(false)},
  resume(){if(view&&pending){pending=false;play(true)}},
  route:()=>view?cursor(playing):''};
};
