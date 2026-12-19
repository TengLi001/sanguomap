// Geographic long shot. Switch layers once the local camera becomes vertical.
const farMap=document.createElement('canvas'), mapInk=farMap.getContext('2d');
const P=Gazetteer.film(World.places);
const endOfFilm=90;
const markers=[[0,'字成江'],[9,'山河起'],[23,'中原'],[46,'赤壁'],[60,'夷陵'],[71,'星落'],[80,'归晋'],[90,'卷尾']];
const L=(x,y)=>[(x-113.62)*.85,29.85-y];
const W=2100,H=1742;
function traceGeo(c,points){
  if(Array.isArray(points[0][0]))return points.forEach(list=>traceGeo(c,list));
  points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo']((x-92.8125)*W/36.5625,(45.08903556-y)*H/25.77789221));
}
async function makeMap(){
  farMap.width=W;farMap.height=H;
  const g=mapInk;
  g.fillStyle='#091d27';g.fillRect(0,0,W,H);
  World.shore=new Path2D();World.land.forEach(ring=>traceGeo(World.shore,ring));
  g.fillStyle='#1e4846';g.fill(World.shore,'evenodd');g.strokeStyle='#b1a57d';g.lineWidth=1.3;g.stroke(World.shore);
  g.save();g.clip(World.shore,'evenodd');
  const relief=new Image();relief.src=World.relief;
  await relief.decode();
  g.globalCompositeOperation='overlay';g.drawImage(relief,0,0,W,H);g.drawImage(relief,0,0,W,H);
  g.globalCompositeOperation='source-over';
  for(const [name,line] of World.rivers){
    const big=/^(Chang Jiang|Yangtze|Huang)$/.test(name);
    if(big)continue;
    g.beginPath();traceGeo(g,line);g.strokeStyle='#76ccc77a';g.lineWidth=1.5;g.stroke();
  }
  g.restore();
  // Fade outside the supplied DEM, without drawing an invented coastline.
  g.globalCompositeOperation='destination-in';
  for(const [x,y] of [[W,0],[0,H]]){
    const grad=g.createLinearGradient(0,0,x,y);
    for(const [s,a] of [[0,0],[.09,1],[.91,1],[1,0]])grad.addColorStop(s,'rgba(0,0,0,'+a+')');
    g.fillStyle=grad;g.fillRect(0,0,W,H);
  }
  g.globalCompositeOperation='source-over';
}
const major=World.rivers.filter(([name])=>/^(Chang Jiang|Yangtze|Huang)$/.test(name));
function paper(t){
  const pull=smooth(14.8,19.8,t);
  const close=landing(w,h);
  const far=Math.min(h/16.9,w/17.2);
  const unit=Math.exp(mix(Math.log(close.unit),Math.log(far),pull));
  const ox=mix(close.x,w*.5,pull)+(113.62-111)*.85*pull*unit;
  const oy=mix(close.y,h*.48,pull)+(33-29.85)*pull*unit;
  const base=[113.62+(w/2-ox)/unit/.85,29.85-(h/2-oy)/unit,unit];
  const [lng,lat,scale]=framing(t,base);
  return {unit:scale,project:(x,y)=>[w/2+(x-lng)*.85*scale,h/2+(lat-y)*scale]};
}
function halo(x,y,r,tint,a=1){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint);g.addColorStop(1,tint+'00');
  ctx.save();ctx.globalAlpha*=a;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
}
function panorama(t,alpha){
  const view=paper(t),{unit,project}=view;
  ctx.save();ctx.globalAlpha=alpha;
  ctx.fillStyle='#071a21';ctx.fillRect(0,0,w,h);
  ctx.drawImage(farMap,...project(92.8125,45.08903556),36.5625*.85*unit,25.77789221*unit);
  ctx.lineJoin=ctx.lineCap='round';
  for(const [name,line] of major){
    const yellow=name==='Huang';
    ctx.beginPath();for(const p of line)ctx.lineTo(...project(...p));
    ctx.strokeStyle=yellow?'#9dcabe':'#ffe098';ctx.shadowColor=yellow?'#6acdc4':'#f5a438';
    ctx.shadowBlur=9;ctx.lineWidth=(yellow?1.3:2.35)*Math.min(1.6,Math.max(.65,unit/40));ctx.stroke();
  }
  ctx.shadowBlur=0;
  const veil=ctx.createRadialGradient(w*.5,h*.47,.1*Math.min(w,h),w*.5,h*.47,.62*Math.max(w,h));
  veil.addColorStop(0,'#02121a00');veil.addColorStop(1,'#00121ade');ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.globalAlpha*=smooth(14.5,18.5,t)*(1-smooth(20,21.8,t));
  ctx.textAlign='center';ctx.font=(w<700?14:19)+'px '+serif;
  const seen=[];
  for(const id of ['luoyang','chengdu','jianye','changan','jingzhou','beiping','yecheng','xuchang','changsha','hanzhong','xiangyang','xuzhou','hefei','chaisang','shouchun']){
    if(!P[id])continue;
    const [x,y]=project(...P[id]);
    if(x<32||x>w-32||y<92||y>h-110||seen.some(([a,b])=>Math.abs(x-a)<72&&Math.abs(y-b)<47))continue;
    seen.push([x,y]);ctx.shadowColor='#001015';ctx.shadowBlur=6;ctx.lineWidth=3;ctx.strokeStyle='#021722c0';
    disk(ctx,x,y,3,'#ffd184');ctx.strokeText(P[id][2],x,y-11);ctx.fillStyle='#f6e4c4';ctx.fillText(P[id][2],x,y-11);
  }
  ctx.restore();ctx.restore();
  return view;
}
function compose(t){
  $('ending').hidden=t<85;
  if(t>=82){
    $('tale').hidden=true;
    if(t<83)animateAct(t,panorama(t,1));
    farewell(t);
    return;
  }
  const mixIn=smooth(13.5,14.9,t);
  if(mixIn<1)nearShot(Math.min(12,t*.86));
  const cut=renderGround?smooth(40.6,42.4,t)*(1-smooth(48.8,50.8,t)):0;
  if(cut)evening(t,cut);
  const view=mixIn>0&&cut<1?panorama(t,mixIn*(1-cut)):paper(t);
  animateAct(t,view);
}
