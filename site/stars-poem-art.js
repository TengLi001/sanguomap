// All curves, particles, petals, sails and reflections are drawn from the score's local time.
window.StarPoemArt=function(c,{halo,flare,circle}){
 const {sin,cos,PI,abs,pow}=Math,TAU=2*PI;
 const rand=i=>{const n=sin(i*73.71+1)*5173;return n-Math.floor(n)};
 const mix=(a,b,t)=>a+(b-a)*t;
 const step=(a,b,t)=>StarTide.smooth((t-a)/(b-a));
 const trio=['liu','guan','zhang'],colors=['#ffdc97','#70f4d2','#ff9578'];
 let w,h,u,t,frame,quiet;
 function stroke(points,color,width,alpha){
  c.globalAlpha=alpha;c.lineWidth=width;c.strokeStyle=color;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.stroke();
 }
 function shape(points,color,alpha=1){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.globalAlpha=alpha;c.fillStyle=color;c.fill();
 }
 function shade(color,alpha){
  c.globalCompositeOperation='source-over';c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='lighter';
 }
 function mark(id,x,y,r,alpha=1,label=1,tint){
  const star=frame.visible.find(s=>s.id===id);
  if(!star||alpha<.01)return;
  star.px=x;star.py=y;
  const color=tint||star.person.color;
  flare(x,y,u*r*(1+.045*sin(t*3+x)),color,alpha);
  if(quiet||!label||alpha<.27)return;
  const size=Math.round(13+u*6),name=star.person.name;
  c.save();c.globalCompositeOperation='source-over';c.globalAlpha=alpha;c.font=size+'px "Songti SC",serif';
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff1ce';c.shadowBlur=6;c.shadowColor='#000';
  const offset=15+17*u;
  const yy=y+(y<offset+size?1:y>h-offset-size?-1:label)*offset;
  c.fillText(name,x,yy);star.label={x,y:yy,bw:c.measureText(name).width/2+5};c.restore();
 }
 function triangle(){
  const d=Math.min(w*.24,h*.46);
  return [[w*.5,h*.42-d*.42],[w*.5-d,h*.42+d*.32],[w*.5+d,h*.42+d*.32]];
 }
 function petal(x,y,a,r,tone,alpha){
  c.fillStyle=tone;c.globalAlpha=alpha;c.beginPath();
  c.ellipse(x,y,r,r*.47,a,0,TAU);c.fill();
 }
 function blossom(x,y,size,a,alpha){
  for(let k=0;k<5;k++){
   const z=a+k*TAU/5;
   petal(x+size*cos(z),y+size*sin(z),z,size*1.03,k%2?'#ffa1ad':'#ffd1c5',alpha);
  }
  circle(x,y,size*.37,'#ffdb77',alpha);
 }
 function orchard(time,alpha){
  if(!alpha)return;
  c.save();c.globalCompositeOperation='source-over';
  const l=Math.min(w*.36,h*.75);
  function branch(x,y,a,len,level,seed){
   const tip=[x+cos(a)*len,y+sin(a)*len];
   stroke([[x,y],tip],'#1c1724',level*level*l/770+.45,alpha);
   if(level<4){
    for(let j=0;j<4;j++){
     const k=rand(seed+j*78),s=(.35+rand(seed+j*51))*u*4.9;
     blossom(mix(x,tip[0],k),mix(y,tip[1],k)+sin(j*15+seed)*s*1.9,s,k*3,alpha*(.47+.42*k));
    }
   }
   if(level>1){
    branch(...tip,a+.54*(rand(seed*2)-.48),len*.76,level-1,seed+11);
    branch(...tip,a+(seed%2?1:-1)*(.42+.48*rand(seed)),len*.56,level-1,seed*5+6);
   }
  }
  branch(-l*.13,h*.03,.33+.02*sin(time),l*.39,6,13);
  c.translate(w,0);c.scale(-1,1);branch(-l*.08,h*.27,-.3+.02*sin(time*.8),l*.31,6,29);c.restore();
  c.save();c.globalCompositeOperation='source-over';
  for(let i=0;i<87;i++){
   const z=rand(i+6),p=(rand(i)+time*(.06+.067*z))%1;
   const x=w*((rand(i+144)+p*.24)%1)+sin(time*1.6+i)*18*u;
   petal(x,h*p,i+time*(1.3+z),u*(1.4+5*z),'#ffc4bf',alpha*sin(p*PI)*(.33+.54*z));
  }
  c.restore();
 }
 function oath(time,alpha,repeat=false){
  const pts=triangle();
  for(let i=0;i<3;i++){
   const a=pts[i],b=pts[(i+1)%3],q=step(2.2,4.3,time);
   stroke([a,[mix(a[0],b[0],q),mix(a[1],b[1],q)]],colors[i],1.4,alpha*q*.62);
   const rise=step(i*.62,i*.62+1.18,time);
   if(rise>0){
    circle(...a,(12+26*rise)*u,colors[i],alpha*(.8-rise*.62),true);
    mark(trio[i],...a,24,alpha*rise,repeat?0:i===0?-1:1);
   }
  }
  orchard(time,alpha);
 }
 function assembly(){
  const pulse=step(1,4,t)*(1-step(5,8.5,t)),cx=w*.5,cy=h*.5,R=Math.min(h*.41,w*.36);
  halo(cx,cy,R*1.6,'#ffaa52',.4*pulse);
  for(const d of [.5,.55,1])circle(cx,cy,d*R,'#ffdb9b',pulse*.32,true);
  for(let i=0;i<18;i++){
   const a=TAU*i/18+.07*t,color=i%3===0?'#8fe8ff':i%3===1?'#ffb579':'#ffe3a7';
   const v=step(rand(i)*1.6,3.75+rand(i)*.64,t)-step(5+rand(i)*1.7,9,t);
   function at(p){
    const d=mix(1.55,.39,p),angle=a-.78*(1-p)*(1-p);
    return [cx+d*cos(angle)*Math.min(w*.39,R*1.76),cy+d*sin(angle)*R];
   }
   const pts=Array.from({length:56},(_,j)=>at(v*j/55));
   stroke(pts,color,1.5,v*.55);
   for(let k=0;k<30;k++){
    const [x,y]=at(v*rand(i*52+k));
    circle(x+6*sin(k),y+6*cos(k),u*(.5+rand(k)),color,v*.8);
   }
   const [x,y]=at(v);
   flare(x,y,u*10,color,.89);
   const [ax,ay]=at(.47);
   if(i%3===0)mark(['shao','cao','jianwu','shuya','zan','kuang'][i/3],ax,ay,9,pulse,w<520&&i%6?0:ay>cy?1:-1);
  }
  flare(cx,cy,36*u,'#fff1b5',pulse);
 }
 function ship(x,y,size){
  c.save();c.translate(x,y);c.scale(size,size);
  shape([[-57,-15],[-23,-10],[34,-11],[58,-20],[42,0],[-40,0]],'#060a18');
  stroke([[-56,-15],[-23,-10],[34,-11],[57,-20]],'#f59757',1.8,.91);
  stroke([[-40,1],[42,1]],'#ffbd75',1,.49);
  shape([[-22,-10],[-19,-23],[16,-23],[19,-9]],'#141728');
  shape([[-30,-26],[-15,-29],[11,-29],[27,-26],[18,-21],[-20,-21]],'#171524');
  for(let j=0;j<5;j++)shape([[-16+j*7,-19],[-13+j*7,-19],[-13+j*7,-15],[-16+j*7,-15]],'#ffba65');
  stroke([[6,-15],[6,-81]],'#191525',2,1);
  for(let j=0;j<7;j++){
   const y=-72+j*6,l=13+sin(j*.53)*7;
   shape([[6-l,y],[6+l,y-4],[8+l,y+1],[5-l,y+5]],'#282032');
   stroke([[6-l,y],[6+l,y-4]],'#cc754d',.68,.77);
  }
  shape([[6,-83],[35,-76+sin(t*5)*2],[24,-74],[37,-70],[6,-75]],'#b53327');
  c.restore();
 }
 function burning(){
  const fire=step(1.5,5.7,t)*(1-step(8.5,11,t)*.8),water=h*.73;
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#130e21');g.addColorStop(.44,'#452033');g.addColorStop(.72,'#fd5025');g.addColorStop(1,'#080e25');
  shade(g,fire*.83);
  for(let i=0;i<3;i++){
   const x=[.22,.5,.78][i]*w,y=[.35,.2,.34][i]*h,color=['#6ce8ef','#86baff','#ffbf77'][i];
   halo(x,y,u*122,color,.29);
   for(let k=0;k<106;k++){
    const a=t*.37+k*2.4,d=Math.sqrt(k)*Math.min(w*.011,h*.024);
    circle(x+cos(a)*d,y+sin(a)*d*.52,u*rand(k)*2.1,color,.58);
   }
   mark(['liu','cao','quan'][i],x,y,17,1,-1);
  }
  for(let i=0;i<110;i++){
   const x=w*(i/109),height=h*(.085+.33*pow(rand(i+22),2))*(.76+.21*sin(t*3+i));
   const intensity=fire*step(.25,.75,t/11+.31*(x/w));
   halo(x,water-height*.36,Math.min(height,w*.1),'#ff6018',intensity*.36);
   const v=c.createLinearGradient(x,water-height,x,water);
   v.addColorStop(0,'#ff642900');v.addColorStop(.78,'#ff510f');v.addColorStop(1,'#ffcd42');
   const d=w*.013*(.4+rand(61+i)),lean=height*(.31+.18*sin(i+t*2.3));
   c.beginPath();c.moveTo(x-d,water);
   c.bezierCurveTo(x+d*2,water-height*.27,x-d*3,water-height*.54,x+lean,water-height);
   c.bezierCurveTo(x+lean*.22,water-height*.51,x+d*2.8,water-height*.24,x+d,water);
   c.fillStyle=v;c.globalAlpha=intensity*.73;c.fill();
  }
  for(let i=0;i<500;i++){
   const p=(rand(i)+t*(.18+rand(i*2)*.12))%1;
   circle(w*rand(i+78)+p*90*u,water-h*p*rand(i+112)*.67,rand(i+15)*u*2,'#ffc170',fire*(1-p));
  }
  c.globalCompositeOperation='source-over';
  const reflection=c.createLinearGradient(0,water,0,h);
  reflection.addColorStop(0,'#85412e');reflection.addColorStop(.36,'#252032');reflection.addColorStop(1,'#060e20');
  c.fillStyle='#07142a';c.globalAlpha=1;c.fillRect(0,water,w,h-water);
  c.fillStyle=reflection;c.globalAlpha=fire;c.fillRect(0,water,w,h-water);
  for(let i=0;i<600;i++){
   const d=rand(i+419),y=water+d*(h-water),x=w*rand(i)+8*sin(t*2+i);
   stroke([[x,y],[x+u*(2+d*22),y]],i%3?'#ffa33d':'#90abcb',1+rand(i)*u,(.17+.67*fire)*(1-d)*rand(i));
  }
  for(let j=0;j<12;j++)ship(w*((j/12+.018*t+.05*rand(j))%1),water+h*rand(j+1)*.045,u*(.25+rand(j)*.36));
  for(let j=0;j<3;j++){
   const x=w*(.08+.29*j+.02*t),y=h*(.88+.033*sin(j*5+t*.8)),s=u*(1+.35*rand(j+1));
   ship(x,y,s);
   for(let k=0;k<27;k++){
    const xx=x+s*(sin(t*3+k)*5+rand(k)*75-42);
    stroke([[xx,y+k*u],[xx+rand(k+1)*21*u,y+k*u]],k%4?'#030813':'#ffa869',1.6,(1-k/27)*.74);
   }
  }
  c.globalCompositeOperation='lighter';
 }
 function meteor(point,p,alpha,tone){
  const tail=[];
  for(let i=0;i<=48;i++){
   const q=Math.max(0,p-i*.006),[x,y]=point(q);
   tail.push([x,y]);
   if(i){
    const a=alpha*(1-i/49);
    stroke([tail[i-1],[x,y]],tone,3*u,a);
    for(let j=0;j<4;j++)circle(x+sin(i*8+j*72)*i*u*.36,y+i*u*rand(j)*.2,1.5*u,tone,a*.58);
   }
  }
  halo(...tail[0],u*115,tone,alpha*.38);
  flare(...tail[0],u*27,tone,alpha);
 }
 function farewell(){
  const pts=triangle(),order=[1,2,0];
  const life=trio.map((id,i)=>1-step(1.4,2.7,t-5*order.indexOf(i)));
  shade('#140622',.27+.022*t);
  for(let i=0;i<3;i++){
   const a=pts[i],b=pts[(i+1)%3],elapsed=t-5*order.indexOf(i);
   stroke([a,b],colors[i],1.5,.65*life[i]*life[(i+1)%3]);
   circle(...a,u*(15+8*life[i]),colors[i],.6,true);
   if(life[i])mark(trio[i],...a,21,life[i],i===0?-1:1);
   if(elapsed>=1.4&&elapsed<4.8){
    const p=step(1.4,4.8,elapsed);
    circle(...a,(18+54*p)*u,colors[i],.65*(1-p),true);
    meteor(q=>[a[0]+(w*.51-a[0])*q+sin(q*PI)*w*.07,a[1]+(h-a[1])*q],p,1-step(.65,1,p),'#ffb560');
   }
  }
  orchard(t,.42*(1-step(0,6,t)));
  for(let j=0;j<110;j++){
   const f=(rand(j)+t*.095)%1;
   petal((rand(j+72)+.21*f)%1*w,h*f,j+t,4*u,'#db9264',.45*(1-f));
  }
 }
 function dipper(){
  const stars=[[.12,.38],[.23,.26],[.35,.3],[.46,.46],[.63,.38],[.74,.57],[.55,.68]];
  const night=step(0,7,t);
  shade('#07041c',.24+.6*night);
  const pts=stars.map(([x,y])=>[w*(x+.014*t),h*(y-.07+.033*sin(t*.4+x*4))]);
  for(let j=0;j<7;j++){
   const a=pts[j],b=pts[j===6?3:j+1];
   stroke([a,b],'#badcff',u*1.4,.47*(1-night*.84));
   flare(...a,(13+2*sin(j+t))*u,'#acd6ff',.9-.58*night);
  }
  const start=[w*.74,h*.25];
  const fade=1-step(3.8,6.2,t);
  if(fade)mark('liang',...start,20+6*cos(t*6),fade,-1,'#f6d6a5');
  // The sightline reverses to the Wei camp. Three diminishing arcs follow the descent.
  if(t>=5.5){
   const p=step(5.5,11.6,t);
   meteor(q=>{
    const bounce=Math.max(0,(q-.34)/.66);
    return [w*(.74-q*.51),h*(.25+.59*Math.min(1,q/.34)-.31*abs(sin(bounce*3*PI))*(1-bounce*.8))];
   },p,1-step(.92,1,p),'#ff6744');
  }
  const lamp=1-step(3.9,5,t);
  const x=w*.5,y=h*.89;
  halo(x,y,u*95,'#ffac44',lamp*.35);
  petal(x+sin(t*5)*u*2,y,t*.01+1.5,u*(8+sin(t*7)),'#ffcd68',lamp);
  shape([[x-18*u,y+9*u],[x+18*u,y+9*u],[x+8*u,y+15*u],[x-8*u,y+15*u]],'#b48c62',.78);
 }
 function river(){
  const current=step(0,5.8,t),ebb=1-step(5.8,9.8,t);
  shade('#060d21',.12+.65*step(4,10,t));
  function course(x){return h*(.53+.135*sin(6*x-.28*t)+.061*sin(10*x+1))}
  for(let j=0;j<54;j++){
   const offset=(rand(j)-.5)*.24;
   const points=[];
   for(let i=0;i<=88;i++){
    const x=i/88;
    points.push([w*x,course(x)+h*(offset+.058*sin(9*x+j+.6*t))]);
   }
   stroke(points,j%3?'#94daff':'#ffdb81',u*(.65+rand(j)),current*ebb*.145);
  }
  for(let j=0;j<900;j++){
   const x=(rand(j)+t*(.056+.035*rand(j+8)))%1;
   circle(w*x,course(x)+h*(rand(j*8)-.5)*.21,rand(j+11)*1.6*u,j%2?'#ffc15a':'#cdecff',current*ebb*.73);
  }
  for(const s of frame.visible){
   const q=step(rand(s.i)*2.2,4+2*rand(33+s.i),t);
   const x=s.x+q*q*(.03+.21*rand(s.i+64))+1.02*step(5,10,t);
   const y=mix(s.y*h,course(x)+h*(rand(s.i)-.5)*.17,q);
   const tone=s.person.color;
   if(x>1.05)continue;
   const size=u*(2.2+rand(s.i)*5.3);
   flare(x*w,y,size,tone,ebb*.69);
   if(ebb>.28){s.px=x*w;s.py=y}
  }
  if(t>9)oath(t-9,step(9,10.4,t),true);
 }
 const scenes=[()=>oath(t,1),assembly,burning,farewell,dipper,river];
 return function draw(sample,width,height,unit,noText){
  frame=sample;w=width;h=height;u=unit;quiet=noText;t=frame.poem.local;
  const {part}=frame.poem;
  c.save();c.lineCap='round';c.lineJoin='round';
  shade('#000c20',.26);scenes[part.index]();
  const opening=1-step(0,part.index===0?1.5:.62,t);
  const exit=part.index===5?0:step(part.length-.7,part.length,t);
  shade('#03091a',Math.max(opening,exit));
  c.restore();
 };
};
