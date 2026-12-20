'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
global.window={};require('../site/data');require('../site/editorial').correct(window.SANGUO_DATA);
const {locations,events}=window.SANGUO_DATA,annual=require('../site/year-people').create(require('../site/data/annual.json'),locations);
const model=require('../site/stars-model').create(require('../site/stars-data'),events);
const thread=require('../site/atlas-thread').create(model,events,locations);
const person=require('../site/person-track');
const all=person.create(annual,model,thread);
const address=require('../site/atlas-address');
test('史事独立保留，演义须有同年、同人、地点与在场证据，同地多幕均可定位',()=>{
  const names=new Set([...annual.people.keys(),...model.byName.keys()]);
  let historical=0,literary=0;
  for(const name of names){
    const items=all.items(name),keys=new Set();
    for(const [i,p] of items.entries()){
      assert.equal(i,p.index);assert.ok(!i||items[i-1].year<=p.year);
      assert.ok(address.read(p.hash));
      if(p.actor){
        historical++;
        assert.equal(p.actor.name,name);
        assert.equal(p.actor,annual.find(p.year,name,p.id));
        if(items.length>1)assert.equal(all.locate(p.actor,null).index,i);
      }else{
        const key=p.year+'-'+p.id;assert.ok(!keys.has(key));keys.add(key);
        for(const scene of p.scenes){
          const moment=thread.moment(scene.id,p.who);
          assert.equal(moment.name,name);assert.equal(moment.certainty,'scene');
          assert.equal(moment.year,p.year);assert.equal(moment.city.id,p.id);
          if(items.length>1||p.scenes.length>1){
            const s=all.locate(null,moment);
            assert.equal(s.current.index,i);
            if(s.sceneSteps)assert.equal(s.point.scene,scene);
            else assert.equal(s.index,i);
          }
          literary++;
        }
      }
    }
  }
  assert.equal(historical,annualCount());
  assert.equal(literary,model.scenes.reduce((n,s)=>n+[...s.roles.keys()].filter(id=>thread.moment(s.id,id)?.certainty==='scene').length,0));
});
function annualCount(){return [...annual.people.values()].flat().length}
test('选中处始终有字，小屏刻度不重合。关羽能从桃园读到麦城',()=>{
  const path=all.items('关羽');
  assert.equal(path[0].where,'涿郡');assert.equal(path.at(-1).where,'麦城');
  assert.ok(path.some(a=>a.actor&&a.year===219));
  const role=thread.moment('sails','cao');
  assert.equal(all.locate(null,role),null);
  for(const n of [2,3,5,11,21,46,80])for(let i=0;i<n;i++)for(const w of [180,230,305,550,800]){
    const out=person.ticks(n,i,w);
    assert.ok(out.includes(i));
    for(let k=1;k<out.length;k++)assert.ok(w*(out[k]-out[k-1])/(n-1)>=83.99);
  }
});
test('孙权、刘备、关羽各自同年的几处史事可单独分享，旧链接保留年图主事',()=>{
  for(const [year,name,sites] of [[208,'刘备',['changbanpo','hanjin','xiakou']],[215,'孙权',['changsha','hefei','xiaoyaojin']],[219,'关羽',['fancheng','maicheng','linju']]]){
    const stops=all.items(name).filter(p=>p.actor&&p.year===year);
    assert.deepEqual(stops.map(p=>p.id),sites);
    const first='world='+year+'&actor='+encodeURIComponent(name);
    assert.equal(stops[0].hash,first);
    assert.equal(annual.find(year,name),stops[0].actor);
    for(const point of stops){
      const state=all.locate(point.actor,null);
      assert.equal(state.index,point.index);
      const params=address.read(point.hash).p;
      assert.equal(annual.find(year,name,params.get('site')),point.actor);
      const marks=person.sequence(state);
      assert.equal(marks[0].id,point.id);assert.equal(marks.length,sites.length);
      for(const p of marks.slice(1)){
        assert.equal(state.items[p.step].id,p.id);
        assert(p.caption);
      }
    }
  }
  assert.equal(annual.find(215,'孙权','maicheng'),null);
  assert.equal(address.capture('world=215&site=hefei'),'world=215');
});

test('年表按所选体裁前进，地图用局部下标，原始读法和全部幕次不变',()=>{
  let branched=0,solo=0;
  for(const name of new Set([...annual.people.keys(),...model.byName.keys()])){
    const items=all.items(name),history=items.filter(p=>p.actor);
    const fiction=items.filter(p=>p.scene).flatMap(p=>p.scenes.map(scene=>thread.moment(scene.id,p.who)));
    if(items.length===1&&fiction.length>1)solo++;
    if(items.length<2&&fiction.length<2)continue;
    const mixed=!!(history.length&&fiction.length);
    if(mixed)branched++;
    for(const [i,p] of history.entries()){
      const s=all.locate(p.actor,null,'history');
      assert.equal(s.scope,mixed?'history':'');
      assert.deepEqual(s.items.map(t=>t.actor),history.map(t=>t.actor));
      assert.equal(s.index,i);assert.equal(s.items[i].index,i);
      for(const mark of (person.sequence(s)||[]).slice(1))assert.equal(s.items[mark.step].id,mark.id);
      assert.equal(all.locate(p.actor,null,'novel').scope,'');
      if(s.items.length===1)assert.equal(person.next(s),'');
    }
    const order=fiction.sort((a,b)=>a.year-b.year||a.scene.order-b.scene.order).map(m=>m.scene.id);
    for(const [i,m] of fiction.entries()){
      const s=all.locate(null,m,'novel');
      assert.equal(s.scope,mixed?'novel':'');
      assert(s.sceneSteps);
      assert.equal(s.index,i);assert.equal(s.point.scene,m.scene);
      assert.equal(s.items[i].index,i);
      assert.deepEqual(s.items.map(p=>p.scene.id),order);
      assert.equal(address.read(s.point.hash+'&track=novel').p.get('scene'),m.scene.id);
      assert.equal(all.locate(null,m,'history').scope,'');
    }
    assert(items.every((p,i)=>p.index===i));
  }
  assert(branched>25);assert.equal(solo,28);
  assert.equal(address.capture('world=219&track=history'),'world=219');
  assert.equal(address.read(address.capture('world=219&actor=关羽&site=maicheng&track=history')).p.get('track'),'history');
  assert.equal(address.read(address.capture('world=219&actor=关羽&track=novel')).p.has('track'),false);
  assert.equal(address.read(address.capture('world=219&actor=关羽&track=video')).p.has('track'),false);
});
