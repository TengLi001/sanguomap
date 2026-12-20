'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {events,annual,model}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const history=new Map(require('../site/data/annual.json').map(([y,name,title,summary])=>[y,{title,summary,id:locations.find(p=>p.name===name)?.id}]));
const course=require('../site/chronicle').create(locations),local=require('../site/localities').create(locations,events),evidence=require('../site/duet').evidence;
const cities=require('../site/city-book').create({annual,history,course,local,evidence});
const thread=require('../site/atlas-thread').create(model,events,locations);
const {channels}=require('../site/reading-region'),{channel,course:line}=require('../site/voyage');
const geo=require('../site/data/atlas.json'),api=require('../site/water-atlas'),draw=require('../site/water-map');
const water=api.create({geo,places,cities,channel,channels,course:line,stars:()=>model,thread:()=>thread});
test('沿水看同年人物，五十七个位置对应五十五处地点。只给有原句、同地与在场证据的人点星',()=>{
  const ids=[],subjects=[];
  for(const {id:key} of api.specs){
    const w=water.route(key);
    ids.push(...w.ids);
    assert.equal(new Set(w.ids).size,w.ids.length);
    assert.deepEqual(new Set(w.keys),new Set(w.ids.flatMap(id=>cities.read(id).keys)));
    for(const id of w.ids){
      assert(water.at(id).includes(w));
      for(let year=184;year<=280;year++){
        const view=water.view(key,id,year);
        assert.equal(view.here.current.id,id);
        assert.equal(view.zones.filter(z=>z.selected).length,1);
        assert.equal(new Set(view.zones.map(z=>z.current.id)).size,view.zones.length);
        const target=water.changeYear(key,id,year);
        if(w.dates.has(year))assert(cities.read(target).dates.has(year));
        if(cities.read(id).dates.has(year))assert.equal(target,id);
        const r=view.here.current;
        if(r.scene){
          const p=thread.moment(r.scene.id,r.who);
          assert.equal(p.certainty,'scene');assert.equal(p.city.id,id);assert.equal(p.year,year);assert.equal(p.name,r.name);
          subjects.push(r);
        }else if(r.actor){
          assert.equal(annual.find(year,r.name,id),r.actor);assert.equal(r.actor.id,id);
        }else assert.equal(r.name,'');
      }
    }
  }
  assert.equal(ids.length,57);assert.equal(new Set(ids).size,55);assert.equal(subjects.length,18);
  // Chaisang now has a historical lead. Its six novel scenes stay on the card.
  const chair=water.evidence('chaisang',208);
  assert.equal(chair.actor,annual.find(208,'孙权'));assert.equal(chair.name,'孙权');
  assert.equal(chair.source,'史事');assert.equal(chair.events.length,6);
  assert(chair.events.some(e=>e.id==='e152'));
  assert.deepEqual(water.at('jiangxia').map(w=>w.name),['汉水','长江']);
  assert.equal(water.evidence('wuchang',222).name,'');
  assert.equal(water.evidence('tiandangshan',219).name,'');
});
test('切换河段保留前一点，拒绝跨水系、重复河段与不认识的点',()=>{
  const han=water.route('han');
  assert.equal(water.start(han,219),'hanshui');
  const selected=water.choices('han','fancheng','hanshui.hanzhong.hanmiddle.jiangxia');
  assert.deepEqual(selected,['hanshui','jiangxia']);
  assert.deepEqual(water.choices('han','fancheng','hanshui.luoyang'),[]);
  const view=water.view('han','fancheng',219,selected);
  assert.deepEqual(view.zones.map(z=>z.current.name),['赵云','关羽','']);
  assert.equal(view.zones[0].current.scene.id,'rescue');
  assert.equal(water.view('huang','hanshui',219),null);
  assert.equal(water.route('constructor'),null);
});
test('三条水系依现代线段绘制，黄河留断口，取景固定并包含沿线地点',()=>{
  const measure=require('../site/localities').measure;
  for(const {id:key} of api.specs){
    const w=water.route(key);
    assert.equal(w.line.length,key==='huang'?2:1);
    const paths=w.line.map(p=>line(p,places));
    for(const id of w.ids){
      const gap=Math.min(...paths.map(path=>measure(places[id],path.at(path.berth(id))).km));
      assert(gap<22,id+' '+gap);
    }
    for(const [width,height] of [[320,277],[390,315],[820,430],[1440,710]]){
      const bounds={l:width>850?490:10,r:width-10,t:60,b:height-29};
      const {ox,oy,s}=draw.frame(w.points,bounds,width<850);
      for(const {lng,lat} of w.points){
        const x=(lng-111)*.85*s+ox,y=(33-lat)*s+oy;
        assert(x>=bounds.l&&x<=bounds.r&&y>=bounds.t&&y<=bounds.b);
      }
    }
  }
});

test('从汉津到夏口，再沿长江读。两名合读同一渡，夏口与江夏、樊口分别定位',()=>{
  for(const id of ['hanjinkou','hanjin']){
    const c=cities.read(id),v=c.dates.get(208);
    assert(c.ids.includes('hanjinkou')&&c.ids.includes('hanjin'));
    assert.deepEqual(v.actors.map(a=>a.name),['刘备','关羽']);
    assert.deepEqual(v.events.map(e=>e.id).sort(),['e140','e148']);
    assert.deepEqual(water.at(id).map(w=>w.id),['han']);
  }
  const {measure}=require('../site/localities');
  assert.equal(measure(places.hanjin,places.hanjinkou).km,0);
  const han=water.route('han');
  assert.deepEqual(water.choices('han','fancheng','hanjinkou'),['hanjin']);
  assert(!han.ids.includes('hanjinkou'));
  for(const id of ['hanjin','xiakou'])assert(han.line[0].some(p=>measure(p,places[id]).km<1));
  for(const id of ['jiangxia','fankou'])assert(measure(places.xiakou,places[id]).km>10);
  assert.deepEqual(water.at('xiakou').map(w=>w.id),['han','jiang']);
  for(const key of ['han','jiang'])assert.equal(water.view(key,'xiakou',208).here.current.actor.station,'xiakou');
});
