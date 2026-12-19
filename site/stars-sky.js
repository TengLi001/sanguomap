// Decorative sky, independent of names and coordinates. Positions encode no geography.
window.StarSky=function(layer){
  const canvas=layer.querySelector('canvas'),ctx=canvas.getContext('2d');
  let width=0,height=0;
  // A small deterministic multi-scale dust map, repainted only on resize.
  function stardust(w,h,cx,cy,r,rand){
    const map=document.createElement('canvas');
    map.width=Math.min(960,Math.round(w*.67));map.height=Math.round(map.width*h/w);
    const painter=map.getContext('2d'),img=painter.createImageData(map.width,map.height);
    const cells=Float32Array.from({length:65536},()=>rand()-.5);
    function noise(x,y){
      const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
      const t=a*a*(3-2*a),u=b*b*(3-2*b),k=(i+j*256)&65535;
      return ((1-t)*cells[k]+t*cells[(k+1)&65535])*(1-u)+((1-t)*cells[(k+256)&65535]+t*cells[(k+257)&65535])*u;
    }
    for(let i=0,k=0;i<map.height;i++)for(let j=0;j<map.width;j++,k+=4){
      const x=(j*w/map.width-cx)/r,y=(i*h/map.height-cy)/r;
      if(Math.abs(x)>2.4)continue;
      const bend=noise(x*2,y*2)*.35+Math.sin(3*x)*.15;
      const d=y+x*.56-bend;
      let n=0;
      for(let scale=3,m=.65;scale<=384;scale*=2,m*=.69)n+=noise(x*scale+3,y*scale-13)*m;
      const t=Math.max(0,.36+n)*Math.exp(-2.8*d*d-.24*x*x);
      const value=t*t*185*(.24+.76*Math.min(1,Math.abs(d+n*.27)*7));
      const warm=Math.max(0,Math.min(1,.25+noise(x*1.5+12,y*2)*1.9));
      img.data[k]=value*(.32+warm);img.data[k+1]=value*(.93-warm*.22);
      img.data[k+2]=value*(1.26-warm*.9);img.data[k+3]=Math.min(208,value*5)*Math.min(1,(2.4-Math.abs(x))*2.5);
    }
    painter.putImageData(img,0,0);ctx.drawImage(map,0,0,w,h);
  }
  function draw(){
    const w=layer.clientWidth,h=layer.clientHeight;
    if(!w||!h||w===width&&h===height)return;
    width=w;height=h;
    const ratio=Math.min(2,devicePixelRatio,2560/w);
    canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);
    let seed=35791;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const cloud=()=>rand()+rand()+rand()+rand()-2;
    const portrait=w<730&&h>w;
    const atlas=layer.id==='yearSky';
    const compact=w<=830||w<=950&&innerHeight<=530;
    const cx=w*(atlas?(compact?.5:.67):portrait?.5:.702),cy=h*(atlas?.39:portrait?.29:.445);
    const r=Math.min(w*(portrait?.415:.224),h*(portrait?.22:.39));
    const glow=(x,y,size,color)=>{
      const grad=ctx.createRadialGradient(x,y,0,x,y,size);
      grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
      ctx.fillStyle=grad;ctx.fillRect(x-size,y-size,size*2,size*2);
    };
    ctx.globalCompositeOperation='lighter';
    stardust(w,h,cx,cy,r,rand);
    glow(cx,cy,r*1.6,'#16486480');glow(cx+r*.4,cy-r*.48,r*.96,'#38668366');
    // A loose band of stardust, with a darker seam cutting through the middle.
    for(let i=0;i<520;i++){
      const t=rand()*4-2,d=cloud()*.28;
      const x=cx+r*t,y=cy+r*(-.61*t-.14+.15*Math.sin(3*t)+d);
      glow(x,y,(.05+rand()*.36)*r,i%4?'#3677940a':'#dd714b0c');
    }
    for(let i=0;i<Math.min(18000,4300+w*h/90);i++){
      const t=rand()*5-2.5,d=cloud()*.36,free=i%4===0;
      const x=free?rand()*w:cx+r*t,y=free?rand()*h:cy+r*(-.61*t-.14+.15*Math.sin(3*t)+d);
      if(y>h*.79||!free&&Math.abs(d)<.05&&rand()<.82)continue;
      const radius=.25+Math.pow(rand(),7)*(free?1.45:.82);
      ctx.globalAlpha=(.06+rand()*.54)*Math.min(1,(h*.79-y)/(.2*h));
      ctx.fillStyle=i%5?'#d2eaff':'#ffbd76';ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
      if(radius>1.35)glow(x,y,radius*6,'#7ae9ff88');
    }
    ctx.globalAlpha=1;
    // The atlas draws its own orbit around the selected name. A second,
    // off-centre dial would look like a relationship between two stars.
    if(atlas)return;
    ctx.translate(cx,cy);ctx.strokeStyle='#edca8f60';ctx.lineWidth=.8;
    for(const k of [.68,.695,.97,1,1.013,1.23]){
      ctx.beginPath();ctx.arc(0,0,r*k,0,Math.PI*2);ctx.stroke();
    }
    for(let i=0;i<144;i++){
      ctx.rotate(Math.PI/72);
      ctx.beginPath();ctx.moveTo(r*.97,0);ctx.lineTo(r*(i%12===0?.9:i%3===0?.937:.955),0);ctx.stroke();
      if(i%12===0){ctx.fillStyle='#f9d79caa';ctx.fillRect(r-1.5,-1.5,3,3)}
    }
    ctx.rotate(-.36);ctx.beginPath();ctx.ellipse(0,0,1.62*r,.56*r,0,0,Math.PI*2);ctx.stroke();
  }
  // The initial resize runs after the journey has hidden the unused overview.
  const observer=new ResizeObserver(draw);observer.observe(layer);
  return ()=>observer.disconnect();
};
