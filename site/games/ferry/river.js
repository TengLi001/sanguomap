// Six times of day on an imagined crossing. Backdrop is painted once per
// size and watch. Only a departure requests animation frames.
window.FerryRiver=(function(){
  const tones=[
    ['#45697a','#edac7b','#f8deb0','#78908b','#56716d','#365b56','#193e3c','#617975'],
    ['#728fa1','#e8cfaa','#fff4d0','#94aaa2','#668a83','#365f5b','#1c403d','#547874'],
    ['#55899a','#aec8c3','#fff4dc','#99b4ac','#658f87','#376862','#153f3e','#417472'],
    ['#76949b','#ecd59e','#fff4d1','#96a590','#6c8777','#395e56','#203f39','#486f65'],
    ['#645f73','#e89864','#ffe3a2','#ad8974','#786f6b','#4a5353','#202f35','#536162'],
    ['#202e48','#9b6970','#ffd590','#6d6876','#444d63','#293e4a','#10282f','#27454f']
  ];
  const H=190;
  let cache,frame,active;
  function prepare(ctx,W,turn){
    const [high,low,light,distant,far,near,ink,water]=tones[turn-1];
    let seed=12713;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
    const stroke=(x,y,a,b,color,width=1)=>{
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    };
    const disc=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()};
    const grad=(y,h,a,b)=>{const g=ctx.createLinearGradient(0,y,0,h);g.addColorStop(0,a);g.addColorStop(1,b);return g};
    const sunX=W*[.32,.39,.47,.56,.65,.68][turn-1],sunY=[68,43,19,34,62,40][turn-1];
    box(0,0,W,H,grad(0,102,high,low));
    const aura=ctx.createRadialGradient(sunX,sunY,1,sunX,sunY,74);
    aura.addColorStop(0,light+'a3');aura.addColorStop(1,light+'00');
    box(0,0,W,112,aura);disc(sunX,sunY,turn===6?10:14,light);
    for(let i=0;i<55;i++){
      const x=rnd()*W,y=10+rnd()*78;
      box(x,y,4+66*rnd(),.4+1.4*rnd(),light+'28');
    }
    function skyline(y,h,color,a){
      ctx.beginPath();ctx.moveTo(0,112);
      for(let x=0;x<W+3;x+=2){
        const ridge=Math.sin(x*.026+a)+.45*Math.cos(x*.066-a)+.12*Math.sin(x*.21);
        const height=.25+Math.pow(Math.abs(x/W-.5)*2,1.25);
        ctx.lineTo(x,y-h*(ridge*.35+height)+rnd()*1.7);
      }
      ctx.lineTo(W,112);ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    skyline(83,35,distant,.2);skyline(93,31,far,1.8);
    box(0,60,W,45,grad(60,102,low+'00',low+'75'));
    skyline(102,19,near,3.5);
    // Distant roofs and groves disappear into the mist towards midstream.
    for(let i=0;i<Math.floor(W/12);i++){
      const x=rnd()*W,y=101-rnd()*4,w=5+rnd()*11;
      if(i%3){
        box(x,y-w*.26,w,w*.42,near);box(x+2,y-2,w*.3,1,light+'99');
        stroke(x-1,y-w*.28,x+w+1,y-w*.28,ink,.9);
        stroke(x+2,y-w*.38,x+w-2,y-w*.38,ink,1.8);
      }else disc(x,y-1,2+rnd()*4,near);
    }
    const haze=grad(88,110,low+'00',low+'ad');box(0,88,W,23,haze);
    box(0,103,W,87,grad(103,187,water,ink));
    box(0,103,W,58,grad(103,161,low+'b0',low+'00'));
    for(let i=0;i<W*1.2;i++){
      const x=rnd()*W,y=104+rnd()*87;
      box(x,y,2+rnd()*(3+(y-96)/5),.45+rnd()*.72,i%3?light+'27':ink+'40');
    }
    for(let i=0;i<86;i++){
      const dy=rnd()*82;
      box(sunX+(rnd()-.52)*(14+dy*.81),104+dy,rnd()*19+.6,.35+rnd()*1.2,light+(i%3?'8c':'53'));
    }
    const birdX=(sunX>.5*W?.33:.63)*W;
    for(let i=0;i<5;i++){
      const x=birdX+i*11,y=39+Math.abs(2-i)*3+rnd()*3;
      stroke(x-4,y-2,x,y,ink,.8);stroke(x,y,x+4,y-2,ink,.8);
    }
    function tree(x,y,h){
      stroke(x,y,x+3,y-h*.9,ink,h/17);
      for(let k=0;k<13;k++){
        const side=k%2?1:-1,dx=side*(.09+rnd()*.18)*h,dy=-h*(.34+.62*k/13);
        stroke(x+2,y+dy*.76,x+dx,y+dy,ink,.9);
        for(let j=0;j<25;j++){
          const u=x+dx+(rnd()-.5)*h*.24,v=y+dy+(rnd()-.5)*h*.14;
          disc(u,v,1.1+2*rnd(),j%5?ink:near);
          if(j%6===0)stroke(u,v,u-3,y+dy+h*.16*rnd(),ink+'a1',.65);
        }
      }
    }
    function bank(left){
      ctx.save();
      if(!left){ctx.translate(W,0);ctx.scale(-1,1)}
      const end=Math.max(32,W*.115);
      box(0,100,end*.62,22,ink);
      for(let i=0;i<19;i++){
        const v=rnd()*end*.74;disc(v,109+v/end*8,3+rnd()*11,ink);
      }
      tree(end*.14,108,left?92:66);tree(end*.48,111,left?43:81);
      const x=end*.48,y=107,w=Math.min(32,end*.73);
      box(x,y-17,w,23,near);box(x+3,y-10,w-6,16,ink);
      box(x+w*.26,y-7,w*.32,8,light);stroke(x+w*.42,y-8,x+w*.42,y+1,near);
      ctx.beginPath();ctx.moveTo(x-6,y-12);ctx.quadraticCurveTo(x+2,y-12,x+w*.25,y-21);
      ctx.lineTo(x+w*.81,y-21);ctx.quadraticCurveTo(x+w*.92,y-12,x+w+7,y-12);
      ctx.lineTo(x+w+2,y-9);ctx.lineTo(x-2,y-9);ctx.fillStyle=ink;ctx.fill();
      box(x+w*.18,y-22,w*.68,1,light+'99');
      box(0,123,end+7,5,ink);box(0,122,end+6,1.5,'#b99062');
      for(let j=0;j<4;j++){
        const a=end*(.2+j*.26);
        box(a,116,3,25,ink);box(a,116,2,2,low);
        for(let k=0;k<8;k++)box(a-3+rnd()*4,142+k*1.75,5+rnd()*3,1.4,ink+'83');
      }
      stroke(end-3,122,end-3,82,ink,1.7);
      box(end-7,87,8,11,'#bd5738');box(end-6,88,6,9,light);box(end-8,85,10,2,ink);
      for(let i=0;i<98;i++){
        const a=rnd()*W*.17,h=(1-a/(W*.17))*(4+52*rnd());
        stroke(a,194,a+9,190-h,ink,1+rnd());
        if(i%4===0)stroke(a+9,190-h,a+12,184-h,near,2);
      }
      ctx.restore();
    }
    bank(true);bank(false);
    // Dry brush grain on the still layers, seeded so it stays fixed during a crossing.
    for(let i=0;i<W*6;i++)
      box(rnd()*W,rnd()*H,.6+rnd()*3,.6,i%2?'#fffce51a':'#102d3010');
  }
  function vessel(c,load,x,y,side,t,moving){
    const ink='#142b29',edge='#ecc48c';
    c.save();c.translate(x,y);c.scale(side,1);
    const path=(d,color,stroke,width=1)=>{
      const p=new Path2D(d);
      if(color){c.fillStyle=color;c.fill(p)}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
    };
    const box=(a,b,w,h,color)=>{c.fillStyle=color;c.fillRect(a,b,w,h)};
    function passenger(dx,color,hat=false){
      c.save();c.translate(dx,-18);
      path('M-8 1Q-6 -11 -2 -15L4 -14L9 -5L13 0Z',color,ink);
      path('M-1 -15L-3 -20Q-2 -26 3 -24L6 -18L3 -14Z','#eaad7d',ink);
      path('M-4 -18Q-6 -28 1 -27L6 -24L5 -22L0 -22L-1 -18Z',ink);
      if(hat)path('M-8 -21L1 -29L12 -23Z','#d1a66a',ink);
      path('M-3 -11L1 -5L9 -5',null,edge,1.4);
      c.restore();
    }
    function cargo(id,dx){
      c.save();c.translate(dx,-17);
      if(id==='workers'){
        passengerLocal(-7,'#456267',true);passengerLocal(7,'#874433',false);
      }else if(id==='home'||id==='elder')passengerLocal(0,id==='home'?'#ba6241':'#768682',id==='elder');
      else if(id==='tools'){
        box(-8,-12,17,13,'#895739');box(-7,-10,14,2,edge);
        path('M-4 -11L-6 -18H5L4 -11M-7 -6H7',null,ink,1.8);
      }else if(id==='cloth'){
        for(let j=0;j<3;j++){
          box(-14,-5-j*6,28,5,j%2?'#e1cb99':'#568389');
          box(-10,-4-j*6,22,1,'#c7ddd2');
        }
        box(-6,-17,2,18,ink);box(7,-17,2,18,ink);
      }else{
        for(let r=-1;r<=1;r+=2){
          c.save();c.translate(r*7,0);
          path('M-4 -16L-5 -21L4 -20L3 -16Q13 0 5 1L-6 1Q-11 -3 -4 -16Z',
            id==='grain'?'#deaf67':id==='beans'?'#ae644b':'#a5ad6c',ink,1.3);
          box(-4,-17,9,2,ink);path('M-4 -10L-5 -4',null,edge,1.4);c.restore();
        }
      }
      function passengerLocal(i,color,hat){c.save();c.translate(0,18);passenger(i,color,hat);c.restore()}
      c.restore();
    }
    const phase=moving?t*Math.PI*4:0;
    const dip=moving?Math.max(0,Math.sin(phase)):0;
    if(moving){
      for(let i=0;i<4;i++)box(-81-i*4+Math.cos(phase+i)*4,3+i*2,8+i*5,.8,'#fedaa67d');
    }
    // Shallow hull, night lantern and gunwale.
    path('M-70 -26Q-32 -17 41 -19Q58 -19 70 -27L55 -6Q41 2 -43 1Q-58 -1 -70 -26Z','#683d2f',ink,2);
    path('M-64 -16Q-8 -6 62 -17L54 -5Q46 0 -40 0L-55 -4Z','#382a24');
    path('M-60 -12Q8 -4 61 -13M-55 -6Q4 0 55 -8',null,'#916443',1.35);
    box(46,-48,2,29,ink);box(45,-49,13,2,ink);box(51,-47,1,5,ink);
    box(48,-43,8,12,'#a85134');box(49,-42,6,9,'#ffd37c');
    box(48,-44,8,2,ink);box(48,-33,8,1,ink);
    // The weight of the ferryman transfers between his feet as the pole is planted.
    const lean=moving?Math.cos(phase)*3:0;
    path('M-43 -36L-50 -21L-45 -20L-39 -31L-31 -20L-26 -19L-32 -36Z',ink);
    c.save();c.translate(lean,0);
    path('M-45 -52L-36 -52L-29 -33L-47 -32L-43 -44Z','#3b5351',ink);
    path('M-45 -53L-42 -61L-35 -62L-33 -57L-34 -52L-38 -50Z','#d49762',ink);
    path('M-52 -57L-42 -66L-29 -60Q-35 -56 -52 -57Z','#c69a5f',ink);
    path('M-47 -36L-32 -37',null,'#be6647',2);
    const grip=moving?Math.sin(phase)*4:0;
    const pole=new Path2D();
    pole.moveTo(-22+grip,-61);pole.lineTo(-71+lean*3,4+dip*3);
    c.strokeStyle='#322923';c.lineWidth=2.1;c.stroke(pole);
    path('M-42 -49L-33 -44L-29 -51M-41 -46L-47 -39L-38 -40',null,ink,4);
    box(-31+grip,-52,4,4,'#d59666');box(-40+grip,-42,4,4,'#d59666');
    c.restore();
    let used=load.reduce((n,id)=>n+FerryGame.job(id).size,0);
    let dx=9-used*11;
    for(const id of load){
      const size=FerryGame.job(id).size;
      cargo(id,dx+size*11);dx+=size*22;
    }
    path('M-70 -24Q-22 -12 51 -19L69 -26',null,edge,2);
    path('M-50 2Q0 4 46 0',null,'#efdcab9e',1.2);
    c.restore();
  }
  function paint(el,s,t=0,moving=false){
    const width=el.clientWidth,height=el.clientHeight;
    if(!width||!height)return;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    if(el.width!==w||el.height!==h){el.width=w;el.height=h}
    const c=el.getContext('2d'),W=H*w/h;
    if(!c)return;
    if(!cache||cache.turn!==s.turn||cache.w!==w||cache.h!==h){
      const backdrop=document.createElement('canvas');
      backdrop.width=w;backdrop.height=h;
      const ctx=backdrop.getContext('2d');
      if(!ctx)return;
      ctx.scale(h/H,h/H);
      prepare(ctx,W,s.turn);
      cache={backdrop,w,h,turn:s.turn};
    }
    c.setTransform(1,0,0,1,0,0);c.drawImage(cache.backdrop,0,0);
    const side=s.bank==='W'?1:-1;
    const fraction=t*t*(3-2*t),shore=W*.115+62;
    const x=W/2+side*(fraction-.5)*(W-2*shore);
    const y=142+(moving?Math.sin(t*Math.PI*4)*1.4:0);
    c.save();c.scale(h/H,h/H);
    vessel(c,s.load,x,y,side,t,moving);
    c.restore();
    // Thin bands of reflected hull ripple out of phase below the waterline.
    c.save();c.globalAlpha=.23;
    const k=h/H,step=Math.max(1,Math.round(k*2));
    for(let i=0;i<30*k;i+=step){
      c.drawImage(el,(x-78)*k,y*k-i-step,k*156,step,
        (x-78+Math.sin(i/k*1.4+t*21)*2.6)*k,(y+2)*k+i,156*k,step);
    }
    c.restore();
  }
  function show(el,state){
    active={el,state,t:0,moving:false};
    paint(el,state);
  }
  function cross(el,state,done){
    if(!el||matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden){done();return}
    cancelAnimationFrame(frame);
    let start;
    active={el,state,t:0,moving:true};
    function finish(){
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',finish);
      active=null;done();
    }
    function move(now){
      start??=now;
      const t=Math.min(1,(now-start)/1100);
      if(!el.isConnected||t===1){finish();return}
      active.t=t;paint(el,state,t,true);frame=requestAnimationFrame(move);
    }
    document.addEventListener('visibilitychange',finish);
    frame=requestAnimationFrame(move);
  }
  addEventListener('resize',()=>{
    if(active?.el.isConnected)paint(active.el,active.state,active.t,active.moving);
  });
  return {show,cross};
})();
