// Each stop is one editorial pairing. Horizontal distances encode chapters, not elapsed years.
window.StarDuetView=function({model,shell,motion,age,save,read,popup,closePanel,locate,jump,text}){
 const books=StarDuets(model),ink=['#ffd681','#73edf3'];
 const root=document.createElement('section');root.className='duetStars';root.setAttribute('aria-label','双星记');
 root.innerHTML='<div class="dsTop"><button data-leave>← 星图</button><b>英雄如星　·　双星记</b><button data-pickduo>换一对 ⌄</button></div>'+
  '<div class="dsCast"><button data-eye="0"></button><button data-eye="both">合读</button><button data-eye="1"></button></div>'+
  '<div class="dsSky"><canvas aria-hidden="true"></canvas><div class="dsStops"></div></div>'+
  '<div class="dsText" aria-live="polite"><small></small><h2></h2><p></p></div>'+
  '<div class="dsSources"></div><div class="dsFoot"><button data-dprev aria-label="上一节">←</button><button data-dplay>▷ 播放</button><button data-dnext aria-label="下一节">→</button><span></span><button data-dlocate></button></div>';
 const find=q=>root.querySelector(q),plot=find('.dsSky'),canvas=find('canvas'),ctx=canvas.getContext('2d');
 let book,at=0,eye=-1,raf=0,timer=0,w=0,h=0,cursor=0,from=0,start=0,last=0,drag;
 const observer=new ResizeObserver(size);
 const beat=()=>book.beats[at],current=()=>beat().sides[Math.max(0,eye)].scene;
 const limit=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x);
 const name=i=>model.people.get(book.ids[i]).name;
 function size(){
  if(!book)return;
  w=plot.clientWidth;h=canvas.clientHeight;
  const scale=Math.min(2,devicePixelRatio,2600/Math.max(w,1));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  ctx.setTransform(scale,0,0,scale,0,0);draw(performance.now());
 }
 function xFor(k){return .08+.84*k/(book.beats.length-1)}
 function point(u,i){
  const n=book.beats.length-1,j=Math.min(n-1,Math.floor(u)),v=u-j;
  const knots=book.knots;
  const a=knots[j],b=knots[j+1];
  const mid=.47+.056*Math.sin(1.82*u+.3);
  const sign=i?1:-1;
  const side=a+(b-a)*smooth(v)+Math.sin(Math.PI*v)*(a===0&&b===0 ? .18 : .046)*Math.sign(a||b);

  return [xFor(u)*w,h*(mid+sign*side)];
 }
 function halo(x,y,r,color,alpha){
  const grad=ctx.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);grad.addColorStop(.25,color+'72');grad.addColorStop(1,color+'00');
  ctx.globalAlpha=alpha;ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function star(x,y,color,r,hollow){
  ctx.fillStyle=hollow?'#081932':'#fffee7';ctx.strokeStyle=color;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.lineWidth=1.4;ctx.stroke();
  if(hollow)return;
  ctx.fillStyle='#fffeea';ctx.beginPath();
  for(let k=0;k<8;k++){
   const rad=k*Math.PI/4,len=r*(k%2?.39:k%4?3:4.8);
   ctx.lineTo(x+len*Math.cos(rad),y+len*Math.sin(rad));
  }
  ctx.closePath();ctx.fill();
 }
 function draw(now){
  if(!book||!w||!h)return;
  const t=motion.matches?0:now*.001,n=book.beats.length-1;
  const progress=motion.matches?1:limit((now-start)/820);
  cursor=from+(at-from)*smooth(progress);
  ctx.clearRect(0,0,w,h);
  const radius=Math.max(3,Math.min(6,h/43,w/115));
  const steps=Math.ceil(w/4);
  for(const i of [0,1]){
   const color=ink[i],opacity=eye===-1||i===eye?1:.23;
   ctx.globalCompositeOperation='lighter';
   ctx.strokeStyle=color;
   // Fine strands weave around each centreline. They narrow at the documentary stops.
   const samples=Array.from({length:steps+1},(_,k)=>point(n*k/steps,i));
   for(let l=-9;l<=9;l++){
    ctx.beginPath();ctx.lineWidth=l===0?1.9:Math.abs(l)===1?2:.66;
    ctx.globalAlpha=opacity*(l===0?.86:Math.abs(l)===1?.25:.13);
    for(let k=0;k<=steps;k++){
     const u=n*k/steps,[x,y]=samples[k];
     const spread=Math.sin(Math.PI*u)*h*.013*l*Math.cos(2.3*u+i+Math.abs(l)*.19+t*.46);
     ctx.lineTo(x,y+spread);
    }
    ctx.stroke();
   }
   for(let k=0;k<Math.min(550,w*.5);k++){
    const u=(k*.61803399+t*(.015+.002*(k%7)))%1*n,[x,y]=point(u,i);
    const r=1.1+.72*Math.sin(k+t*2),d=(.026+.1*Math.abs(Math.sin(u*Math.PI)))*h;
    ctx.globalAlpha=opacity*(.32+.27*Math.sin(k*8+t));ctx.fillStyle=color;
    ctx.fillRect(x,y+d*Math.sin(132*k+t*.44)*Math.sin(37*k),r,r);
   }
   for(let k=0;k<=n;k++){
    if(book.beats[k].meet&&i)continue;
    const [x,y]=point(k,i),isMeeting=book.beats[k].meet;
    const c=isMeeting?'#ffe9bd':color;
    halo(x,y,radius*4,c,.56*(isMeeting?1:opacity));
    ctx.globalAlpha=isMeeting?1:opacity;ctx.globalCompositeOperation='source-over';
    star(x,y,c,radius*.64,book.beats[k].sides[i].group.kind==='memory');
   }
  }
  for(const i of [0,1]){
   if(progress===1&&beat().meet&&i)continue;
   const shared=progress===1&&beat().meet;
   const [x,y]=point(cursor,i),color=shared?'#ffe5ab':ink[i],alpha=shared||eye===-1||i===eye?1:.45;
   ctx.globalCompositeOperation='lighter';
   for(let j=0;j<2;j++){
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=1;ctx.globalAlpha=alpha*(.48-j*.21);
    ctx.arc(x,y,radius*(3.8+1.5*j+.23*Math.sin(t*2)),t*.3+j*3,t*.3+j*3+Math.PI*1.77);ctx.stroke();
   }
   halo(x,y,radius*11,color,.77*alpha);
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=alpha;
   star(x,y,color,radius*(shared?1.45:1.14),beat().sides[i].group.kind==='memory');
  }
  ctx.globalAlpha=1;
 }
 function frame(now){
  raf=0;if(!book||motion.matches||document.hidden)return;
  if(now-last>30){last=now;draw(now)}
  raf=requestAnimationFrame(frame);
 }
 function refresh(){
  cancelAnimationFrame(raf);raf=0;
  find('[data-dplay]').hidden=motion.matches;
  if(book){draw(performance.now());if(!motion.matches&&!document.hidden)raf=requestAnimationFrame(frame)}
 }
 function pause(){
  clearInterval(timer);timer=0;
  find('[data-dplay]').textContent=book&&at===book.beats.length-1?'↻ 重播':'▷ 播放';
 }
 function show(k,instant=false){
  if(!book?.beats[k])return;
  from=instant?k:cursor;at=k;start=performance.now();
  const b=beat(),last=at===book.beats.length-1;
  root.dataset.beat=at+1;
  if(last||!timer)pause();
  age.set(b.year);
  root.dataset.duet=book.id;
  root.querySelectorAll('[data-eye]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.eye===(eye<0?'both':String(eye))));
  root.querySelectorAll('[data-beat]').forEach((e,j)=>e.setAttribute('aria-current',j===at));
  const date=eye<0||current().recalled?b.date:current().year+' 年';
  find('.dsText small').textContent=date+'　·　'+(eye<0?b.label:name(eye));
  find('.dsText h2').textContent=b.heading;
  find('.dsText p').textContent=eye===-1?b.note:b.sides[eye].reading;
  find('.dsSources').innerHTML=b.sides.map(({person,group,quote,scene},i)=>{
   const [chapter,para]=group.ref.split('.');
   return '<button data-side="'+i+'" style="--tint:'+ink[i]+'" aria-label="'+text(person.name)+'，查第'+chapter+'回第'+para+'段"><small>'+text(person.name)+' '+(scene.recalled?'追叙':scene.year+'年')+' · 第'+chapter+'回 ↗</small><span>「'+text(quote)+'」</span></button>';
  }).join('');
  find('[data-dprev]').disabled=!at;find('[data-dnext]').disabled=last;
  find('[data-dlocate]').textContent='读「'+current().title+'」↗';
  find('.dsFoot span').textContent=(at+1)+' / '+book.beats.length;
  save();refresh();
 }
 function open(id,k=0,focus=''){
  if(!books.has(id))return;
  pause();closePanel();book=books.get(id);eye=book.ids.indexOf(focus);
  let sign=1;
  book.knots=book.beats.map((b,j)=>{
   if(b.meet){sign=-sign;return 0}
   return sign*[.205,.14,.234,.174,.215,.196][j%6];
  });
  if(!root.isConnected){shell.append(root);observer.observe(plot)}
  shell.classList.add('duetOpen','ageFilm');
  root.setAttribute('aria-label','双星记 · '+book.title);
  for(const i of [0,1])find('[data-eye="'+i+'"]').textContent=name(i);
  find('.dsStops').innerHTML=book.beats.map((b,j)=>'<button data-beat="'+j+'" style="left:'+xFor(j)*100+'%" aria-label="'+text(b.heading+' · '+b.label)+'"><i></i>'+text(b.heading)+'</button>').join('');
  show(book.beats[k]?Number(k):0,true);
 }
 function close(){
  if(!book)return;
  pause();cancelAnimationFrame(raf);observer.disconnect();root.remove();book=null;drag=null;
  shell.classList.remove('duetOpen','ageFilm');
 }
 function step(d){pause();show(at+d)}
 function picker(){
  popup('双星记 · 换一对','<button class="starRow" data-rpath="threads">跟随鲁肃<span>群星牵线 ↗</span></button><p>金、青两线各记一人。只有同场才交汇，空心星是追忆。点名字换视角，点引句读原文。</p>'+
   [...books.values()].map(s=>'<button class="starRow trailOption" data-duobook="'+s.id+'" aria-current="'+(s===book)+'"><div>'+text(s.title)+'<small>'+text(s.subtitle)+'</small></div><span>'+s.ids.map(id=>model.people.get(id).name).join(' · ')+'</span></button>').join(''));
 }
 function seek(e){
  const r=plot.getBoundingClientRect(),k=Math.round(limit(((e.clientX-r.left)/r.width-.08)/.84)*(book.beats.length-1));
  if(k!==at)show(k,true);
 }
 plot.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
  pause();drag={id:e.pointerId,x:e.clientX,moved:false};plot.setPointerCapture(e.pointerId);
 };
 plot.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  if(Math.abs(e.clientX-drag.x)>5)drag.moved=true;
  if(drag.moved)seek(e);
 };
 plot.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved){const r=plot.getBoundingClientRect();show(Math.round(limit(((e.clientX-r.left)/r.width-.08)/.84)*(book.beats.length-1)))}
  drag=null;
 };
 plot.onpointercancel=()=>{drag=null};
 root.onclick=e=>{
  e.stopPropagation();const button=e.target.closest('button');if(!button)return;
  const d=button.dataset;
  if('dplay'in d){
   if(timer)return pause();
   if(at===book.beats.length-1)show(0,true);
   timer=setInterval(()=>show(at+1),6000);button.textContent='Ⅱ 暂停';return;
  }
  pause();
  if('leave'in d)return locate(current());
  if('dlocate'in d)return jump(current());
  if('pickduo'in d)return picker();
  if('beat'in d)return show(+d.beat);
  if('dprev'in d||'dnext'in d)return step('dprev'in d?-1:1);
  if('eye'in d){eye=d.eye==='both'?-1:+d.eye;return show(at,true)}
  if('side'in d){
   const {scene,group,quote}=beat().sides[+d.side];return read({...group,quote},scene);
  }
 };
 return {open,close,pause,refresh,step,current,picker,get active(){return !!book},
  route:()=>book?'&duo='+book.id+'&beat='+(at+1)+(eye<0?'':'&eye='+book.ids[eye]):''};
};
