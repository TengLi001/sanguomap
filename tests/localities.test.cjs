const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create,measure,fit}=require('../site/localities.js');
global.window={};require('../site/data.js');
const {locations,events}=require('../site/editorial').correct(window.SANGUO_DATA);
const index=create(locations,events);
test('许昌、许都合读，搜索尊重所查名称，近处的城分别查阅',()=>{
  for(const id of ['xuchang','xudu']){
    const {p,list,pair}=index.read(id);
    assert.equal(list.length,17);
    assert.deepEqual(new Set(list.map(e=>e.locationId)),new Set(['xudu','xuchang']));
    assert.equal(new Set(list.map(e=>e.id)).size,list.length);
    assert.deepEqual(index.search(p.name).slice(0,2),[p,pair]);
  }
  const jing=index.read('jingzhou');
  assert.deepEqual(new Set(jing.close.map(x=>x.p.id)),new Set(['nanjun','jiangling']));
  assert.equal(jing.list.length,9);
  assert.equal(jing.list.filter(e=>e.year===219).length,2);
  assert.equal(index.search('永安')[0].id,'baidicheng');
});
test('方位和球面距离在四个基准方向与零点符合预期',()=>{
  const origin={lat:0,lng:0};
  for(const [lng,lat,dir] of [[1,0,'东'],[-1,0,'西'],[0,-1,'南'],[0,1,'北']]){
    const m=measure(origin,{lng,lat});
    assert.equal(m.direction,dir);assert(Math.abs(m.km-111.195)<.01);
  }
  assert.equal(measure(origin,origin).km,0);
});
test('173 地均有三个可分别定位的去处，纪事没有丢失或串入',()=>{
  assert.equal(locations.length,173);
  for(const p of locations){
    const item=index.read(p.id);
    assert.equal(new Set([p.id,...item.nearby.map(n=>n.p.id)]).size,4,p.name);
    for(const n of item.nearby)assert(n.km>20&&n.direction);
    assert(item.lead&&item.type);
    assert.deepEqual(item.list.map(e=>e.id).sort(),events.filter(e=>[p.id,item.pair?.id].includes(e.locationId)).map(e=>e.id).sort());
    assert(item.list.every((e,i)=>!i||item.list[i-1].year<=e.year));
  }
});
test('四个锚点完全重叠时仍能点到全部标签',()=>{
  const rects=fit(Array(4).fill([146,150]),{l:10,r:310,t:54,b:239},Array(4).fill([83,71]));
  for(const [i,a] of rects.entries())for(const b of rects.slice(0,i)){
    assert(a.r<=b.l||b.r<=a.l||a.b<=b.t||b.b<=a.t);
  }
});
