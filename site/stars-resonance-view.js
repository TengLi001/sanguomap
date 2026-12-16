window.StarRiverView=function({model,shell,motion,age,save,popup,read,closePanel,go,enterCircle,compare,project,reel,text}){
 const modes=StarResonance(model),duets=StarDuets(model),root=document.createElement('section');
 root.className='rsBook';root.setAttribute('aria-label','星河回响');
 root.innerHTML='<div class="rsHead"><button data-rback>← 星图</button><button data-rmenu>星河回响 ⌄</button><button data-rchoose></button></div>'+
 '<div class="rsTabs">'+[...modes.values()].map((m,i)=>'<button data-rmode="'+m.key+'"><small>0'+(i+1)+'</small>'+['牵线','同夜','初见','故人','落幕'][i]+'</button>').join('')+'</div>'+
 '<div class="rsField"><canvas aria-hidden="true"></canvas><div></div></div>'+
 '<div class="rsCopy" aria-live="polite"><small></small><h2></h2><p></p></div>'+
 '<div class="rsReading"><button data-rproof></button><button data-rends hidden>首尾对读</button><button data-rbridge>循星续读 ↗</button></div>'+
 '<div class="rsFoot"><button data-rprev aria-label="上一节">←</button><button data-rplay>▷ 播放</button><button data-rnext aria-label="下一节">→</button>'+
 '<div class="rsRail"><div></div><input type="range" min="0" step="1" aria-label="按节回看"></div><output></output></div>';
 const find=q=>root.querySelector(q),rail=find('.rsRail input'),play=find('[data-rplay]'),art=StarRiverArt(find('.rsField'),model,motion);
 const name=id=>model.people.get(id).name;
 let mode,path,index,timer=0;
 const current=()=>path?.rows[index];
 const route=()=>mode?'&riverbook='+mode.key+'&thread='+path.key+'&verse='+(index+1):'';
 const menuItem=(attrs,title,tag,info='',active=false)=>'<button class="starRow trailOption" '+attrs+' aria-current="'+active+'"><div>'+text(title)+(info?'<small>'+text(info)+'</small>':'')+'</div><span>'+text(tag)+' ↗</span></button>';
 const to=(key,id,i)=>'data-rpath="'+key+'" data-rid="'+id+'" data-rindex="'+i+'"';
 function menu(){
  popup('星河回响 · 选篇',[...modes.values()].map(m=>menuItem(to(m.key,'',0),m.title,m.paths.size===1?m.paths.values().next().value.rows.length+' 节':m.paths.size+(m.key==='meet'?' 对':m.key==='night'?' 夜':' 人'),m.tag,m===mode)).join(''));
 }
 function picker(){
  if(mode.paths.size===1){
   return popup(mode.title+' · 选节',path.rows.map((r,i)=>menuItem(to(mode.key,path.key,i),r.title,r.scene.year+' 年',r.note,index===i)).join(''));
  }
  const meet=mode.key==='meet';
  const intro=meet?'<p>按本选本记下的同场次序排列。初次与末次只指所选段落。</p><input class="starSearch" placeholder="输入姓名或字，可用空格分隔" aria-label="搜索人物组合">':'';
  const list=q=>[...mode.paths.values()].filter(p=>q.split(/[、，, ·]+/).every(w=>p.title.includes(w)||p.ids?.some(id=>model.people.get(id).style?.includes(w)))).map(p=>{
   const first=p.rows[0].scene.year,last=p.rows.at(-1).scene.year;
   return menuItem(to(mode.key,p.key,0),p.title,p.rows.length+(meet?' 幕':' 节'),first===last?first+' 年':first+' — '+last+' 年',p===path);
  }).join('')||'<p>选本中没有找到两次以上的同场记录。</p>';
  popup(mode.title+' · 选读',intro+'<div class="rsList">'+list('')+'</div>');
  if(meet){
   const box=shell.parentElement.querySelector('.starPopup'),input=box.querySelector('input');
   input.oninput=()=>{box.querySelector('.rsList').innerHTML=list(input.value.trim())};
  }
 }
 function open(key,id,k=0,auto=false){
  const next=modes.get(key);if(!next)return;
  pause();closePanel();mode=next;path=mode.paths.get(id)||mode.paths.values().next().value;
  if(!root.isConnected)shell.append(root);
  shell.classList.add('rsOpen','ageFilm');shell.classList.remove('skyStill');
  root.dataset.river=key;root.dataset.branch=path.key;
  find('[data-rends]').hidden=key!=='meet';
  root.querySelectorAll('[data-rmode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rmode===key));
  find('[data-rchoose]').textContent=({threads:'选节',night:'换一夜',meet:'换一对',memory:'换一人',fall:'选节'})[key]+' ⌄';
  rail.max=path.rows.length-1;rail.disabled=path.rows.length===1;
  find('.rsRail div').innerHTML=path.rows.map((r,i)=>'<i style="left:'+100*i/Math.max(1,path.rows.length-1)+'%"></i>').join('');
  show(path.rows[k]?Number(k):0);
  if(auto&&!motion.matches)run();
 }
 function show(n){
  if(!mode||!path.rows[n])return;
  index=n;
  const r=current(),s=r.scene,total=path.rows.length;
  const who=mode.key==='memory'?name(r.focus)+' · '+r.time:mode.key==='meet'?path.title+' · '+r.time:mode.key==='night'?path.title+' · '+r.time:mode.title;
  find('.rsCopy small').textContent=s.year+' 年　·　'+who;
  find('.rsCopy h2').textContent=r.title;
  find('.rsCopy p').textContent=r.note;
  find('[data-rproof]').textContent='第 '+r.group.ref.split('.')[0]+' 回 · 原段 ↗';
  find('[data-rprev]').disabled=!n;
  find('[data-rnext]').disabled=n===total-1;
  if(!timer)play.textContent=n===total-1?'↻ 重演':'▷ 播放';
  play.hidden=motion.matches;
  find('output').textContent=(n+1)+' / '+total;
  rail.value=n;rail.setAttribute('aria-valuetext',r.title+'，第 '+(n+1)+' 节');
  find('.rsRail').style.setProperty('--done',100*n/Math.max(1,total-1)+'%');
  root.querySelectorAll('.rsRail i').forEach((el,i)=>el.classList.toggle('read',i<=n));
  root.dataset.verse=n+1;
  age.set(s.year);
  art.show(mode.key,path,n,{step:i=>{pause();show(i)},profile,choose:go});save();
 }
 function step(d){pause();show(index+d)}
 function pause(){
  if(!mode)return;
  clearInterval(timer);timer=0;art.freeze();
  play.textContent=index===path.rows.length-1?'↻ 重演':'▷ 播放';
 }
 function run(){
  if(motion.matches||timer)return;
  if(index===path.rows.length-1)show(0);
  art.start();play.textContent='Ⅱ 暂停';
  timer=setInterval(()=>{
   if(index===path.rows.length-1)return pause();
   show(index+1);
  },mode.key==='memory'?5400:6000);
 }
 function close(){
  if(!mode)return;
  pause();art.close();root.remove();shell.classList.remove('rsOpen','ageFilm');mode=null;path=null;
 }
 function profile(id){
  const scenes=model.list(id);
  popup(name(id)+' · 星迹',scenes.map(s=>menuItem('data-reelto="'+s.id+'"',s.title,s.recalled?'追叙':s.year+' 年','',s===current().scene)).join(''));
 }
 // Match a return route by the actual selected scene before falling back to a person.
 function bridge(){
  const r=current(),s=r.scene,ids=mode.key==='meet'?path.ids:[r.focus,r.witness,r.peer,...s.roles.keys()].filter(Boolean);
  const duet=[...duets.values()].map(d=>({d,i:d.beats.findIndex(b=>b.sides.some(a=>a.scene===s))}))
   .sort((a,b)=>Number(b.i>=0)-Number(a.i>=0)||b.d.ids.filter(x=>ids.includes(x)).length-a.d.ids.filter(x=>ids.includes(x)).length)[0];
  const companion=mode.key==='meet'?path.ids[1]:model.circle(r.focus).find(x=>x.items.some(y=>y.scene===s))?.peer;
  const witness=r.witness&&model.circle(r.witness).length?r.witness:r.focus;
  const chapter=reel.contains(s.id)?s.id:mode.key==='memory'&&reel.contains(path.death.id)?path.death.id:'oath';
  const target=model.byId.get(chapter);
  const matching=[...modes.values()].filter(m=>m!==mode).map(m=>{
   for(const p of m.paths.values()){
    const i=p.rows.findIndex(a=>a.scene===s);if(i>=0)return menuItem(to(m.key,p.key,i),m.title,p.rows[i].title);
   }
   if(m.key==='memory'){
    const dead=ids.find(id=>m.paths.has(id));
    if(dead)return menuItem(to('memory',dead,0),m.title,'追忆'+name(dead));
   }
   return '';
  }).join('');
  const d=duet.d;
  popup('循星续读 · '+r.title,matching+
   menuItem('data-reelto="'+s.id+'"','纵览群星',s.title,r.extra?'返回这一段所附的星图场景':'定位到当前一幕')+
   menuItem('data-rfriends="'+witness+'" data-rpeer="'+(companion||'')+'"','人物交游',name(witness)+(companion?' · '+name(companion):''))+
   menuItem('data-rduo="'+d.id+'" data-rindex="'+Math.max(0,duet.i)+'"','双星记 · '+d.title,d.ids.map(name).join(' · '),duet.i>=0?'接读本幕':'从这篇的第一节读起')+
   menuItem('data-rfilm="'+chapter+'"','百年长卷',target.title,chapter==='oath'?'从桃园开卷':'转入对应章节'));
 }
 function handle(d){

  const s=current()?.scene;if(!s)return;
  go(s);
  if(d.rduo)compare(d.rduo,+d.rindex);
  if(d.rfilm)project(d.rfilm);
  if(d.rfriends)enterCircle(d.rfriends,d.rpeer,s);
 }
 root.onclick=e=>{
  e.stopPropagation();const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('rback'in d)return go(current().scene);
  if('rmenu'in d)return menu();
  if('rchoose'in d)return picker();
  if('rbridge'in d)return bridge();
  if('rends'in d){
   const last=path.rows.length-1;
   return popup(path.title+' · 首尾对读','<p>所选段落中，两人共 '+(last+1)+' 次同场。</p>'+
    [0,last].map(i=>{
     const r=path.rows[i],g=r.group;
     return '<section class="rsEnds"><small>'+r.time+'　·　'+r.scene.year+' 年　·　'+text(g.place)+'</small><h4>'+text(r.title)+'</h4><p>'+text(r.note)+'</p><q>'+text(g.quote)+'</q>'+
       menuItem(to(mode.key,path.key,i),'回到这一幕','第 '+g.ref.split('.')[0]+' 回')+'</section>';
    }).join(''));
  }
  if('rproof'in d)return read(current().group,current().scene);
  if(d.rmode)return open(d.rmode);
  if('rplay'in d)return timer?pause():run();
  if('rprev'in d||'rnext'in d)step('rprev'in d?-1:1);
 };
 rail.onpointerdown=pause;rail.oninput=()=>{pause();show(+rail.value)};
 function refresh(){if(mode){pause();show(index)}}
 return {open,menu,close,pause,step,refresh,route,current,handle,get active(){return !!mode}};
};
