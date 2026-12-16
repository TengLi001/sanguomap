// Light trails are sampled from the same clock as the year and the reader.
window.StarTideArt=function(canvas){
  const ctx=canvas.getContext('2d'),tau=2*Math.PI,{smooth,nests}=StarTide;
  let w,h,unit,scale;
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    scale=Math.min(2,devicePixelRatio||1);unit=Math.min(1.26,Math.max(.55,Math.min(w/1020,h/435)));
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx.setTransform(scale,0,0,scale,0,0);
  }
  function circle(x,y,r,color,alpha,ring=false){
    ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(ring){ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke()}
    else{ctx.fillStyle=color;ctx.fill()}
  }
  function halo(x,y,r,c,alpha){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c);g.addColorStop(.27,c+'68');g.addColorStop(1,c+'00');
    ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function flare(x,y,r,c,alpha){
    halo(x,y,r*3.7,c,alpha*.84);
    ctx.fillStyle=c;ctx.globalAlpha=alpha;ctx.beginPath();
    for(let j=0;j<8;j++){
      const a=j*tau/8,d=j%2?r*.105:j%4?r*1.38:r;
      ctx.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    ctx.closePath();ctx.fill();circle(x,y,r*.21,'#fffcea',alpha);
  }
  const poem=StarPoemArt(ctx,{circle,halo,flare});
  function draw(frame,still,quiet){
    const {visible,year,phase,gather,wash}=frame,t=year+phase;
    const left=Math.min(54,w*.12),top=Math.min(44,h*.15),W=w-left*2,H=h-top*2;
    const X=x=>left+W*x,Y=y=>top+H*y;
    ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
    if(frame.poem)return poem(frame,w,h,unit,quiet);
    // Swarms of dust around the three groups, not meeting lines.
    if(gather>0)for(const [cx,cy,color] of Object.values(nests)){
      const x=X(cx),y=Y(cy);
      halo(x,y,Math.min(W*.26,H*.52),color,gather*.36);
      ctx.save();ctx.translate(x,y);ctx.rotate((cx-.5)*1.68);
      for(let j=0;j<380;j++){
        const v=j/380,r=Math.sqrt(v),a=v*7+.23*t+(j%3)*tau/3+.38*Math.sin(j*87);
        circle(Math.cos(a)*W*.224*r,Math.sin(a)*H*.228*r,(.5+.6*(j%4)/3)*unit,color,gather*(1-v)*.78);
      }
      ctx.restore();
    }
    // Three moving sweeps of stardust fan out, then settle into a single stream.
    for(let j=0;j<870;j++){
      const q=(j*.618034+t*.014)%1,spread=.044+.21*(1-wash),n=j%3;
      const a=.35+.095*n+wash*.18+.17*Math.sin(q*6.2+.04*(t-280)+n*.52*(1-wash));
      const y=Y(a+spread*Math.sin(j*j)*Math.cos(j*8.1));
      circle(q*w,y,unit*(j%5===0?1.1:.58),n===0?'#ffa561':'#addcff',(.13+.35*wash+.11*gather)*(.65+.34*Math.cos(j+t*1.4)));
    }
    // Relax the brightest points in screen pixels, especially on narrow phones.
    for(const s of visible){s.px=X(s.x);s.py=Y(s.y)}
    const points=visible.filter(s=>s.priority>0);
    for(let pass=0;pass<5;pass++)for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
      const a=points[i],b=points[j],dx=b.px-a.px,dy=b.py-a.py;
      const gap=unit*(a.present||b.present?46:29);
      if(Math.abs(dx)>=gap||Math.abs(dy)>=gap)continue;
      const r=Math.hypot(dx,dy)||.01;
      if(r>=gap)continue;
      const k=(gap-r)*.5/r;
      a.px-=dx*k;b.px+=dx*k;a.py-=dy*k;b.py+=dy*k;
    }
    for(const s of points){
      s.px=Math.max(14,Math.min(w-14,s.px));
      s.py=Math.max(14,Math.min(h-14,s.py));
    }
    const falling=visible.filter(s=>s.fall);
    for(const s of visible){
      const x=s.px,y=s.py,color=s.person.color;
      const rise=still?1:s.rise;
      if(!rise)continue;
      const flicker=.94+.06*Math.cos(t*3.4+s.i);
      if(s.echo||s.dead||s.fading){
        const alpha=s.echo?1:.48;
        circle(x,y,(s.echo?13:4)*unit,color,alpha,true);
        halo(x,y,15*unit,color,alpha*.4);
        if(s.dead&&!s.echo||s.end===undefined)continue;
      }
      let r=(s.present?14:s.fading?4:8)*unit*flicker;
      if(s.birth){
        const u=still?.45:smooth(phase);
        circle(x,y,(8+35*u)*unit,'#ffe3a5',(1-u)*rise,true);
        r+=10*unit*(1-u);
        for(let k=0;k<24;k++){
          const a=k*2.4,d=(1-u)*(40+k*2)*unit;
          circle(x+Math.cos(a)*d,y+Math.sin(a)*d,1.4*unit,color,(1-u)*.89*rise);
        }
      }
      if(s.fall){
        const k=falling.indexOf(s),n=falling.length;
        const u=still?.51:smooth((phase-.16*k/n-(s.birth?.16:0))/(s.birth?.68:.84)),fade=1-smooth((u-.62)/.38);
        const dx=(x>w*.5?-1:1)*Math.min(w*.33,245),dy=Math.max((h-y)*.86,65);
        const fx=x+dx*u,fy=y+dy*u;
        circle(x,y,5*unit,color,.85,true);
        halo(x,y,(110+90*u)*unit,'#ff723a',.35*fade);
        if(u>0){
          const g=ctx.createLinearGradient(x,y,fx,fy);
          g.addColorStop(0,'#fc924400');g.addColorStop(.7,'#ffa955ad');g.addColorStop(1,'#fff7ca');
          for(let j=0;j<19;j++){
            const spread=unit*16*Math.sin(j*12.7);
            ctx.beginPath();ctx.moveTo(x+spread,y);ctx.quadraticCurveTo((x+fx)/2+spread,(y+fy)/2,fx,fy);
            ctx.lineWidth=j===0?unit*4:unit;ctx.globalAlpha=fade*(j===0?1:.28);ctx.strokeStyle=g;ctx.stroke();
          }
          for(let j=1;j<47;j++){
            const v=j/47,off=Math.sin(j*8.2)*v*unit*25;
            circle(fx-dx*u*v+off,fy-dy*u*v,unit*1.6,'#ffb056',fade*(1-v));
          }
        }
        flare(fx,fy,unit*(32-8*u),'#ffac59',fade);
      }else flare(x,y,r,s.echo?'#ffe3a9':color,s.light*rise);
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if(quiet)return;
    const size=Math.round(13+5*unit),occupied=[];
    ctx.font=size+'px "Songti SC",serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#000819';ctx.shadowBlur=5;
    for(const s of [...visible].sort((a,b)=>b.priority-a.priority||a.i-b.i)){
      if(s.priority<1||occupied.length>=(w<560?6:10))break;
      if(!still&&s.rise<.3)continue;
      const name=s.person.name,bw=ctx.measureText(name).width/2+7;
      const x=Math.min(w-bw,Math.max(bw,s.px));
      for(const sign of [1,-1]){
        const y=s.py+sign*(13+unit*12);
        if(y<size/2||y>h-size/2||occupied.some(p=>Math.abs(p.x-x)<p.bw+bw&&Math.abs(p.y-y)<size+5)
          ||visible.some(a=>a!==s&&a.priority>0&&Math.abs(a.px-x)<bw&&Math.abs(a.py-y)<size))continue;
        occupied.push({x,y,bw});s.label={x,y,bw};
        ctx.fillStyle=s.fall?'#ffcb94':s.echo?'#ffe7bc':s.priority>1?'#fff8e5':'#c9e3f2';
        ctx.fillText(name,x,y);break;
      }
    }
    ctx.shadowBlur=0;
  }
  return {resize,draw};
};
