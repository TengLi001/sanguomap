// Mercator-free atlas coordinates, as in atlas-map.js. A dashed thread is a cut
// between scenes, never a reconstruction of the route of an army or traveller.
window.StarGeography=function(canvas,load,redraw){
 const c=canvas.getContext('2d'),base=document.createElement('canvas'),b=base.getContext('2d');
 const relief=new Image(),ink='#ffd796',tau=2*Math.PI;
 let w,h,d,key,paths,project;
 const shape=feature=>{
  const path=new Path2D();
  function add(pts){
   if(!pts.length)return;
   if(Array.isArray(pts[0][0]))return pts.forEach(add);
   pts.forEach(([x,y],i)=>path[i?'lineTo':'moveTo'](x*.85,-y));
  }
  add(feature.geometry.coordinates);return path;
 };
 // A paused portrait or a sky-only scene should not fetch the relief map.
 let started=false;
 function warm(){
  if(started)return;
  started=true;
  resize();
  load('atlas').then(geo=>{
   paths=['land','lakes','rivers'].map(k=>geo[k].map(shape));key=null;redraw();
  }).catch(()=>{}); // The place pins still work if the map layer is unavailable.
  relief.onload=()=>{key=null;redraw()};relief.src=Mountains.source('relief');
 }
 function resize(){
  if(!started)return;
  const width=canvas.clientWidth,height=canvas.clientHeight,scale=Math.min(devicePixelRatio,2,2100/width);
  if(!width||!height||w===width&&h===height&&d===scale)return;
  w=width;h=height;d=scale;
  for(const a of [canvas,base]){
   a.width=Math.round(w*d);a.height=Math.round(h*d);a.getContext('2d').setTransform(d,0,0,d,0,0);
  }
  key=null;
 }
 function prepare(cities,regional=false){
  warm();
  const xs=cities.map(p=>p.lng*.85),ys=cities.map(p=>-p.lat);
  const wide=w>720,x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys);
  const s=regional?Math.min(w/6.2,h/3.6):Math.min(w*.60/Math.max(x2-x1,wide?3.6:2.4),h*.30/Math.max(y2-y1,1.35));
  const x=w*.5-(x1+x2)*s/2,y=h*(regional?.445:.35)-(y1+y2)*s/2;
  project=p=>[x+p.lng*.85*s,y-p.lat*s];
  b.fillStyle='#04172b';b.fillRect(0,0,w,h);
  b.save();b.translate(x,y);b.scale(s,s);
  if(paths){
   b.fillStyle='#1e4054';for(const path of paths[0])b.fill(path);
   if(relief.naturalWidth){
    const {west,east,north,south}=Mountains.bounds;
    b.globalCompositeOperation='overlay';
    b.drawImage(relief,west*.85,-north,(east-west)*.85,north-south);b.globalCompositeOperation='source-over';
   }
   b.fillStyle='#358192';for(const path of paths[1])b.fill(path);
   b.strokeStyle='#8ad6e6ae';b.lineWidth=1/s;for(const path of paths[2])b.stroke(path);
  }
  b.restore();
  const v=b.createRadialGradient(w/2,h*.38,0,w/2,h*.38,Math.max(w,h)*.62);
  v.addColorStop(0,'#04142920');v.addColorStop(1,'#020a21e0');b.fillStyle=v;b.fillRect(0,0,w,h);
 }
 // At most three stops. Keep the actual pins fixed and fit their captions in
 // the free space between the nav and the prose, even on a north-south route.
 let labels;
 function fit(pts){
  const wide=w>=760,short=h<480,r=wide&&!short?95:short?56:58,v=short?17:wide?35:30;
  const top=short?36:Math.max(50,h*.105),bottom=h*(short?.585:h<650?.525:.565);
  const placed=[];
  return pts.map(([x,y],i)=>{
   const options=[[0,-v-16],[0,v+16],[r+23,0],[-r-23,0]];
   for(const u of [r+24,-r-24,0])for(const z of [v+18,-v-18,2*v+28,-2*v-28])options.push([u,z]);
   for(const u of [r+5,w*.5,w-r-5])for(const z of [top+v,bottom-v,(top+bottom)*.5])options.push([u-x,z-y]);
   let min=Infinity,result;
   for(const [dx,dy] of options){
    const a=Math.min(w-r-4,Math.max(r+4,x+dx)),b=Math.min(bottom-v,Math.max(top+v,y+dy));
    let cost=Math.hypot(x-a,y-b);
    for(const p of placed)cost+=Math.max(0,2*r+3-Math.abs(p.x-a))*Math.max(0,2*v+3-Math.abs(p.y-b))*120;
    for(const [u,z] of pts)if(Math.abs(u-a)<r+12&&Math.abs(z-b)<v+12)cost+=800;
    if(cost<min){result={x:a,y:b};min=cost}
   }
   placed.push(result);return result;
  });
 }
 function draw(stops,t,history,focus,compare){
  const hash=stops.map(s=>s.city.id).join('/');
  if(hash!==key){key=hash;prepare(stops.map(s=>s.city));labels=null}
  c.drawImage(base,0,0,w,h);
  const pts=stops.map(s=>project(s.city));
  labels??=fit(pts);
  function spot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()}
  if(!compare)for(const f of history)spot(...project(f.city),2.4,'#f7dfa999');
  c.save();c.shadowColor='#ffb155';c.shadowBlur=9;c.strokeStyle=ink;c.lineWidth=1.6;
  for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[X,Y]=pts[i],mx=(X+x)*.5+(Y-y)*.15,my=(Y+y)*.5-(X-x)*.15;
   c.strokeStyle=compare?'#c8dfef88':ink;c.setLineDash([4,5]);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,X,Y);c.stroke();
   const a=Math.max(0,Math.min(1,t*(pts.length-1)-i+1)),q=1-a;
   if(!compare)spot(x*q*q+2*a*q*mx+X*a*a,y*q*q+2*a*q*my+Y*a*a,4,'#fffadd');
  }
  c.setLineDash([]);
  pts.forEach(([x,y],i)=>{
   const active=stops[i]===focus;
   const dx=labels[i].x-x,dy=labels[i].y-y;
   const factor=Math.max(.18,1-1/Math.max(Math.abs(dx)/(h<480?42:w<760?42:57),Math.abs(dy)/(h<480?15:25)));
   c.strokeStyle='#ebf3e2a8';c.lineWidth=1;
   c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*factor,y+dy*factor);c.stroke();
   c.strokeStyle=active?ink:'#c9eefb';c.lineWidth=active?2:1;
   spot(x,y,active?5:3.5,stops[i].g.kind==='death'?['#82f5da','#ffb6a1','#ffe1a1'][i]:ink);c.beginPath();c.arc(x,y,active?10+5*t:8,0,tau);c.stroke();
  });
  c.restore();
  return labels;
 }
 // Keep the camera still when a city changes hands. Nearby labels are geographic
 // references only. The luminous point is the single site of this scene.
 function region(f,neighbours,t){
  const p=f.city,hash='city:'+p.id;
  if(key!==hash){key=hash;prepare([p],true)}
  c.drawImage(base,0,0,w,h);
  const [x,y]=project(p),pulse=Math.sin(Math.PI*t*4);
  const boxes=[[x-84,y-25,x+84,y+58]];
  c.save();c.textAlign='center';c.font=(w<700?12:14)+'px "Songti SC",serif';c.fillStyle='#c5dcdc';c.globalAlpha=.72;
  for(const q of neighbours){
   const [a,b]=project(q),r=12+q.name.length*8;
   if(q===p||b<h*.35||b>h*.525||a<r||a>w-r||boxes.some(([l,u,s,v])=>a+r>l&&a-r<s&&b+24>u&&b-12<v))continue;
   boxes.push([a-r,b-15,a+r,b+24]);
   c.fillText(q.name,a,b+16);c.beginPath();c.arc(a,b-3,2,0,tau);c.fill();
  }
  c.restore();
  c.save();c.lineWidth=1.3;c.shadowColor='#ffbf7c';c.shadowBlur=9;
  c.strokeStyle=ink;c.fillStyle='#fff5b6';
  c.beginPath();c.arc(x,y,5,0,tau);c.fill();
  c.beginPath();c.arc(x,y,13,0,tau);c.stroke();
  c.globalAlpha=.45+.15*pulse;c.beginPath();c.arc(x,y,21+3*pulse,0,tau);c.stroke();c.restore();
  return {x,y};
 }
 return {draw,region,resize,warm};
};
