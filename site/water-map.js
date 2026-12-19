// Fit the river itself, so that selecting another town or year never makes
// a bend vanish or the labels jump to a new scale.
(function(root){
  'use strict';
  const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
  function frame(points,{l,r,t,b},mobile){
    const x=points.map(a=>(a.lng-111)*.85),y=points.map(a=>33-a.lat);
    const west=Math.min(...x),east=Math.max(...x),north=Math.min(...y),south=Math.max(...y);
    const s=Math.min((r-l-(mobile?37:100))/(east-west),(b-t-(mobile?55:108))/(south-north));
    return {s,ox:(l+r-(west+east)*s)*.5,oy:(t+b+(mobile?17:31)-(north+south)*s)*.5};
  }
  function paint(c,{view,bounds,mobile,project,places,fit,buttons,w,h}){
    const {water,zones,id}=view;
    const positions=zones.map(z=>project(places[z.current.id]));
    const sizes=buttons.map(b=>[b.offsetWidth,b.offsetHeight]);
    const boxes=fit(positions,bounds,sizes);
    c.save();
    c.fillStyle='#01162450';c.fillRect(0,0,w,h);
    c.lineJoin='round';c.lineCap='round';
    const path=new Path2D();
    for(const segment of water.line){
      for(const [i,q] of segment.entries()){
        const [a,b]=project(q);
        if(i)path.lineTo(a,b);else path.moveTo(a,b);
      }
    }
    c.lineWidth=mobile?7:12;c.strokeStyle='#12485ab8';c.stroke(path);
    c.save();c.lineWidth=mobile?3.4:5;c.strokeStyle='#5fd8e1';c.shadowColor='#41fcfe';c.shadowBlur=12;c.stroke(path);c.restore();
    c.lineWidth=mobile?1.4:2;c.strokeStyle='#ccffff';c.stroke(path);
    // Schematic chevrons on individual segments indicate downstream.
    let last;
    for(const segment of water.line)for(let j=1;j<segment.length;j++){
      const [ax,ay]=project(segment[j-1]),[bx,by]=project(segment[j]);
      const x=(ax+bx)/2,y=(ay+by)/2,dx=bx-ax,dy=by-ay;
      if(Math.hypot(dx,dy)<(mobile?6:13)||last&&Math.hypot(x-last[0],y-last[1])<(mobile?66:140))continue;
      if(positions.some(([u,v])=>Math.hypot(x-u,y-v)<20)||boxes.some(q=>x>q.l-6&&x<q.r+6&&y>q.t-6&&y<q.b+6))continue;
      c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.lineWidth=2.1;
      c.beginPath();c.moveTo(-3,-4);c.lineTo(2,0);c.lineTo(-3,4);c.strokeStyle='#e3ffff';c.stroke();c.restore();last=[x,y];
    }
    const rendered=new Set(zones.map(z=>z.current.id));
    for(const key of water.ids){
      if(rendered.has(key))continue;
      const [x,y]=project(places[key]);
      if(positions.some(([u,v])=>Math.hypot(x-u,y-v)<14)||boxes.some(q=>x>q.l-5&&x<q.r+5&&y>q.t-5&&y<q.b+5))continue;
      c.fillStyle='#d4f7f0af';c.beginPath();c.arc(x,y,mobile?1.8:2.6,0,2*Math.PI);c.fill();
    }
    const hits=[];
    for(const [i,q] of boxes.entries()){
      const [x,y]=positions[i],key=zones[i].current.id,selected=key===id;
      buttons[i].style.left=q.l+'px';buttons[i].style.top=q.t+'px';
      c.beginPath();c.moveTo(x,y);c.lineTo(clamp(x,q.l+3,q.r-3),clamp(y,q.t+3,q.b-3));
      c.lineWidth=1.3;c.strokeStyle=selected?'#ffdc8e':'#d4f5ed';c.stroke();
      const r=selected?6:4;
      c.save();c.translate(x,y);
      c.shadowBlur=selected?18:6;c.shadowColor=selected?'#ffcf76':'#8ad6cc';c.fillStyle=selected?'#ffce75':'#dbfffb';
      c.rotate(Math.PI/4);c.fillRect(-r,-r,2*r,2*r);c.lineWidth=1.3;c.strokeStyle='#0b3f4b';c.strokeRect(-r,-r,2*r,2*r);c.restore();
      hits.push([x,y,13,13,key]);
    }
    c.restore();
    return {hits,here:positions[view.here.i]};
  }
  const api={frame,paint};
  if(typeof module==='object')module.exports=api;else root.WaterMap=api;
})(globalThis);
