// A performance is an interpretation of selected passages. Its cast never alters the meeting graph.
window.StarReel=function({model,shell,motion,age,save,read,popup,closePanel,locate}){
 const specials={
  autumn:['岁暮星沉','父子 · 临沮','guan ping',8,'麦城虽小，关平还想陪父亲等一等。天明时，两人的消息一同传来。'],
  luoyang:['天下英雄','回望 · 青梅煮酒','cao liu',8,'二十年前，他指着刘备，又指向自己。那一句「天下英雄」，如今只剩一人。'],
  echo:['回望桃园','章武三年 · 白帝城','liu guan zhang',9,'最后的嘱托说完了。江面上，还留着一颗星。'],
  wind:['秋风五丈原','师承 · 书留伯约','liang wei',10,'二十四篇，留给一人。众将走近帐前，先生再也没有回答。'],
  seal:['江上薪火','家业 · 191 至 200 年','jianwu ce quan',9,'父子一起登船。九年后，孙策将江东托付给弟弟孙权。'],
  point:['无言一指','权位 · 251 至 265 年','yi shi zizhi yan',10,'从父子到兄弟，又从父亲到儿子。司马昭说不出话，抬手指向司马炎。'],
  sendwine:['一壶酒过江','追叙 · 吴 → 晋','kang yang',8,'陆抗取出珍藏的好酒，托使者捎去对岸。'],
  herbs:['一包药过江','追叙 · 晋 → 吴','kang yang',8,'听说陆抗病了，羊祜托使者带回自己备下的药。'],
  end:['江流依旧','终章 · 百年回望','',19,'滚滚长江东逝水，浪花淘尽英雄。']
 };
 const order='oath seats stranger aboard mountain friends wine seal inherit cottage stairs news ferrycry resolve baqiu greet slope autumn luoyang night brothersagain trust echo home cave eldest laughter family rivertears harvest phoenix pages wind remember jianye late fall point sendwine herbs recommend board loose cupagain chair end'.split(' ');
 const first=id=>model.debuts.get(id)||model.list(id)[0];
 const crew=[...model.people.keys()].sort((a,b)=>(model.debuts.get(a)?.order??Infinity)-(model.debuts.get(b)?.order??Infinity));
 const book=order.map(id=>{
  const scene=model.byId.get(id==='end'?'chair':id);
  if(!scene)return null;
  const [title,label,keys,seconds,note]=specials[id]||[scene.title,StarAge.era(scene.year)[1],null,5.6,scene.note];
  return {id,scene,title,label,seconds,note,ids:keys===null?[...scene.roles.keys()]:keys?keys.split(' '):crew};
 }).filter(Boolean);
 const starts=[];
 const duration=book.reduce((elapsed,s)=>{starts.push(elapsed);return elapsed+s.seconds},0);
 const timecode=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 const root=document.createElement('section');root.className='reel';root.setAttribute('aria-label','百年长卷');
 root.innerHTML='<canvas aria-hidden="true"></canvas><header><button data-out title="在星图上看本章人物">本章星图</button><b>英雄如星　·　百年长卷</b><button data-cuts>选章 ⌄</button></header>'+
  '<div class="reelNodes"></div><article><div class="reelWhen"></div><h2></h2><p></p><button data-source></button><button data-vault hidden>重返群星</button></article>'+
  '<footer><button data-before aria-label="上一章">←</button><button data-toggle></button><button data-after aria-label="下一章">→</button><button data-again aria-label="重演本章">重演</button>'+
  '<button data-scope>本章</button><input type="range" min="0" max="1000" aria-label="本章进度"><output aria-live="off"></output></footer>';
 const el=q=>root.querySelector(q),nodes=el('.reelNodes'),slider=el('input'),canvas=el('canvas'),c=canvas.getContext('2d');
 let chapter,index=-1,w,h,t=0,play=false,clock=0,raf=0,points=[],buttons=[];
 let whole=false;
 const scope=el('[data-scope]'),counter=el('output'),vault=el('[data-vault]');
 function setScope(){
  scope.textContent=whole?'全卷':'本章';
  scope.title=whole?'切换到本章进度':'切换到全卷进度 · '+timecode(duration);
  scope.setAttribute('aria-label',scope.textContent+'进度，'+scope.title);
  slider.setAttribute('aria-label',scope.textContent+'进度');
  slider.max=whole?Math.round(duration*10):1000;
 }
 setScope();
 const name=id=>model.people.get(id).name,clamp=x=>Math.min(1,Math.max(0,x)),tau=Math.PI*2;
 const curve=x=>clamp(x)**2*(3-2*clamp(x));
 const layouts=[[],[[50,33]],[[35,36],[65,27]],[[50,21],[30,41],[70,41]],[[18,37],[39,24],[61,39],[82,25]],[[13,32],[32,20],[50,40],[68,20],[87,32]],[[12,23],[24,41],[39,23],[58,39],[73,22],[88,41]]];
 function resize(){
  if(!chapter)return;
  w=root.clientWidth;h=root.clientHeight;
  const d=Math.min(devicePixelRatio,2,2500/w);
  canvas.width=w*d;canvas.height=h*d;c.scale(d,d);
  const n=chapter.ids.length,ending=chapter.id==='end',compact=w<700||h<530;
  points=chapter.ids.map((id,i)=>{
   let x,y;
   if(ending){
    // Bound the row wave by the spacing. Even a crowded portrait vault must keep every centre tappable.
    const rows=Math.max(1,Math.round(Math.sqrt(n*h*.42/w))),cols=Math.ceil(n/rows);
    const a=i%cols,b=Math.floor(i/cols);
    x=.04+.92*(a+.5+(b%2?.12:-.12))/cols;
    const pitch=(h<500?.32:.368)/rows;
    buttons[i].style.height=Math.min(23,Math.floor(h*pitch*1.35))+"px";
    y=(h<500?.157:.13)+pitch*(b+.5)+Math.min(.029,pitch*.26)*Math.sin(x*6.28+b*.61);
   }else{
    const p=layouts[n]?.[i]||[50,35];x=p[0]/100;y=p[1]/100;
    if(chapter.id==='autumn'){x=i?.59:.41;y=.31+i*.055}
    if(chapter.id==='wind'){x=i?.76:.4;y=i?.405:.3}
    if(chapter.id==='echo'||chapter.id==='oath'){x=[.5,.245,.755][i];y=i?.405:.217}
    if(w<620&&n===2&&chapter.id!=='autumn')x=i?.73:.27;
    if(chapter.id==='autumn'&&w<620)x=i?.67:.33;
   }
   const button=buttons[i];
   button.style.left=x*100+'%';button.style.top=y*100+'%';
   return {x:x*w,y:y*h,id,color:model.people.get(id).color};
  });
  root.classList.toggle('noNames',ending&&(compact||w/Math.sqrt(n*w/(h*.42))<55));
  draw();
 }
 const observer=new ResizeObserver(resize);
 function glow(x,y,r,rgb,a){
  if(a<=0)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#fffde2');g.addColorStop(.08,rgb);g.addColorStop(.28,rgb+'5f');g.addColorStop(1,rgb+'00');
  c.globalAlpha=clamp(a);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 function wire(a,b,color,alpha,dashed=false){
  c.globalAlpha=clamp(alpha);c.setLineDash(dashed?[4,7]:[]);c.strokeStyle=color;c.lineWidth=1.2;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([]);
 }
 function stream(a,b,u,color,bend){
  const point=q=>({x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q-Math.sin(Math.PI*q)*bend});
  for(let j=0;j<62;j++){
   const q=j/62,p=point(q),v=point(q+1/62);
   if(q<u)wire(p,v,color,.26+.68*Math.exp(-Math.abs(q-u)*8));
  }
  const p=point(u);glow(p.x,p.y,27,color,1);
  for(let i=0;i<52;i++){
   const q=u-(i%19)*.009;if(q<0)continue;
   const a=point(q);c.fillStyle=color;c.globalAlpha=.7;c.fillRect(a.x+Math.sin(i*13+t)*6,a.y+Math.cos(i*4-t)*8,1.6,1.6);
  }
 }
 function setText(selector,value){const e=el(selector);if(e.textContent!==value)e.textContent=value}
 function draw(){
  if(!chapter||!w)return;
  const {id,scene,seconds}=chapter,small=Math.min(w,h),ending=id==='end',x=t/seconds;
  const ramp=(a,b)=>curve((t-a)/(b-a)),fade=(a,b)=>1-ramp(a,b);
  const [a,b,d]=points;
  c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';
  const life=points.map(()=>.95);
  let note=chapter.note,label=chapter.label;
  if(id==='echo'){
   const recall=ramp(1.7,3)*fade(5.1,6.2);
   life[1]=life[2]=recall;life[0]=fade(5.9,7.5);
   if(t>=2&&t<6){label='回望 · 184 年 · 涿郡';note='「不求同年同月同日生，但愿同年同月同日死。」'}
   if(t>=6)note='桃园里的三个人，到这里都已离开。';
   if(recall>0){wire(a,b,'#ffd4aa',recall,true);wire(b,d,'#ffd4aa',recall,true);wire(d,a,'#ffd4aa',recall,true)}
   for(let j=0;j<106;j++){
    const q=(j*.618+t*.086)%1,xx=w*(.11+.78*((j*.3751)%1))+.055*w*Math.sin(j*4+q*4),yy=h*(q*.85-.056);
    c.globalAlpha=recall*(.35+.5*Math.sin(q*3));c.fillStyle=j%3?'#ffb8ab':'#fff1d1';
    c.beginPath();c.ellipse(xx,yy,small*.006,small*.0025,q*6+j,0,tau);c.fill();
   }
  }else if(id==='autumn'){
   life[0]=fade(4.9,6.8);life[1]=fade(5.3,7.2);
   for(let i=0;i<15;i++){
    c.globalAlpha=.18*fade(5,7);c.strokeStyle='#79eed8';c.beginPath();c.arc(w*.5,h*.29,small*(.16+i*.004),.36,2.78);c.stroke();
   }
   if(t>4)note='天明，关公父子被擒的消息传到帐中。';
  }else if(id==='luoyang'){
   const flash=ramp(1,2)*fade(4,5);
   life[0]=fade(5.2,7.6);life[1]=flash;
   if(t<4.4)note='「今天下英雄，惟使君与操耳。」';else label='建安二十五年 · 洛阳';
   wire(a,b,'#c2e8ff',flash,true);
   for(let j=0;j<155;j++){
    const px=(j*153.13-t*41+w*2)%w,py=h*((j*.124+t*.43)%1)*.81;
    wire({x:px,y:py},{x:px-3,y:py+14},'#b6d6fa',flash*.3);
   }
   const f=Math.max(0,1-Math.abs(t-2.7)*3);
   if(f)for(let i=0;i<16;i++)wire({x:w*.52-i*4+Math.sin(i)*9,y:h*i*.024},{x:w*.52-(i+1)*4+Math.sin(i+1)*9,y:h*(i+1)*.024},'#f4e7ff',f);
  }else if(id==='wind'){
   life[0]=fade(4.5,7);life[1]=ramp(3.3,7);
   const dipper=[[.15,.18],[.23,.24],[.32,.21],[.4,.3],[.52,.28],[.56,.16],[.44,.13],[.4,.3]];
   const pos=p=>({x:p[0]*w,y:p[1]*h});
   for(let i=0;i<7;i++){
    const p=pos(dipper[i]),alpha=fade(3+i*.46,4+i*.46);
    wire(p,pos(dipper[i+1]),'#d6e6ff',alpha*.7);glow(p.x,p.y,14,'#bfdfff',alpha);
   }
   if(t>=3.3)stream(a,b,ramp(3.3,7),'#8be9ef',h*.13);
   if(t>6){label='回望授书 · 第 104 回';note='「独汝可传我书。」'}
  }else if(id==='seal'||id==='point'){
   const jin=id==='point',color=jin?'#ffa181':'#ffd389';
   const dates=jin?['251','251','255','265']:['191','191','200'];
   const u=clamp((x-.08)/.79)*(points.length-1);
   points.forEach((p,i)=>{
    life[i]=i?(.19+.81*curve((u-i+.68)/.68)):1;
    if(i&&u>i-1)stream(points[i-1],p,clamp(u-i+1),color,h*(jin?.085:.15));
    if(jin&&i&&u>i-1)wire(points[i-1],p,color,.33,true);
    buttons[i].querySelector('small').textContent=dates[i]+' 年';
   });
   note=jin?['司马懿病逝，两个儿子联名上表。','司马师病重，把印交给弟弟司马昭。','司马昭说不出话，抬手指向太子司马炎。'][Math.min(2,Math.floor(u))]:u<1?'孙坚登船，长子孙策请求同行。':'孙策把江东托付给孙权。他说，举贤任能，我不如你。';
  }else if(id==='sendwine'||id==='herbs'){
   const wine=id==='sendwine',color=wine?'#ffca71':'#75f7c5';
   const from=wine?a:b,to=wine?b:a;
   for(let j=0;j<32;j++){
    const xx=w*(.41+j*.0056),bend=w*(.09+.017*Math.sin(t*.72+j*.19));
    c.beginPath();c.moveTo(xx,-10);
    c.bezierCurveTo(xx+bend*1.7,h*.14,xx-bend*1.6,h*.46,xx+bend,h*.64);
    c.strokeStyle='#8ed5f7';c.globalAlpha=.07+.06*Math.sin(t*2+j*.74);
    c.lineWidth=1+j%4*.4;c.stroke();
   }
   setText('[data-actor=kang] small','吴岸');setText('[data-actor=yang] small','晋岸');
   stream(from,to,ramp(1,5.6),color,h*.115);
   if(t>=4.8)note=wine?'羊祜笑道，原来他也知道我能喝酒？说完便开壶取饮。':'这回轮到陆抗身边的人劝阻。他也没有起疑，服下了药。';
  }else if(ending){
   const k=points.length;
   // Leave the whole vault selectable for a full reading beat before the river takes it.
   for(let i=0;i<k;i++)life[i]=ramp(i/k*6.5,i/k*6.5+.78)*fade(13+i/k,16+i/k);
   const head=first(points[Math.min(k-1,Math.floor(t*k/6.5))].id);
   label=t<7.5?'初登场 · '+(head.recalled?'两岸追叙':head.year+' 年'):t<15?'群星 · '+k+' 人':'三国演义 · 开篇词';
   note=t<7.5?'从桃园那三颗星开始，故人依次归来。':t<13?'点一颗星，停下来读他的往事。':chapter.note;
   c.fillStyle='#ffdda3';
   for(let i=0;i<k*6;i++){
    const p=points[i%k],q=ramp(13+i%k/k+i%5*.14,17+i%k/k);
    if(!q)continue;
    c.globalAlpha=Math.sin(Math.PI*q)*.9;
    c.fillRect(p.x+q*(Math.sin(i*43)*w*.071+Math.sin(q*5+i)*22),p.y+(h*(w<h?.616:.813)-p.y)*q*q,2+q*3,1.6);
   }
  }else{
   for(const {a:from,b:to} of model.edges(scene,chapter.ids)){
    wire(points.find(p=>p.id===from),points.find(p=>p.id===to),'#ffe6b0',ramp(0,1));
   }
   for(const [i,p] of points.entries())if(scene.roles.get(p.id)?.kind==='death')life[i]=fade(seconds-2.3,seconds-.3);
  }
  for(const [i,p] of points.entries()){
   const button=buttons[i],alpha=life[i],r=ending?Math.min(22,small*.034):small*.13;
   button.style.opacity=alpha;button.disabled=alpha<.13;
   if(ending&&t<9){
    const q=ramp(i/points.length*8,i/points.length*8+.83);
    if(q>0&&q<1){
     c.globalAlpha=Math.sin(q*Math.PI)*.78;c.strokeStyle=p.color;c.lineWidth=1.1;
     c.beginPath();c.arc(p.x,p.y,3+q*Math.min(29,small*.04),0,tau);c.stroke();
     glow(p.x,p.y,small*.06,p.color,Math.sin(q*Math.PI));
    }
   }
   if(alpha>.01){
    glow(p.x,p.y,r,p.color,alpha*(.83+.14*Math.sin(i+t*2)));
    if(!ending){
     c.globalAlpha=alpha*.51;c.strokeStyle=p.color;c.lineWidth=1;
     for(let n=0;n<3;n++){c.beginPath();c.arc(p.x,p.y,r*(.57+n*.11),t*.35+n*3,t*.35+n*3+Math.PI*(1.3+n*.14));c.stroke()}
    }
   }
   const falls={echo:[6,0,0],luoyang:[5.4],autumn:[5,5.35],wind:[4.9]}[id]?.[i];
   if(falls&&t>falls){
    const q=ramp(falls,falls+2.25),dy=h*((w<h?.62:.81)-p.y/h);
    const drift=small*(i?.11:-.12);
    for(let j=0;j<80;j++){
     const v=clamp(q-j*.005);c.fillStyle=p.color;c.globalAlpha=(1-j/80)*fade(falls+2.1,falls+2.8);
     c.fillRect(p.x+drift*v+Math.sin(j*12.6+t)*j*.32,p.y+dy*v*v,2,2);
    }
    glow(p.x+drift*q,p.y+dy*q*q,35,p.color,fade(falls+1.87,falls+2.68));
   }
  }
  const ref=source();
  setText('[data-source]',ending?'群星名册 ↗':'第 '+ref.groups[0].ref.split('.')[0]+' 回 · 原段 ↗');
  setText('.reelWhen',label);setText('article p',note);
  const elapsed=whole?starts[index]+t:t,total=whole?duration:seconds;
  slider.style.setProperty('--portion',elapsed/total*100+'%');slider.value=Math.round(elapsed/total*slider.max);
  const position=whole?timecode(elapsed)+' / '+timecode(duration):(index+1)+' / '+book.length;
  if(counter.textContent!==position)counter.textContent=position;
  const spoken=whole?chapter.title+'，'+position:t.toFixed(1)+' 秒，共 '+seconds+' 秒';
  if(slider.getAttribute('aria-valuetext')!==spoken)slider.setAttribute('aria-valuetext',spoken);
  vault.hidden=!ending||t<13;
 }
 function source(){
  const key={echo:t>=2&&t<6?'oath':'',wind:t>6?'pages':'',luoyang:t<4.4?'wine':'',
   sendwine:t>=4.8?'drink':'',herbs:t>=4.8?'potion':'',seal:t<4.28?'aboard':'',
   point:t<3.44?'brothers':t<6.07?'brotherseal':''}[chapter.id];
  return model.byId.get(key)||chapter.scene;
 }
 function tick(now){
  if(!play)return;
  // A callback queued inside the current frame can predate the click that started it.
  if(now>clock){t+=(now-clock)/1000;clock=now}
  if(t>=chapter.seconds){
   if(index+1<book.length)return open(book[index+1].id,true);
   t=chapter.seconds;pause();
  }
  draw();if(play)raf=requestAnimationFrame(tick);
 }
 function pause(){
  if(chapter)shell.classList.add('reelStill');
  el('[data-toggle]').hidden=motion.matches;play=false;cancelAnimationFrame(raf);setText('[data-toggle]','▷');el('[data-toggle]').setAttribute('aria-label','播放');
 }
 function run(){
  if(motion.matches)return;
  pause();shell.classList.remove('reelStill');play=true;clock=performance.now();setText('[data-toggle]','Ⅱ');el('[data-toggle]').setAttribute('aria-label','暂停');raf=requestAnimationFrame(tick);
 }
 function open(key,auto=true,offset){
  const i=book.findIndex(x=>x.id===key);if(i<0)return;
  pause();closePanel();index=i;chapter=book[i];t=offset??(motion.matches?chapter.seconds*(key==='echo'?.42:key==='end'?.53:.48):0);
  if(!root.isConnected){shell.append(root);observer.observe(root)}
  shell.classList.add('reelOpen','ageFilm');
  age.set(chapter.scene.year);
  root.dataset.shot=key;
  const ending=key==='end';
  nodes.replaceChildren();buttons=chapter.ids.map(id=>{
   const p=model.people.get(id),button=document.createElement('button');
   button.toggleAttribute('data-indirect',!ending&&!specials[key]&&['named','memory','echo','letter'].includes(chapter.scene.roles.get(id)?.kind));
   button.dataset.actor=id;button.setAttribute('aria-label','重读'+p.name);button.style.setProperty('--glint',p.color);
   button.innerHTML='<i></i><b>'+p.name+'</b><small></small>';
   nodes.append(button);return button;
  });
  setText('article h2',chapter.title);

  el('[data-before]').disabled=!i;el('[data-after]').disabled=i===book.length-1;
  el('[data-toggle]').hidden=motion.matches;
  resize();save();if(auto&&!motion.matches)run();else pause();
 }
 function close(){
  if(!chapter)return;
  pause();observer.disconnect();root.remove();shell.classList.remove('reelOpen','ageFilm','reelStill');chapter=null;index=-1;
 }
 function step(d){if(book[index+d])open(book[index+d].id,play)}
 slider.onpointerdown=pause;
 slider.oninput=()=>{
  pause();
  if(whole){
   const elapsed=+slider.value/10;
   const i=starts.findLastIndex(start=>start<=elapsed+.00001);
   const local=Math.max(0,Math.min(book[i].seconds,elapsed-starts[i]));
   if(i!==index)return open(book[i].id,false,local);
   t=local;
  }else t=chapter.seconds*+slider.value/1000;
  draw();
 };
 function actor(id,nearby=[]){
  const neighbors=nearby.length?'<div class="reelNearby">附近的星'+nearby.map(p=>'<button data-neighbor="'+p.id+'">'+name(p.id)+'</button>').join('')+'</div>':'';
  popup(name(id)+' · 星迹',neighbors+model.list(id).map(s=>'<button class="starRow" data-reelto="'+s.id+'">'+(s.recalled?'追叙':s.year)+'　'+s.title+'<span>定位星图 ↗</span></button>').join(''));
 }
 function nearest(e){
  const rect=root.getBoundingClientRect();
  return points.map((p,i)=>({id:p.id,enabled:!buttons[i].disabled,d:Math.hypot(p.x+rect.left-e.clientX,p.y+rect.top-e.clientY)}))
   .filter(p=>p.enabled&&p.d<=44).sort((a,b)=>a.d-b.d);
 }
 root.onpointerdown=e=>{
  if(e.target.closest('[data-actor]')||chapter.id==='end'&&e.target===root&&nearest(e)[0]?.d<=26)pause();
 };
 root.onclick=e=>{
  e.stopPropagation();const b=e.target.closest('button');
  if(chapter.id==='end'&&e.detail&&(b?.dataset.actor||e.target===root)){
   const [target,...others]=nearest(e);
   if(target?.d<=26)return actor(target.id,others.slice(0,4));
  }
  if(!b)return;
  const z=b.dataset;
  if('scope'in z){pause();whole=!whole;setScope();draw();return}
  if('vault'in z){pause();t=9;draw();el('[data-source]').focus({preventScroll:true});return}
  if('out'in z)return locate(chapter.scene);
  if('before'in z)return step(-1);
  if('after'in z)return step(1);
  if('again'in z)return open(chapter.id);
  if('toggle'in z){if(play)return pause();if(t>=chapter.seconds)return open(book[index+1]?.id||book[0].id);return run()}
  if('cuts'in z)return popup('百年长卷 · 选章','<button class="starRow" data-rpath="fall">一代人的落幕<span>星河回响 ↗</span></button>'+book.map((s,j)=>'<button class="starRow" data-reel="'+s.id+'" aria-current="'+(index===j)+'">'+(s.scene.recalled?'追叙':s.scene.year)+'　'+s.title+'<span>'+ (specials[s.id]?s.label:'第 '+(j+1)+' 章')+'</span></button>').join(''));
  if(z.actor)return actor(z.actor);
  if('source'in z){
   if(chapter.id==='end')return popup('群星 · 初登场',crew.map(id=>'<button class="starRow" data-reelto="'+first(id).id+'">'+name(id)+'<span>'+(first(id).recalled?'追叙':first(id).year+' 年')+' ↗</span></button>').join(''));
   const s=source();return read(s.groups[0],s);
  }
 };
 return {open,close,pause,step,actor,contains:key=>book.some(b=>b.id===key),count:book.length,get active(){return chapter},route:()=>chapter?'&reel='+chapter.id:''};
};
