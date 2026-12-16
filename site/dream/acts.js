// Cue points are absolute times. Recompute camera, particles and citations on seek.
const acts=World.stories;
const cue=[20,26,32,40,51,57,63,68,76],zooms=[1.28,2.2,3.1,4.3,4.8,5.5,4.5,2.3,1.12];
const vertical=()=>w<=700&&w<h;
function current(t){return cue.findLastIndex(at=>at<=t)}
function framing(t,base){
  let frame=base;
  acts.forEach(({place},i)=>{
    const u=smooth(cue[i]-.8,cue[i]+1.8,t);
    if(!u)return;
    const [x,y]=P[place],unit=zooms[i]*Math.min(w/17.2,h/16.9);
    const aim=vertical()?[x,y-h*.17/unit,unit]:[x-w*.165/unit/.85,y-h*.025/unit,unit];
    frame=frame.map((v,j)=>mix(v,aim[j],u));
  });
  return frame;
}
function sign(x,y,txt,tint='#ffe4aa'){
  ctx.save();ctx.font=(vertical()?15:20)+'px '+serif;ctx.textAlign='center';ctx.fillStyle=tint;
  ctx.strokeStyle='#061c21de';ctx.lineWidth=4;ctx.strokeText(txt,x,y);ctx.fillText(txt,x,y);ctx.restore();
}
function beacon(x,y,t,tint){
  ctx.save();ctx.translate(x,y);ctx.strokeStyle=tint;ctx.lineWidth=1.3;
  for(let i=0;i<3;i++){
    const phase=(t*.43+i/3)%1;ctx.save();ctx.globalAlpha*=(1-phase)*.85;
    ctx.beginPath();ctx.arc(0,0,9+phase*51,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  halo(0,0,43,tint,.81);disk(ctx,0,0,5,'#fff3cd');ctx.restore();
}
function haze(tint){
  const g=vertical()?ctx.createLinearGradient(0,h*.33,0,h*.87):ctx.createLinearGradient(0,0,w*.63,0);
  g.addColorStop(0,vertical()?'#05151800':tint);g.addColorStop(1,vertical()?tint:'#05151800');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}
function flare(x,y,size,q,wind){
  ctx.save();ctx.globalCompositeOperation='lighter';
  halo(x,y,size,'#f34310',.65);
  for(let j=0;j<70;j++){
    const [a,b,r]=dots[j],f=(a+q*(.21+r*.34))%1;
    ctx.save();ctx.globalAlpha*=(1-f)**1.4;
    const X=x+size*((b-.5)*(.76-.65*f)+wind*f+.07*Math.sin(9*f+14*r)),Y=y-size*f*(.6+.75*r);
    halo(X,Y,size*.11*(1-f)+2,r<.75?'#ff5914':'#ffd261',.78);
    disk(ctx,X,Y,1.7*r,'#ffda75');ctx.restore();
  }
  ctx.restore();
}
function north(i,q,view,x,y){
  if(i===0){
    // Emblematic lights, not claims about the positions of individual forces.
    for(const [a,b,r] of dots.slice(0,105)){
      const k=smooth(a*3.7,a*3.7+.83,q);
      if(!k)continue;
      const X=x+Math.cos(b*6.28)*a*w*.31,Y=y+Math.sin(b*6.28)*a*h*.26;
      const [left,top]=view.project(92.8125,45.08903556);
      if(!mapInk.isPointInPath(World.shore,(X-left)*W/(36.5625*.85*view.unit),(Y-top)*H/(25.77789221*view.unit),'evenodd'))continue;
      halo(X,Y,(8+12*r)*k,'#ff9425',.69);
      disk(ctx,X,Y,(1+r*1.6)*k,'#ffe696');
    }
  }else if(i===1){
    for(let n=0;n<7;n++)flare(x+(n-3)*14,y+Math.sin(n*4)*9,28+18*Math.cos(n),q+n,.47);
  }else{
    for(const side of [-1,1]){
      const color=side>0?'#ff9f62':'#9cdcef';
      const gap=(vertical()?62:100)-smooth(.3,4.6,q)*32;
      for(let j=0;j<110;j++){
        const [a,b,r]=dots[j],f=(a-.5)*Math.min(w*.56,460);
        const X=x+f,Y=y+side*(gap+f*f*.0015+b*32+Math.sin(q*2+r)*4);
        halo(X,Y,9,color,.7);disk(ctx,X,Y,1.35,color);
      }
      sign(x,y+side*(gap+57),side<0?'袁 绍':'曹 操',color);
    }
  }
}
let rendered=-1;
function animateAct(t,view){
  const i=current(t),panel=$('tale');
  if(i<0){panel.hidden=true;rendered=-1;skip.href=atlas+'#world=184';return}
  const act=acts[i],q=t-cue[i],alpha=smooth(0,1.04,q)*(1-smooth(-.85,0,t-(cue[i+1]??83)));
  const [x,y]=view.project(...P[act.place]);
  if(rendered!==i){
    panel.dataset.id=act.id;
    panel.querySelector('h2').textContent=act.title;
    panel.querySelector('span').textContent=act.year+' 年　·　'+P[act.place][2];
    panel.querySelector('p').textContent=act.quote;
    $('cite').textContent=hostFrame?'第 '+act.chapter+' 回 · 读原段　↗':'读第 '+act.chapter+' 回　↗';
    $('cite').href=atlas+'#read='+act.chapter+'.'+act.para;
    skip.href=atlas+(i===3?'#river='+D.station:'#world='+act.year+'&at='+act.place);
    rendered=i;
  }
  panel.hidden=alpha<.01;panel.style.opacity=alpha;
  ctx.save();ctx.globalAlpha=alpha;haze('#031317f5');
  if(i<3)north(i,q,view,x,y);
  if(i===3&&renderGround){ctx.restore();return}
  if(i===3)flare(x,y,115,q,.65);
  if(i===4||i===5)midRiver(i,q,view,x,y);
  if(i>=6)memories(i,q,view,x,y);
  if(i!==7)beacon(x,y,q,'#ffbe61');
  sign(x,y-26,P[act.place][2]);
  ctx.restore();
}
// A second pass over the opening bend. The fire, reflections and embers use
// scene time only, so the same fleet reappears when the reader winds back.
function evening(t,weight){
  const near=smooth(41,43.8,t)*(1-smooth(48.25,50.5,t));
  const at=6.65+(t-45)*.17;
  const cam=cameraAt(mix(10.7,at,near),w,h);
  renderGround(at,cam,weight);
  const ignite=smooth(43.6,46.2,t);
  ctx.save();ctx.globalAlpha=near;
  const maxSize=Math.min(1,h/740);
  for(let j=20;j>=0;j--){
    const f=j/21;
    const u=-.19+f*.54+(t-43)*.016;
    const [x,y,d]=cam.project(...river(u));
    const k=maxSize*.5/d;
    const X=x+Math.sin(j*34)*k*14,Y=y+Math.cos(j*7)*k*5;
    const heat=smooth(43.75+f*2.4,44.45+f*2.4,t);
    if(heat){
      ctx.save();ctx.globalAlpha*=heat;
      halo(X,Y,k*82,'#e6390c',.15);
      for(let n=0;n<35;n++){
        const len=(35-n)*k*.73,dx=Math.sin(n*61+5*t)*len*.5;
        ctx.fillStyle='rgba(255,128,38,'+(.7-n*.019)+')';
        ctx.fillRect(X+dx-len/2,Y+(n+2)*k*1.32,len,1.15);
      }
      ctx.restore();
    }
    ctx.save();ctx.translate(X,Y);ctx.scale(k,k);
    ctx.fillStyle='#170f16';ctx.beginPath();ctx.moveTo(-20,-6);ctx.lineTo(20,-6);ctx.lineTo(13,1);ctx.lineTo(-14,1);ctx.fill();
    ctx.fillRect(-1,-37,2,34);
    ctx.fillStyle=heat>.25?'#57231b':'#e8b27c';ctx.beginPath();ctx.moveTo(-10,-29);
    ctx.lineTo(6,-35);ctx.quadraticCurveTo(14,-23,10,-11);ctx.lineTo(-10,-9);ctx.quadraticCurveTo(-6,-18,-10,-29);ctx.fill();
    ctx.strokeStyle='#36151b';
    for(let n=0;n<4;n++){ctx.beginPath();ctx.moveTo(-9,-28+5*n);ctx.lineTo(9,-31+5*n);ctx.stroke()}
    ctx.restore();
    if(heat>0){ctx.save();ctx.globalAlpha*=heat;flare(X,Y-6*k,k*(32+11*Math.sin(j*12)),t+j,.56);ctx.restore()}
  }
  ctx.globalCompositeOperation='lighter';
  for(const [a,b,r] of dots){
    const life=(b+t*(.12+r*.25))%1;
    ctx.globalAlpha=near*ignite*(1-life)*r;
    const x=w*.5+(a-.48)*w*.57+life*w*.28,y=h*(.64-life*.64);
    disk(ctx,x,y,1+r,'#ff9940');
  }
  ctx.restore();
}
function midRiver(i,q,view,x,y){
  const km=course.berth(acts[i].place);
  const point=s=>{const p=course.at(km+s);return view.project(p.lng,p.lat)};
  if(i===4){
    const u=smooth(0,4.6,q);
    ctx.save();ctx.beginPath();
    for(let j=0;j<=80;j++)ctx.lineTo(...point(1.9*(1-u*j/80)));
    ctx.strokeStyle='#fff4ce';ctx.lineWidth=3;ctx.shadowColor='#aadcff';ctx.shadowBlur=14;ctx.stroke();
    for(let j=0;j<8;j++){
      const [a,b]=point(1.9*(1-u)+j*.097);
      ctx.fillStyle='#fff6d6';ctx.beginPath();ctx.moveTo(a-6,b-2);ctx.lineTo(a+3,b-14);ctx.lineTo(a+5,b-2);ctx.fill();
    }
    ctx.restore();halo(x,y,140,'#d84521',.57*smooth(3,5,q));
  }else{
    for(let n=0;n<16;n++){
      const f=smooth(n*.19,n*.19+.58,q);
      const [a,b]=point(.65-n*.12);
      ctx.save();ctx.globalAlpha*=f;flare(a,b+16,21+13*Math.sin(n),n+q,-.56);ctx.restore();
    }
  }
}
function spark(x,y,r,tint){
  ctx.save();ctx.translate(x,y);ctx.fillStyle=tint;ctx.beginPath();
  for(let n=0;n<8;n++){
    const d=n%2?.12*r:r;
    ctx.lineTo(Math.cos(n*Math.PI/4)*d,Math.sin(n*Math.PI/4)*d);
  }
  ctx.fill();ctx.restore();
}
function memories(i,q,view,x,y){
  ctx.save();
  if(i===6){
    const reach=1-smooth(0,2.8,q);
    const a=x-reach*78,b=x+reach*78;
    ctx.strokeStyle='#e7cf9177';ctx.beginPath();ctx.moveTo(a,y);ctx.lineTo(b,y);ctx.stroke();
    for(const [X,color] of [[a,'#ffb66f'],[b,'#b7e8ff']]){
      ctx.save();if(X===a)ctx.globalAlpha*=1-smooth(3,4.7,q);
      halo(X,y,75,color,.84);spark(X,y,26,color);ctx.restore();
    }
  }
  if(i===7){
    ctx.fillStyle='#020d21df';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
    for(const [a,b,r] of dots){
      const s=.5+.5*Math.cos(q*r*4+b*7);
      disk(ctx,a*w,b*h,.28+r*1.24,'#cdeaff');
      if(r>.8)halo(a*w,b*h,4+s*9,'#68addf',.18+s*.27);
    }
    const fall=smooth(2.4,5.15,q);
    const star=u=>[x+(1-u)*w*.16,y-(1-u)*h*.20];
    const [X,Y]=star(fall);
    ctx.save();ctx.globalAlpha*=1-smooth(5.15,6.75,q);
    if(fall){
      const [sx,sy]=star(Math.max(0,fall-.47));
      const tail=ctx.createLinearGradient(sx,sy,X,Y);tail.addColorStop(0,'#ffbb7100');tail.addColorStop(1,'#ffe9af');
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(X,Y);ctx.strokeStyle=tail;ctx.lineWidth=2;ctx.stroke();
    }
    halo(X,Y,95,'#ec8452',.72);halo(X,Y,33,'#ffb350');spark(X,Y,25+6*Math.sin(q*3),'#ffeed3');
    ctx.restore();
    if(q>5)halo(x,y,90,'#ffbf76',.5*(1-smooth(5,7,q)));
    sign(x,y+40,'诸葛亮','#ffe1ab');
  }
  if(i===8){
    const f=smooth(.3,5.5,q);
    for(const [id,colour] of [['luoyang','#8bcbff'],['chengdu','#f69364'],['jianye','#81dfc3']]){
      const [a,b]=view.project(...P[id]);
      halo(a,b,150,colour,(1-f)*.53);
      if(id!=='jianye')sign(a,b-18,P[id][2]);
      for(let j=0;j<28;j++){
        const [r,k,u]=dots[j];
        const angle=k*6.28,radius=(15+r*67)*(1-f);
        const X=mix(a,x,f)+Math.cos(angle+q*.3)*radius,Y=mix(b,y,f)+Math.sin(angle+q*.3)*radius;
        disk(ctx,X,Y,1.3+u,colour);
      }
    }
    halo(x,y,180,'#ffc973',f*.67);
  }
  ctx.restore();
}
function farewell(t){
  const f=smooth(82,83,t);
  if(t<83){ctx.fillStyle='rgba(3,14,20,'+f+')';ctx.fillRect(0,0,w,h);return}
  ctx.clearRect(0,0,w,h);
  if(renderGround){
    const at=6.06+.19*(t-83);
    renderGround(at,cameraAt(at,w,h));
  }else ctx.drawImage(book,0,0,w,h);
  ctx.fillStyle='rgba(3,14,20,'+(1-.82*smooth(83,85,t))+')';ctx.fillRect(0,0,w,h);
  ctx.globalAlpha=smooth(84.3,89,t)*.72;ctx.drawImage(book,0,0,w,h);ctx.globalAlpha=1;
  for(const [u,v,r] of dots){
    disk(ctx,u*w,((v-.012*r*t+2)%1)*h,r*1.2,'#ffdf9e87');
  }
  $('ending').style.opacity=smooth(85,87.5,t);
  rendered=-1;skip.href=atlas+'#world=280';
}
