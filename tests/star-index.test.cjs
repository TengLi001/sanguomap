const test=require('node:test'),assert=require('node:assert/strict');
global.window={};require('../site/data');
const {events,locations}=window.SANGUO_DATA;
const model=require('../site/stars-model').create(require('../site/stars-data'),events);
const book=require('../site/stars-journey').create(model,events,locations);
const search=require('../site/star-index').create(model,book,require('../site/search-engine').aliases,t=>t);
test('星空检索 · 长卷每个完整标题直达原幕，单幕不借相邻年份',()=>{
  assert.equal(search.byId.size,model.scenes.length);
  for(const f of book.main){
    const [hit]=search.find(f.title);
    assert.equal(hit.id,f.scene.id);
    const q=new URLSearchParams(hit.route);
    assert.equal(q.get('journey'),f.scene.id);
    assert.equal(q.get('flow'),'0');
  }
  for(const s of model.scenes){
    const hit=search.byId.get(s.id),q=new URLSearchParams(hit.route);
    assert.equal(q.get('stars'),s.id);
    assert.equal(q.get('world'),String(s.year));
    assert.equal(q.has('journey'),book.byId.has(s.id));
    assert(s.groups.some(g=>g.ref===hit.ref));
  }
});
test('星空检索 · 异名、地名、家书原句和疑问',()=>{
  for(const term of ['荆州家书','城里的人托一句平安','荆州旧影','关羽为什么丢荆州？','皆言家門無恙']){
    assert.equal(search.find(term)[0].id,'homemail');
  }
  assert.equal(search.find('各將欣喜，皆無戰心')[0].id,'lettersback');
  assert.equal(search.find('关公')[0].id,'oath');
  assert(search.find('陆口').length>0);
  assert.equal(search.find('   ').length,0);
});
test('原著反查 · 第四十回同一段保留襄阳、宛城、新野三个视角',()=>{
  assert.deepEqual(search.byRef.get('40.19').map(h=>h.id),['writeletter','receipt','news']);
  assert.equal([...search.byRef.values()].flat().length,book.main.length);
});
