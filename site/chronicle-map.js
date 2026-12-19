// Fit only the places named in this passage. The anchors never move away
// from the map projection. Captions can move to keep neighbouring names legible.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.ChronicleMap=api;
})(globalThis,function(){
  'use strict';
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const box=(x,y,w,h)=>({x,y,w,h});
  const crosses=(a,b,g=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+g&&Math.abs(a.y-b.y)<(a.h+b.h)/2+g;
  function frame(pins,w,h,mobile,zoom=1,px=0,py=0){
    const left=mobile?0:Math.min(530,w*.367),right=w-(mobile?32:84);
    const xs=pins.map(p=>(p.lng-111)*.85),ys=pins.map(p=>33-p.lat);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const padX=mobile?56:103,padY=mobile?73:113;
    // Keep enough of the surrounding valley or river to read the map in context.
    const s=Math.min(Math.max(90,right-left-padX*2)/Math.max(2.35,maxX-minX),
      Math.max(90,h-padY*2)/Math.max(1.85,maxY-minY),mobile?102:207)*zoom;
    return {s,ox:(left+right-(maxX+minX)*s)/2+px,oy:h*.478-(maxY+minY)*s/2+py,left,center:[(left+right)/2,h*.478]};
  }
  // Keep names off the two rivers and off the tips of arrows. A river
  // receives a soft penalty, an actual town or map control a hard one.
  function curve(points,{from,to,directed},proposed){
    const [x,y]=points[from],[a,b]=points[to],dx=a-x,dy=b-y,r=Math.max(1,Math.hypot(dx,dy));
    if(proposed)return [x,y,a,y,a,b];
    const end=Math.min(directed?14:9,r*.23);
    const bend=r>85?.092:0;
    return [x,y,(x+a)*.5+dy*bend,(y+b)*.5-dx*bend,a-end*dx/r,b-end*dy/r];
  }
  function inkGuard(points,arrows,lines,where,w,h,scene){
    const ink=[];
    function sample(a,b,weight){
      if(Math.max(a[0],b[0])<0||Math.min(a[0],b[0])>w||Math.max(a[1],b[1])<0||Math.min(a[1],b[1])>h)return;
      const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/11));
      for(let i=0;i<n;i++)ink.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,weight]);
    }
    for(const sections of lines.values())for(const line of sections){
      let prev=where(line[0]);
      for(let i=1;i<line.length;i++){
        const next=where(line[i]);sample(prev,next,6);prev=next;
      }
    }
    for(const [i,leg] of arrows.entries()){
      if(!scene?.topic?.ridge){sample(points[leg.from],points[leg.to],leg.directed?48:5);continue}
      // Sample the same projected curve that the reader sees, including
      // the turn east before the proposed northward approach.
      const [x,y,a,b,u,v]=curve(points,leg,scene.proposal&&i===0);
      let prev=[x,y];
      for(let k=1;k<=12;k++){
        const t=k/12,s=1-t;
        const next=[s*s*x+2*s*t*a+t*t*u,s*s*y+2*s*t*b+t*t*v];
        sample(prev,next,48);prev=next;
      }
    }
    return ink;
  }
  function layout(points,sizes,bounds,reserved,ink=[],sides=[]){
    const labels=[],taken=[...reserved,...points.map(([x,y])=>box(x,y,18,18))];
    const cx=points.reduce((n,p)=>n+p[0],0)/points.length,cy=points.reduce((n,p)=>n+p[1],0)/points.length;
    const near=(x,y)=>points.reduce((n,[a,b])=>n+1/(Math.hypot(a-x,b-y)+1),0);
    // Work from the most crowded points first. Try the sides nearest the
    // anchor before admitting a longer leader line elsewhere in the frame.
    const order=points.map(([x,y],i)=>({x,y,i,d:near(x,y)})).sort((a,b)=>b.d-a.d);
    for(const {x,y,i} of order){
      const [w,h]=sizes[i],L=bounds.l+w/2,R=bounds.r-w/2,T=bounds.t+h/2,B=bounds.b-h/2;
      let score=Infinity,best=null;
      function tryAt(a,b){
        const p=box(Math.round(clamp(a,L,R)),Math.round(clamp(b,T,B)),w,h);
        const length=Math.hypot(p.x-x,p.y-y);
        const penalty=taken.some(q=>crosses(p,q,4))?2000:0;
        const side=(x-cx)*(p.x-x)+(y-cy)*(p.y-y)<0?9:0;
        let cover=0;
        if(!penalty)for(const [a,b,weight] of ink){
          if(Math.abs(a-p.x)<w/2+3&&Math.abs(b-p.y)<h/2+3)cover+=weight;
        }
        const preference=sides[i];
        const offset=preference?(preference[0]*(p.x-x)+preference[1]*(p.y-y))/Math.max(1,length):0;
        // Very close towns on opposite banks need to preserve their
        // north/south order even when the two captions cannot stack.
        let flip=0;
        if(sides.length)for(const [qx,qy] of points){
          const dy=qy-y;
          if(Math.abs(qx-x)>28||Math.abs(dy)>76||Math.abs(dy)<4)continue;
          if(Math.sign(dy)*((y+qy)/2-p.y)<Math.min(13,Math.abs(dy)*.45))flip+=200;
        }
        const cost=length+penalty+side+Math.min(580,cover)+flip-offset*23+.08*Math.min(Math.abs(p.x-x),Math.abs(p.y-y));
        if(cost<score){score=cost;best=p}
      }
      for(let k=0;k<5&&score>1000;k++){
        const rx=w/2+14+k*13,ry=h/2+16+k*13;
        for(const offset of [0,-.48,.48,-.94,.94]){
          tryAt(x+offset*rx,y-ry);tryAt(x+offset*rx,y+ry);
          tryAt(x-rx,y+offset*ry);tryAt(x+rx,y+offset*ry);
        }
      }
      if(score>1000)for(let a=L;a<=R;a+=5)for(let b=T;b<=B;b+=5)tryAt(a,b);
      labels[i]=best;taken.push(best);
    }
    return labels;
  }
  // Two forces may converge on one town. Mark the direction midstream,
  // selecting a leg with a clear tangent and leaving both endpoints free.
  function current(leg,where){
    const a=where(leg.point(0)),b=where(leg.point(1));
    const distance=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(distance<30)return;
    let best,score=-Infinity;
    for(const t of [.55,.44,.66,.33,.73,.26]){
      const [x,y]=where(leg.point(t)),[x0,y0]=where(leg.point(t-.095)),[x1,y1]=where(leg.point(t+.095));
      const dx=x1-x0,dy=y1-y0;
      const n=Math.hypot(dx,dy);
      if(n<.06*distance)continue;
      const dev=Math.abs((x-x0)*dy-(y-y0)*dx)/n;
      const weight=(dx*(b[0]-a[0])+dy*(b[1]-a[1]))/n/distance-2*dev/distance-.33*Math.abs(t-.5);
      if(weight>score){best={x,y,angle:Math.atan2(dy,dx)*180/Math.PI};score=weight}
    }
    return best;
  }
  function create(container,channel){
    let key=null,labels=[],anchors=[],leaders=[],routes=[],sections=[],legs=[],directions=[];
    function pointsFor(scene){
      return scene.topic?.frame||scene.pins.concat(...sections.filter(Boolean));
    }
    function update(scene){
      if(!scene){container.hidden=true;container.replaceChildren();key=null;return}
      if(key===scene.key)return;
      key=scene.key;container.hidden=false;
      container.classList.toggle('proposed',!!scene.proposal);
      legs=scene.arrows.map(a=>a.water?channel.leg(scene.pins[a.from].id,scene.pins[a.to].id):null);
      sections=legs.map(leg=>leg?.section());
      const mark=a=>a.water&&a.directed&&scene.topic;
      container.innerHTML=`<svg class="journeyLines" aria-hidden="true">
        <defs><marker id="courseArrow" markerWidth="7" markerHeight="8" viewBox="0 0 7 8" refX="6" refY="4" orient="auto"><path d="M0 0L7 4L0 8L2 4Z" fill="#ffdc8d"/></marker></defs>
        ${scene.arrows.map((a,i)=>`<path class="courseSpan ${a.water?'water '+(a.directed?'move':'trace'):a.directed?'move':'pair'}" style="--n:${i}" pathLength="1" ${a.directed&&!mark(a)?'marker-end="url(#courseArrow)"':''}/>`).join('')}
        ${scene.pins.map(()=>'<path class="courseLead"/>').join('')}
        ${scene.arrows.map((a,i)=>mark(a)?`<path class="courseCurrent" data-leg="${i}" style="--n:${i}" d="M-10 -8 L10 0 L-10 8 L-5 0 Z"/>`:'').join('')}</svg>`+
        scene.pins.map((p,i)=>`<i class="coursePin" aria-hidden="true"></i><button type="button" data-city="${p.id}" style="--n:${i}"><b>${p.name}</b><small>${p.note}</small></button>`).join('');
      labels=[...container.querySelectorAll('button')];
      anchors=[...container.querySelectorAll('i')];
      leaders=[...container.querySelectorAll('.courseLead')];
      routes=[...container.querySelectorAll('.courseSpan')];
      directions=[...container.querySelectorAll('.courseCurrent')];
    }
    function draw(scene,w,h,mobile,where,left,lines){
      const points=scene.pins.map(where);
      const sizes=labels.map(b=>[b.offsetWidth,b.offsetHeight]);
      const nearest=points.map(([x,y],i)=>Math.min(...points.map(([a,b],j)=>i===j?Infinity:Math.hypot(x-a,y-b))));

      const controls=mobile?[box(w-25,65,41,119)]:
        [box(w-52,69,66,103),box(w-52,h-119,60,143)];
      const keyBox=document.getElementById('courseKey').getBoundingClientRect(),origin=container.getBoundingClientRect();
      controls.push(box(keyBox.x-origin.x+keyBox.width/2,keyBox.y-origin.y+keyBox.height/2,keyBox.width,keyBox.height));
      for(const sign of directions){
        const at=current(legs[+sign.dataset.leg],where);
        sign.style.display=at?'':'none';
        if(!at)continue;
        const {x,y,angle}=at;
        sign.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${mobile?.82:1.12})`);
        controls.push(box(x,y,22,22));
      }
      const ink=lines?inkGuard(points,scene.arrows,lines,where,w,h,scene):undefined;
      const preferred=scene.topic&&scene.pins.map(p=>scene.topic.sides?.[p.id]);
      const positions=layout(points,sizes,{l:left+6,r:w-7,t:8,b:h-(mobile?41:50)},controls,ink,preferred);
      const visible=points.map(([x,y])=>x>left-5&&x<w+4&&y>0&&y<h-22);
      scene.arrows.forEach(({from,to,directed},i)=>{
        if(sections[i]){
          const projected=sections[i].map(where);
          routes[i].setAttribute('d',projected.map(([x,y],index)=>(index?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(''));
          return;
        }
        const [x,y,a,b,u,v]=curve(points,{from,to,directed},scene.proposal&&i===0);
        routes[i].setAttribute('d',`M${x} ${y} Q${a} ${b} ${u} ${v}`);
      });
      labels.forEach((label,i)=>{
        const [x,y]=points[i],p=positions[i];
        const hide=!visible[i];
        const dot=Math.max(3.5,Math.min(mobile?10:14,nearest[i]*.54))+'px';
        anchors[i].style.width=anchors[i].style.height=dot;
        anchors[i].classList.toggle('small',nearest[i]<18);
        label.hidden=anchors[i].hidden=hide;
        leaders[i].style.display=hide?'none':'';
        label.style.left=p.x+'px';label.style.top=p.y+'px';
        anchors[i].style.left=x+'px';anchors[i].style.top=y+'px';
        leaders[i].setAttribute('d',`M${x} ${y}L${p.x} ${p.y}`);
      });
      if(!scene.topic)return positions;
      const blocked=positions.concat(controls,points.map(([x,y])=>box(x,y,20,20)));
      if(scene.topic.ridge)for(const [x,y,weight] of ink||[])if(weight>=40)blocked.push(box(x,y,8,8));
      return blocked;
    }
    return {update,draw,pointsFor};
  }
  return {frame,layout,inkGuard,current,create};
});
