// A local equidistant grid approximation, identical for drawing and scoring.
// The inner rectangle (748 × 652) leaves room for pins at a 320 px viewport.
(function(root){
  function project(points){
    const middle=values=>(Math.max(...values)+Math.min(...values))/2;
    const lat=middle(points.map(p=>p.lat)),lng=middle(points.map(p=>p.lng));
    const grid=points.map(p=>({x:111.2*(p.lng-lng)*Math.cos(lat*Math.PI/180),y:111.2*(lat-p.lat)}));
    const unit=Math.max(...grid.flatMap(p=>[Math.abs(p.x)/374,Math.abs(p.y)/326]));
    return {x:v=>500+111.2*(v-lng)*Math.cos(lat*Math.PI/180)/unit,y:v=>450+111.2*(lat-v)/unit,unit};
  }
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  // Positive means inside the chosen half-plane or circle.
  function margin([kind,a,b],p,points){
    const q=points[a];
    if(kind==='x'||kind==='y')return b*(p[kind]-q[kind]);
    if(kind==='near')return (dist(p,points[b])**2-dist(p,q)**2)/(2*dist(q,points[b]));
    return (b<0?-1:1)*(Math.abs(b)/points.unit-dist(p,q));
  }
  function plot(ids,places){
    const data=ids.map(id=>places[id]),grid=project(data);
    return Object.assign(data.map(p=>({...p,x:grid.x(p.lng),y:grid.y(p.lat)})),grid);
  }
  const tools={dist,margin,plot};
  if(typeof module==='object')module.exports=tools;else root.Survey=tools;
})(globalThis);
