// Draw a plank-built boat in its own coordinate system. x runs from bow
// to stern, y is port, z is height above the water. A single rotation moves
// the gunwales, freight and arrows together under a fixed southern camera.
(function(root){
  'use strict';
  const C='#281e1b',tar='#523223',oak='#98623b',ash='#c18b58',straw='#e3b963',silk='#943522';
  function paint(c,angle,stowed){
    const u=Math.cos(angle),v=Math.sin(angle),pieces=[];
    const project=([x,y,z])=>{
      const a=x*u-y*v,b=x*v+y*u,d=.8*b+.6*z,k=1/(1-d/23);
      return [a*k,(.6*b-.8*z)*k,d];
    };
    // Sort deck fittings in camera depth, with fine work painted on each
    // face. Keep the keel, deck and fittings in distinct passes.
    const path=(pts,fill,line,width=.009)=>{
      c.beginPath();
      pts.forEach((p,i)=>{const [x,y]=project(p);if(i)c.lineTo(x,y);else c.moveTo(x,y)});
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
    };
    const rod=(a,b,line,w)=>path([a,b],null,line,w);
    const part=(anchor,draw)=>pieces.push([project(anchor)[2],draw]);
    const flush=()=>{pieces.sort((a,b)=>a[0]-b[0]);for(const p of pieces)p[1]();pieces.length=0};
    c.save();c.lineJoin='round';c.lineCap='round';
    // Stations along the hull. Both stems are raised; the prow extends
    // beyond the floor of the bow. A band of pale wood caps each strake.
    const form=[[-1.9,.047,.54],[-1.52,.33,.37],[-1.1,.435,.30],[.94,.435,.30],[1.47,.35,.35],[1.74,.217,.42]];
    const rib=(i,side,t=1)=>{
      const [x,y,z]=form[i];
      return [x*(.855+.145*t),side*y*(.68+.32*t),z*t];
    };
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const a=t=>rib(i,side,t),b=t=>rib(i+1,side,t);
      part(a(.38).map((f,j)=>(f+b(.38)[j])*.5),()=>{
        const fills=side===1?[C,tar,'#72412a',oak]:['#34261e','#542f1e','#824f2a','#b4773c'];
        fills.forEach((col,j)=>{
          const l=j/4,r=l+.25;
          path([a(l),b(l),b(r),a(r)],col,C,.012);
          rod(a(r-.045),b(r-.045),'#e4a56388',.008);
        });
        rod(a(.74),b(.74),silk,.026);
      });
    }
    for(const i of [0,5])part(rib(i,1,.4),()=>path([rib(i,1,0),rib(i,-1,0),rib(i,-1),rib(i,1)],tar,C,.015));
    flush();
    const edge=[0,1,2,3,4,5].map(i=>rib(i,1)).concat([5,4,3,2,1,0].map(i=>rib(i,-1)));
    path(edge,oak,C,.034);
    for(let i=0;i<9;i++){
      const y=(i/4-1)*.425;
      rod([-1.74+Math.abs(y),y,.31],[1.61-Math.abs(y),y,.31],i%2?tar:'#d19758',.014);
    }
    for(const side of [-1,1]){
      const pts=form.map((_,i)=>rib(i,side));
      path(pts,null,C,.067);path(pts,null,ash,.037);
      path(pts.map(([x,y,z])=>[x,y,z+.018]),null,'#f2c476',.012);
    }
    // Indigo cloth stretched over bent bamboo. The ends are open.
    const ribTop=(x,i)=>[x,.378*Math.cos(i*Math.PI/10),.6+.34*Math.sin(i*Math.PI/10)];
    for(const end of [-.58,.72]){
      part([end,0,.55],()=>{
        const top=Array.from({length:11},(_,i)=>ribTop(end,i));
        path([[end,.378,.305],...top,[end,-.378,.305]],'#162522',tar,.034);
        path(top,null,'#e2b873',.023);
        rod([end,0,.49],[end,0,.925],tar,.027);
      });
    }
    const blue=['#112a34','#173d49','#264f5d','#346574','#45798a','#68909b','#73979b','#517a81','#234d5a','#1a4148'];
    for(let i=0;i<10;i++)part(ribTop(.07,i+.5),()=>{
      path([ribTop(-.58,i),ribTop(.72,i),ribTop(.72,i+1),ribTop(-.58,i+1)],blue[i],blue[i],.015);
      rod(ribTop(-.58,i),ribTop(.72,i),'#c4deb744',.009);
      for(const x of [-.556,-.25,.375,.694]){
        rod(ribTop(x,i),ribTop(x,i+1),'#37261c',.034);
        rod(ribTop(x+.005,i),ribTop(x+.005,i+1),'#deb169',.014);
      }
    });
    // A drum just behind the bow and a pennant distinguish the two ends.
    part([-.96,.01,.655],()=>{
      const rim=(z,r=.218)=>Array.from({length:24},(_,i)=>[-.98+Math.cos(i*Math.PI/12)*r,Math.sin(i*Math.PI/12)*r,z]);
      const foot=rim(.36),head=rim(.72);
      for(let i=0;i<24;i++){
        const j=(i+1)%24;
        path([foot[i],foot[j],head[j],head[i]],i%3?'#8f3123':'#b84a2f','#71301d');
        if(i%2===0)rod(foot[i],head[j],straw,.016);
      }
      path(head,'#d6ad72',C,.035);path(rim(.723,.18),'#edd393','#a54627',.016);
      rod([-1.09,-.14,.74],[-.86,.1,.74],tar,.025);
      rod([-1.05,.17,.75],[-.94,-.18,.75],oak,.021);
    });
    part([-1.635,0,.87],()=>{
      rod([-1.61,0,.39],[-1.69,0,1.29],C,.033);
      rod([-1.61,0,.39],[-1.69,0,1.29],ash,.014);
      path([[-1.69,0,1.26],[-1.4,.03,1.18],[-1.16,0,1.21],[-1.39,.04,1.04],[-1.664,0,.97]],'#b44329','#f4b567',.014);
      rod([-1.65,0,1.12],[-1.48,.03,1.13],'#ffd596',.028);
    });
    for(const side of [-1,1]){
      part([1.53,side*.37,.325],()=>{
        rod([1.28,side*.17,.56],[1.83,side*.64,.02],C,.046);
        rod([1.28,side*.17,.57],[1.83,side*.64,.03],ash,.024);
        rod([1.74,side*.565,.115],[1.83,side*.64,.025],oak,.072);
      });
      for(let i=0;i<3;i++){
        const x=i-1,b=(t,h,k=0)=>[x+t,side*(.445+.127*h+k),.256+.624*h];
        const full=stowed[side===1?1:0][i];
        part(b(0,.49),()=>{
          const back=side*u<0;
          const a=b(-.395,0),d=b(.395,0),l=b(-.407,1),r=b(.407,1);
          path([a,d,r,l],back?'#c9984e':'#ad7639','#4e321c',.026);
          for(let k=0;k<31;k++){
            const t=.026*k-.39,seed=Math.sin(7*k+i*9+side);
            const top=b(t+seed*.017,1+.055*seed);
            rod(b(t-.015*seed,.02),top,['#92622e','#e0a64a','#ffda83','#af7d38','#ebbd5f'][k%5],.021);
            rod(b(t,.72),top,k%4?'#ffda8488':'#ffe1a3',.012);
          }
          for(const t of [-.278,.26]){
            rod(b(t,0),b(t,1),tar,.047);
            rod(b(t+.01,0),b(t+.01,1),'#e9b471',.013);
          }
          for(const h of [.16,.69]){
            rod(b(-.428,h),b(.429,h),'#653922',.047);
            rod(b(-.43,h+.016),b(.43,h+.016),'#e7b066',.017);
          }
          path([l,r,b(.37,1,-.118),b(-.37,1,-.118)],'#f1c66d','#9e7136',.018);
          for(let k=0;k<14;k++)rod(b(.055*k-.37,1),b(.055*k-.37,1,-.11),k%2?'#a97842':'#ffda80',.012);
          if(full)for(let j=0;j<8;j++){
            const t=(j-3.5)*.09,h=.51+.32*Math.sin(j*51),end=b(t+.099*Math.sin(j),h+1.04+.22*Math.sin(j*2),.33);
            const start=b(t,h);
            rod(start,end,'#182525',.031);
            rod(start,end,'#d8a05a',.012);
            const f=end.map((n,k)=>n*.81+start[k]*.19);
            rod(f,end,'#372626',.052);rod(f,end,'#f0dca6',.028);
          }
        });
      }
    }
    flush();c.restore();
  }
  root.OarsBoat={paint};
})(globalThis);
