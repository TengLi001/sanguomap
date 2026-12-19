// Painted elevations. This stage is an illustration, the separate overhead map uses atlas coordinates.
(function(root){
 const tau=Math.PI*2,{sin,cos,abs,pow}=Math;
 const palettes={
  spring:['#0b1235','#32467d','#dc8097','#ffc6a0','#ff9db8'],
  summer:['#030f2b','#056085','#77c5b7','#fed99c','#96ffe7'],
  autumn:['#100f2d','#4b3867','#e17a56','#ffe1a0','#ffac4f'],
  winter:['#04132a','#31557e','#9dc7df','#ffefcc','#e0faff'],
  ember:['#110e20','#652334','#ff5a23','#ffc369','#ff9062']
 };
 const rnd=n=>{const f=sin(n*77.135+7)*14257;return f-Math.floor(f)};
 const ease=t=>{const q=Math.max(0,Math.min(t,1));return q*q*(3-2*q)};
 function noise(n){const k=Math.floor(n);return rnd(k)+(rnd(k+1)-rnd(k))*ease(n-k)}
 function create(canvas){
  const ctx=canvas.getContext('2d',{alpha:false}),mirror=document.createElement('canvas'),land=document.createElement('canvas'),sky=document.createElement('canvas');
  let w,h,u,dpr,level,key,stars=[],moonX,moonY,city,clouds,points=[];
  let mirrorTop=0;
  function resize(){
   const width=canvas.clientWidth,height=canvas.clientHeight;
   if(!width||!height)return false;
   const scale=Math.min(devicePixelRatio||1,2,2100/width);
   if(w===width&&h===height&&dpr===scale)return false;
   w=width;h=height;dpr=scale;u=Math.max(.55,Math.min(w/1050,h/720,1.7));
   for(const a of [canvas,land,sky]){
    a.width=Math.round(w*dpr);a.height=Math.round(h*dpr);a.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
   }
   level=h*(w<h?.596:.649);key=null;
   // Reflections sample only the strip above the shore. Copy in device pixels.
   mirrorTop=Math.max(0,Math.floor((level-(h-level)*1.015-4)*dpr));
   mirror.width=canvas.width;mirror.height=Math.ceil(level*dpr)+1-mirrorTop;
   return true;
  }
  function dot(c,x,y,r,color,a){
   c.globalAlpha=a;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function glow(c,x,y,r,color,a){
   if(r<=0||a<=0)return;
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,color);g.addColorStop(.24,color+'67');g.addColorStop(1,color+'00');
   c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function line(c,x,y,X,Y,color,width,alpha){
   c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function star(x,y,r,color,a){
   if(a<=0)return;
   ctx.save();ctx.globalCompositeOperation='lighter';
   glow(ctx,x,y,r*4,color,a*.68);
   ctx.globalAlpha=a;ctx.fillStyle=color;ctx.beginPath();
   for(let j=0;j<16;j++){
    const z=j*tau/16,R=j%2?r*.084:j%4?r*.29:j%8?r*1.3:r;
    ctx.lineTo(x+cos(z)*R,y+sin(z)*R);
   }
   ctx.fill();dot(ctx,x,y,r*.145,'#fff7df',a);ctx.restore();
  }
  function paintSky(c,p,seed){
   const g=c.createLinearGradient(0,0,0,level);
   g.addColorStop(0,p[0]);g.addColorStop(.45,p[1]);g.addColorStop(.96,p[2]);
   c.fillStyle=g;c.fillRect(0,0,w,h);
   moonX=w*(w<h?.75:.788);moonY=level*.506;
   const R=Math.min(w*.102,level*.135);
   c.save();c.globalCompositeOperation='lighter';
   glow(c,moonX,moonY,R*4.2,p[3],.55);
   for(let i=0;i<2300;i++){
    const x=rnd(i*3)*w,y=level*(.3+.13*sin(4*x/w+.5)+.13*sin(1+x/w*8)*.26+(rnd(i+287)-.5)*rnd(278-i)*.35);
    const r=u*(2+41*rnd(6*i+745));
    glow(c,x,y,r,i%4?'#9abaff':p[4],.015+.017*rnd(i+479));
   }
   stars=[];
   for(let i=0;i<1800;i++){
    const x=w*rnd(2*i+6),y=rnd(i*5+9)*level*.81;
    const r=(.34+1.36*pow(rnd(i+832),7))*u,a=(.28+.68*rnd(i+92))*(1-y/level);
    if(i%25===0)stars.push([x,y,r]);else dot(c,x,y,r,'#efffff',a);
   }
   c.restore();
   dot(c,moonX,moonY,R,p[3],.96);
   c.save();c.clip();
   for(let i=0;i<190;i++)dot(c,moonX+sin(i*7)*R,moonY+(rnd(i+634)-.5)*2*R,rnd(i+12)*R*.26,p[2],.065);
   c.restore();
   clouds=Array.from({length:48},(_,j)=>[rnd(seed+j*16),.415+rnd(4+j*19)*.45,rnd(64+j)*.12+.06]);
  }
  function pine(c,x,y,size,color){
   line(c,x,y,x,y-size,color,Math.max(.35,size*.038),1);
   for(let j=1;j<12;j++){
    const a=size*j/12,dx=a*(.15+.28*rnd(x+j))*(j%2?-1:1);
    c.fillStyle=color;c.beginPath();c.moveTo(x,y-size+a*.55);c.lineTo(x+dx,y-size+a);c.lineTo(x,y-size+a*.87);c.fill();
   }
  }
  function roof(c,x,y,r){
   c.fillStyle='#091227';c.beginPath();c.moveTo(x-r,y-3*u);
   c.quadraticCurveTo(x-r*.56,y,x,y-r*.53);
   c.quadraticCurveTo(x+r*.56,y,x+r,y-3*u);
   c.lineTo(x+r*.82,y+2*u);c.lineTo(x-r*.82,y+2*u);c.fill();
   line(c,x-r*.83,y+u,x+r*.83,y+u,'#db9f69',.72*u,.78);
  }
  function tower(c,x,y,size,floors,season){
   for(let j=0;j<floors;j++){
    const r=size*(1-j*.125),top=y-r*.6;
    c.globalAlpha=1;c.fillStyle='#0c1627';c.fillRect(x-r*.58,top,r*1.16,r*.67);
    for(let k=-2;k<3;k++){
     c.fillStyle=k%2?'#ed7737':'#ffd383';c.globalAlpha=.8;c.fillRect(x+r*k*.2-r*.047,top+r*.17,r*.094,r*.21);
    }
    roof(c,x,top,r);
    if(season==='winter')line(c,x-r*.85,top,x+r*.85,top,'#d2f6ff',1.8*u,.68);
    y=top-r*.19;
   }
   if(floors>1)line(c,x,y,x,y-size*.49,'#121426',1.5*u,1);
   return y;
  }
  function paintLand(c,p,cue,seed){
   c.clearRect(0,0,w,h);
   const focus=w*(w<h?.61:.646),winter=cue.season==='winter';
   for(let j=0;j<6;j++){
    const z=seed*.19+j*46,f=j/5;
    const samples=[];
    for(let x=0;x<=w+2;x+=1.5){
     const a=x/w,edge=abs(a-.54)*1.8,valley=Math.min(1,abs(a-.57)*4);
     let n=0;
     for(let k=1;k<128;k*=2)n+=(noise(z*14+a*k*6)-.5)/pow(k,.74);
     const ridge=(.18+.52*edge+.42*n)*(1-.54*f);
     const y=level*(1-(.115+.32*(1-f))*(.5+ridge+valley*.44+n*.44));
     samples.push([x,Math.min(level,y+f*level*.091)]);
    }
    c.globalAlpha=.28+f*.72;
    const g=c.createLinearGradient(0,level*(.37+f*.35),0,level);
    g.addColorStop(0,winter&&j<3?'#b6d7e4':j%2?'#162640':p[0]);
    g.addColorStop(1,j<3?p[2]:j===3?p[1]:'#061325');
    c.fillStyle=g;c.beginPath();c.moveTo(0,level);
    for(const pt of samples)c.lineTo(...pt);c.lineTo(w,level);c.fill();
    for(const [x,y] of samples){
     if(winter&&j<4)line(c,x,y,x,y+3+6*rnd(x+z),'#cfe6ec',1.4,.4);
     if(j>=3&&rnd(x+j)<.44)pine(c,x,y+2,u*(3+rnd(x+13)*14)*(f+.12),'#101f33');
    }
    if(j===3){
     for(let i=0;i<150;i++){
      const x=w*rnd(26*i),y=level*(.81+.154*rnd(i));
      glow(c,x,y,7*u,'#ffd189',.37);dot(c,x,y,1.15*u,'#ffdc8a',.89);
     }
    }
   }
   const floor=level*.908,span=Math.min(w*.23,220*u);
   c.fillStyle='#081225';c.globalAlpha=1;
   c.beginPath();c.moveTo(focus-span,level);c.lineTo(focus-span*.59,floor);
   c.lineTo(focus+span*.56,floor);c.lineTo(focus+span,level);c.fill();
   const high=tower(c,focus,floor,Math.min(w*.072,u*44),cue.tiers||2,cue.season);
   for(let i=0;i<6;i++)tower(c,focus+(i<3?-1:1)*span*(.24+i%3*.137),floor+u*3,(10+6*rnd(i))*u,1,cue.season);
   for(let j=0;j<54;j++){
    const x=focus+(rnd(j+92)-.5)*span*1.15;
    dot(c,x,floor+u*(3+rnd(j)*4),u*.85,'#ffcb7e',.95);
   }
   city={x:focus,y:high};
   for(let i=0;i<70;i++){
    const x=w*(i%2?1-rnd(i)*.187:rnd(i)*.205);
    pine(c,x,level,level*(.045+pow(abs(x/w-.5)*2,4)*rnd(i+8)*.34),'#030d1c');
   }
  }
  function water(t){
   // Mirror the actual skyline. Each horizontal strip samples a different wave phase.
   mirror.getContext('2d').drawImage(canvas,0,mirrorTop,mirror.width,mirror.height,0,0,mirror.width,mirror.height);
   ctx.save();ctx.globalAlpha=.78;
   for(let y=0;y<h-level;y+=2){
    const q=y/(h-level),a=sin(y*.81+2*t)+.6*sin(y*.29-t*1.6)+.38*cos(2*y+t);
    const offset=a*u*(1+q*12);
    ctx.drawImage(mirror,0,Math.max(0,(level-y*1.015-3)*dpr-mirrorTop),canvas.width,3*dpr,offset-2,level+y,w+4,2.1);
   }
   const g=ctx.createLinearGradient(0,level,0,h);g.addColorStop(0,'#04162a65');g.addColorStop(1,'#020815fb');
   ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(0,level,w,h-level);
   for(let i=0;i<550;i++){
    const z=rnd(i*76+9),x=w*rnd(84+i)+u*sin(t+i)*8,y=level+(h-level)*z;
    const warm=abs(city.x-x)<w*(.02+.08*z)||abs(moonX-x)<w*.056;
    line(ctx,x,y,x+u*(2+z*24*randWave(i,t)),y,warm?'#ffd895':'#79b3df',u*(.6+z),(.3+randWave(i,t))*(warm?.65:.22)*(1-z));
   }
   ctx.restore();
  }
  function randWave(i,t){return .5+.49*sin(1.8*t+i*33)}
  function weather(cue,t,p){
   const rain=cue.weather==='rain',winter=cue.season==='winter',count=rain?300:winter?230:68;
   for(let j=0;j<count;j++){
    const a=rnd(j),q=(rnd(83+j)+t*(rain?.8:winter?.077:.052)*(.74+.7*a))%1;
    const x=(rnd(j*19)+.2*q)*w+sin(t+j)*15*u,y=q*h;
    if(rain)line(ctx,x,y,x+4*u,y+16*u,'#c4dcff',.85*u,.25);
    else if(cue.season==='spring'||cue.season==='autumn'){
     ctx.fillStyle=p[4];ctx.globalAlpha=sin(q*Math.PI)*(.26+.55*a);
     ctx.beginPath();ctx.ellipse(x,y,u*(1+4*a),u*(.4+1.45*a),t+j,0,tau);ctx.fill();
    }else dot(ctx,x,y,(.45+1.9*a)*u,winter?'#f5feff':'#ffdb78',.68*sin(q*Math.PI));
   }
  }
  function draw(cue,t,actors,quiet,regional=false,continuity=null){
   if(!w||!h)return;
   const p=palettes[cue.weather==='fire'?'ember':cue.season],seed=cue.seed;
   if(key!==seed){
    key=seed;paintSky(sky.getContext('2d'),p,seed);paintLand(land.getContext('2d'),p,cue,seed);
   }
   ctx.save();ctx.globalAlpha=1;ctx.drawImage(sky,0,0,w,h);
   for(const [x,y,r] of stars)dot(ctx,x,y,r,'#fffedd',.54+.46*cos(t*2+x));
   for(const [x,y,r] of clouds){
    ctx.save();ctx.translate(w*((x+.003*t)%1),y*level);ctx.scale(1,.126);
    glow(ctx,0,0,w*r,p[3],.21);ctx.restore();
   }
   ctx.globalAlpha=1;ctx.drawImage(land,0,0,w,h);
   const life=cue.fall==null?1:1-ease((t-cue.fall+.04)/.16);
   const sun=1-life;
   if(sun){
    ctx.fillStyle='#03071d';ctx.globalAlpha=sun*.71;ctx.fillRect(0,0,w,level);
   }
   glow(ctx,city.x,city.y+36*u,114*u,'#ffa13c',(.26+.04*sin(32*t))*life);
   points=[];
   const xs=actors.length===3?[.48,.23,.72]:actors.length===2?[.31,.625]:[.48];
   for(let i=0;i<actors.length;i++){
    const actor=actors[i],r=22*u;
    const x=w*(regional&&actors.length===2?[.305,.695][i]:xs[i]),y=(regional?h*(actors.length===3&&i===0?.154:.203):level*(actors.length===3?(i===0?.29:.51):.35+.094*i))+sin(t*4+i)*5*u;
    // The next cast lights up only once its own scene begins. A returning
    // performer keeps full brightness across the cut, including personal tracks.
    const join=continuity?.previous&&!continuity.previous.ids.includes(actor.id)?ease((t+.03-i*.018)/.116):1;
    const leave=continuity?.next&&!continuity.next.ids.includes(actor.id)?1-.82*ease((t-.89)/.11):1;
    const a=join*leave*(cue.fall!=null&&i===0?life:1);
    if(i&&cue.meet){
     const before=points[i-1];line(ctx,before.x,before.y,x,y,'#ffe19c',1.12*u,Math.min(before.light,a)*.78);
    }
    points.push({x,y,id:actor.id,light:a});
    const q=cue.fall!=null&&i===0?ease((t-cue.fall+.14)/.28):.86*ease(t/.7);
    const path=k=>regional?[x+(w*.5-x)*k*k,y+(.445*h-y)*k]:[x+(city.x-x)*k+sin(k*Math.PI)*w*.057,y+(city.y-y)*k*k];
    for(let k=0;k<90;k++){
     const progress=q*k/90,[dx,dy]=path(progress);
     dot(ctx,dx+sin(k*7)*u*2,dy+rnd(k)*u*3,u*(.7+rnd(k)),actor.color,(.15+.54*k/90)*a);
    }
    if(cue.fall!=null&&i===0){
     const [dx,dy]=path(q);star(dx,dy,r*1.35,'#ffad65',1-ease((q-.89)/.11));
     if(q>.89){const z=ease((t-cue.fall-.085)/.23);ctx.strokeStyle='#ffc477';ctx.globalAlpha=1-z;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(city.x,level,w*.24*z,20*u*z,0,0,tau);ctx.stroke()}
    }
    star(x,y,r,actor.color,a);
    if(!quiet&&a>.1){
     ctx.globalAlpha=a;ctx.textAlign='center';ctx.fillStyle='#fff2ce';ctx.font=(14+u*6)+'px "Songti SC",serif';ctx.shadowBlur=7;ctx.shadowColor='#001126';
     ctx.fillText(actor.name,x,y+17+r);ctx.shadowBlur=0;
    }
   }
   water(t*8);weather(cue,t*8,p);ctx.restore();
  }
  return {resize,draw,get points(){return points},get city(){return city}};
 }
 root.StarLandscape={create};
})(globalThis);
