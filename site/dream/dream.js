'use strict';
const $=id=>document.getElementById(id), mix=(a,b,x)=>a+(b-a)*x;
function smooth(a,b,v){const x=Math.min(1,Math.max(0,(v-a)/(b-a)));return x*x*(3-2*x)}
const D=DreamData, canvas=$('ink'),ctx=canvas.getContext('2d'),mountains=$('mountains');
const book=document.createElement('canvas'),c=book.getContext('2d');
const slider=$('time'),skip=$('skip'),enter=$('enter'),toggle=$('toggle');
const clockText=s=>[Math.floor(s/60),Math.floor(s%60)].map(i=>String(i).padStart(2,'0')).join(':');
slider.max=endOfFilm;$('duration').textContent=clockText(endOfFilm);
document.querySelector('.chapters').innerHTML=markers.map(([sec,name])=>'<button data-t="'+sec+'">'+name+'</button>').join('');
const chapters=[...document.querySelectorAll('[data-t]')],dialog=document.querySelector('dialog');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const hostFrame=window.frameElement?.matches('iframe.dream-screen')?window.frameElement:null;
const atlas=hostFrame||window.standalone?'':location.protocol==='file:'?'../../artifacts/sanguo-atlas.html':'../atlas.html';
skip.href=atlas+'#world=184';
let w,h,dpr,renderGround,particles=[],t=0,playing=false,last,frame,ready=false;
let seed=1;
const random=()=>((seed=seed*16807%2147483647)/2147483647);
const serif='"Songti SC","Songti TC",SimSun,serif';
const dots=Array.from({length:280},()=>[random(),random(),random()]);
const course=Voyage.course(D.course,Object.fromEntries(Object.entries(P).map(([id,[lng,lat]])=>[id,{lng,lat}])));
const localPoint=p=>[(p.lng-D.anchor[0])*.85,D.anchor[1]-p.lat];
const path=D.course.map(localPoint),origin=course.berth('chibi');
const river=offset=>localPoint(course.at(origin+offset));
function disk(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function prepareBook(){
  seed=1487;particles=[];
  const wash=c.createRadialGradient(w*.51,h*.39,0,w*.5,h*.43,Math.max(w*.61,h*.7));
  wash.addColorStop(0,'#224543');wash.addColorStop(.53,'#102d31');wash.addColorStop(1,'#021015');
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  // Layer translucent ink washes and dry, broken ridge strokes behind the book.
  for(let j=0;j<8;j++){
    const ridge=new Path2D();ridge.moveTo(-2,h);
    let drift=0;
    for(let x=-2;x<w+3;x+=1){
      const u=x/w,v=x/h+j*3.31;
      drift=.965*drift+(random()-.5)*.009;
      const y=h*(.49+j*.062+.15*Math.cos((u-.5)*5)+.057*Math.sin(v*14)+.033*Math.cos(v*37)+.011*Math.sin(v*113)+drift);
      ridge.lineTo(x,y);
    }
    ridge.lineTo(w+3,h);ridge.closePath();
    const grad=c.createLinearGradient(0,h*(.38+.07*j),0,h*(.75+.07*j));
    grad.addColorStop(0,'#041a21');grad.addColorStop(1,j<5?'#46716c88':'#052026');
    c.fillStyle=grad;c.fill(ridge);c.strokeStyle=j%3?'#77a19a50':'#d2ae7255';c.lineWidth=.7;c.stroke(ridge);
  }
  for(let i=0;i<w*h/6;i++){
    c.fillStyle=random()<.5?'#ffefc211':'#00161f22';c.fillRect(random()*w,random()*h,1,1);
  }
  const size=Math.max(12,Math.min(18,h*.019)),pitch=size*1.95;
  c.textBaseline='middle';c.textAlign='center';c.font=size+'px '+serif;
  for(let j=-Math.ceil(w/pitch/2);j<=Math.ceil(w/pitch/2);j++){
    if(Math.abs(j*pitch)<Math.min(h*.118,w*.225))continue;
    const x=w/2+j*pitch,head=h*(.07+random()*.16),end=h*(.42+random()*.44);
    const a=.15+.24*random();
    c.fillStyle='#c6b89130';c.fillRect(x-pitch*.49,head-30,.6,end-head);
    for(let y=head,i=0;y<end;y+=size*1.33,i++){
      const char=D.text[((160-j)*47+i)%D.text.length];
      const opacity=a*smooth(head-22,head+70,y)*(1-smooth(end-100,end,y));
      const pos=(x/w-.5)*2.45+random()*.46-.23;
      const part={x,y,char,opacity,pos,r:random(),k:random()};
      if(random()<.90)particles.push(part);
      else {c.globalAlpha=opacity;c.fillStyle='#e6d5aa';c.fillText(char,x,y)}
      c.globalAlpha=1;
    }
  }
}
function resize(){
  w=innerWidth;h=innerHeight;dpr=Math.min(2,devicePixelRatio,2300/Math.max(w,h));
  for(const el of [canvas,book,mountains]){
    const ratio=el===mountains?Math.min(1.5,dpr):dpr;
    el.width=Math.round(w*ratio);el.height=Math.round(h*ratio);
  }
  for(const c of [ctx,book.getContext('2d')])c.setTransform(dpr,0,0,dpr,0,0);
  prepareBook();paint(t);
}
function writeVerse(t,cam){
  const size=Math.min(h*.078,w*.145),pitch=size*1.1;
  const cx=w/2, cy=h*.421;
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=Math.max(12,Math.min(18,h*.019))+'px '+serif;
  for(const {x,y,char,opacity,pos,r,k} of particles){
    // The wave travels from the centre outwards. The strokes follow the
    // tangent at their own point on the river, even when scrubbing backwards.
    const delay=.68+.64*Math.abs(2*x/w-1)+r*.55;
    const f=smooth(delay,2.48+.64*r,t);
    const fade=1-smooth(2.63+r*.25,3.29,t);
    if(!fade)continue;
    const water=/江河海水流浪波澤渡岸淚/.test(char);
    const at=pos*Math.min(1,w/h*.82)+.35*(f-1)+.25*(t-2.6)*f;
    const [a,b]=cam.project(...river(at)),[u,v]=cam.project(...river(at+.02));
    const spin=Math.sin(f*Math.PI);
    const X=mix(x,a,f)+spin*(Math.sin(r*7)*.11*w+Math.sign(x-w*.5)*.06*w);
    const Y=mix(y,b,f)-spin*(.04+.17*k)*h+(k-.5)*f*16;
    const strength=opacity+spin*.5+f*.36;
    ctx.globalAlpha=fade*strength*smooth(22,88,Y)*(1-smooth(.8*h,.93*h,Y));
    ctx.fillStyle=water?'#fff7cd':f>.075?'#ffdb88':'#e6d5aa';
    const trace=smooth(.54,.97,f);
    if(trace<1){
      ctx.save();ctx.translate(X,Y);ctx.rotate((r-.5)*spin*1.2);
      const size=1-.72*trace;ctx.scale(size,size);
      ctx.globalAlpha*=1-trace;ctx.fillText(char,0,0);ctx.restore();
    }
    if(trace>0){
      ctx.save();ctx.translate(X,Y);ctx.rotate(Math.atan2(v-b,u-a));
      ctx.globalAlpha*=trace;ctx.fillRect(-4*k,0,2+12*k,.6+r);ctx.restore();
    }
  }
  ctx.globalAlpha=1-smooth(.7,1.52,t);
  const sealX=cx-size*.95,sealY=cy+pitch*2.75;
  ctx.fillStyle='#ad402a';ctx.fillRect(sealX-size*.193,sealY-size*.37,size*.386,size*.74);
  ctx.strokeStyle='#ffd59c';ctx.lineWidth=.65;ctx.strokeRect(sealX-size*.16,sealY-size*.335,size*.32,size*.67);
  ctx.font=size*.266+'px '+serif;ctx.fillStyle='#ffe4bc';
  ctx.fillText('卷',sealX,sealY-size*.15);ctx.fillText('首',sealX,sealY+size*.155);
  for(let i=0;i<7;i++){
    const n=i-3,dist=Math.abs(n),f=smooth(.63+dist*.21,2.02+dist*.27,t);
    const [tx,ty]=cam.project(...river(n*Math.min(.194,w/h*.19)));
    const X=mix(cx,tx,f)-Math.sin(f*Math.PI)*n*size*.61;
    const Y=mix(cy+n*pitch,ty,f);
    ctx.globalAlpha=1-smooth(.88,1,f);
    ctx.font=size*(1-.70*f)+'px Verse,'+serif;
    ctx.shadowColor=i===3?'#ffae32':'#05161e';ctx.shadowBlur=i===3?18:8;
    const gold=ctx.createLinearGradient(0,Y-size*.5,0,Y+size*.5);
    gold.addColorStop(0,'#fff7d6');gold.addColorStop(.5,i===3?'#ffcf6d':'#f7dfad');gold.addColorStop(1,'#c69152');
    ctx.fillStyle=gold;ctx.fillText(D.poem[i],X,Y);
  }
  ctx.restore();
}
function threads(t,cam){
  const end=1-smooth(3.15,4.12,t);
  if(end<=0||t<.63)return;
  ctx.save();ctx.globalCompositeOperation='lighter';
  const start=cam.project(...river(0)),s=smooth(.63,2.02,t);
  const a=mix(w/2,start[0],s),b=mix(h*.421,start[1],s);
  const reach=.001+smooth(.63,3.3,t)*2.65;
  for(let j=-14;j<=14;j++){
    ctx.beginPath();
    for(let i=-110;i<=110;i++){
      const u=i/110,v=reach*u;
      const [x,y]=cam.project(...river(v));
      const k=Math.abs(u),lift=Math.sin(7*v+j*.25-t*3);
      ctx.lineTo(x+(a-start[0])*(1-k)+j*h*.0018*Math.sin(6*v),
        y+(b-start[1])*(1-k)+h*.0016*j*(.74+lift*.52)*Math.min(1,k*7));
    }
    ctx.globalAlpha=end*(j===0?.9:.14+.08*Math.sin(j*7))*(.34+.66*s);
    ctx.strokeStyle=j%3?'#ffc05f':'#ffec98';ctx.lineWidth=j===0?2:.65;ctx.stroke();
  }
  ctx.restore();
}
// A small two-masted silhouette on the river segment just below the atlas anchor.
// Coordinates are in model space, projected by the terrain camera on every frame.
function sail(t,cam){
  const alpha=smooth(4.95,5.7,t)*(1-smooth(8.08,8.76,t));
  if(alpha<=0)return;
  const u=.25+(t-4.95)*.107;
  const x=mix(-.0765,.0646,u), y=mix(.018,-.099,u);
  const point=(a,b,z)=>cam.project(x+.001*(.77*a+.64*b),y+.001*(-.64*a+.77*b),.001*z);
  const poly=(color,...vertices)=>{
    ctx.beginPath();for(const vertex of vertices)ctx.lineTo(...point(...vertex));
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  };
  ctx.save();ctx.globalAlpha=alpha;
  for(let i=0;i<30;i++){
    const [a,b]=point(-3+Math.sin(i*44+t*4)*5,0,-i*1.25);
    ctx.fillStyle=i<7?'#1c211e91':'#aa391d77';
    ctx.fillRect(a-(30-i)*.45,b,(30-i)*.9,.8);
  }
  for(const side of [-1,1])poly('#ffedb580',[-20,3*side,0],[-75,12*side,0],[-30,4*side,0]);
  poly('#291f19',[-28,0,9],[-21,4,0],[20,4,0],[30,0,9],[19,0,6],[-16,0,6]);
  poly('#8d4b25',[-26,0,7],[27,0,7],[22,2,5],[-22,2,5]);
  poly('#221b14',[-22,1,7],[-19,1,12],[-8,1,12],[-4,1,7]);
  for(const [pos,height,width] of [[14,31,13],[-5,49,19]]){
    poly('#231b15',[pos,0,5],[pos+1,0,5],[pos+.5,0,height],[pos-.5,0,height]);
    poly('#be3920',[pos,0,height],[pos,0,height-3],[pos-11,Math.sin(7*t),height-2+Math.sin(5*t)]);
    function cloth(i,s){
      const f=i/7;
      return [pos+(s-.47)*width*(1-.35*f)+Math.sin(f*Math.PI)*3,
        (s-.5)*width*(-.64)+.8*Math.sin(t*4+f*2)*s,10+(height-15)*f+2*s];
    }
    for(let i=0;i<7;i++){
      poly(i<2?'#912a13':'#c3461d',cloth(i,0),cloth(i,1),cloth(i+1,1),cloth(i+1,0));
      poly('#622311',cloth(i,0),cloth(i,1),cloth(i+.135,1),cloth(i+.135,0));
      poly('#f28b36',cloth(i,.90),cloth(i,1),cloth(i+1,1),cloth(i+1,.9));
    }
  }
  ctx.restore();
}
function nearShot(t){
  const cam=cameraAt(renderGround?t:t>3?12:t,w,h);
  ctx.clearRect(0,0,w,h);
  const reveal=smooth(1.55,3.46,t);
  if(renderGround&&reveal)renderGround(t,cam);
  if(!renderGround||reveal<1){
    ctx.globalAlpha=renderGround?1-reveal:1;ctx.drawImage(book,0,0,w,h);ctx.globalAlpha=1;
  }
  if(!renderGround&&t>1.55){
    ctx.fillStyle="#06171abf";ctx.fillRect(0,0,w,h);
    ctx.beginPath();for(const p of path)ctx.lineTo(...cam.project(...p));
    ctx.lineWidth=3;ctx.strokeStyle='#ffd184';ctx.stroke();
  }
  threads(t,cam);
  if(t<3.3)writeVerse(t,cam);
  if(t<10){
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const [a,b,r] of dots){
      const v=(b+1-t*.028*r)%1;
      ctx.globalAlpha=(.2+.65*r)*(1-smooth(8,10,t))*(.5+.5*Math.cos(4*t+300*a));
      disk(ctx,(a+.02*Math.sin(t*r+b*82))*w,v*h,.35+r*1.13,'#ffd078');
    }
    ctx.restore();
  }
  if(renderGround)sail(t,cam);
}
function paint(sec){
  t=Math.min(endOfFilm,Math.max(0,sec));ctx.clearRect(0,0,w,h);
  compose(t);
  if(playing)music.sync(t);
  slider.value=t;slider.style.setProperty('--pct',t/endOfFilm*100+'%');
  $('now').textContent=clockText(t);enter.hidden=t>0||playing||!ready;
  const ix=[0,4,20,40,57,68,76,83].findLastIndex(s=>s<=t);
  chapters.forEach((btn,i)=>btn.setAttribute('aria-current',i===ix));
  if(t===endOfFilm&&playing)pause();
  const label=playing?'暂停':t===endOfFilm?'重播':reduced.matches||!renderGround?'下一幕':'播放';
  if(toggle.getAttribute('aria-label')!==label){
    toggle.setAttribute('aria-label',label);
    toggle.innerHTML=playing?'Ⅱ':t===endOfFilm?'↺':'▷';
  }
}
function tick(now){
  if(!playing)return;
  paint(t+Math.max(0,now-last)/1000);last=now;
  if(playing)frame=requestAnimationFrame(tick);
}
function checkpoint(){
  if(hostFrame?.hasAttribute('data-ready'))hostFrame.checkpoint?.(t);
}
function pause(save=true){
  music.mute();playing=false;cancelAnimationFrame(frame);
  toggle.setAttribute('aria-label',t===endOfFilm?'重播':reduced.matches||!renderGround?'下一幕':'播放');
  toggle.innerHTML=t===endOfFilm?'↺':'▷';
  if(save)checkpoint();
}
function seek(x,save=true){pause(false);paint(x);if(save)checkpoint()}
function play(){
  if(!ready)return;
  if(playing){pause();return}
  if(reduced.matches||!renderGround){seek(stops.find(([sec])=>sec>t)?.[0]||0);return}
  music.resume();playing=true;last=performance.now();paint(t===endOfFilm?0:t);frame=requestAnimationFrame(tick);
}
enter.onclick=toggle.onclick=play;
slider.oninput=()=>seek(+slider.value,false);
slider.onchange=checkpoint;
slider.onpointerdown=pause;
for(const btn of chapters)btn.onclick=()=>seek(+btn.dataset.t);
$('details').onclick=()=>{pause();dialog.showModal()};
window.addEventListener('keydown',e=>{
  if($('shot').open||$('passage').open||dialog.open||$("list").open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(t+(e.key==='ArrowLeft'?-.25:.25))}
  if(e.key==='Escape')hostFrame?hostFrame.leave():seek(endOfFilm);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
window.addEventListener('resize',resize);
function fallback(){
  renderGround=null;pause();enter.textContent='下一幕';$('status').textContent='图形加速不可用，已切换为静态分镜。';resize();
}
mountains.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
function mode(){
  pause();enter.innerHTML=reduced.matches||!renderGround?'下一幕':'<span>▷</span> 入梦';
  paint(t);
}
reduced.addEventListener('change',mode);
(async()=>{
  const img=new Image();img.src=D.field;
  await Promise.allSettled([makeMap(),document.fonts.load('60px Verse'),document.fonts.load('38px Brush')]);
  try{await img.decode();renderGround=terrain(mountains,img)}
  catch(e){console.warn(e);fallback()}
  ready=true;resize();mode();
  const at=Number(hostFrame?.dataset.at??history.state?.dreamAt);
  if(Number.isFinite(at)&&at>0)seek(at);
  if(renderGround&&!t)renderGround(0,cameraAt(0,w,h));
  if(hostFrame?.isConnected){
    hostFrame.loaded();
    if(hostFrame.dataset.start==='play'&&!document.hidden&&!reduced.matches&&renderGround)play();
  }
})();
$('finish').href=atlas+'#world=280';
$('again').onclick=()=>{seek(0);if(!reduced.matches&&renderGround)play()};
const stops=[[0,'卷首','字成江'],[8,'江上','山河起'],...acts.map((a,i)=>[cue[i]+3,a.year+' 年',a.title]),[90,'卷尾','青山依旧']];
$('stops').innerHTML=stops.map(([at,year,name])=>'<button value="'+at+'"><small>'+year+'</small>'+name+'<time>'+clockText(at)+'</time></button>').join('');
$('scenes').onclick=()=>{
  pause();
  const ix=t<4?0:t<20?1:t>=83?stops.length-1:2+current(t);
  const items=[...$('stops').children];
  items.forEach((item,j)=>item.setAttribute('aria-current',ix===j));
  $('list').showModal();items[ix].focus();
};
$('stops').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  $('list').close();seek(+btn.value);
};
for(const link of [skip,$('cite'),$('finish')]){
  link.addEventListener('click',e=>{
    if(hostFrame){
      e.preventDefault();pause();
      if(link.id==='cite')readPassage(link.hash);
      else hostFrame.leave(link.hash,t);
      return;
    }
    pause();history.replaceState({dreamAt:t},'',location.href);
    if(window.standalone){
      e.preventDefault();location.hash=link.hash;location.reload();
    }
  });
}

// The parent owns navigation and disposal. A passage can be read in place.
if(hostFrame){
  const leave=$('leave');
  leave.hidden=false;
  document.querySelector('h1').hidden=true;
  leave.textContent='← '+hostFrame.dataset.back;
  leave.onclick=()=>hostFrame.leave();
  hostFrame.dispose=()=>{
    pause(false);music.close();
    if(renderGround)mountains.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  };
  $('returnScene').onclick=()=>$('passage').close();
  $('chapterLink').onclick=e=>{e.preventDefault();hostFrame.leave(e.currentTarget.hash,t,e.currentTarget.dataset.range)};
}
if(hostFrame?.share){
  const share=$('shareShot'),link=$('shotLink'),note=$('shotNote');
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  share.hidden=false;
  share.onclick=()=>{
    pause();
    const index=current(t);
    const title=t>=83?'青山依旧':index<0?(t<4?'字成江':'山河起'):acts[index].title;
    $('shotTitle').textContent=clockText(t)+'　'+title;
    link.value=hostFrame.share(t);
    note.textContent=local?'当前是本机预览地址，仅在这台设备上可用。':'打开后停在这一刻，可继续播放或查原段。';
    $('shot').showModal();
  };
  link.onclick=()=>link.select();
  $('copyShot').onclick=async()=>{
    try{await navigator.clipboard.writeText(link.value);note.textContent=local?'已复制本机预览链接。':'已复制镜头链接。'}
    catch{link.focus();link.select();note.textContent='请手动复制上方已选中的链接。'}
  };
}
async function readPassage(hash){
  const [chapter,para]=hash.slice(6).split('.').map(Number);
  const key='reading/'+String(chapter).padStart(3,'0');
  const reading=$('passage'),body=$('excerpt');
  $('reference').textContent='《三国演义》　原文 · 第 '+para+' 段';
  $('chapterTitle').textContent='第 '+chapter+' 回';
  $('chapterLink').href=hash;
  delete $('chapterLink').dataset.range;
  body.textContent='翻卷中…';
  reading.showModal();
  try{
    const book=parent.Folio?.[key]??await (await fetch('../data/'+key+'.json')).json();
    if(!reading.open||$('chapterLink').hash!==hash)return;
    const at=book.paragraphs.findIndex(p=>p.id.endsWith('-p'+String(para).padStart(3,'0')));
    if(at<0)throw Error('Missing paragraph');
    $('chapterTitle').textContent='第 '+chapter+' 回　'+book.title;
    body.replaceChildren(...book.paragraphs.slice(Math.max(0,at-1),at+2).map(line=>{
      const p=document.createElement('p');p.textContent=line.text;p.id=line.id;
      if(line===book.paragraphs[at]){
        p.setAttribute('aria-current','true');
        const quote=acts.find(a=>a.source===line.id)?.quote;
        const start=quote?line.text.indexOf(quote):-1;
        if(start>=0){
          $('chapterLink').dataset.range=chapter+'.'+para+'.'+start+'.'+quote.length;
          const mark=document.createElement('mark');mark.textContent=quote;
          p.replaceChildren(line.text.slice(0,start),mark,line.text.slice(start+quote.length));
        }
      }
      return p;
    }));
    const focus=body.querySelector('mark')||body.querySelector('[aria-current]');
    body.scrollTop+=focus.getBoundingClientRect().top-body.getBoundingClientRect().top-body.clientHeight*.36;
  }catch{body.textContent='原段暂时无法打开，可点「读全回」或返回这一幕。'}
}
