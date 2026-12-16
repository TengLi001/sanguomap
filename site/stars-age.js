// Interpretive chapter colours, never used as evidence for an event or a lifespan.
(function(root){
 const eras=[
  [184,'桃园初晓','#101738','#3d69b4','#ee9b91','#ffe4be',-.35],
  [197,'中原逐鹿','#180f2b','#a73755','#fa793f','#ffd199',-.12],
  [207,'大江东去','#031931','#15799d','#3ee6c1','#d0fff7',.28],
  [219,'故人零落','#1e1129','#94345c','#e76737','#ffbc77',.49],
  [234,'秋深五丈','#090f29','#463e95','#9c8af7','#c9e7ff',.13],
  [252,'江山归一','#092133','#396b92','#ffb359','#fff2b7',-.45]
 ];
 const jungle=[225,'泸水云深','#031e26','#106858','#86cfa0','#ffe699',.38];
 const era=year=>year===225?jungle:eras.findLast(row=>row[0]<=year)||eras[0];
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const ink=a=>'rgb('+a.join(',')+')';
 const clamp=n=>Math.min(1,Math.max(0,n));
 const TAU=Math.PI*2;
 function random(seed){return ()=>((seed=seed*16807%2147483647)/2147483647)}
 function texture(w,h,mode){
  const rnd=random(74893),cell=Float32Array.from({length:65536},()=>rnd()-.5);
  function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,t=a*a*(3-2*a),u=b*b*(3-2*b),k=(i+j*256)&65535;
   return ((1-t)*cell[k]+t*cell[(k+1)&65535])*(1-u)+((1-t)*cell[(k+256)&65535]+t*cell[(k+257)&65535])*u;
  }
  const field=new Float32Array(w*h*3),portrait=h>w;
  for(let i=0,k=0;i<h;i++)for(let j=0;j<w;j++,k+=3){
   const x=(j/w-(mode||portrait?.5:.63))*3.6,y=(i/h-(portrait?.32:.39))*(portrait?5.8:3.45);
   const f=noise(x*.94,y*1.4),g=noise(x*2+9,y*2+8);
   let n=0;
   for(let s=3,a=.55;s<520;s*=2,a*=.71)n+=noise(x*s+f*2,y*s+g)*a;
   field[k]=y+.3*f+.24*g+.19*n+.11*Math.sin(4*x);
   field[k+1]=n;field[k+2]=f-g;
  }
  return field;
 }
 function landscape(c,w,h,row,cinema,portrait){
  const rand=random(7709),[, ,base,sky,fire,bright]=row;
  const night=rgb(base),tint=rgb(fire),dark=[2,10,22];
  const horizon=h*(portrait?.615:.812),sx=w*(portrait?.68:cinema?.76:.8);
  const fog=c.createLinearGradient(0,horizon-h*.32,0,horizon);
  fog.addColorStop(0,fire+'00');fog.addColorStop(.71,fire+'44');fog.addColorStop(1,bright+'de');
  c.fillStyle=fog;c.fillRect(0,0,w,horizon);
  function roof(x,y,r){
   c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x-.7*r,y+.15*r,x,y-.44*r);c.quadraticCurveTo(x+.7*r,y+.15*r,x+r,y);
   c.lineTo(x+.64*r,y+.13*r);c.lineTo(x-.64*r,y+.13*r);c.fill();
  }
  function tower(x,y,r,count){
   c.fillRect(x-r*.7,y-1.4*r,r*1.4,1.8*r);
   for(let j=0;j<count;j++){
    y-=r*.55;c.fillRect(x-r*.55,y,r*1.1,r*.72);roof(x,y,r);
    c.save();c.fillStyle=bright+'c0';
    for(let z=-3;z<=3;z++)if(rand()<.52)c.fillRect(x+r*z*.14,y+.2*r,.069*r,.15*r);
    c.restore();r*=.86;
   }
   c.fillRect(x-.025*r,y-r,r*.05,r);
  }
  for(let l=0;l<5;l++){
   let a=0,b=0,d=0;
   c.beginPath();c.moveTo(0,horizon);
   const land=ink(mix(mix(night,tint,.7),dark,.15+.21*l));
   for(let x=0;x<=w+1;x++){
    a=a*.97+(rand()-.5)*.008;b=b*.8+(rand()-.5)*.006;d=d*.993+(rand()-.5)*.01;
    const s=x/w,flank=.45+.65*Math.abs(s-.65);
    const y=horizon-h*Math.max(.001,(.224-.044*l+.06*Math.sin(s*17+l*3)+.04*Math.sin(s*34+l)+a+b+d)*flank*(portrait?.62:1));
    c.lineTo(x,y);
   }
   c.lineTo(w,horizon);c.fillStyle=land;c.fill();
   if(l===3){
    const r=Math.min(w/75,h/44),x=w*(cinema?.17:.87);
    c.fillRect(x-r*6,horizon-r*1.6,r*12,r*1.6);
    tower(x,horizon-r,r*1.4,4);
    for(let j of [-4,-2.5,2.5,4])tower(x+j*r,horizon-r,.78*r,2);
   }
  }
  const water=c.createLinearGradient(0,horizon,0,h);
  water.addColorStop(0,ink(mix(night,tint,.36)));water.addColorStop(.62,'#051324');water.addColorStop(1,'#020812');
  c.fillStyle=water;c.fillRect(0,horizon,w,h-horizon);
  for(let i=0;i<3200;i++){
   const t=rand(),x=i%3?rand()*w:sx+(rand()+rand()-1)*w*(.06+.17*t);
   c.globalAlpha=(1-t)*rand()*(i%3?.17:.72);c.fillStyle=i%3?sky:bright;
   c.fillRect(x,horizon+(h-horizon)*t*t,rand()*w*.022,.35+t*1.5);
  }
  c.globalAlpha=1;
  // Small river junks, double curved sails with dark battens.
  for(const [u,v,s] of [[.88,.044,1],[.915,.025,.52],[.69,.012,.32],[.64,.017,.4]]){
   c.save();c.translate(w*u,horizon+h*v);const r=s*Math.min(w/35,h/19);c.scale(r,r);
   c.fillStyle='#020a14';c.beginPath();c.moveTo(-1,-.28);c.quadraticCurveTo(0,-.11,1,-.35);c.lineTo(.7,0);c.lineTo(-.7,0);c.fill();
   for(const [x,m] of [[0,1],[.55,.61]]){
    c.save();c.translate(x,-.2);c.scale(m,m);c.fillRect(-.016,-1.85,.032,2);
    c.beginPath();c.moveTo(0,-1.7);c.quadraticCurveTo(-.67,-1.28,-.71,-.25);c.lineTo(.22,-.31);c.closePath();c.fill();
    c.clip();c.fillStyle=fire+'59';for(let t=.33;t<1.6;t+=.18)c.fillRect(-.74,-t,1,.018);
    c.restore();
   }
   c.fillStyle=bright;c.fillRect(-.45,-.29,.06,.055);c.restore();
  }
 }
 function paint(canvas,dust,row,cinema){
  const w=canvas.width,h=canvas.height,c=canvas.getContext('2d'),im=c.createImageData(w,h);
  const [, ,base,sky,fire,bright,tilt]=row,b=rgb(base),s=rgb(sky),f=rgb(fire),p=rgb(bright);
  const lut=Array.from({length:512},(_,i)=>i<224?mix(b,s,i/224):i<388?mix(s,f,(i-224)/164):mix(f,p,(i-388)/124));
  const rnd=random(4428),portrait=h>w;
  for(let i=0,k=0,q=0;i<h;i++)for(let j=0;j<w;j++,k+=3,q+=4){
   const x=(j/w-(cinema||portrait?.5:.63))*3.6,y=dust[k],n=dust[k+1],g=dust[k+2];
   const d=y-tilt*x+.21*Math.cos(2.4*x+tilt*4)+.11*x*x;
   const broad=Math.exp(-d*d*1.31),band=Math.exp(-d*d*10);
   const lane=clamp(Math.abs(d+.075+g*.14+n*.11)*10);
   const v=(114+216*n+g*55)*broad+(133+318*n)*band*(.14+.86*lane)+26*n+13;
   const t=lut[Math.max(0,Math.min(511,Math.floor(v)))];
   for(let z=0;z<3;z++)im.data[q+z]=t[z];
   im.data[q+3]=255;
  }
  c.putImageData(im,0,0);
  c.globalCompositeOperation='lighter';
  for(let j=0;j<w*h/51;j++){
   const x=rnd()*w,y=rnd()*h*.81,r=.2+Math.pow(rnd(),9)*1.24;
   c.globalAlpha=(.1+.8*rnd())*clamp((.76-y/h)*5);
   c.fillStyle=j%4?'#b0d6fe':bright;
   c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
   if(r>1.415){
    const gl=c.createRadialGradient(x,y,0,x,y,7);
    gl.addColorStop(0,bright+'a0');gl.addColorStop(1,bright+'00');
    c.fillStyle=gl;c.fillRect(x-9,y-9,18,18);
    c.fillRect(x-5,y-.35,10,.7);c.fillRect(x-.32,y-5,.64,10);
   }
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  landscape(c,w,h,row,cinema,portrait);
 }
 function create(shell){
  const layer=document.createElement('div');layer.className='ageNight';layer.setAttribute('aria-hidden','true');
  layer.innerHTML='<canvas></canvas><canvas></canvas><div class="ageVault"></div><div class="ageMoon"></div>';
  shell.querySelector('.starNight').append(layer);
  const spark=document.createElement('div'),rand=random(317);
  spark.className='ageSparks';
  for(let i=0;i<105;i++){
    const point=document.createElement('i');
    point.style.cssText='top:'+rand()*69+'%;left:'+rand()*100+'%;animation-delay:-'+rand()*8+'s';
    spark.append(point);
  }
  layer.append(spark);
  const pair=layer.querySelectorAll('canvas');
  let pending=0,dust,width,height,film,active,year=184,top=0;
  function draw(){
   pending=0;
   const w=layer.clientWidth,h=layer.clientHeight;
   if(!w||!h||!shell.classList.contains('skyOpen'))return;
   const cinema=shell.classList.contains('ageFilm'),row=era(year);
   const change=width!==w||height!==h||cinema!==film;
   if(!change&&row===active)return;
   const scale=Math.min(1.7,1536/w,1350/h);
   if(change){
    width=w;height=h;film=cinema;
    dust=texture(Math.round(w*scale),Math.round(h*scale),cinema);
   }
   const next=pair[1-top];
   next.width=Math.round(w*scale);next.height=Math.round(h*scale);
   paint(next,dust,row,cinema);
   next.classList.toggle('immediate',change||!active);
   pair[top].classList.toggle('immediate',change||!active);
   next.style.opacity=1;pair[top].style.opacity=0;
   active=row;top=1-top;
  }
  const queue=()=>{if(!pending)pending=requestAnimationFrame(draw)};
  const resize=new ResizeObserver(queue);
  function set(y){
   if(!active)resize.observe(layer);
   year=y;
   const t=(y-184)/96,row=era(y),style=layer.style;
   style.setProperty('--arc',t*146+'deg');
   style.setProperty('--luna',row[5]);
   style.setProperty('--shade',row[2]);
   style.setProperty('--phase',(t*2-1)*126+'%');
   style.setProperty('--rise',Math.sin(t*Math.PI)*-9+'%');
   style.setProperty('--sweep',18+63*t+'%');
   queue();
  }
  function clear(){
   resize.disconnect();cancelAnimationFrame(pending);pending=0;active=null;dust=null;width=0;
   for(const c of pair)c.width=0;
  }
  return {set,clear};
 }
 if(typeof module==='object')module.exports={eras,era};else root.StarAge={eras,era,create};
})(globalThis);

