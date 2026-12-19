// Positions are percentages of an invented hill painting, never coordinates
// on the atlas. The board stays in place when the camp moves downhill.
(function(root){
  'use strict';
  const xy={
    w:[49,92],a:[22,76],b:[47,75],c:[76,77],
    d:[11,57],e:[35,59],f:[62,59],g:[87,56],
    h:[14,39],i:[35,42],j:[56,43],k:[81,40],
    l:[28,24],m:[49,26],n:[70,25],t:[51,10.5],u:[49,39]
  };
  const labels={w:'溪边',t:'山营',u:'道口'};
  const point=id=>xy[id].map(v=>v*10);
  const place=id=>'left:'+xy[id][0]+'%;top:'+xy[id][1]+'%;';
  const yoke='<g stroke-linejoin="round" stroke-linecap="round" stroke="#231708" stroke-width="4">'+
    '<path d="M-14 -6 L-7 -27 Q0 -30 8 -27 L13 -6 L5 2 L0 -11 L-4 3Z" fill="#955038"/>'+
    '<path d="M-39 -15 Q-2 -28 39 -15 M-38 -15 L-45 10 M-38 -15 L-30 10 M38 -15 L31 10 M38 -15 L45 10" fill="none"/>'+
    '<path d="M-39 -16 Q-2 -29 39 -16" stroke-width="3" stroke="#ffe1a7" fill="none"/>'+
    '<path d="M-16 -26 L0 -41 L16 -26 Q0 -22 -16 -26Z" fill="#f7c57e"/>'+
    [-38,38].map(x=>'<g transform="translate('+x+' 13)"><path d="M-12 -6 L-9 14 Q0 18 9 14 L12 -6" fill="#cf8645"/>'+
      '<ellipse cy="-6" rx="12" ry="5" fill="#9ce8f3"/></g>').join('')+'</g>';
  function bend(a,b){
    const [x,y]=point(a),[dx,dy]=point(b);
    const sway=(b.charCodeAt(0)%2?-1:1)*Math.min(30,(y-dy)*.16);
    return 'C'+[(.55*x+.45*dx)+sway,y-40,(.5*x+.5*dx)-sway,dy+44,dx,dy].join(' ');
  }
  const path=ids=>'M'+point(ids[0]).join(' ')+[...ids.slice(1)].map((id,i)=>bend(ids[i],id)).join('');
  function draw({stage,tap,current}){
    stage.innerHTML='<svg class="runLines" viewBox="0 0 1000 1000" aria-hidden="true"></svg>'+
      '<div class="runDots"></div><div class="runName runSource" style="'+place('w')+'">溪边</div>'+
      '<div class="runName runGate"></div><svg class="runTrip" viewBox="0 0 1000 1000" aria-hidden="true"></svg>';
    const lines=stage.querySelector('.runLines'),dots=stage.querySelector('.runDots'),gate=stage.querySelector('.runGate');
    const trip=stage.querySelector('.runTrip');
    const stops=WaterRun.gradients.join('');
    dots.innerHTML=[...stops].map(id=>'<button data-water-at="'+id+'" style="'+place(id)+'"><i></i></button>').join('');
    const choices=Array.from(dots.children);
    const near=document.createElement('div');
    near.className='runOldGate';
    near.textContent='山营另隔两段坡';
    stage.append(near);
    function render(s,help){
      stage.classList.remove('delivering');
      const {depth,links,trail,sealed,next,loads}=WaterRun.inspect(s);
      const top=s.low?'u':'t',last=trail.at(-1)||'w';
      gate.style.cssText=place(top);
      gate.textContent=labels[top];
      stage.classList.toggle('runLow',s.low);
      const roads=[],lit=[],dark=[];
      const valid=WaterRun.gradients.slice(0,depth).join('');
      for(const a of 'w'+valid){
        const to=a==='w'?'abc':WaterRun.gradients[depth-1].includes(a)?top:links[a];
        for(const b of to){
          const done=sealed.includes(a)||sealed.includes(b);
          const markup='<path d="'+path(a+b)+'"/>';
          (done?dark:last===a&&next.includes(b)?lit:roads).push(markup);
        }
      }
      const line=(type,edges)=>'<g class="'+type+'">'+edges.join('')+'</g>';
      const journeys=Array.from({length:loads},(_,i)=>'<path d="'+path('w'+sealed.slice(i*depth,i*depth+depth)+top)+'"/>');

      lines.innerHTML=(s.low?'<path class="runRoad" d="M0 400 Q420 357 600 393 T1000 343"/>':'')+
        line('lostPath',dark)+line('closedPath',journeys)+line('freePath',roads)+
        line('nextPath',lit)+(trail?'<path class="ownPath" d="'+path('w'+trail)+'"/>':'')+
        '<g class="runNow" transform="translate('+point(last).join(' ')+')">'+
        (last==='w'?'<ellipse class="runRing" rx="61" ry="19" cy="4"/>':'')+yoke+'</g>';
      for(const el of choices){
        const id=el.dataset.waterAt,n=next.indexOf(id),active=n>=0;
        el.hidden=!valid.includes(id);
        el.disabled=!active;
        el.className=active?'free'+(help===id?' aided':''):sealed.includes(id)?'lost':last===id?'here':trail.includes(id)?'passed':'';
        const pos=WaterRun.gradients.find(t=>t.includes(id)),k=pos.indexOf(id);
        el.setAttribute('aria-label','第'+(WaterRun.gradients.indexOf(pos)+1)+'层 · 从左第'+(k+1)+'处'+(active?'，按 '+(n+1)+' 前往':''));
        el.firstChild.textContent=active?n+1:'';
      }
      trip.replaceChildren();
    }
    function travel(s){
      const {depth}=WaterRun.inspect(s);
      const ids=s.path.slice(-depth);
      const route=path(ids.slice(-2)+(s.low?'u':'t'));
      stage.classList.add('delivering');
      trip.innerHTML='<path class="runTrace" d="'+route+'" pathLength="1"/><g class="runRunner">'+yoke+
        '<animateMotion dur=".54s" calcMode="paced" path="'+route+'" fill="freeze"/></g>';
      trip.querySelector('animateMotion').beginElement();
    }
    let pointer=null;
    const pick=e=>{
      const r=stage.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;
      if(!r.width)return;
      for(const id of WaterRun.inspect(current()).next){
        if(Math.hypot(x-xy[id][0],y-xy[id][1])<Math.max(6,22/r.width*100)){tap(id);return}
      }
    };
    stage.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      pointer=e.pointerId;stage.setPointerCapture(pointer);
      pick(e);
    };
    stage.onpointermove=e=>{if(e.pointerId===pointer)pick(e)};
    stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=()=>pointer=null;
    stage.onclick=e=>{if(e.detail===0)tap(e.target.closest('button')?.dataset.waterAt)};
    return {render,travel};
  }
  root.WaterStage={draw};
})(globalThis);
