// A small sailing illustration in screen space, tethered to a geographic point.
window.Vessel=(()=>{
  const path=(c,d,fill,stroke,width=1)=>{
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  };
  function junk(c,x,y,left,k,t){
    c.save();c.translate(x,y);c.scale(left?-k:k,k);c.lineJoin='round';
    c.shadowBlur=9;c.shadowColor='#0b2226';
    path(c,'M-50 3 Q-30 0 38 1 Q20 6 -50 3','#1b3537c4');
    path(c,'M-62 7 Q-38 9 -15 4 M-48 12 L-21 9 M7 6 L40 3 M-69 -2 L-23 -1',null,'#fff4bd9c',1.2);
    c.rotate(Math.sin(t*31)*.029);
    path(c,'M-41 -15 Q-9 -6 43 -15 L29 -2 Q2 3 -30 -1Z','#653528','#ffce86',1.4);
    path(c,'M-36 -10 Q13 -3 39 -12 M-27 -15 L-26 -23 H-10 V-12 M-32 -23 L-22 -28 L-6 -23Z','#b46939','#ffd492',1.2);
    path(c,'M-22 -22 V-16 M-17 -22 V-15 M-12 -22 V-14 M-2 -11 L-2 -74 M21 -12 L21 -50',null,'#ffe2a5',1.4);
    path(c,'M-2 -74 Q-12 -80 -25 -71 Q-14 -75 -2 -68Z','#d55436','#ffd589',.7);
    function sail(x,y,k){
      c.save();c.translate(x,y);c.scale(k,k);
      const g=c.createLinearGradient(-14,-60,16,-18);g.addColorStop(0,'#ffd48a');g.addColorStop(.47,'#d8773e');g.addColorStop(1,'#aa3a24');
      path(c,'M-16 -56 Q-4 -59 1 -66 Q17 -55 15 -20 Q3 -16 -14 -15 Q-9 -33 -16 -56Z',g,'#ffe4a0',1.2);
      path(c,'M-13 -49 L9 -56 M-11 -41 L13 -47 M-11 -33 L15 -38 M-12 -24 L15 -29 M-2 -62 L-1 -18',null,'#673829',1);
      path(c,'M-10 -40 L12 -46 M-11 -23 L14 -28',null,'#ffc273',.9);
      c.restore();
    }
    sail(-2,0,1);sail(22,-5,.65);
    c.restore();
  }
  function frame(leg,w,h,margin,t){
    const small=!margin;
    const left=margin+(small?40:85),right=w-(small?84:112);
    const top=small?102:175,bottom=h-(small?122:178);
    const cw=Math.max(108,right-left),ch=Math.max(46,bottom-top);
    const s=Math.min(cw/((leg.east-leg.west)*.85),ch/(leg.north-leg.south),small?141:221);
    // Ease towards midstream then settle back into the same frame at either end.
    const head=leg.point(t),u=Math.sin(Math.PI*t);
    const x=(leg.west+leg.east)/2,y=(leg.south+leg.north)/2;
    return {x:(left+right)/2,y:(top+bottom)/2,s:s*(1+.045*u),
      lng:x+(head.lng-x)*u*.10,lat:y+(head.lat-y)*u*.10};
  }
  function draw(c,channel,leg,screen,compact,t,done){
    c.save();c.lineJoin='round';c.lineCap='round';
    const line=(points,color,size,halo)=>{
      c.beginPath();for(const p of points)c.lineTo(...screen(p));
      c.shadowColor=halo||'transparent';c.shadowBlur=halo?11:0;
      c.strokeStyle=color;c.lineWidth=size;c.stroke();
    };
    line(channel.river,'#a4ebea',compact?2.3:3,'#64e4ef');
    line(leg.section(),'#15434b',compact?7:10);
    line(leg.section(),'#ffda85',compact?3:4,'#ffba41');
    if(t>0&&!done)line(leg.section(0,t),'#fff5c8',compact?4:5,'#fff4aa');
    const head=leg.point(t);
    for(const u of [.29,.71]){
      const [x,y]=screen(leg.point(u)),[ax,ay]=screen(leg.point(u-.025)),[bx,by]=screen(leg.point(u+.025));
      if(!done&&Math.abs(u-t)<.13)continue;
      c.save();c.translate(x,y);c.rotate(Math.atan2(by-ay,bx-ax));c.shadowBlur=0;
      if(compact)c.scale(.76,.76);
      path(c,'M-6 -7 L9 0 L-6 7 L-2 0Z','#fff0bc','#714624',1.2);c.restore();
    }
    if(!done){
      const [x,y]=screen(head);
      junk(c,x,y,leg.start>leg.end,compact?.54:1,t);
    }
    c.restore();
  }
  return {frame,draw};
})();
