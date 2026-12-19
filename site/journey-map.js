// Geographical dots are fixed by the gazetteer. Only the nameplates have art-directed positions.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.ChibiMap=api;
})(globalThis,function(){
  const layout=[
    {wancheng:[470,69],xiangyang:[125,280],xinye:[125,115]},
    {fancheng:[462,87],changbanpo:[130,265]},
    {jiangxia:[125,260],chaisang:[475,76]},
    {wulin:[137,70],sanjiangkou:[463,294]},
    {wulin:[137,70],sanjiangkou:[463,294]},
    {wulin:[129,294],chibi:[470,78]},
    {wulin:[129,294],chibi:[470,78]},
    {jiangling:[129,188],wulin:[260,293],chibi:[477,113]},
    {jiangling:[123,227],huarong:[475,127]}
  ];
  function project(scene,step,places){
    const nodes=scene.spots.map(([id,before,after,faction])=>({id,loc:places.get(id),before,after,faction}));
    const lats=nodes.map(x=>x.loc.lat),lngs=nodes.map(x=>x.loc.lng);
    const cx=(Math.min(...lngs)+Math.max(...lngs))/2,cy=(Math.min(...lats)+Math.max(...lats))/2;
    const scale=Math.min(860,340/((Math.max(...lngs)-Math.min(...lngs))*.85),166/(Math.max(...lats)-Math.min(...lats)));
    const xy=([lng,lat])=>[300+(lng-cx)*.85*scale,184+(cy-lat)*scale];
    const point=id=>{const p=places.get(id);return xy([p.lng,p.lat])};
    const pins=nodes.map(n=>({...n,point:point(n.id),label:layout[step][n.id]}));
    const lines=scene.links.map(([from,to,caption],i)=>{
      const [x,y]=point(from),[a,b]=point(to);
      const bend=i===0 ? .33 : -.33;
      const c=(x+a)/2+(b-y)*bend,d=(y+b)/2-(a-x)*bend;
      return {from,to,caption,curve:[x,y,c,d,a,b]};
    });
    return {cx,cy,scale,xy,pins,lines};
  }
  function parse(hash){
    const p=new URLSearchParams(hash.replace(/^#/,''));
    const step=/^[0-8]$/.test(p.get('step'))?Number(p.get('step')):0;
    const phase=p.get('phase')==='before'?'before':'after';
    return {step,phase,map:p.get('part')==='map'};
  }
  function hash(step,phase,map=false){
    return '#step='+step+(phase==='before'?'&phase=before':'')+(map?'&part=map':'');
  }
  return {project,parse,hash};
});
