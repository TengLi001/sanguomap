const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};require('../site/data');
const {events,locations}=require('../site/editorial').correct(window.SANGUO_DATA);
const {aliases}=require('../site/search-engine');
const index=require('../site/people').create(events,aliases);
const model=require('../site/stars-model').create(require('../site/stars-data'),events);
const journey=require('../site/stars-journey').create(model,events,locations);
const sky=require('../site/star-index').create(model,journey,aliases,t=>t);
const inquiry=require('../site/inquiry');
const parse=q=>inquiry.parse(q,index,t=>t);
const ask=q=>inquiry.answer(parse(q),index,sky);

test('多人物检索 · 全年与两人关系，保留其他查询原有语义',()=>{
  for(const q of ['云长和孟德','关羽 曹操','关羽与曹操的关系','关羽曹操有哪些交集？'])
    assert.deepEqual(parse(q),{who:['关羽','曹操'],year:null});
  assert.deepEqual(parse('公元２０８年刘备、曹操、孙权分别在哪里？'),{who:['刘备','曹操','孙权'],year:208});
  assert.equal(parse('刘皇叔 208').who[0],'刘备');
  for(const q of ['赤壁','208','关羽三篇','孔明','诸葛亮','云长 关羽','曹操 281','刘备 208 219','刘备 <img>','210 刘备 曹操 孙权 关羽 张飞'])assert.equal(parse(q),null,q);
  assert.equal(ask('关羽 曹操').common.length,10);
  assert.deepEqual(ask('关羽 曹操').meetings.map(g=>g.id),['seats','vouch','rain','oldcoat','redsteed','whitehill','bridgecoat','pass']);
  assert.equal(ask('280 曹操').people[0].events.length,0);
});
test('同段对读 · 以幕序展现第 40 回第 19 段，合并同场，不将提名当作出席',()=>{
  const group=inquiry.parallel(ask('208年 刘备 曹操 关羽 刘琮').people).find(g=>g[0].ref==='40.19');
  assert.deepEqual(group.map(x=>x.place),['襄阳','宛城','江岸','新野']);
  assert.deepEqual(group.at(-1).names,['刘备','关羽']);
  assert.equal(ask('219 关羽 吕蒙').meetings.length,0);
  assert.ok(ask('219 关羽 吕蒙').common.some(e=>e.id==='e258'));
  for(const name of index.order)for(const hit of sky.present([name])){
    const s=model.byId.get(hit.id);
    assert.ok(!s.recalled);
    assert.ok(s.groups.some(g=>['solo','meet','death'].includes(g.kind)&&g.ids.includes(model.byName.get(name))&&g.place===hit.place&&g.ref===hit.ref));
  }
});
test('地点加年 · 只取确切地名或别名，保存两侧顺序，不接受任意地点或年份',()=>{
  const locate=q=>inquiry.locate(q,locations,s=>s.replace('荊','荆'));
  assert.deepEqual(locate('公元２１９年荊州归谁？'),{id:'jingzhou',dates:[219]});
  assert.deepEqual(locate('江陵 219 209'),{id:'jiangling',dates:[219,209]});
  assert.deepEqual(locate('江陵从209年到219年'),{id:'jiangling',dates:[209,219]});
  assert.deepEqual(locate('江陵 209—219'),{id:'jiangling',dates:[209,219]});
  assert.deepEqual(locate('江陵 209 209'),{id:'jiangling',dates:[209]});
  assert.deepEqual(locate('永安'),{id:'baidicheng',dates:[]});
  assert.deepEqual(locate('虎牢关 190'),{id:'hulao',dates:[190]});
  for(const p of locations)assert.equal(locate(p.name+' 219').id,p.id,p.name);
  for(const t of ['219','江陵 1222','江陵 281','江陵 -19','江陵和荆州','219江陵 220 221','208 刘备','<img>江陵','205 江'])assert.equal(locate(t),null,t);
});

test('按当前年询问多人，只给明确的三四人名单补年，承接长问句和常见别称',()=>{
  assert.deepEqual(parse('关羽和曹操一共有过哪些重要交集？'),{who:['关羽','曹操'],year:null});
  assert.deepEqual(parse('云长与曹操是什么关系'),{who:['关羽','曹操'],year:null});
  assert.deepEqual(parse('208 年，刘备曹操孙权各自身在何处？'),{who:['刘备','曹操','孙权'],year:208});
  const ask=q=>inquiry.parse(q,index,t=>t,198);
  assert.equal(ask('刘备、关羽、张飞').year,198);
  assert.equal(ask('刘备、关羽、张飞 208').year,208);
  assert.equal(ask('刘备关羽').year,null);
  assert.equal(ask('刘备关羽张飞刘备'),null);
  assert.equal(ask('刘备、关羽、张飞 180'),null);
});
