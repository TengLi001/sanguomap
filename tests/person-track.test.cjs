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
        assert.equal(p.actor,annual.find(p.year,name));
        if(items.length>1)assert.equal(all.locate(p.actor,null).index,i);
      }else{
        const key=p.year+'-'+p.id;assert.ok(!keys.has(key));keys.add(key);
        for(const scene of p.scenes){
          const moment=thread.moment(scene.id,p.who);
          assert.equal(moment.name,name);assert.equal(moment.certainty,'scene');
          assert.equal(moment.year,p.year);assert.equal(moment.city.id,p.id);
          if(items.length>1)assert.equal(all.locate(null,moment).index,i);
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
