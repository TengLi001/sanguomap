// A fixed projection for the novel's theatre. Mercator height grid resampled to the same geographic projection.
(function(){
'use strict';
const colors={
  biao:['刘表','#494c40','#c4bf94'],guest:['刘备驻军','#913f32','#ffa372'],
  shen:['申氏','#494c40','#c4bf94'],meng:['孟达事变','#494c40','#c4bf94'],
  wei:['曹氏','#244d6b','#93c7ef'],shu:['刘备','#913f32','#ffa372'],wu:['孙氏','#146052','#73d8ae'],
  han:['汉','#815c29','#efc072'],jin:['晋','#665484','#d1b9fe'],qun:['群雄','#494c40','#c4bf94'],
  zhuo:['西北军','#875338','#ed9660'],ysn:['河北袁氏','#3d7583','#8de0eb'],ysh:['袁术','#924669','#fa92c3'],lzn:['益州刘氏','#744434','#efa578']
};
function label(f,y){
  if(f==='wei'&&y>=220)return '魏';
  if(f==='wu'&&y>=229)return '吴';
  if(f==='shu'&&y>=221)return '蜀';
  return colors[f][0];
}
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
function shape(coords,outline=false){
  const p=new Path2D();
  function add(points){
    if(Array.isArray(points[0][0]))return points.forEach(add);
    points.forEach(([x,y],i)=>{
      // The northern GIS polygons have long horizontal cut edges between adjacent strips.
      const seam=outline&&i&&Math.abs(points[i-1][0]-x)>5&&Math.abs(points[i-1][1]-y)<.1;
      p[i&&!seam?'lineTo':'moveTo']((x-111)*.85,33-y);
    });
  }
  add(coords);return p;
}
function create(geo,territory,places,select){
  const canvas=document.querySelector('#chart'), c=canvas.getContext('2d');

  const areas=Object.fromEntries(territory.regions.map(r=>[r.id,{...r,path:shape(r.rings),outline:shape(r.rings,true)}]));
  const groups={};
  for(const key of ['land','rivers','lakes','mountains']){
    groups[key]=geo[key].map(f=>[shape(f.geometry.coordinates),f.properties.name]);
  }
  const coastline=new Path2D();
  for(const [p] of groups.land)coastline.addPath(p);
  const layer=document.createElement('canvas'),b=layer.getContext('2d');
  let w,h,dpr,s,ox,oy,model,queued=false,panX=0,panY=0,zoom=1,focus,hits=[],split=55,cacheKey='';
  // Query the exact same polygons used for fills, independent of zoom and device scale.
  const lookup=document.createElement('canvas').getContext('2d'), owners=new Map();
  function owner(t,p){
    if(t.cities?.[p.id])return t.cities[p.id];
    const key=(t.base??t.year)+'/'+p.id;
    if(!owners.has(key)){
      const region=t.regions.map(i=>areas[i]).reverse().find(a=>lookup.isPointInPath(a.path,(p.lng-111)*.85,33-p.lat,'evenodd'));
      owners.set(key,region?.f);
    }
    return owners.get(key);
  }
  const byId=Object.fromEntries(places.map(p=>[p.id,p]));
  let course;
  let yearMap;
  let rivers,regionalCenter,portrait;
  const channel=Voyage.channel(geo,byId);
  let leg,progress=0;
  const toScreen=(p)=>[ox+(p.lng-111)*s*.85,oy+(33-p.lat)*s];
  const priority='chibi luoyang chengdu jianye changan xuchang xiangyang hanzhong xuzhou yecheng changsha baidicheng zhuojun shouchun jiangxia jingzhou nanzhong kuiji xiangping'.split(' ');
  const sorted=[...places].sort((a,b)=>(priority.includes(a.id)?priority.indexOf(a.id):300-a.eventCount)-(priority.includes(b.id)?priority.indexOf(b.id):300-b.eventCount));
  const divider=document.querySelector('#split');
  function moveDivider(x){
    split=clamp(x,5,95);divider.style.left=split+'%';divider.setAttribute('aria-valuenow',Math.round(split));schedule();
  }
  divider.onpointerdown=e=>{divider.setPointerCapture(e.pointerId);e.preventDefault()};
  divider.onpointermove=e=>{if(divider.hasPointerCapture(e.pointerId))moveDivider((e.clientX-canvas.getBoundingClientRect().left)/w*100)};
  divider.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();moveDivider(split+(e.key==='ArrowLeft'?-3:3))}};
  moveDivider(split);
  function schedule(){
    if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;if(model && canvas.offsetWidth){
        if(!document.getElementById('drawer').open&&!document.querySelector('.starBook[open]'))ensureArt();
        paint();
        scan?.();
      }})}
  }
  function reset(){panX=panY=0;zoom=1;schedule()}
  function size(){
    w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(2,devicePixelRatio);
    if(!w||!h)return;
    canvas.width=layer.width=w*dpr;canvas.height=layer.height=h*dpr;
    cacheKey='';schedule();
  }
  new ResizeObserver(size).observe(canvas);document.fonts.ready.then(schedule);
  function begin(ctx){
    ctx.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
    ctx.lineJoin='round';ctx.lineCap='round';
  }
  function flat(ctx){ctx.setTransform(dpr,0,0,dpr,0,0)}
  const {bounds,mini,source}=Mountains;
  const pins=new Map(),tip=document.getElementById('map-tip'),signal=document.getElementById('signal');
  const terrain=new Image();
  terrain.onload=()=>{cacheKey='';schedule()};
  let scan;
  document.getElementById('drawer').addEventListener('close',schedule);
  canvas.addEventListener('atlas-reveal',schedule);
  function ensureArt(){
    if(terrain.src)return;
    terrain.src=source('relief');
    for(let i=0;i<9;i++){
      const image=new Image();image.onload=schedule;image.src=source(i);pins.set(i,image);
    }
  }
  function terrainWash(ctx){
    if(!terrain.naturalWidth)return;
    const {north,south,west,east}=bounds;
    const x=(west-111)*.85,y=33-north;
    ctx.save();
    // The grey field modulates ink, preserving the colors of both snapshots.
    ctx.globalCompositeOperation='overlay';
    ctx.globalAlpha=.98;
    ctx.drawImage(terrain,x,y,(east-west)*.85,north-south);
    ctx.restore();
  }
  function land(){
    const key=[ox,oy,s].join('/');
    if(cacheKey===key)return;
    cacheKey=key;
    flat(b);b.fillStyle='#082630';b.fillRect(0,0,w,h);
    begin(b);b.fillStyle='#295353';b.strokeStyle='#72a6a0';b.lineWidth=1.5/s;
    for(const [p] of groups.land){b.fill(p);b.stroke(p)}
    b.strokeStyle='#e7d2a613';b.lineWidth=.7/s;
    for(let i=-60;i<=60;i+=3){
      b.beginPath();b.moveTo(i*.85,-40);b.lineTo(i*.85,40);b.moveTo(-60,i);b.lineTo(60,i);b.stroke()
    }
  }
  function regions(snap){
    begin(c);
    c.save();
    if(model.layer==='realm'){
      c.clip(coastline,'evenodd');
      for(const id of snap.regions){
        const a=areas[id];
        c.fillStyle=colors[a.f][1];c.fill(a.path,'evenodd');
      }
    }
    terrainWash(c);
    if(model.layer==='realm'){
      for(const id of snap.regions){
        c.strokeStyle='#fae2a791';c.lineWidth=.95/s;c.stroke(areas[id].outline);
      }
    }
    c.restore();
    c.fillStyle='#113d4c';for(const [p] of groups.lakes)c.fill(p);
    for(const [p,name] of groups.rivers){
      const big=/Huang|Chang Jiang|Yangtze/.test(name);
      c.lineWidth=(big?4:1.7)/s;c.strokeStyle='#092f46bd';c.stroke(p);
      c.lineWidth=(big?1.8:.8)/s;c.strokeStyle=big?'#9ed6d6':'#86c6d1bd';c.stroke(p);
    }
    flat(c);
  }
  const rangeNames=[
    ['秦　岭',107.6,33.6,-.05],['太 行 山',113.8,37.1,-1.15],['大 巴 山',107.5,31.9,-.24],
    ['南　岭',112,25.15,-.05],['武 陵 山',109.3,28.45,-.77],['祁 连 山',99,38.4,.25],
    ['黄　河',110.4,36.5,1.35,true],['长　江',115.6,29.9,-.25,true],
    ['东　海',124,30.3,0,true],['黄　海',122.8,34.5,0,true],
    ['汉　水',111.6,32.4,.34,true],['洞 庭 湖',112.85,29.24,0,true],['巴　山',108.7,32.2,.3],
    ['渭　水',108.1,34.32,.07,true],['巫　山',109.98,31.15,-.93],['剑 门 山',105.5,32.23,-.54]
  ];
  function updateLegend(){
    const legend=document.getElementById('legend');
    if(model.people){legend.innerHTML='<b>纪事地点 · 数字为件数 · 未必本人在场</b>';return}
    if(model.layer==='near'&&model.local?.water){
      legend.innerHTML='<b>'+model.local.water.water.name+'　·　现代河道与流向示意</b>';return;
    }
    if(model.layer==='near'){legend.innerHTML='<b>点地名移步　·　直线距离估算</b>';return}
    if(model.candidates){legend.innerHTML='<b>上北下南　·　现代地形示意</b>';return}
    if(model.river){
      legend.innerHTML='<b>长江　·　现代水系示意</b>';return;
    }
    if(model.course?.topic){
      legend.innerHTML='<b>'+model.year+' 年</b><span>现代地形与河道示意</span>';return;
    }
    if(model.layer==='relief'){
      const group=model.subjects?.sourceLabel;
      legend.innerHTML=(group?'<b>'+model.year+' 年 · '+group+'</b>':'')+'<span class="terrain-note">'+(model.subjects?.regional?'现代地形与水系示意':'现代地形参考　·　山脊与河谷')+'</span>';return;
    }
    if(model.layer==='events'){
      legend.innerHTML=model.count?'<b>'+model.year+' 年 · '+model.count+' 件纪事</b><span style="--color:#f7be67">数字为纪事件数</span>':'<b>'+model.year+' 年暂无收录 · 可拨动年尺</b>';return;
    }
    const years=[model.other,model.snap].filter(Boolean);
    const factions=new Set(years.flatMap(y=>y.regions.map(id=>areas[id].f)));
    legend.innerHTML=(!model.other&&model.year!==model.snap.base?'<b>版图 '+model.snap.base+'</b>':'')+[...factions].map(f=>{
      const names=new Set(years.filter(y=>y.regions.some(id=>areas[id].f===f)).map(y=>label(f,y.year)));
      return '<span style="--color:'+colors[f][2]+'">'+[...names].join('/')+'</span>';
    }).join('');
  }
  const eventSize=n=>Math.min(20,10+Math.sqrt(n)*2);
  // Group points when the labels would collide. Distinct locations remain individually selectable.
  function paintPeople(){
    const sheet=document.getElementById('castMarkers'),small=w<540||h<380;
    const bounds={l:10,t:small?43:68,r:w-10,b:h-(small?38:53)};
    const points=model.people.map(g=>byId[g.id]);
    const xs=points.map(t=>(t.lng-111)*.85),ys=points.map(t=>33-t.lat);
    const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);
    const px=small?55:85,py=small?40:66;
    s=Math.min((bounds.r-bounds.l-px*2)/dx,(bounds.b-bounds.t-py*2)/dy,small?195:310);
    ox=(bounds.l+bounds.r-(Math.min(...xs)+Math.max(...xs))*s)/2;
    oy=(bounds.t+bounds.b-(Math.min(...ys)+Math.max(...ys))*s)/2+12;
    land();flat(c);c.drawImage(layer,0,0,w,h);regions(model.snap);
    hits=[];signal.hidden=tip.hidden=true;
    const groups=points.map((p,i)=>({p,ids:[p.id],pos:toScreen(p),count:model.people[i].events.length}));
    groups.sort((a,b)=>Number(b.p.id===model.active)-Number(a.p.id===model.active)||b.count-a.count);
    const limit=small?4:7;
    let boxes;
    while(groups.length){
      let nearest=Infinity,join;
      groups.forEach(({pos:[x,y]},i)=>groups.slice(i+1).forEach(({pos:[a,b]},j)=>{
        const d=Math.hypot((x-a)*.8,y-b);
        if(d<nearest){nearest=d;join=[i,i+1+j]}
      }));
      if(groups.length<=limit&&nearest>(small?24:27)){
        boxes=Localities.fit(groups.map(g=>g.pos),bounds,groups.map(({p,count,ids},i)=>[
          Math.min(small?130:175,Math.max(small?72:94,(p.name.split('（')[0].length+Number(ids.length>1))*(small?15:20)+26+(count>1?24:0))),small?44:i?52:65]),false);
        if(boxes)break;
      }
      if(!join)return;
      const [i,j]=join;
      groups[i].ids.push(...groups[j].ids);groups[i].count+=groups[j].count;
      groups.splice(j,1);
    }
    c.save();
    const [cx,cy]=groups[0].pos;
    const glow=c.createRadialGradient(cx,cy,0,cx,cy,small?92:175);
    glow.addColorStop(0,'#ffd28882');glow.addColorStop(1,'#ff9c2e00');c.fillStyle=glow;c.fillRect(0,0,w,h);
    for(const radius of (small?[24,55]:[38,83,134])){
      c.beginPath();c.arc(cx,cy,radius,0,Math.PI*2);c.strokeStyle='#ffdf9c58';c.lineWidth=1;c.stroke();
    }
    for(const [name,lng,lat,angle,water] of rangeNames){
      const [x,y]=toScreen({lng,lat}),half=small?34:60;
      if(x<half||x>w-half||y<bounds.t+10||y>bounds.b-10)continue;
      if(boxes.some(b=>x+half>b.l&&x-half<b.r&&y+22>b.t&&y-22<b.b))continue;
      if(points.some(p=>{const [a,b]=toScreen(p);return Math.abs(x-a)<half&&Math.abs(y-b)<25}))continue;
      c.save();c.translate(x,y);c.rotate(angle);c.textAlign='center';c.font=(small?13:20)+'px "Songti SC",serif';
      c.shadowColor='#031519';c.shadowBlur=4;c.fillStyle=water?'#bcf0f0':'#e7d5b0';c.fillText(name,0,0);c.restore();
    }
    sheet.classList.toggle('compact',small);
    const signature=groups.map(g=>g.ids.join(',')).join('|');
    if(sheet.dataset.groups!==signature||sheet.dataset.active!==model.active||sheet.dataset.time!==model.peopleKey){
      sheet.dataset.groups=signature;sheet.dataset.active=model.active;sheet.dataset.time=model.peopleKey;
      sheet.innerHTML=groups.map(({p,ids,count},i)=>'<button data-ground="'+ids.join(',')+'" class="'+(i?'':'chosen')+'" aria-label="'+ids.map(k=>byId[k].name).join('、')+' 共 '+count+' 件">'+p.name.split('（')[0]+(ids.length>1?'等':'')+(count>1?'<small>'+count+'</small>':'')+'</button>').join('');
    }
    groups.forEach(({ids,pos:[x,y]},i)=>{
      const box=boxes[i],btn=sheet.children[i];
      Object.assign(btn.style,{left:box.l+'px',top:box.t+'px',width:(box.r-box.l)+'px',height:(box.b-box.t)+'px'});
      c.lineWidth=1;c.strokeStyle='#ffda8a';c.beginPath();c.moveTo(x,y);c.lineTo((box.l+box.r)/2,(box.t+box.b)/2);c.stroke();
      for(const [j,id] of ids.entries()){
        const [ax,ay]=toScreen(byId[id]);
        c.beginPath();c.arc(ax,ay,j?3:i?4:6,0,Math.PI*2);c.fillStyle=i?'#173139':'#d75533';c.fill();c.lineWidth=1.8;c.stroke();
        hits.push([ax,ay,12,12,i]);
      }
    });
    c.restore();
  }
  function paintLocal(mobile){
    const {p,nearby}=model.local;
    const cityList=[p,...nearby.map(n=>n.p)];
    const x=cityList.map(a=>(a.lng-111)*.85),y=cityList.map(a=>33-a.lat);
    const bounds={l:mobile?10:Math.min(570,w*.38),r:w-(mobile?10:40),t:Math.max(mobile?54:86,document.getElementById("layers").offsetTop+document.getElementById("layers").offsetHeight+4),b:h-(mobile?29:57)};
    if(model.local.water){
      const view=model.local.water;
      const buttons=Array.from(document.querySelectorAll('#vicinity button'));
      if(buttons.length!==view.zones.length)return;
      ({s,ox,oy}=WaterMap.frame(view.water.points,bounds,mobile));
      land();flat(c);c.drawImage(layer,0,0,w,h);regions(model.snap);
      const result=WaterMap.paint(c,{view,bounds,mobile,project:toScreen,places:byId,fit:Localities.fit,buttons,w,h});
      hits=result.hits;
      tip.hidden=true;signal.hidden=false;
      signal.style.left=result.here[0]+'px';signal.style.top=result.here[1]+'px';
      return;
    }
    const padX=mobile?50:85,padTop=mobile?77:140,padBottom=mobile?13:25;
    const dx=Math.max(...x)-Math.min(...x),dy=Math.max(...y)-Math.min(...y);
    s=Math.min((bounds.r-bounds.l-2*padX)/dx,(bounds.b-bounds.t-padTop-padBottom)/dy,280);
    ox=(bounds.l+bounds.r-(Math.min(...x)+Math.max(...x))*s)/2;
    oy=(bounds.t+bounds.b+padTop-padBottom-(Math.min(...y)+Math.max(...y))*s)/2;
    land();flat(c);c.drawImage(layer,0,0,w,h);regions(model.snap);
    const positions=cityList.map(toScreen);
    const buttons=Array.from(document.querySelectorAll('#vicinity button'));
    if(buttons.length!==positions.length)return;
    const sizes=buttons.map(el=>[el.offsetWidth,el.offsetHeight]);
    const boxes=Localities.fit(positions,bounds,sizes);
    const [cx,cy]=positions[0];
    c.save();
    c.fillStyle='#081e2c33';c.fillRect(0,0,w,h);
    const fade=c.createRadialGradient(cx,cy,0,cx,cy,mobile?130:265);
    fade.addColorStop(0,'#ffbd6555');fade.addColorStop(1,'#f9b76000');
    c.fillStyle=fade;c.fillRect(0,0,w,h);
    // Decorative bearing dial. A change of scale moves the places, not the ornament.
    c.save();c.translate(cx,cy);
    const radius=mobile?45:94;
    c.lineWidth=.85;c.strokeStyle='#ffdfa36b';
    for(const r of [radius-6,radius,radius*2]){
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    }
    c.beginPath();
    for(let i=0;i<72;i++){
      c.moveTo(0,radius);c.lineTo(0,radius+(i%9===0?11:3));c.rotate(Math.PI/36);
    }
    c.stroke();c.restore();
    // Stop bearings at the label boundary so a name is never struck through.
    c.save();c.beginPath();c.rect(0,0,w,h);
    for(const q of boxes)c.rect(q.l-1,q.t-1,q.r-q.l+2,q.b-q.t+2);
    c.clip('evenodd');
    c.lineWidth=mobile?1.25:1.75;c.strokeStyle='#ffe2a0';c.shadowColor='#14201b';c.shadowBlur=4;
    c.setLineDash([5,5]);
    for(const [a,b] of positions.slice(1)){
      c.beginPath();c.moveTo(cx,cy);c.lineTo(a,b);c.stroke();
    }
    c.setLineDash([]);
    for(const [name,lng,lat,angle,water] of rangeNames){
      const [mx,my]=toScreen({lng,lat});
      if(mx<bounds.l+55||mx>bounds.r-48||my<bounds.t+10||my>bounds.b-12)continue;
      if(boxes.some(q=>mx>q.l-45&&mx<q.r+45&&my>q.t-32&&my<q.b+40))continue;
      c.save();c.translate(mx,my);c.rotate(angle);c.textAlign='center';
      c.font=(mobile?13:19)+'px "Songti SC",serif';c.fillStyle=water?'#a9eefb':'#e5cd96';c.fillText(name,0,0);c.restore();
    }
    boxes.forEach(({l,t,r,b},i)=>{
      const btn=buttons[i];
      btn.style.left=l+'px';btn.style.top=t+'px';
      const [ax,ay]=positions[i];
      c.strokeStyle='#ffdc94';c.lineWidth=1.15;
      c.beginPath();c.moveTo(ax,ay);c.lineTo((l+r)/2,(t+b)/2);c.stroke();
      c.save();c.translate(ax,ay);c.rotate(Math.PI/4);
      c.fillStyle=i?'#ffe4a9':'#f3a542';const size=i?4:6;
      c.fillRect(-size,-size,size*2,size*2);c.strokeRect(-size,-size,size*2,size*2);c.restore();
    });
    c.restore();
    hits=positions.map(([x,y],i)=>[x,y,14,14,cityList[i].id]);
    tip.hidden=true;signal.hidden=false;signal.style.left=cx+'px';signal.style.top=cy+'px';
    c.restore();
  }
  function paint(){
    if(!w||!h)return;
    const {snap,other,active,route}=model;
    let subjects=model.layer==='events'&&model.subjects?.sites.some(s=>s.step!==undefined)?
      {...model.subjects,sites:model.subjects.sites.slice(0,1)}:model.subjects;
    const regional=subjects?.regional&&model.layer!=='events';
    const hasSubjects=!!subjects?.sites.length;
    regionalCenter=portrait=null;
    if(hasSubjects)yearMap??=YearMap.create(document.getElementById('yearMarks'));
    else yearMap?.hide();
    const mobile=window.matchMedia('(max-width: 830px), (max-height:530px) and (max-width:950px) and (orientation:landscape)').matches;
    if(model.people)return paintPeople();
    if(model.layer==='near')return paintLocal(mobile);
    const margin=mobile||other?0:model.river?Math.min(500,w*.35):Math.min(440,w*(w<=1100?.35:.33));
    const base=Math.min((w-margin)/(mobile?18:21),h/(mobile?13:15.8));
    s=base*zoom;ox=(w+margin)*.5+panX;oy=h*.465+panY;
    if(focus){ox-=(focus.lng-111)*.85*s;oy-=(33-focus.lat)*s}
    if(model.river){
      const frame=Vessel.frame(leg,w,h,margin,progress);
      s=frame.s*zoom;
      ox=frame.x+panX-(frame.lng-111)*.85*s;oy=frame.y+panY-(33-frame.lat)*s;
    }
    if(hasSubjects){
      const points=subjects.sites.map(site=>byId[site.id]);
      const view={w,h,left:margin,mobile,s:base,ox:(w+margin)*.5,oy:h*.465};
      if(regional&&(subjects.portrait||subjects.overview)){
        portrait=subjects.overview?ReadingRegion.contextFrame(points,subjects.overview.map(site=>byId[site.id]),view):
          ReadingRegion.portrait(points,byId[subjects.focusSite],view);
        if(subjects.overview&&zoom<.85)subjects={...subjects,sites:subjects.overview};
        regionalCenter=[portrait.cx,portrait.cy];
        zoom=Math.max(zoom,portrait.min);
        const camera=ReadingRegion.zoomPortrait(portrait,zoom);
        s=camera.s;ox=camera.ox+panX;oy=camera.oy+panY;
      }else{
        const frame=regional?ReadingRegion.frame:YearMap.frame;
        const bounds=frame(points,view);
        s=bounds.s*zoom;
        ox=bounds.ox+panX;oy=bounds.oy+panY;
        if(regional){
          regionalCenter=[view.ox,view.oy];
          ox+=(zoom-1)*(bounds.ox-regionalCenter[0]);
          oy+=(zoom-1)*(bounds.oy-regionalCenter[1]);
        }
      }
    }else if(!focus&&!other&&!model.river&&active&&zoom===1&&!panX&&!panY){
      const [x,y]=toScreen(byId[active]);
      oy+=clamp(y,35,h-57)-y;ox+=clamp(x,margin+36,w-48)-x;
    }
    if(model.course){
      const view=ChronicleMap.frame(course.pointsFor(model.course),w,h,mobile,zoom,panX,panY);
      s=view.s;ox=view.ox;oy=view.oy;
      regionalCenter=view.center;
      land();flat(c);c.drawImage(layer,0,0,w,h);regions(snap);
      hits=[];tip.hidden=signal.hidden=true;
      let highlighted;
      if(model.course.topic){
        rivers??=ReadingRegion.channels(geo.rivers);
        highlighted=new Map(model.course.topic.rivers.map(n=>[n,rivers.get(n)||[]]));
      }
      const boxes=course.draw(model.course,w,h,mobile,toScreen,view.left,highlighted);
      c.save();c.textAlign='center';c.textBaseline='middle';
      if(highlighted){
        const labels=ReadingRegion.labels(highlighted,{w,h,left:view.left,mobile,separate:true,project:toScreen,
          collide:(x,y,u,v)=>boxes.some(b=>Math.abs(x-b.x)<u+b.w/2+5&&Math.abs(y-b.y)<v+b.h/2+4),
          add:(x,y,u,v)=>boxes.push({x,y,w:u*2,h:v*2})});
        for(const [name,lines] of highlighted){
          c.beginPath();
          for(const line of lines)line.forEach((p,i)=>{
            const [x,y]=toScreen(p);
            if(!i)c.moveTo(x,y);else c.lineTo(x,y);
          });
          c.save();c.lineCap=c.lineJoin='round';
          c.strokeStyle='#26798995';c.lineWidth=mobile?4:7;c.stroke();
          c.strokeStyle='#abe4e7';c.lineWidth=(name==='长江'?2.8:1.9)*(mobile?.72:1);c.stroke();c.restore();
        }
        for(const {title,x,y,angle,size} of labels){
          c.save();c.translate(x,y);c.rotate(angle);c.font=size+'px "Songti SC",serif';
          c.shadowColor='#051821';c.shadowBlur=5;c.fillStyle='#c2f1fb';
          c.fillText(title,0,0);c.restore();
        }
      }
      for(const [name,lng,lat,angle] of rangeNames){
        if(model.course.topic&&/江|河|水/.test(name))continue;
        if(model.course.topic?.ridge&&name==='秦　岭'){
          // The ridgeline is broad. Keep the lettering on the same band
          // of high ground, clear of valley captions and arrows.
          const width=mobile?39:63;
          for(const offset of [0,.43,.82,1.2,1.5,-.55,-.95,-1.3]){
            const [x,y]=toScreen({lng:lng+offset,lat:lat+offset*.04});
            if(x<view.left+width*.6||x>w-width*.7||y<38||y>h-44)continue;
            if(boxes.some(p=>Math.abs(p.x-x)<p.w/2+width/2+2&&Math.abs(p.y-y)<p.h/2+(mobile?9:13)))continue;
            c.save();c.translate(x,y);c.rotate(angle);c.font=(mobile?13:21)+'px "Songti SC",serif';
            c.fillStyle='#f3dfab';c.shadowColor='#04151a';c.shadowBlur=5;c.fillText(name,0,0);c.restore();
            boxes.push({x,y,w:width,h:26});break;
          }
          continue;
        }
        const [x,y]=toScreen({lng,lat});
        if(x<view.left+50||x>w-66||y<47||y>h-73)continue;
        if(boxes.some(p=>Math.abs(p.x-x)<p.w/2+46&&Math.abs(p.y-y)<p.h/2+32))continue;
        const water=/江|河|水|湖|海/.test(name);
        c.save();c.translate(x,y);c.rotate(angle);
        c.font=(mobile?13:19)+'px "Songti SC",serif';c.shadowColor='#04151a';c.shadowBlur=6;
        c.fillStyle=water?'#b8e5e8':'#f3dfab';c.fillText(name,0,0);c.restore();
        boxes.push({x,y,w:76,h:36});
      }
      c.restore();
      return;
    }
    if(model.candidates){
      // Fit the three targets to the visible portion of the map, including label gutters.
      const points=model.candidates.map(id=>byId[id]);
      const xs=points.map(p=>(p.lng-111)*.85),ys=points.map(p=>33-p.lat);
      const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);
      const left=mobile?0:Math.max(margin,w*.38),right=mobile?w:w-35;
      const pad=mobile?52:96,top=mobile?94:154,bottom=mobile?43:85;
      s=Math.min((right-left-2*pad)/dx,(h-top-bottom)/dy);
      ox=(left+right-s*(Math.max(...xs)+Math.min(...xs)))/2;
      oy=(top+h-bottom-s*(Math.max(...ys)+Math.min(...ys)))/2;
      land();flat(c);c.drawImage(layer,0,0,w,h);regions(snap);
      tip.hidden=signal.hidden=true;hits=[];
      const positions=points.map(toScreen);
      // Geographic anchors stay fixed. Only the buttons can move to avoid neighbours.
      const boxes=[];
      const intersects=(a,b,gap)=>a.l<b.r+gap&&b.l<a.r+gap&&a.t<b.b+gap&&b.t<a.b+gap;
      const buttons=[...document.querySelectorAll('#targets button')];
      const sizes=buttons.map(el=>[el.offsetWidth,el.offsetHeight]);
      const anchors=positions.map(([x,y])=>({l:x-5,r:x+5,t:y-5,b:y+5}));
      const shifts=[0,12,-12,24,-24,36,-36,48,-48,60,-60,72,-72,90,-90,110,-110,132,-132,160,-160];
      for(const [i,button] of buttons.entries()){
        const [x,y]=positions[i],[width,height]=sizes[i];
        let best,score=Infinity;
        for(const dx of shifts)for(const dy of shifts){
          const cx=x+dx,cy=y+dy;
          const rect={l:cx-width/2,r:cx+width/2,t:cy-height,b:cy};
          if(rect.l<left+3||rect.r>w-4||rect.t<8||rect.b>h-34)continue;
          const penalty=boxes.some(other=>intersects(rect,other,10))?10000:0;
          const hit=anchors.some((a,j)=>(j!==i||dy>0)&&intersects(rect,a,3));
          const cost=Math.hypot(dx,dy*1.45)+penalty+(hit?2000:0);
          if(cost<score){score=cost;best=rect}
        }
        if(!best)continue;
        boxes.push(best);
        const bx=(best.l+best.r)/2,by=best.b;
        button.style.left=bx+'px';button.style.top=by+'px';
        c.save();c.beginPath();c.moveTo(x,y);c.lineTo(bx,by-12);
        c.lineWidth=1.5;c.strokeStyle='#ffe2a1';c.stroke();
        c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#ffca76';c.fillRect(-4,-4,8,8);c.strokeRect(-4,-4,8,8);c.restore();
      }
      if(model.answer){
        const [x,y]=toScreen(byId[model.answer]);
        signal.style.left=x+'px';signal.style.top=y+'px';signal.hidden=false;
      }
      for(const [name,lng,lat,angle,water] of rangeNames){
        const [x,y]=toScreen({lng,lat});
        if(x<left+42||x>w-42||y<45||y>h-45||boxes.some(b=>intersects(b,{l:x-45,r:x+45,t:y-40,b:y+40},10)))continue;
        c.save();c.translate(x,y);c.rotate(angle);c.textAlign='center';c.font=(mobile?13:19)+'px "Songti SC",serif';
        c.fillStyle=water?'#aee6ef':'#ebd4a5';c.shadowBlur=4;c.shadowColor='#041721';c.fillText(name,0,0);c.restore();
      }
      return;
    }
    land();flat(c);c.drawImage(layer,0,0,w,h);
    if(other){
      for(const [start,end,year] of [[0,split,other],[split,100,snap]]){
        c.save();c.beginPath();c.rect(w*start/100,0,w*(end-start)/100,h);c.clip();regions(year);c.restore();
      }
    }else regions(snap);
    const taken=[];hits=[];tip.hidden=true;signal.hidden=true;
    const activity=model.layer==='events'&&model.count>0,clusters=new Map(),physical=model.layer==='relief';
    const layerBox=document.getElementById('layers');
    if(!other){
      const lw=layerBox.offsetWidth;
      add(layerBox.offsetLeft+lw/2,layerBox.offsetTop+layerBox.offsetHeight/2,lw/2+6,24);
    }
    const collide=(x,y,a,b)=>taken.some(([l,t,r,d])=>x+a>l&&x-a<r&&y+b>t&&y-b<d);
    function add(x,y,a,b){taken.push([x-a,y-b,x+a,y+b])}
    c.textBaseline='middle';c.textAlign='center';
    if(model.river){
      Vessel.draw(c,channel,leg,toScreen,mobile,progress,!model.toPort);
      // Reserve the waterways, the boat and its controls before placing other names.
      const [headX,headY]=toScreen(leg.point(progress));
      const mark=document.getElementById('wake');
      mark.style.setProperty('--head-x',headX+'px');mark.style.setProperty('--head-y',headY+'px');
      if(model.toPort)add(headX,headY-(mobile?20:38),mobile?23:46,mobile?24:42);
      add(w/2,18,w/2,25);add(w/2,h-28,w/2,38);
      const labels=model.toPort?[active,model.toPort]:model.river;
      const overview=!model.toPort;
      for(const id of labels){
        const place=byId[id],selected=id===active;
        const [x,y]=toScreen(place);
        if(x<margin-5||x>w||y<0||y>h)continue;
        if(selected){signal.hidden=false;signal.style.left=x+'px';signal.style.top=y+'px'}
        const tiny=mobile&&overview;
        const tw=(tiny?6.5:mobile?7.5:10)*place.name.length+(tiny?5:9);
        const above=overview&&!selected&&model.river.indexOf(id)%2;
        const tx=clamp(x,margin+tw+3,w-tw-4),ty=overview?
          (above?Math.max(mobile?87:130,y-(mobile?32:54)):Math.min(h-(mobile?73:120),y+(mobile?32:54))):y+27;
        c.save();c.lineWidth=1;c.fillStyle=selected?'#9f3b24':'#082329ed';c.strokeStyle=selected?'#ffd99d':'#e4d5ac';
        c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.stroke();
        c.fillRect(tx-tw,ty-14,tw*2,28);c.strokeRect(tx-tw,ty-14,tw*2,28);
        c.fillStyle='#fff3cf';c.font=(tiny?'13':mobile?'15':'20')+'px "Songti SC",serif';c.fillText(place.name,tx,ty);
        c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#ffda86';c.fillRect(-4,-4,8,8);c.strokeRect(-4,-4,8,8);c.restore();
        hits.unshift([tx,ty,tw+2,19,id]);hits.push([x,y,12,12,id]);add(tx,ty,tw+4,18);
      }
    }
    if(route?.length>1){
      c.save();c.lineWidth=2;c.strokeStyle='#ffdc91';c.shadowColor='#432615';c.shadowBlur=6;
      c.beginPath();let last;
      for(const id of route){
        const [x,y]=toScreen(byId[id]);
        if(!last)c.moveTo(x,y);
        else c.quadraticCurveTo((x+last[0])/2+(y-last[1])*.1,(y+last[1])/2-(x-last[0])*.1,x,y);
        last=[x,y];
      }
      c.stroke();c.restore();
    }
    let markedSites;
    function drawSubjects(){
      markedSites=yearMap.draw(subjects,{w,h,left:margin,mobile,reserved:taken},id=>toScreen(byId[id]),c,activity?[]:hits,add);
    }
    function city(p,selected=false){
      if(markedSites?.has(p.id)&&!activity)return;
      const [x,y]=toScreen(p);
      if(!selected&&(p.id==='xudu'||Localities.canonical(p.id)!==p.id)&&!activity)return;
      if(x<margin-(mobile?15:0)||x>w+12||y<0||y>h-15)return;
      const number=activity&&clusters.get(p.id)?.count;
      if(!selected&&!model.river&&!route?.includes(p.id)&&!number){
        if(!regional&&zoom<1.5&&!priority.includes(p.id)&&p.eventCount<(mobile?9:5))return;
        if(!regional&&zoom<2.5&&mobile&&!priority.includes(p.id)&&p.eventCount<6)return;
        if(collide(x,y,mobile?13:17,mobile?12:16))return;
      }
      const past=route?.includes(p.id);
      if(!number&&!selected&&collide(x,y,mobile?10:7,mobile?10:7))return;
      const lit=selected||past;
      const eventRadius=number?eventSize(number):0;
      if(selected){
        signal.hidden=false;signal.style.left=x+'px';signal.style.top=y+'px';
      }
      const landmark=mini[p.id],pic=pins.get(landmark);
      const prominent=['chibi','luoyang','chengdu','jianye','changan','yecheng','zhuojun','baidicheng','xiangyang','hanzhong','changsha'];
      const artSize=selected?(mobile?49:76):mobile?30:clamp(42+zoom*6,48,68);
      const ah=pic?.naturalWidth?artSize*pic.naturalHeight/pic.naturalWidth:0;
      const drawArt=ah&&!activity&&!other&&(selected||!physical||zoom>1.6)&&y>ah+13&&x>margin+artSize*.45&&x<w-artSize*.46&&
        (selected||((zoom>1.42||prominent.includes(p.id))&&!collide(x,y-ah/2-4,artSize*.57,ah/2+4)));
      const r=selected?6:past?4:3;
      c.save();c.translate(x,y);
      if(selected){
        let g=c.createRadialGradient(0,0,1,0,0,40);
        g.addColorStop(0,'#ffaf55df');g.addColorStop(1,'#ff8d3100');c.fillStyle=g;c.fillRect(-40,-40,80,80);
        c.strokeStyle='#ffdf9c';c.lineWidth=1.2;c.beginPath();c.arc(0,0,14,0,7);c.stroke();
      }
      if(number){
        c.fillStyle='#c34f21';c.shadowBlur=14;c.shadowColor='#f49641';c.strokeStyle='#ffdc95';c.lineWidth=1.2;
        c.beginPath();c.arc(0,0,eventRadius,0,2*Math.PI);c.fill();c.stroke();
        c.shadowBlur=0;c.fillStyle='#fff8db';c.font='bold 14px Georgia';c.fillText(number,0,0);
      }else{
        const marked=model.layer==='realm'&&(other&&x<w*split/100?other:snap).cities?.[p.id];
        c.rotate(Math.PI/4);c.fillStyle=marked?colors[marked][2]:lit?'#ffe195':'#10242b';c.strokeStyle=lit?'#fff6c4':'#eddaac';c.lineWidth=1.2;c.fillRect(-r,-r,r*2,r*2);c.strokeRect(-r,-r,r*2,r*2);
      }
      c.restore();
      if(drawArt){
        const bottom=selected?10:5;
        c.save();c.shadowColor='#021018db';c.shadowBlur=5;c.shadowOffsetY=2;
        c.drawImage(pic,x-artSize/2,y-bottom-ah,artSize,ah);c.restore();
        add(x,y-bottom-ah/2,artSize/2,ah/2);
        hits.push([x,y-bottom-ah/2,artSize/2,ah/2,p.id]);
      }
      hits.push([x,y,Math.max(12,eventRadius),Math.max(13,eventRadius),p.id]);add(x,y,Math.max(7,eventRadius),Math.max(7,eventRadius));
      if(number&&markedSites?.has(p.id))return;
      const font=selected?mobile?17:20:mobile?12:clamp(12+s*.045,13,17);
      c.font=(selected?'bold ':'')+font+'px "Songti SC","SimSun",serif';
      const caption=p.name+(number&&clusters.get(p.id).ids.length>1?'一带':'');
      const tw=c.measureText(caption).width/2+6;
      const gap=number?eventRadius+8:drawArt?artSize*.5+3:selected?16:9;
      for(const [tx,ty] of [[x+tw+gap,y],[x-tw-gap,y],[x,y+(number?eventRadius+19:selected?32:20)],[x,y-gap-12]]){
        if(tx-tw<margin||tx+tw>w-3||ty<10||ty>h-32||collide(tx,ty,tw,11))continue;
        c.save();c.shadowColor='#011017';c.shadowBlur=5;
        if(selected){c.fillStyle='#882f21';c.fillRect(tx-tw-3,ty-16,tw*2+6,32);c.shadowBlur=0;c.strokeStyle='#f4cd85';c.strokeRect(tx-tw-1,ty-14,tw*2+2,28)}
        else{c.lineWidth=3;c.strokeStyle='#0b2226a1';c.strokeText(caption,tx,ty)}
        c.fillStyle=lit?'#fff0c0':'#fff5db';c.fillText(caption,tx,ty);c.restore();
        hits.push([tx,ty,tw,13,p.id]);add(tx,ty,tw+3,14);return true;
      }
    }
    if(other){
      for(const id of ['changes','leftYear','rightYear','swapYears','zoom','legend']){
        const el=document.getElementById(id);
        add(el.offsetLeft+el.offsetWidth/2,el.offsetTop+el.offsetHeight/2,el.offsetWidth/2+4,el.offsetHeight/2+4);
      }
      add(w*split/100,h/2,24,26);add(w*split/100,h/2,2,h/2);
    }
    else{
      const controls=document.getElementById('zoom');
      if(controls.offsetWidth)add(controls.offsetLeft+controls.offsetWidth/2,controls.offsetTop+controls.offsetHeight/2,controls.offsetWidth/2+2,controls.offsetHeight/2+2);
      if(!mobile)add(w-50,58,30,50);
    }
    if(regional){
      const legend=document.getElementById('legend');
      if(legend.offsetWidth)add(legend.offsetLeft+legend.offsetWidth/2,legend.offsetTop+legend.offsetHeight/2,legend.offsetWidth/2+3,legend.offsetHeight/2+3);
    }
    if(hasSubjects&&!activity)drawSubjects();
    if(active&&!other&&!model.river&&model.layer!=='events'&&!hasSubjects)city(byId[active],true);
    if(activity){
      for(const id of Object.keys(model.activity).sort((a,b)=>a===active?-1:b===active?1:model.activity[b].length-model.activity[a].length)){
        const [x,y]=toScreen(byId[id]);
        if(x<margin-(mobile?12:0)||x>w+12||y<0||y>h-15)continue;
        const group=[...clusters.values()].find(g=>Math.hypot(g.x-x,g.y-y)<(mobile?40:44));
        if(group){group.ids.push(id);group.count+=model.activity[id].length}
        else clusters.set(id,{ids:[id],count:model.activity[id].length,x,y});
      }
    }
    if(other&&model.lens)city(byId[model.lens],true);
    if(activity){
      // Keep every counter free, even if the first label stretches over the next group.
      for(const {x,y,count} of clusters.values())add(x,y,eventSize(count)+2,eventSize(count)+2);
      if(hasSubjects)drawSubjects();
      for(const [id,cluster] of clusters){
        const max=hits.length;
        city(byId[id],cluster.ids.includes(active));
        for(let i=max;i<hits.length;i++)hits[i].push(cluster.ids);
      }
    }
    if(route)for(const id of [...new Set(route)].reverse())if(id!==active)city(byId[id]);
    function factionNames(a,left,right){
      const letters=mobile?23:clamp(s*.88,32,48);
      const shown=new Set();
      for(const id of a.regions){
        const area=areas[id],f=area.f;
        if(shown.has(f)||f==='qun')continue;
        const name=label(f,a.year);
        const font=letters*(name.length>2?.67:1);
        const half=font*name.length/2;
        const points=area.rings.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
        let [cx,cy]=toScreen({lng:(Math.min(...xs)+Math.max(...xs))/2,lat:(Math.min(...ys)+Math.max(...ys))/2});
        cx=clamp(cx,margin+85,w-80);cy=clamp(cy,h*.22,h*.73);
        let best=Infinity,pos;
        for(let x=Math.max(margin,left)+half+6;x<right-half;x+=17)for(let y=other?86:36;y<h-52;y+=15){
          const d=Math.hypot(x-cx,y-cy);
          if(d>=best||collide(x,y,half,font*.5))continue;
          const inside=t=>[area.path,coastline].every(p=>c.isPointInPath(p,(t-ox)*dpr/s,(y-oy)*dpr/s,'evenodd'));
          if(inside(x)&&inside(x-half*.7)&&inside(x+half*.7)){best=d;pos=[x,y]}
        }
        if(!pos)continue;
        shown.add(f);
        c.save();c.font=font+'px Brush, "Songti SC",serif';c.shadowColor='#152328';c.shadowBlur=9;c.fillStyle='#ffe0a2ed';
        c.fillText(name,...pos);add(...pos,half,font*.55);c.restore();
      }
    }
    if(activity||model.layer==='events')return;
    const waterLabels=new Set();
    if(regional){
      rivers??=ReadingRegion.channels(geo.rivers);
      const names=ReadingRegion.labels(rivers,{w,h,left:margin,mobile,project:toScreen,collide,add,modern:!physical});
      for(const {name,title,x,y,angle,size} of names){
        waterLabels.add(name);
        c.save();c.translate(x,y);c.rotate(angle);c.font=size+'px "Songti SC",serif';
        c.shadowBlur=5;c.shadowColor='#001722';c.fillStyle='#b5f3fc';
        c.fillText(title,0,0);c.restore();
      }
    }
    // Adjacent towns are useful references in a close reading. Give their
    // names room before laying the broad political labels over the terrain.
    if(regional&&subjects.focusSite){
      const centers=subjects.portrait?[byId[subjects.focusSite]]:subjects.sites.map(site=>byId[site.id]);
      const nearby=[];
      for(const p of places){
        if(markedSites?.has(p.id)||p.id==='xudu'||Localities.canonical(p.id)!==p.id)continue;
        let distance=Infinity;
        for(const base of centers)distance=Math.min(distance,Math.hypot((p.lng-base.lng)*.85,p.lat-base.lat));
        if(distance<2.5)nearby.push({p,distance});
      }
      nearby.sort((a,b)=>a.distance-b.distance);
      let room=mobile?2:4;
      for(const {p} of nearby)if(city(p)&&!--room)break;
    }
    if(!physical)for(const p of sorted.slice(0,mobile?8:13))if((hasSubjects||other||p.id!==active)&&!route?.includes(p.id))city(p);
    if(other){factionNames(other,0,w*split/100);factionNames(snap,w*split/100,w)}
    else if(!physical)factionNames(snap,0,w);
    for(const [name,lng,lat,angle,water] of rangeNames){
      if(water&&(waterLabels.has(name.replace(/\s+/g,''))||regional&&!physical&&!name.includes('海')))continue;
      if(other||(!physical&&!water&&zoom<1.6)||(!physical&&zoom<1.6&&!name.includes('海')))continue;
      const [x,y]=toScreen({lng,lat}),size=physical?(mobile?15:20):(mobile?10:13);
      const half=name.length*size*.49;
      if(x<margin+half||x>w-half||y<23||y>h-40||collide(x,y,Math.abs(Math.cos(angle))*half+5,Math.abs(Math.sin(angle))*half+10))continue;
      c.save();c.translate(x,y);c.rotate(angle);
      c.font=size+'px "Songti SC",serif';c.fillStyle=water?'#a3dfed':'#f8d89c';c.shadowBlur=5;c.shadowColor='#00151e';
      c.fillText(name,0,0);c.restore();add(x,y,Math.abs(Math.cos(angle))*half+6,Math.abs(Math.sin(angle))*half+10);
    }
    if(!model.river)for(const p of sorted.slice(physical?0:mobile?8:13))if((hasSubjects||other||p.id!==active)&&!route?.includes(p.id))city(p);
  }
  function scale(factor,x=w/2,y=h/2){
    const ratio=clamp(zoom*factor,portrait?.min??.76,11)/zoom;
    if(regionalCenter){
      panX+=(x-regionalCenter[0]-panX)*(1-ratio);panY+=(y-regionalCenter[1]-panY)*(1-ratio);
    }else{panX+=(x-ox)*(1-ratio);panY+=(y-oy)*(1-ratio)}
    zoom*=ratio;schedule();
  }
  const hit=(x,y)=>hits.find(([a,b,u,v])=>Math.abs(x-a)<u&&Math.abs(y-b)<v);
  const pointers=new Map();let moved=false;
  const pinch=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  canvas.onpointerleave=()=>tip.hidden=true;
  canvas.onpointerdown=e=>{
    tip.hidden=true;
    if(model?.people||model?.layer==='near')return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=pointers.size>1;
  };
  canvas.onpointermove=e=>{
    if(model?.people||model?.layer==='near'){
      canvas.style.cursor=hit(e.offsetX,e.offsetY)?'pointer':'default';
      return;
    }
    const p=pointers.get(e.pointerId);
    if(!p){
      const match=hit(e.offsetX,e.offsetY);
      canvas.style.cursor=match?'pointer':'grab';
      if(!match||e.pointerType==='touch'){tip.hidden=true;return}
      const id=match[4],where=byId[id],ev=model.activity?.[id]||[];
      tip.textContent=match[5]?.length>1?match[5].map(k=>byId[k].name).join('、'):where.name+'　·　'+(ev.length?model.year+' 年 '+ev.length+' 件纪事':where.modern);
      const visible=model.other&&e.offsetX<w*split/100?model.other:model.snap;
      const city=model.layer==='realm'&&visible?.cities?.[id];
      if(city)tip.textContent=where.name+' · '+visible.year+' 年 · '+label(city,visible.year);
      tip.hidden=false;tip.style.left=clamp(e.offsetX-tip.offsetWidth/2,6,w-tip.offsetWidth-6)+'px';
      tip.style.top=(e.offsetY>90?e.offsetY-tip.offsetHeight-24:e.offsetY+32)+'px';return;
    }
    if(pointers.size===2){
      const before=pinch();p.x=e.clientX;p.y=e.clientY;
      if(before>0)scale(pinch()/before);
    }else{
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      if(!moved&&Math.hypot(dx,dy)<4)return;
      moved=true;p.x=e.clientX;p.y=e.clientY;
      panX=clamp(panX+dx,-s*14,s*14);panY=clamp(panY+dy,-s*11,s*11);schedule();
    }
  };
  canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.onpointerup=e=>pointers.delete(e.pointerId);
  // Open the drawer on click so a synthesized touch click cannot activate its new rows.
  canvas.onclick=e=>{
    const p=hit(e.offsetX,e.offsetY);
    if(model?.people||model?.layer==='near'){
      if(model.people){if(p)document.querySelector('#castMarkers').children[p[4]]?.click();return}
      if(p)document.querySelector('#vicinity [data-visit="'+p[4]+'"],#vicinity [data-city="'+p[4]+'"]')?.click();
      return;
    }
    if(!moved&&p){
      if(p[6]!==undefined)return document.querySelector('#yearMarks [data-person-stop="'+p[6]+'"]')?.click();
      select(p[4],p[5]);
    }
  };
  canvas.onwheel=e=>{if(model?.people||model?.layer==="near")return;e.preventDefault();scale(Math.exp(-e.deltaY*.0018),e.offsetX,e.offsetY)};
  size();
  return {
    onPaint(fn){scan=fn},
    visiblePlaces(){
      // One stop per rendered symbol, including grouped counters. Labels and
      // miniatures are also hit targets but must not introduce extra stops.
      const points=new Map();
      for(const [,,,,id,group] of hits){
        if(points.has(id)||!byId[id])continue;
        const [x,y]=toScreen(byId[id]);
        if(x>=0&&y>=0&&x<=w&&y<=h)points.set(id,{id,x,y,group});
      }
      return [...points.values()].sort((a,b)=>a.y-b.y||a.x-b.x);
    },
    choose(point){select(point.id,point.group)},
    peek(side,id){
      focus=byId[id];panX=panY=0;
      moveDivider(side==='left'?80:20);
    },
    ownership(t,id){
      const group=owner(t,byId[id]);
      return group?{group,name:label(group,t.year),color:colors[group][2],city:!!t.cities?.[id]}:{group:null,name:'未标注',color:'#beb9ac'};
    },
    changes(){
      return sorted.map(p=>{
        const a=owner(model.other,p),b=owner(model.snap,p);
        if(!a||!b||a===b)return null;
        return {id:p.id,name:p.name,left:label(a,model.other.year),right:label(b,model.snap.year)};
      }).filter(Boolean);
    },
    locate(id){
      focus=byId[id];panX=panY=0;zoom=2.5;moveDivider(w<500?34:40);schedule();
    },
    sail(value){
      if(!model?.river)return;
      progress=clamp(value,0,1);schedule();
    },
    display(data,center){
      if(model?.subjects?.sites!==data.subjects?.sites)yearMap?.hide();
      if(data.course)course??=ChronicleMap.create(document.getElementById('courseMap'),channel);
      course?.update(data.course);
      if(data.river){
        progress=0;
        leg=channel.leg(data.toPort?data.active:data.river[0],data.toPort||data.active);
        center=null;
      }
      if(center===undefined&&(model?.subjects?.regional||data.subjects?.regional)&&
        ReadingRegion.viewKey(model?.subjects)!==ReadingRegion.viewKey(data.subjects))center=null;
      model=data;
      if(center!==undefined){focus=byId[center];reset();if(focus)zoom=2.15}
      schedule();
      updateLegend();
    },
    switchLayer(layer){
      if(model.subjects?.regional&&(layer==='events'||model.layer==='events'))reset();
      model.layer=layer;updateLegend();schedule();
    },
    zoom(act){
      if(act!=='reset'){
        const [x,y]=portrait?regionalCenter:regionalCenter&&model.subjects?.regional?toScreen(byId[model.subjects.focusSite||model.subjects.sites[0].id]):model.course?regionalCenter||[]:[];
        return scale(act==='in'?1.45:1/1.45,x,y);
      }
      focus=model.local?byId[model.active]:null;reset();if(model.local)zoom=2.15;else if(model.other)moveDivider(39);
    }
  };
}
window.PaintedMap={create};
})();
