(function(root){
  'use strict';
  const pi=Math.PI,tau=2*pi;
  const clip=n=>Math.max(0,Math.min(1,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=t=>(1-Math.cos(t*pi))/2;
  const gold='#ffe197',dark='#071f29';
  // Scenery remains a still frame. Only vector geometry, light, small
  // ripples and the simulated flight of the arrows move.
  function create(canvas,helm,onMove){
    const c=canvas.getContext('2d'),sprite=document.createElement('canvas'),ship=sprite.getContext('2d');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let w,h,u,base,r,boatKey='',frame,show,x=3,drawing,press;
    const dx=lane=>w/2+(lane-3)*u;
    const stroke=(color,size)=>{c.strokeStyle=color;c.lineWidth=size;c.stroke()};
    const line=(ax,ay,bx,by,color,size=1)=>{
      c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);stroke(color,size);
    };
    const oval=(x,y,a,b,color,size=0,rotate=0)=>{
      c.beginPath();c.ellipse(x,y,a,b,rotate,0,tau);
      if(size)stroke(color,size);else{c.fillStyle=color;c.fill()}
    };
    function bloom(x,y,r,bright){
      const radial=c.createRadialGradient(x,y,0,x,y,r);
      radial.addColorStop(0,bright);radial.addColorStop(1,'#ffd27200');
      oval(x,y,r,r,radial);
    }
    function stamp(angle,straw){
      const key=[angle,straw].join(',');
      if(key===boatKey)return;
      boatKey=key;
      const k=u*r;
      ship.setTransform(k,0,0,k,sprite.width/2,sprite.height/2);
      ship.clearRect(-2.55,-2.55,5.1,5.1);
      OarsBoat.paint(ship,angle,straw);
      const shade=ship.createLinearGradient(.2,-1.21,-.2,.32);
      shade.addColorStop(0,'#fff1ab20');shade.addColorStop(.52,'#8a6b3810');shade.addColorStop(1,'#051721a3');
      ship.globalCompositeOperation='source-atop';
      ship.fillStyle=shade;ship.fillRect(-2.53,-2.53,5.06,5.06);
      ship.globalCompositeOperation='source-over';
    }
    function craft(cx,y,a,s,wake,p){
      const k=Math.atan2(.6*Math.sin(a),Math.cos(a));
      const length=u*Math.hypot(Math.cos(a),.6*Math.sin(a));
      c.save();c.translate(cx,y);c.rotate(k);
      for(let i=0;i<5;i++){
        oval(0,u*.025,length*(1.82+i*.073),u*(.293+i*.043),'#00152438');
      }
      for(let i=0;i<38;i++){
        const theta=i*2.399,l=1+(.05+.147*wake)*(1+Math.cos(i*4.3+p*pi));
        const px=l*1.82*length*Math.cos(theta),py=l*.406*u*Math.sin(theta);
        line(px-u*(.035+i%4*.021),py,px+u*.08,py-u*.012*Math.sin(theta),i%2?'#80bdc782':'#b8d9cd4d',Math.max(1,.013*u));
      }
      c.restore();
      stamp(a,s.straw);
      c.save();c.translate(cx,y);
      const dim=sprite.width/r;
      if(Math.abs(Math.sin(a))<.22){
        c.save();c.scale(1,-.55);c.translate(0,-.44*u);
        c.globalAlpha=.15;
        for(let j=0;j<22;j++){
          const strip=sprite.height*.015;
          c.drawImage(sprite,0,sprite.height*.52-j*strip,sprite.width,strip*.74,
            -dim/2+Math.sin(j*39)*.03*u,dim*(.02-j*.015),dim,strip*.74/r);
        }
        c.restore();
      }
      c.drawImage(sprite,-dim/2,-dim/2,dim,dim);c.restore();
    }
    function light(s,a,lit){
      const x=dx(a.x),water=a.hit==='water';
      const start=h*.385,end=base-u*(water?.22:.89);
      const wide=u*.326;
      const beam=c.createLinearGradient(x,start-9,x,end);
      beam.addColorStop(0,'#ffe39e00');beam.addColorStop(.55,'#ffce6047');beam.addColorStop(1,lit?'#ffe1a677':'#f6c56916');
      c.beginPath();c.moveTo(x-wide*.32,start-8);c.lineTo(x+wide*.32,start-8);
      c.lineTo(x+wide,end);c.lineTo(x-wide,end);c.closePath();c.fillStyle=beam;c.fill();
      bloom(x,start,.35*u,'#ffcd6c93');
      const tip=Math.min(end-8,(start+end)*.5+7);
      c.save();c.setLineDash([3,5]);line(x,tip,x,end,'#ffeeaca6',1.2);c.restore();
      const m=Math.min(u*.12,13,(tip-start)*.35);
      if(m>0){
        line(x,start-m*.4,x,tip-.4*m,gold,1.8);
        for(const side of [-1,1]){
          line(x,start+1.1*m,x+side*m*.52,start+.44*m,gold,1.8);
          line(x,start+.41*m,x+side*m*.52,start-.27*m,gold,1.8);
        }
        c.beginPath();c.moveTo(x,tip+.4*m);c.lineTo(x+m*.73,tip-m);
        c.lineTo(x,tip-m*.65);c.lineTo(x-m*.73,tip-m);c.closePath();c.fillStyle=gold;c.fill();
      }
      if(water){
        oval(x,end,.3*u,.088*u,gold,1.4);
        oval(x,end,.445*u,.124*u,'#ffde8273',1);
      }
    }
    function ring(cx,i,on){
      const x=cx+i*u,y=base-u*.825,size=Math.max(6,Math.min(14,.15*u));
      if(on)bloom(x,y,u*.48,'#ffcf58df');
      oval(x,y,size+2,size+2,dark);
      oval(x,y,size,size,on?gold:'#e1ebdf',1.5);
      if(on){
        c.save();c.translate(x,y);c.rotate(pi/4);c.fillStyle=gold;
        c.fillRect(-size*.48,-size*.48,size*.96,size*.96);c.restore();
      }
    }
    function guide(s,cx){
      const aim=Oars.preview(s);
      for(const a of aim)light(s,a,a.hit==='new');
      for(let n=-1;n<2;n++){
        if(s.straw[s.side][1+(s.side?-n:n)])continue;
        ring(cx,n,Math.abs(x-s.x)<.13&&aim.some(a=>a.x===s.x+n));
      }
    }
    // Scatter arrows over each lane. The flight path starts at the camp.
    // The fletching trails the tangent of the projected parabolic arc.
    function volley(s,cx,p){
      if(p<.4){
        c.save();c.globalAlpha=1-p/.4;
        const r=u*(.15+p*2.4);
        oval(cx+(s.side?1:-1)*u,base-.59*u,r,r*.64,gold,2.4);c.restore();
      }
      const horizon=h*.31;
      for(const a of Oars.preview(s))for(let j=0;j<14;j++){
        const progress=(p-.159-.021*j)/.43;
        if(progress<0||progress>1.4)continue;
        const landed=a.hit!=='water',origin=dx(a.x);
        const x1=origin+(j%7-3)*u*.1;
        const y1=landed?base-u*(.73+.16*Math.sin(j*6.91)):base+u*.22*Math.sin(j*8.3);
        if(progress>=1){
          if(j%2)continue;
          const k=(progress-1)/.4;
          c.save();c.globalAlpha=1-k;
          if(landed)bloom(x1,y1,k*u*.39,'#ffeda4df');
          else{
            oval(x1,y1,u*.4*k,u*.1*k,'#9ce1efaa',1.4);
            line(x1,y1-u*.42*k*(1-k),x1+u*.14*k,y1-u*1.6*k*(1-k),'#d7fbffdb',1.8);
          }
          c.restore();continue;
        }
        const t=progress,y0=horizon+Math.cos(j)*u*.032,x0=mix(w/2,origin,.74)+Math.cos(j)*u*.23;
        const arc=(y1-y0)*.95;
        const x=mix(x0,x1,t),y=mix(y0,y1,t)-arc*4*t*(1-t)*.54;
        const tangent=Math.atan2(y1-y0-arc*2.16*(1-2*t),x1-x0);
        c.save();c.translate(x,y);c.rotate(tangent);
        const length=(.18+.38*t)*u;
        line(-length,0,0,0,'#162632bf',Math.max(2,length*.06));
        line(-length,0,0,0,'#f8d595',1.15);
        line(-length,0,-length*.77,0,'#ffebc0',Math.max(2,length*.084));c.restore();
      }
    }
    function draw(d,p){
      if(!w||!h)return;
      const {s,kind,prev,origin}=d,k=ease(p);
      const turn=kind==='turn',moving=kind==='move',firing=kind==='drum';
      x=moving?mix(origin,s.x,k):s.x;
      const cx=dx(x),a=pi*(turn?mix(prev.side,s.side,k):s.side);
      const wake=Math.sin(p*pi);
      const boat=firing&&p<.648?prev:s;
      c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);c.lineCap='round';
      const y=base+(moving||turn?wake*.047*u:firing?.019*u*Math.sin(p*5*tau)*wake:0);
      craft(cx,y,a,boat,wake,p);
      if(firing&&p<1)volley(prev,cx,p);
      if((p===1||moving)&&!Oars.done(s)){
        guide(s,cx);
        for(let j=1;j<6;j++){
          const here=j===s.x;
          const y=base+u*.89+(h-base-u*.89)*.39;
          const rad=here?5:2.6;
          c.save();c.translate(dx(j),y);c.rotate(pi/4);
          if(here){
            c.fillStyle='#ffdc91';c.fillRect(-rad,-rad,2*rad,2*rad);
            c.strokeStyle='#ffdf9770';c.lineWidth=1;c.strokeRect(-rad-3,-rad-3,2*rad+6,2*rad+6);
          }else{c.fillStyle='#d8ead29c';c.fillRect(-rad,-rad,2*rad,2*rad)}
          c.restore();
        }
      }
    }
    function redraw(now=performance.now()){
      cancelAnimationFrame(frame);
      if(!drawing)return;
      const d=drawing;
      const p=!d.duration||document.hidden||reduce.matches?1:clip((now-d.begin)/d.duration);
      draw(d,p);
      if(p<1)frame=requestAnimationFrame(redraw);
      else if(d.end){
        const fn=d.end;d.end=null;fn();
      }
    }
    function size(){
      w=canvas.clientWidth;h=canvas.clientHeight;
      r=Math.min(devicePixelRatio||1,2,2880/Math.max(1,w));
      u=Math.min(w*.121,h*.228,165);base=h*.694;
      canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
      sprite.height=sprite.width=Math.max(1,Math.round(5*u*r));
      boatKey='';redraw();
    }
    function set(s,kind='still',end=null){
      const prev=show||s;
      const duration=kind==='turn'?1020:kind==='move'?Math.min(460,135+100*Math.abs(x-s.x)):kind==='drum'?1250:0;
      drawing={s,prev,origin:x,kind,begin:performance.now(),duration,end};
      show=s;redraw();
    }
    const visible=()=>redraw();
    const observer=new ResizeObserver(size);
    observer.observe(canvas);size();
    document.addEventListener('visibilitychange',visible);
    const bound=n=>Math.max(1,Math.min(5,Math.round(n)));
    helm.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||helm.getAttribute('aria-disabled')==='true')return;
      const here=(e.clientX-canvas.getBoundingClientRect().left-w/2)/u+3;
      press={start:here,grab:Math.abs(here-x)<1.9?here-x:0,moved:false,id:e.pointerId};
      helm.setPointerCapture(e.pointerId);
    };
    helm.onpointercancel=helm.onlostpointercapture=()=>{press=null};
    helm.onpointermove=e=>{
      if(!press||e.pointerId!==press.id)return;
      const here=(e.clientX-canvas.getBoundingClientRect().left-w/2)/u+3;
      if(Math.abs(here-press.start)>.18)press.moved=true;
      if(press.moved)onMove(bound(here-press.grab));
    };
    helm.onpointerup=e=>{
      if(!press||e.pointerId!==press.id)return;
      if(!press.moved){
        const lane=Math.round(press.start),py=e.clientY-canvas.getBoundingClientRect().top;
        const beam=py<base+.13*u&&Math.abs(lane-press.start)<.46&&Oars.preview(show).some(a=>a.x===lane);
        onMove(beam?Oars.aim(show,lane):bound(press.start));
      }
      press=null;
    };
    function dispose(){
      observer.disconnect();document.removeEventListener('visibilitychange',visible);
      cancelAnimationFrame(frame);show=drawing=press=null;
      sprite.width=sprite.height=0;
    }
    return {set,dispose};
  }
  root.OarsStage={create};
})(globalThis);