// Light follows the documented event. A return to an earlier page unwinds its passage.
if(typeof window!=='undefined')window.StarPassage=function(shell,model,motion){
 const plane=document.createElement('canvas');plane.className='ageLight';plane.setAttribute('aria-hidden','true');
 shell.append(plane);
 let frame=0,previous,request=0;
 function cancel(){
  cancelAnimationFrame(frame);cancelAnimationFrame(request);frame=request=0;
  plane.hidden=true;plane.width=0;
 }
 function clear(){cancel();previous=null}
 function visit(view,film){
  cancel();
  const last=previous;
  previous=view;
  if(motion.matches||!view.scene||shell.classList.contains('circleOpen'))return;
  const direction=view.order<(last?.order??-1)?-1:1;
  // Coalesce high frequency range input before measuring labels.
  request=requestAnimationFrame(()=>{
   if(shell.classList.contains('circleOpen')||motion.matches)return;
   const w=shell.clientWidth,h=shell.clientHeight;
   const r=shell.getBoundingClientRect(),scale=Math.min(1.5,devicePixelRatio);
   const targets=[];
   for(const el of shell.querySelectorAll('.skyPlot [data-star]')){
    const id=el.dataset.star,kind=view.states.get(id),debut=model.debuts.get(id)?.order,death=model.deaths.get(id)?.order;
    let type;
    if(kind==='death')type='set';
    else if(debut===view.order)type='rise';
    else if(kind==='present')type='shine';
    else if(kind==='indirect')type='echo';
    else if(last&&last.scope===view.scope){
     const lo=Math.min(view.order,last.order),hi=Math.max(view.order,last.order);
     if(death>lo&&death<=hi&&death!==last.order)type=direction===1?'set':'rise';
     else if(debut>lo&&debut<=hi&&debut!==last.order)type=direction===1?'rise':'set';
    }
    if(!type)continue;
    const b=el.getBoundingClientRect(),x=b.left+b.width/2-r.left,y=b.top+b.height/2-r.top;
    targets.push({x,y,type,full:view.scene.roles.has(id),color:type==='set'?'#ff9956':type==='echo'?'#b1eaff':model.people.get(id).color});
   }
   if(!targets.length)return;
   plane.width=w*scale;plane.height=h*scale;plane.hidden=false;
   const c=plane.getContext('2d');c.scale(scale,scale);c.globalCompositeOperation='lighter';
   const start=performance.now(),unit=Math.min(w,h)*(film?.29:.19);
   function paint(now){
    if(motion.matches||shell.classList.contains('circleOpen')||now-start>3100){cancel();return}
    c.clearRect(0,0,w,h);
    for(const [j,{x,y,type,color,full}] of targets.entries()){
     const t=Math.min(1,(now-start-55*j)/(full?2550:1680));
     if(t<=0||t>=1)continue;
     const exit=type==='set',entry=type==='rise',dim=full?1:.35;
     const u=exit?t:1-t,phase=Math.max(0,(u-.17)/.83),drift=phase*phase;
     const vx=(x>w*.62?-.64:.64)*unit,vy=unit*1.38;
     const dx=(entry||exit)?vx*drift:0,dy=(entry||exit)?vy*drift:0;
     c.save();c.translate(x,y);
     c.globalAlpha=dim*Math.sin(t*Math.PI)*.84;c.strokeStyle=color;
     for(let k=0;k<2;k++){
      c.lineWidth=k?.55:1.1;
      c.beginPath();c.arc(0,0,6+unit*(k?.63:.82)*(1-(1-t)**3),0,Math.PI*2);c.stroke();
     }
     if(entry||exit){
      const tail=c.createLinearGradient(0,0,dx||1,dy||1);
      tail.addColorStop(0,color+'00');tail.addColorStop(.75,color);tail.addColorStop(1,'#fff5cc');
      c.fillStyle=tail;c.beginPath();c.moveTo(0,0);c.lineTo(dx-1.5,dy);c.lineTo(dx+1.5,dy);c.fill();
     }
     const radius=unit*(full?.49:.28),g=c.createRadialGradient(dx,dy,0,dx,dy,radius);
     g.addColorStop(0,'#ffffdd');g.addColorStop(.05,color);g.addColorStop(.26,color+'44');g.addColorStop(1,color+'00');
     c.fillStyle=g;c.fillRect(dx-radius,dy-radius,2*radius,2*radius);
     c.fillStyle=color;
     for(let i=0;i<(full?86:19);i++){
      const a=i*2.399963,dist=unit*(.16+(i*47%101)/118)*(entry?1-t:t);
      const size=(1+i%4)*.51;
      const f=(i%21)/21;
      const px=dx*f+Math.cos(a)*dist*(exit?.38:1),py=dy*f+Math.sin(a)*dist*(exit?.25:.7);
      c.fillRect(px,py,size,size);
     }
     c.restore();
    }
    frame=requestAnimationFrame(paint);
   }
   frame=requestAnimationFrame(paint);
  });
 }
 return {visit,clear};
};
