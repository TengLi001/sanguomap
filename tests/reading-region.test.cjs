'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const Region=require('../site/reading-region'),YearMap=require('../site/year-map');
const {model,annual,events}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const tracks=require('../site/person-track').create(annual,model,thread);
const heroes=[...new Set([...annual.people.keys(),...model.byName.keys()])];
function at(name,index){
  const items=tracks.items(name);
  return {name,items,point:items[index],index};
}
const all=heroes.flatMap(name=>tracks.items(name).length<2?[]:tracks.items(name).filter(a=>a.scene).map(a=>at(name,a.index)));
function reading(state){
  const m=thread.moment(state.point.scene.id,state.point.who);
  return Region.subjects(state,m.sites[0],places);
}
const screens=[[320,245],[320,285],[390,350],[820,440],[940,555],[1400,703]];
function frame(sites,w,h){
  const mobile=w<=830,left=mobile?0:Math.min(440,w*(w<=1100?.35:.33));
  const s=Math.min((w-left)/(mobile?18:21),h/(mobile?13:15.8));
  const view={w,h,left,mobile,s};
  const camera=Region.frame(sites.map(a=>places[a.id]),view);
  const project=p=>[camera.ox+(p.lng-111)*.85*camera.s,camera.oy+(33-p.lat)*camera.s];
  const reserved=mobile?[[w-46,-1,w+6,131],[4,5,193,51]]:[[w-82,h-180,w-22,h-40],[w-80,8,w-20,108],[Math.min(w*.37,550)-6,17,Math.min(w*.37,550)+237,74]];
  const inputs=sites.map(a=>{const [x,y]=project(places[a.id]);return {...a,x,y}});
  const rows=YearMap.layout(inputs,{...view,reserved});
  return {camera,project,rows,reserved,view};
}
test('荆州、樊城、麦城共用地理视野，可由阅读次序回到前后地点',()=>{
  const states=all.filter(s=>s.name==='关羽'&&s.point.year===219);
  assert.equal(states.length,3);
  const views=states.map(s=>reading(s));
  for(const view of views)assert.equal(view.sites.length,3);
  assert.match(views[0].note,/樊城在荆州北面.*190/);
  assert.match(views[1].note,/麦城在樊城南面/);
  assert.match(views[2].note,/樊城在麦城北面/);
  for(const [w,h] of screens){
    const cameras=views.map(({sites})=>frame(sites,w,h).camera);
    assert.deepEqual(cameras[0],cameras[1]);assert.deepEqual(cameras[1],cameras[2]);
  }
  assert.match(Region.relation(places.xudu,places.xuchang),/相近/);
});
test('每一个可连续阅读的演义落点都留在视窗内，只从该人有据的年表中选参照',()=>{
  assert(all.length>=308);
  const errors=[];
  for(const state of all){
    const {sites}=reading(state);
    assert.equal(sites[0].id,state.point.id);assert(sites.length<=3);
    assert.equal(new Set(sites.map(p=>p.id)).size,sites.length);
    for(const site of sites.slice(1))assert.equal(state.items[site.step].id,site.id);
    for(const [w,h] of screens){
      const {rows,view}=frame(sites,w,h);
      if(rows.length!==sites.length)errors.push([state.name,state.index,w,h,sites.map(a=>a.where),rows.map(a=>a.where)]);
      for(const r of rows)assert(r.ax>=view.left&&r.ax<w&&r.ay>0&&r.ay<h);
    }
  }
  assert.deepEqual(errors.slice(0,8),[],errors.length+' layouts');
});
test('水名取自当前可见河段，避开地名与现有控件，不与固定标注重复',()=>{
  const rivers=Region.channels(require('../site/data/atlas.json').rivers);
  const {sites}=reading(all.find(s=>s.name==='关羽'&&s.point.id==='maicheng'));
  const {rows,reserved,view,project}=frame(sites,1440,704);
  const boxes=reserved.concat(rows.map(r=>r.area));
  const collide=(x,y,a,b)=>boxes.some(([l,t,r,d])=>x+a>l&&x-a<r&&y+b>t&&y-b<d);
  const add=(x,y,a,b)=>{assert(!collide(x,y,a,b));boxes.push([x-a,y-b,x+a,y+b])};
  const names=Region.labels(rivers,{...view,project,collide,add}).map(a=>a.name);
  assert(names.includes('长江'));assert(names.includes('汉水'));
  assert.equal(new Set(names).size,names.length);
});
test('原著英雄片段的导读地名在小屏仍可逐处选择',()=>{
  const book=require('../site/novel-segments');
  const errors=[];
  for(const [id,,,,points] of book.entries){
    const sites=points.map(([key,k,label])=>{
      const role=book.roles[k],name=role==='character'&&label?.length<=5?label:require('../site/book-stars').roles[role];
      return {id:key,where:places[key].name,actors:[{name}]};
    });
    for(const [w,h] of screens.slice(0,3)){
      const {rows}=frame(sites,w,h);
      if(rows.length!==sites.length)errors.push([id,w,h,sites.map(p=>p.where)]);
    }
  }
  assert.deepEqual(errors.slice(0,6),[],errors.length+' layouts');
});

