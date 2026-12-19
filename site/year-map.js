// A small number of people enter the same projected map as cities. Leader lines
// connect captions to geographic anchors only. They are not travel or social links.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.YearMap=api;
})(globalThis,function(){
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const overlaps=(a,b,p=0)=>a[0]<b[2]+p&&b[0]<a[2]+p&&a[1]<b[3]+p&&b[1]<a[3]+p;
  const box=(x,y,w,h)=>[x-w/2,y-h/2,x+w/2,y+h/2];
  function frame(points,{w,h,left,mobile,s,ox,oy}){
    if(!points.length)return {s,ox,oy};
    const xs=points.map(p=>(p.lng-111)*.85),ys=points.map(p=>33-p.lat);
    const l=left+(mobile?40:74),r=w-(mobile?68:100),t=mobile?77:102,b=h-(mobile?56:84);
    const low=Math.min(...xs),hi=Math.max(...xs),top=Math.min(...ys),end=Math.max(...ys);
    // Give a compact group of neighbouring cities room. The stars themselves
    // never move off their coordinates, even where two leaders fan out.
    const span=Math.max(hi-low,end-top);
    const magnify=points.length<2?1:clamp(6/Math.max(span,.1),1,mobile?1.76:1.35);
    s=Math.min(s*magnify,(r-l)/Math.max(.01,hi-low),(b-t)/Math.max(.01,end-top));
    if(magnify>1){
      ox=(w+left)*.5-(low+hi)*s/2;
      oy=h*.51-(top+end)*s/2;
    }
    return {s,ox:clamp(ox,l-low*s,r-hi*s),oy:clamp(oy,t-top*s,b-end*s)};
  }
  function layout(input,viewport,retry=true){
    const {w,h,left,mobile,reserved}=viewport;
    const anchors=input.filter(p=>p.x>=left+4&&p.y>=4&&p.x<w-4&&p.y<h-22);
    const areas=anchors.map(p=>box(p.x,p.y,20,20)).concat(reserved);
    const labels=[];
    for(const p of anchors){
      const first=p.actors[0]?.siteRole;
      const siteRole=first&&p.actors.every(a=>a.siteRole===first)?first:'';
      const placeWidth=siteRole?(p.where.length+siteRole.length)*(mobile?15:18)+24:p.where.length*15+10;
      const chars=p.actors.reduce((n,a)=>n+a.name.length,0);
      const sharedSource=p.actors.length>1&&p.actors.every(a=>a.origin===p.actors[0].origin)?p.actors[0].origin:'';
      const captions=p.actors[0]?.origin?(sharedSource?1:p.actors.length)*(mobile?18:20):0;
      const dense=mobile&&p.actors.length>=3;
      let width=p.step!==undefined?Math.max(mobile?56:70,p.where.length*(mobile?14:16)+10,(p.caption||'').length*(mobile?13:14)+8):Math.max(57,chars*(mobile?17:22)+(p.actors.length-1)*(dense?9:13)+(dense?4:14)+captions,placeWidth);
      let height=p.step!==undefined?(mobile?42:48):mobile?51:60;
      const candidates=[];
      const other=anchors.filter(t=>t!==p).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
      const separation=other?Math.hypot(other.x-p.x,other.y-p.y):Infinity;
      const compact=separation<(mobile?18:25);

      const test=(dx,dy)=>{
        const x=Math.round(clamp(p.x+dx,left+width/2+4,w-width/2-4));
        const y=Math.round(clamp(p.y+dy,height/2+6,h-height/2-33));
        const area=box(x,y,width,height);
        if(areas.some(b=>overlaps(area,b,3)))return;
        const ex=clamp(p.x,area[0],area[2]),ey=clamp(p.y,area[1]+4,area[3]-4);
        let cost=Math.hypot(ex-p.x,ey-p.y)+Math.abs(y-p.y)*.28+Math.abs(dx-x+p.x)*.22;
        if(separation<85){
          const vx=p.x-other.x,vy=p.y-other.y;
          if((ex-p.x)*vx+(ey-p.y)*vy<0)cost+=75;
          if(separation<25)cost+=20*(1-((ex-p.x)*vx+(ey-p.y)*vy)/Math.max(1,separation*Math.hypot(ex-p.x,ey-p.y)));
        }
        for(const a of areas){
          if(a[0]<=p.x&&a[2]>=p.x&&a[1]<=p.y&&a[3]>=p.y)continue;
          for(let i=1;i<6;i++)if(overlaps(box(p.x+(ex-p.x)*i/6,p.y+(ey-p.y)*i/6,4,4),a)){cost+=120;break}
        }
        candidates.push({x,y,ex,ey,area,width,height,cost});
      };
      for(const gap of [20,41,68,96,130]){
        for(const sign of [1,-1]){
          const dx=width/2+gap,dy=height/2+gap;
          test(sign*dx,0);test(0,sign*dy);
          for(const j of [1,-1]){test(sign*dx,j*dy*.73);test(sign*dx*.62,j*dy)}
        }
        if(candidates.some(a=>a.cost<50))break;
      }
      // A short viewport can fit an extra name in the gap between the
      // standard radial offsets. Search the free space before giving up
      // on the caption. Never shift the geographic anchor itself.
      const scan=()=>{
        const r=w-width/2-4,b=h-height/2-33;
        for(let x=left+width/2+4;x<r+7;x+=7){
          for(let y=height/2+6;y<b+6;y+=6)test(x-p.x,y-p.y);
        }
      };
      if(!candidates.length)scan();
      // In a short map, a single four-person line can span every anchor.
      // Let the names use two rows, retaining their order and touch sizes.
      let stacked=false;
      if(!candidates.length&&mobile&&p.actors.length===2&&captions){
        width=Math.max(placeWidth,...p.actors.map(a=>a.name.length*17+26));
        height=80;stacked=true;scan();
      }
      if(!candidates.length&&dense&&p.actors.length<=4&&!captions){
        const cols=[0,0];
        for(const [i,a] of p.actors.entries())cols[i%2]=Math.max(cols[i%2],a.name.length,2);
        width=Math.max(placeWidth,(cols[0]+cols[1])*17+14);
        height=80;stacked=true;scan();
      }
      const choice=candidates.sort((a,b)=>a.cost-b.cost)[0];
      if(choice){areas.push(choice.area);labels.push({...p,...choice,siteRole,dense,stacked,sharedSource,ax:p.x,ay:p.y,compact,separation})}
    }
    // When the closest caption takes the only space for a longer
    // one, offer the missed town first. Keep the original tab order.
    if(retry&&labels.length<anchors.length){
      const used=new Set(labels.map(r=>r.id));
      const first=anchors.filter(p=>!used.has(p.id));
      const alternative=layout([...first,...anchors.filter(p=>used.has(p.id))],viewport,false);
      if(alternative.length>labels.length){
        const order=anchors.map(p=>p.id);
        return alternative.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
      }
    }
    return labels;
  }
  function create(element){
    let key='',buttons=[];
    function hide(){element.hidden=true}
    function draw(data,viewport,project,ctx,spots,add){
      const inputs=data.sites.map(p=>{
        const [x,y]=project(p.id);
        // Changing the reader must not move the other names under the pointer.
        const actors=p.actors[0]?.slot!==undefined?p.actors.slice().sort((a,b)=>a.slot-b.slot):p.actors;
        return {...p,actors,x,y};
      });
      const rows=layout(inputs,viewport);
      const signature=rows.map(r=>r.id+'-'+r.actors.map(a=>[a.name,a.step,a.bookPlace,a.bookRef,a.story,a.speaker,a.actorName,a.event,a.excerpt,a.related,a.role,a.episode,a.group,a.witness,a.action,a.siteRole,a.origin].join(':')).join()).join('/')+data.year;
      if(key!==signature){
        key=signature;
        element.innerHTML=rows.map(r=>data.plate?
          '<div class="yearLabel"><button class="yearPlace" data-book-place="'+r.id+'" data-city="'+r.id+'">'+
          r.where+'<small>'+r.actors[0].name+'</small></button></div>':r.step!==undefined?
          '<div class="yearLabel traceThere"><button data-person-stop="'+r.step+'" aria-label="年表 · '+r.actors[0].name+' · '+r.where+' · '+r.actors[0].action+'">'+
          '<small>'+(r.caption||((r.actors[0].name.startsWith('史')?'史事':'演义')+' '+r.actors[0].name.slice(2)))+'</small><span>'+r.where+'</span></button></div>':
          '<div class="yearLabel">'+
          '<div>'+r.actors.map((a,idx)=>{
            const link=a.witness?'data-witness="'+a.witness+'" data-role="'+a.role+'"':a.group!==undefined?'data-co-read="'+a.group+'"':a.bookRef?'data-book-read="'+a.bookRef+'"':a.bookPlace?'data-book-place="'+a.bookPlace+'" data-city="'+a.bookPlace+'"':a.related?'data-near-scene="'+a.related+'" data-role="'+a.role+'"':
              a.speaker?'data-story-person="'+a.speaker+'"':a.actorName?'data-story-history="'+a.actorName+'"':
              a.episode?'data-episode-point="'+a.episode+'"':a.excerpt?'data-story-proof':a.story?'data-story-star="'+a.story+'"':a.event?'data-event="'+a.event+'"':YearPeople.link(a);
            const source=a.origin&&(!idx||!r.sharedSource)?' data-origin="'+a.origin+'"':'';
            const label=a.origin==='演'?'演义 · ':a.origin==='史'?'史事 · ':'';
            return '<button '+link+source+' aria-label="'+label+a.name+' · '+a.action+' · '+r.where+(a.siteRole?' · '+a.siteRole:'')+'">'+a.name+'</button>';
          }).join('<i aria-hidden="true">·</i>')+'</div>'+
          '<button class="yearPlace" data-city="'+r.id+'">'+r.where+(r.siteRole?'<em> · '+r.siteRole+'</em>':'')+'</button></div>').join('');
        buttons=[...element.children];
      }
      element.hidden=!rows.length;
      const marked=new Set();
      ctx.save();
      for(const [i,r] of rows.entries()){
        const el=buttons[i],current=r.step===undefined&&r.actors.some(p=>p.name===data.actor);
        el.style.left=r.x+'px';el.style.top=r.y+'px';el.style.width=r.width+'px';el.style.height=r.height+'px';
        el.classList.toggle('manyNames',!!r.dense);
        el.classList.toggle('twoRows',!!r.stacked);
        el.classList.toggle('traceHere',!!(data.regional&&current));
        const dim=!!data.actor&&!current;
        el.classList.toggle('distant',dim);
        for(const btn of el.querySelectorAll('[data-actor]'))btn.setAttribute('aria-pressed',btn.dataset.actor===data.actor?'true':'false');
        for(const btn of el.querySelectorAll('[data-witness],[data-story-person],[data-story-star]')){
          if(btn.textContent===data.actor)btn.setAttribute('aria-current','true');
          else btn.removeAttribute('aria-current');
        }
        const x=r.ax,y=r.ay;
        add(x,y,12,12);add(r.x,r.y,r.width/2+4,r.height/2+3);
        spots.push([x,y,12,12,r.id,undefined,r.step]);marked.add(r.id);
        ctx.globalAlpha=dim?.72:1;ctx.lineWidth=1;
        ctx.strokeStyle='#f3dd9acf';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(r.ex,r.ey);ctx.stroke();
        const scale=clamp(r.separation/28,.25,1)*(viewport.mobile?.85:1);
        if(r.step!==undefined){
          ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.lineWidth=1.4;
          const side=Math.max(2,5*scale);ctx.fillStyle='#132d38';ctx.strokeStyle='#d0f5f5';
          ctx.fillRect(-side,-side,side*2,side*2);ctx.strokeRect(-side,-side,side*2,side*2);ctx.restore();
          continue;
        }
        const g=ctx.createRadialGradient(x,y,1,x,y,(current?34:24)*scale);
        g.addColorStop(0,'#ffe393');g.addColorStop(.32,'#ffb84486');g.addColorStop(1,'#ffb64b00');
        ctx.fillStyle=g;ctx.fillRect(x-35,y-35,70,70);
        ctx.strokeStyle='#fff1bfb0';ctx.beginPath();ctx.arc(x,y,(current?14:11)*scale,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle='#fffbda';ctx.beginPath();
        for(let n=0;n<8;n++){
          const angle=n*Math.PI/4,d=n%2?Math.max(1.6,2.7*scale):Math.max(3,(current?13:10)*scale);
          ctx.lineTo(x+d*Math.cos(angle),y+d*Math.sin(angle));
        }
        ctx.closePath();ctx.fill();
      }
      ctx.restore();
      return marked;
    }
    return {draw,hide};
  }
  return {create,frame,layout};
});
