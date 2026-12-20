// Close reading of a few geographic anchors. Distances are between site
// reference points, and the hydrography is the one in the modern base map.
(function(root,factory){
  if(typeof module==='object')module.exports=factory(require('./localities').measure);
  else root.ReadingRegion=factory(root.Localities.measure);
})(globalThis,function(measure){
  'use strict';
  const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
  const short=p=>p.name.split('（')[0];
  function relation(a,b){
    if(!a||!b||a.id===b.id)return '';
    const {km,direction}=measure(a,b);
    const here=short(a),there=short(b);
    if(km<12)return here+'、'+there+'的图上参考点相近';
    const gap=Math.round(km/10)*10;
    return there+'在'+here+direction+'面，图上直线约 '+gap+' 公里';
  }
  // Keep the camera still when several readings belong to the same year.
  // If that group is large we only mark the neighbouring places on the rail.
  function stops(state,places){
    const {items,index,point}=state;
    const base=places[point.id];
    if(!base)return {near:[],note:''};
    const earlier=items.slice(0,index).reverse(),later=items.slice(index+1);
    const year=items.filter(p=>p.year===point.year&&places[p.id]);
    // More historical stops must not move the camera halfway through the
    // novel's sequence (e.g. the three different settings of 219).
    const source=year.filter(p=>!!p.actor===!!point.actor);
    const same=new Set(source.map(p=>p.id)).size>=2?source:year;
    const cluster=new Set(same.map(p=>p.id));
    const available=cluster.size>1&&cluster.size<=3?same:null;
    const valid=p=>p&&p.id!==point.id&&places[p.id];
    const unique=new Map();
    const byProximity=(a,b)=>Math.abs(a.index-index)-Math.abs(b.index-index);
    const candidates=(available||[earlier.find(valid),later.find(valid)]).filter(valid).sort(byProximity);
    for(const item of candidates){
      const previous=unique.get(item.id);
      if(!previous||previous.actor&&!item.actor)unique.set(item.id,item);
    }
    const near=[...unique.values()].sort((a,b)=>a.index-b.index);
    const beside=near.find(item=>item.index>index)||near.at(-1);
    const note=beside?relation(base,places[beside.id]):'';
    return {near,note};
  }
  function subjects(state,main,places){
    const {near,note}=stops(state,places);
    const other=near.map(a=>({id:a.id,where:short(places[a.id]),step:a.index,actors:[{
      name:(a.actor?'史':'演')+' '+a.year,action:a.title,step:a.index
    }]}));
    return {sites:[main,...other],regional:true,note};
  }
  function frame(points,{w,h,left,mobile,s}){
    const xs=points.map(p=>(p.lng-111)*.85),ys=points.map(p=>33-p.lat);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    const x0=left+(mobile?45:88),x1=w-(mobile?62:101);
    const y0=mobile?72:106,y1=h-(mobile?55:91);
    const width=Math.max(80,x1-x0),height=Math.max(75,y1-y0);
    const magnify=points.length===1?(mobile&&w<=510?3.22:mobile?2.15:2.55):(mobile?4.6:5.15);
    const scale=Math.min(s*magnify,width/Math.max(.01,r-l),height/Math.max(.01,b-t));
    return {s:scale,ox:(x0+x1-(l+r)*scale)/2,oy:(y0+y1-(t+b)*scale)/2};
  }
  // Retain the selected station at the wider scale. Moving from the
  // crossing to the annual view must not send Liu Bei back to Changban.
  function surroundings(actor,route,local,year,places){
    const near=route||local;
    const distance=(id,to)=>measure(places[id],places[to]).km;
    const same=local.find(s=>s.id===actor.id);
    const active=same?.actors.includes(actor)?same:{id:actor.id,where:actor.where,actors:[actor]};
    const other=year.filter(s=>s.id!==actor.id).map(s=>({...s,actors:s.actors.filter(a=>a.name!==actor.name)}))
      .filter(s=>s.actors.length).sort((a,b)=>distance(a.id,actor.id)-distance(b.id,actor.id));
    const overview=[active,...other.slice(0,3)];
    // One nearby annual name can explain what happened in the
    // surrounding area. This is a reading radius, not a travel distance.
    const neighbour=route&&other.find(s=>!near.some(p=>s.id===p.id)&&near.some(p=>distance(p.id,s.id)<50));
    const sites=neighbour&&near.length<4?[...near,neighbour]:near;
    return {sites,overview};
  }
  function contextFrame(points,wide,view){
    const close=frame(points,view),full=frame(wide,view);
    const cx=(view.w+view.left)/2,cy=view.h*.5;
    const min=Math.min(.76,full.s/close.s),scale=min*close.s/full.s;
    return {...close,cx,cy,min,farX:cx+(full.ox-cx)*scale,farY:cy+(full.oy-cy)*scale};
  }
  // A portrait is centred on the selected point. Keep neighbouring
  // people in view when possible. Distant people are still on the map,
  // and the minimum zoom fits the same sites as the unselected year.
  function portrait(points,home,view){
    const {w,h,left,mobile}=view;
    const close=frame([home],view);
    const x=(home.lng-111)*.85,y=33-home.lat;
    const cx=close.ox+x*close.s,cy=close.oy+y*close.s;
    let radius=close.s;
    for(const p of points){
      const dx=Math.abs((p.lng-home.lng)*.85),dy=Math.abs(p.lat-home.lat);
      if(Math.hypot(dx,dy)>2.35)continue;
      radius=Math.min(radius,((w-left)/2-(mobile?64:105))/Math.max(dx,.01),
        (h/2-(mobile?76:106))/Math.max(dy,.01));
    }
    const scale=Math.max(close.s*.58,radius);
    const full=frame(points,view);
    const min=Math.min(.58,full.s/scale);
    const wide=scale*min/full.s;
    return {s:scale,ox:cx-x*scale,oy:cy-y*scale,min,cx,cy,
      farX:cx+(full.ox-cx)*wide,farY:cy+(full.oy-cy)*wide};
  }
  function zoomPortrait(camera,zoom){
    const {s,ox,oy,cx,cy,farX,farY,min}=camera;
    const z=Math.max(min,zoom),mix=clamp((1-z)/(1-min),0,1);
    return {s:s*z,ox:cx+(ox-cx)*z+(farX-cx-(ox-cx)*min)*mix,
      oy:cy+(oy-cy)*z+(farY-cy-(oy-cy)*min)*mix};
  }
  // Preserve a reader's zoom while they change eyes within one frame.
  // A different region cannot inherit the old screen-space displacement.
  function viewKey(subjects){
    if(!subjects?.regional)return '';
    if(subjects.portrait)return 'actor/'+subjects.focusSite;
    return subjects.sites.map(p=>p.id).sort().join(',');
  }
  const waterNames={Yangtze:'长江','Chang Jiang':'长江',Huang:'黄河',Han:'汉水',Gan:'赣江',Yuan:'沅江',Min:'岷江',Dadu:'大渡河',Jinsha:'金沙江',Xi:'西江',Xun:'浔江'};
  function channels(features){
    const rivers=new Map();
    for(const feature of features){
      const name=waterNames[feature.properties.name];
      if(!name)continue;
      const {type,coordinates}=feature.geometry;
      const lines=type==='LineString'?[coordinates]:coordinates;
      if(!rivers.has(name))rivers.set(name,[]);
      for(const line of lines)rivers.get(name).push(line.map(([lng,lat])=>({lng,lat})));
    }
    return rivers;
  }
  // Offset water names from a real, visible segment, reserving the same
  // screen rectangles as city names, the main subject and map controls.
  function labels(rivers,{w,h,left,mobile,project,collide,add,modern=false,separate=false}){
    const size=mobile?14:18,selected=[];
    // At a confluence the usual centre bias can write one name on the
    // other river. Keep a sparse screen-space strip around each visible line.
    const strips=new Map();
    if(separate)for(const [name,lines] of rivers){
      const points=[];
      for(const line of lines)for(let i=1;i<line.length;i++){
        const [x,y]=project(line[i-1]),[a,b]=project(line[i]);
        if(Math.max(x,a)<left||Math.min(x,a)>w||Math.max(y,b)<0||Math.min(y,b)>h)continue;
        const count=Math.ceil(Math.hypot(a-x,b-y)/10);
        for(let j=0;j<count;j++)points.push([x+(a-x)*j/count,y+(b-y)*j/count]);
      }
      strips.set(name,points);
    }
    function cross(name,x,y,angle,half){
      if(!separate)return 0;
      const c=Math.cos(angle),s=Math.sin(angle);
      for(const [id,points] of strips){
        if(name===id)continue;
        for(const [a,b] of points){
          if(Math.abs(a-x)>half+18||Math.abs(b-y)>half+18)continue;
          if(Math.abs((a-x)*c+(b-y)*s)<half+9&&Math.abs((b-y)*c-(a-x)*s)<size*1.16)return w+h;
        }
      }
      return 0;
    }
    for(const [name,lines] of rivers){
      const title=(modern?'今':'')+name;
      const half=(title.length+.5)*size/2;
      let best;
      for(const line of lines){
        let [ax,ay]=project(line[0]);
        for(const p of line.slice(1)){
          const [bx,by]=project(p),dx=bx-ax,dy=by-ay;
          const len=Math.hypot(dx,dy);
          if(len>5&&Math.max(ax,bx)>left&&Math.min(ax,bx)<w&&Math.max(ay,by)>0&&Math.min(ay,by)<h){
            const angle=clamp(Math.atan(dy/(dx||.001)),-.72,.72);
            const u=half+6,v=size*.66+Math.abs(Math.sin(angle))*half;
            for(const bias of [.5,.25,.75])for(const sign of [1,-1]){
              const x=ax+bias*dx-sign*dy*(size*.99)/len,y=ay+bias*dy+sign*dx*(size*.99)/len;
              if(x<left+u+6||x>w-u-7||y<v+9||y>h-35-v||collide(x,y,u,v))continue;
              const cost=Math.hypot(x-(left+w)*.5,y-h*.475)-Math.min(90,len)*.65+Math.abs(angle)*28+cross(name,x,y,angle,half);
              if(!best||cost<best.cost)best={name,title,x,y,u,v,angle,size,cost};
            }
          }
          ax=bx;ay=by;
        }
      }
      if(best){selected.push(best);add(best.x,best.y,best.u,best.v)}
    }
    return selected;
  }
  return {relation,stops,subjects,frame,surroundings,contextFrame,portrait,zoomPortrait,viewKey,channels,labels};
});
