const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../site/people'),{aliases}=require('../site/search-engine');
global.window={};require('../site/data.js');
const {events,locations}=require('../site/editorial').correct(window.SANGUO_DATA);
const index=P.create(events,aliases);
test('全部人物、所列年份与地点中每项纪事皆可复原',()=>{
  const base=new Set(events.filter(e=>!['e315','e319','e320','e322'].includes(e.id)).flatMap(e=>e.figures));
  assert.equal(index.order.length,296);
  for(const name of ['杨锋','带来洞主','阿会喃','张嶷'])assert(!base.has(name)&&index.order.includes(name));
  let count=0;
  for(const who of index.order){
    const years=new Set(events.filter(e=>e.figures.includes(who)).map(e=>e.year));
    for(const year of years){
      count++;
      const s=index.select(who,null,null,year);
      assert.equal(s.who,who);
      assert.deepEqual(s.now,events.filter(e=>e.year===year&&e.figures.includes(who)));
      assert(s.grounds.every(g=>locations.some(p=>p.id===g.id)&&g.events.every(e=>e.locationId===g.id)));
      assert.deepEqual(s.grounds.flatMap(g=>g.events.map(e=>e.id)).sort(),s.now.map(e=>e.id).sort());
    }
  }
  // 魏延献计原先单列在 227，改与列柳城同读 228 年，仍保留两条纪事。
  assert.equal(count,636);
  assert.deepEqual(index.select('魏延','e328').now.map(e=>e.id),['e328','e342']);
  assert.equal(index.select('诸葛亮','e328').e.year,228);
  assert.equal(index.select('关羽','e076').e.year,199);
  assert.equal(index.select('伏皇后','e226').e.year,214);
});
test('同列人物的两人合读保持事件和方向，不串入只写一人的纪事',()=>{
  for(const e of events)for(const a of e.figures)for(const b of e.figures)if(a!==b){
    const s=index.select(a,e.id,b);
    assert.equal(s.e,e);assert.equal(s.partner,b);
    assert.deepEqual(s.list,events.filter(t=>t.figures.includes(a)&&t.figures.includes(b)));
  }
  assert.equal(index.select('吕子明','e258','关羽').list.length,4);
  assert.equal(index.select('云长','e258','无此人').partner,null);
  assert.equal(index.select('云长','e258').note.ref,'76.14');
  assert.equal(index.select('子明','e258').note.ref,'76.15');
});
test('50 组人物引文逐条核所在段、人物关联与 68 个阅读视角',()=>{
  const used=new Set();assert.equal(P.studies.length,50);
  for(const [id,names,label,ref,quote,lead,art] of P.studies){
    const [n,i]=ref.split('.');
    const p=require('../site/data/reading/'+n.padStart(3,'0')+'.json').paragraphs[i-1];
    assert(p.text.includes(quote),ref);assert(label&&lead&&art);
    for(const name of names.split(' ')){
      const s=index.select(name,id);assert.equal(s.e.id,id);assert.equal(s.note.quote,quote);
      assert(!used.has(id+name));used.add(id+name);
    }
  }
  assert.equal(used.size,68);
  const guan=index.select('关羽','e258');
  assert.equal(guan.now.length,17);assert(guan.now.every(e=>index.notes.has(e.id+'/关羽')));
  assert(index.names.get('吕蒙').every(e=>index.notes.has(e.id+'/吕蒙')));
});
test('在场五问每题只有一个给定答案，人物均在同件纪事索引中，答案可跳回底本',()=>{
  assert.equal(P.questions.length,5);
  for(const [id,n,question,choices] of P.questions){
    assert(question);assert(choices.every(a=>index.byId.get(id).figures.includes(a)));
    assert.equal(choices.filter(c=>c===n).length,1);assert(index.notes.has(id+'/'+n));
  }
});
test('简繁转换不覆盖原名，生僻字、字与原名均可直达同一索引',()=>{
  const cn=require('../site/vendor/opencc/reader.js').Converter({from:'t',to:'cn'});
  const people=P.create(events,aliases,cn);
  for(const who of people.order){
    assert.equal(people.normalize(who),who);
    assert.equal(people.normalize(cn(who)),who);
    for(const alias of aliases[who]||[])assert.equal(people.normalize(alias),who);
  }
  assert.equal(people.normalize('呂子明'),'吕蒙');
  assert.equal(people.normalize('朱俊'),'朱儁');
  assert.equal(people.normalize('曲义'),'麴义');
});
test('同名人物在纪事、关系、地图与原段按选中的回目分开',()=>{
  const cn=require('../site/vendor/opencc/reader.js').Converter({from:'t',to:'cn'});
  const links=require('../site/data/reading/event-links.json');
  const refs=require('../site/novel-references').create(require('../site/novel-postings'),cn);
  const people=P.create(events,aliases,cn,(n,e)=>refs.context(n,links[e.id].chapters[0]));
  const north=people.select('马忠','e264'),south=people.select('马忠','e320');
  assert.deepEqual(north.years,[219,222]);assert.deepEqual(south.years,[225]);
  assert.equal(north.identity,'潘璋部将');assert.equal(south.identity,'蜀军将领');
  assert(!north.peers.has('祝融夫人')&&!south.peers.has('关羽'));
  for(const item of [north,south]){
    for(const e of item.list)assert.equal(refs.context(item.who,links[e.id].chapters[0]),item.identity);
    for(const [name,rows] of item.peers){
      const s=people.select(item.who,rows[0].id,name);
      assert.equal(s.identity,item.identity);
      assert.deepEqual(s.list,rows);
    }
  }
});