test('进入当事人或单幕时用局部取景，换同地视角保留视野，旧图缩放不带入新区域',()=>{
  assert.equal(Region.viewKey({sites:annual.get(198).sites}),'');
  const close=y=>({regional:true,sites:annual.get(y).sites});
  assert.equal(Region.viewKey(close(198)),'xiapi');
  assert.notEqual(Region.viewKey(close(198)),Region.viewKey(close(224)));
  assert.equal(Region.viewKey(close(224)),Region.viewKey({regional:true,sites:close(224).sites.slice().reverse()}));
  const scenes=model.scenes.flatMap(s=>[...s.roles.keys()].map(w=>thread.moment(s.id,w)).filter(Boolean));
  const groups=[...Array.from({length:97},(_,i)=>annual.get(i+184).sites),...scenes.map(s=>s.sites)].filter(a=>a.length);
  const errors=[];
  for(const sites of groups)for(const [w,h] of screens){
    const {rows,project,view}=frame(sites,w,h);
    if(rows.length!==sites.length)errors.push([w,h,sites.map(s=>s.where).join('/')]);
    if(sites.length===1){
      const [x,y]=project(places[sites[0].id]);
      assert(Math.abs(x-(view.left+w)/2)<16);assert(Math.abs(y-h/2)<12);
    }
  }
  assert.deepEqual(errors.slice(0,5),[],errors.length+' 处取景');
});

test('人物默认居中，同城同一取景，按比例缩小后同年各地都能入画',()=>{
  let count=0;
  for(const [year,{sites,actors}] of annual.years){
    const points=sites.map(site=>places[site.id]);
    for(const actor of actors){
      const home=places[actor.id];
      if(!home)continue;
      count++;
      for(const [w,h] of screens){
        const {view}=frame(sites,w,h);
        const close=Region.portrait(points,home,view);
        const project=(p,c)=>[c.ox+(p.lng-111)*.85*c.s,c.oy+(33-p.lat)*c.s];
        const [x,y]=project(home,Region.zoomPortrait(close,1));
        assert(Math.abs(x-(view.left+w)/2)<16&&Math.abs(y-h/2)<12);
        const larger=Region.zoomPortrait(close,2);
        const [xx,yy]=project(home,larger);
        assert(Math.abs(x-xx)<.01&&Math.abs(y-yy)<.01);
        const wide=Region.zoomPortrait(close,0);
        assert(close.min>0&&close.min<1&&wide.s<close.s);
        for(const p of points){
          const [a,b]=project(p,wide);
          assert(a>view.left+24&&a<w-36&&b>50&&b<h-30,[year,actor.name,p.name,w,h,a,b]);
          const [u,v]=project(p,close);
          const [l,t]=project(p,Region.zoomPortrait(close,(1+close.min)/2));
          assert(Math.abs((u+a)/2-l)<.001&&Math.abs((v+b)/2-t)<.001);
        }
      }
    }
  }
  assert.equal(count,193);
  const key=id=>Region.viewKey({regional:true,portrait:true,focusSite:id,sites:annual.get(217).sites});
  assert.notEqual(key('lukou'),key('hanzhong'));
});

test('三组同年多站和地方史事从近到远保留焦点，缩小不把人带回年初',()=>{
  let tested=0;
  for(const [year,day] of annual.years){
    for(const actor of day.subjects){
      if(!actor.multiple&&!actor.regional)continue;
      const personal=tracks.locate(actor,null,'history');
      const trail=require('../site/person-track').sequence(personal);
      const {sites,overview}=Region.surroundings(actor,trail,annual.focus(actor),day.sites,places);
      assert.equal(sites[0].id,actor.id);
      assert.equal(overview[0].id,actor.id);
      assert(overview[0].actors.includes(actor));
      assert.equal(overview.flatMap(s=>s.actors).filter(a=>a.name===actor.name).length,1);
      if(actor.name==='关羽'&&year===219)assert(sites.some(p=>p.actors.some(a=>a.name==='吕蒙')));
      assert(overview.length<=4&&sites.length<=4);
      for(const [w,h] of screens){
        const {view,reserved}=frame(sites,w,h);
        const camera=Region.contextFrame(sites.map(s=>places[s.id]),overview.map(s=>places[s.id]),view);
        for(const [list,z] of [[sites,1],[overview,camera.min]]){
          const c=Region.zoomPortrait(camera,z);
          const entries=list.map(s=>({...s,x:c.ox+(places[s.id].lng-111)*.85*c.s,y:c.oy+(33-places[s.id].lat)*c.s}));
          const rows=YearMap.layout(entries,{...view,reserved});
          assert.equal(rows.length,list.length,[actor.name,actor.id,w,h,z,rows.map(r=>r.id)].join('/'));
        }
      }
      tested++;
    }
  }
  assert.equal(tested,24);
});
