// Visual metaphors never create entries in the relationship graph.
window.StarRiverArt=function(stage,model,motion){
 const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),labels=stage.querySelector('div');
 const tau=2*Math.PI,clamp=n=>Math.min(1,Math.max(0,n)),ease=x=>clamp(x)**2*(3-2*clamp(x));
 let w,h,mode,path,k,row,frame=0,zero=0,old=0,nodes=[],last=0,elapsed=0,still=true;
 function node(id,x,y,tag,action,dim=false,ghost=false){
  const p=model.people.get(id),i=nodes.length,btn=document.createElement('button');
  btn.dataset.riverStar=id;btn.style.left=x*100+'%';btn.style.top=y*100+'%';
  btn.style.setProperty('--tint',p.color);btn.classList.toggle('rsQuiet',dim);
  btn.innerHTML='<b>'+p.name+'</b>'+(tag?'<small>'+tag+'</small>':'');
  btn.onclick=action;labels.append(btn);
  nodes.push({x,y,id,color:p.color,dim,ghost,btn,i});
 }
 function layout(options){
  const {profile,step,choose}=options;
  labels.replaceChildren();nodes=[];stage.onclick=null;
  if(mode==='threads'){
   const places=[[.5,.43],[.17,.21],[.2,.63],[.8,.64],[.83,.21]];
   path.ids.forEach((id,i)=>{
    const idx=path.rows.findIndex(r=>r.peer===id);
    const indirect=row.scene.id==='legacy'&&['su','yu'].includes(id);
    const lit=row.lit.includes(id)||indirect||row.peer===id;
    node(id,...places[i],indirect?(id==='yu'?'遗书':'被荐'):i===0?'引路人':row.lit.includes(id)?'同场':'',
     ()=>i&&idx!==k?step(idx):profile(id),!lit,indirect||model.deaths.get(id)?.order<row.scene.order);
   });
  }else if(mode==='night'){
   const ids=[...new Set(path.rows.map(a=>a.focus))];
   ids.forEach((id,i)=>{
    const pos=ids.length===2?[[.27,.35],[.76,.22]][i]:[[.19,.36],[.47,.19],[.81,.32]][i];
    const match=path.rows.findIndex(r=>r.focus===id&&r.time===row.time);
    node(id,...pos,id===row.focus?row.place:'',()=>id===row.focus?profile(id):step(match>=0?match:path.rows.findIndex(r=>r.focus===id)),row.focus!==id);
   });
  }else if(mode==='meet'){
   stage.onclick=e=>{
    if(e.target.closest('button'))return;
    const box=stage.getBoundingClientRect();
    const q=clamp(((e.clientX-box.left)/w-.165)/.67);
    step(Math.round(q*(path.rows.length-1)));
   };
   path.ids.forEach((id,i)=>node(id,i?.79:.21,.37,i?'末次 · '+path.rows.at(-1).scene.year:'初次 · '+path.rows[0].scene.year,()=>step(i?path.rows.length-1:0)));
  }else if(mode==='memory'){
   node(row.focus,.31,.31,path.death.year+' 年辞世',()=>choose(path.death),false,true);
   node(row.witness,.72,.55,row.scene.year+' 年',()=>profile(row.witness));
  }else{
   path.old.forEach((id,i)=>{
    const exit=path.rows.findIndex(r=>r.focus===id&&r.group.kind==='death');
    node(id,.11+i*.195,i%2?.19:.33,'',()=>step(exit),exit<k,exit<k);
   });
   path.next.forEach((id,i)=>{
    if(k<path.entrance[i])return;
    node(id,.11+i*.195,i%2?.59:.73,'',()=>step(path.entrance[i]));
   });
  }
 }
 function pos(n){return [w*n.x,h*n.y]}
 function glow(x,y,r,color,a){
  if(a<=0||!r)return;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#fffce3');g.addColorStop(.1,color);g.addColorStop(.36,color+'4e');g.addColorStop(1,color+'00');
  ctx.globalAlpha=clamp(a);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function line(x,y,u,v,color,a,l=1){
  ctx.strokeStyle=color;ctx.lineWidth=l;ctx.globalAlpha=clamp(a);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
 }
 function star(x,y,r,color,a,hollow=false){
  glow(x,y,r*8,color,a*(hollow?.35:.88));
  ctx.fillStyle=hollow?'#061322':'#fffbd6';ctx.strokeStyle=color;ctx.globalAlpha=clamp(a);ctx.lineWidth=1.4;
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();ctx.stroke();
  if(!hollow){
   ctx.beginPath();
   for(let i=0;i<8;i++){
    const d=r*(i%2?.53:i%4?4:5.5);
    ctx.lineTo(x+d*Math.cos(i*tau/8),y+d*Math.sin(i*tau/8));
   }
   ctx.closePath();ctx.fill();
  }
 }
 function ring(x,y,r,color,a,angle=0){
  ctx.globalAlpha=clamp(a);ctx.lineWidth=.9;ctx.strokeStyle=color;
  ctx.beginPath();ctx.arc(x,y,r,angle,angle+tau*.94);ctx.stroke();
 }
 function arc(a,b,bend,t,color,alpha=1){
  const [x,y]=pos(a),[u,v]=pos(b);
  const point=q=>[x+(u-x)*q,y+(v-y)*q-Math.sin(q*Math.PI)*bend];
  for(let i=0;i<70;i++){
   const q=i/70;
   line(...point(q),...point((i+1)/70),color,alpha*(.24+.62*Math.exp(-Math.abs(t-q)*7)),1.35);
   if(q<t&&t-q<.24){
    const [xx,yy]=point(q);glow(xx,yy+Math.sin(q*787)*4,3,color,alpha*(1-4*(t-q)));
   }
  }
  glow(...point(t),14,color,alpha);
 }
 function fall(x,y,dx,dy,q,color){
  for(let i=0;i<110;i++){
   const a=i/110,f=clamp(q-a*.38),px=x+dx*f,py=y+dy*f*f;
   ctx.globalAlpha=(1-a)*(1-ease((q-.89)*8));ctx.fillStyle=color;
   ctx.fillRect(px+Math.sin(i*83)*a*18,py+Math.cos(i*4)*a*10,2.1,2.2);
  }
  glow(x+dx*q,y+dy*q*q,29,color,1-ease((q-.87)*8));
 }
 function sea(t){
  const east=path.key==='east',dawn=path.key==='fog'&&k===4;
  const level=h*.73,s=Math.min(h,w*.55),glint=dawn?'#ffce86':east?'#ffc989':'#83d8f2';
  const shade=ctx.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#09193400');shade.addColorStop(.57,dawn?'#ebac7677':'#50788d45');shade.addColorStop(.73,'#122c40dc');shade.addColorStop(1,'#05172a');
  ctx.globalAlpha=1;ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  for(let n=0;n<3;n++){
   ctx.beginPath();ctx.moveTo(0,level);
   for(let i=0;i<=320;i++){
    const u=i/320,r=Math.abs(Math.sin(u*12+n*4)+.34*Math.sin(u*34+n)+.09*Math.sin(u*148+n));
    ctx.lineTo(u*w,level-s*(.17-n*.05)*r);
   }
   ctx.lineTo(w,level);ctx.fillStyle=['#274355','#152f40','#091b2e'][n];ctx.globalAlpha=.85;ctx.fill();
  }
  const fort=w*(east?.16:.84),y=level-3;
  ctx.globalAlpha=1;ctx.fillStyle='#05172a';ctx.fillRect(fort-s*.32,y-s*.04,s*.64,s*.055);
  for(let i=-1;i<=1;i++){
   const x=fort+s*.21*i,top=y-s*(i?.16:.23);
   ctx.fillRect(x-s*.04,top,s*.08,y-top);
   ctx.beginPath();ctx.moveTo(x-s*.08,top-s*.016);ctx.quadraticCurveTo(x-s*.04,top,x,top-s*.07);
   ctx.quadraticCurveTo(x+s*.04,top,x+s*.08,top-s*.016);ctx.lineTo(x+s*.05,top+s*.01);ctx.lineTo(x-s*.05,top+s*.01);ctx.fill();
   for(let j=-1;j<=1;j++)line(x+s*.02*j,top+s*.025,x+s*.02*j,top+s*.044,'#ffd895',.95,2);
  }
  const boat=(x,y,scale)=>{
   ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.globalAlpha=.97;
   ctx.fillStyle='#031120';ctx.beginPath();ctx.moveTo(-.5,-.08);ctx.quadraticCurveTo(0,0,.5,-.09);ctx.lineTo(.38,.036);ctx.lineTo(-.4,.036);ctx.fill();
   ctx.fillRect(-.24,-.15,.4,.13);ctx.fillRect(-.28,-.16,.48,.025);
   line(.18,-.31,.18,0,'#071220',1,.009);
   ctx.fillStyle='#b58054';ctx.beginPath();ctx.moveTo(.18,-.31);ctx.lineTo(.18,-.25);
   ctx.lineTo(.18+(east&&k<2?.02:.17),-.26+.03*Math.sin(t*2));ctx.fill();
   for(let j=0;j<4;j++)line(-.17+j*.09,-.115,-.17+j*.09,-.073,'#ffda8c',.82,.024);
   ctx.restore();glow(x,y-scale*.09,scale*.28,'#ffb754',.39);
  };
  for(let i=0;i<4;i++)boat((.13+.215*i+Math.sin(i+t*.18)*.025)*w,level+h*(i%2?.113:.042)+Math.sin(t+i)*1.4,s*(i===1?.64:.28));
  for(let j=0;j<275;j++){
   const x=w*((j*.618+t*.008)%1),y=level+h*.23*(j%101)/101;
   line(x,y,x+3+j%17,y,glint,.1+.095*Math.sin(j+t),1);
  }
  if(!east)for(let j=0;j<22;j++){
   const x=w*(((t*.019+j*.317)%1)*1.5-.25),y=h*(.46+j%8*.046);
   ctx.save();ctx.translate(x,y);ctx.scale(4.8,1);glow(0,0,s*.16,'#afd9ec',dawn?.055:.22);ctx.restore();
  }
 }
 function draw(seconds){
  if(!row||!w||!h)return;
  const t=seconds,R=Math.min(7,Math.max(3.8,Math.min(h,w*.55)/43)),shine=n=>.8+.19*Math.sin(t*1.4+n);
  ctx.clearRect(0,0,w,h);
  let pulse=0;
  if(mode==='threads'){
   for(const n of nodes.slice(1)){
    const same=row.lit.includes(n.id);
    if(same)arc(nodes[0],n,h*(n.y<.4?.18:-.15),motion.matches?.6:(t*.24)%1,n.color);
   }
   if(row.scene.id==='legacy'){
    ctx.setLineDash([3,9]);line(...pos(nodes[1]),...pos(nodes[2]),'#ffdba3',.7);ctx.setLineDash([]);
   }
  }
  if(mode==='night'){
   if(path.key==='dipper'){
    const points=[[.14,.21],[.25,.17],[.37,.23],[.46,.31],[.56,.28],[.62,.44],[.48,.48],[.46,.31]];
    for(let i=0;i<7;i++){
     const [x,y]=points[i],[u,v]=points[i+1];line(x*w,y*h,u*w,v*h,'#c9dfff',.6);
     if(i!==4||!k)star(x*w,y*h,2.7,'#a4d1ff',shine(i));
    }
    if(k===2)fall(w*.56,h*.28,-w*.28,h*.65,motion.matches?.6:(t*.24)%1,'#ff875e');
   }else sea(t);
  }
  if(mode==='meet'){
   const n=path.rows.length;
   const at=i=>({x:.165+.67*i/(n-1),y:.72-.46*Math.sin(Math.PI*i/(n-1))});
   for(let j=0;j<9;j++){
    ctx.beginPath();ctx.strokeStyle='#f7d288';ctx.globalAlpha=j===0?.83:.12;ctx.lineWidth=j===0?1.7:.7;
    for(let i=0;i<=130;i++){
     const a=i/130,p=at(a*(n-1));ctx.lineTo(p.x*w,p.y*h+j*.012*h*Math.sin(a*tau+t*.5));
    }
    ctx.stroke();
   }
   for(let i=0;i<n;i++)star(...pos(at(i)),i===k?R:2.5,'#ffda8b',i<=k?1:.55);
   const a=old+(k-old)*ease(t/.72),p=at(a);
   ring(...pos(p),R*3.3,'#ffcf89',.9,t*.32);glow(...pos(p),R*9,'#ffcc81',.83);
  }
  if(mode==='memory'){
   const q=motion.matches?.44:(t%5.4)/5.4;
   pulse=motion.matches?.82:ease((q-.25)/.21)*(1-ease((q-.54)/.45));
   const [x,y]=pos(nodes[0]);
   for(let i=0;i<5;i++){
    const f=(q*1.6+i*.2)%1;ring(x,y,R*3+h*.42*f,'#efc8ff',(1-f)*.52,t*.08+i*.8);
   }
   arc(nodes[1],nodes[0],h*.21,ease(q/.46),'#bdeaff',1-ease((q-.47)/.25));
   glow(x,y,R*17,nodes[0].color,pulse*.89);
  }
  for(const n of nodes){
   const [x,y]=pos(n),focus=n.id===row.focus||n.id===row.peer;
   let a=n.dim?.28:focus?1:shine(n.i),hollow=n.ghost;
   if(mode==='memory'&&!n.i){a=.38+pulse*.62;hollow=pulse<.42}
   if(mode==='fall'&&focus&&row.group.kind==='death'){
    const q=motion.matches?.56:clamp((t-.76)/3.75);
    a=1-.8*ease(q*2);hollow=q>.45;
    if(q>0&&q<1)fall(x,y,(n.i%2?1:-1)*w*.09,h*.96-y,q,'#ffbf85');
   }
   if(mode==='fall'&&n.i>=5&&path.entrance[n.i-5]===k){
    const q=motion.matches?.54:clamp(t/3);ring(x,y,R*(4+q*9),'#a4fbee',1-q);glow(x,y,R*11,'#75ffde',1-q);
   }
   star(x,y,R*(focus?1.23:.89),n.color,a,hollow);
   if(focus)for(let j=0;j<3;j++)ring(x,y,R*(3.6+j*1.35),n.color,a*(.65-j*.17),t*.26+j*1.42);
  }
  ctx.globalAlpha=1;
 }
 function size(){
  if(!row)return;
  w=stage.clientWidth;h=stage.clientHeight;
  const d=Math.min(2,devicePixelRatio,2460/Math.max(w,1));
  canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  draw(elapsed);
 }
 const observer=new ResizeObserver(size);
 function tick(now){
  frame=0;if(!row||still||document.hidden||motion.matches)return;
  if(now-last>32){last=now;elapsed=(now-zero)/1000;draw(elapsed)}
  frame=requestAnimationFrame(tick);
 }
 function freeze(){still=true;cancelAnimationFrame(frame)}
 function start(){
  freeze();still=false;zero=performance.now()-elapsed*1000;
  if(!motion.matches)frame=requestAnimationFrame(tick);
 }
 function show(type,group,index,options){
  old=path===group?k:index;mode=type;path=group;k=index;row=path.rows[k];
  elapsed=motion.matches?2:0;layout(options);observer.observe(stage);size();start();
 }
 function close(){freeze();observer.disconnect();row=null;path=null;canvas.width=0;nodes=[]}
 return {show,close,freeze,start};
};
