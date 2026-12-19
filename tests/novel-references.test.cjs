'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {compile,generated,library,links,events,model,cn}=require('../scripts/index-original.cjs');
const {review}=require('../scripts/review-original.cjs');
const {create,extract}=require('../site/novel-references');
const data=require('../site/novel-postings'),index=create(data,cn);
const result=compile();
const line=r=>library.get(r.ch).paragraphs[r.n-1].text;
test('全书索引可复建，所有字面及姓名介绍都能逐字回查，重建不修改正文',()=>{
  assert.equal(generated(result),fs.readFileSync(require.resolve('../site/novel-postings'),'utf8'));
  assert.equal(result.data.total,3575);
  assert.equal(library.size,120);
  assert(result.data.introductions.length>=80);
  assert(index.names.length>330);
  for(const name of index.names){
    const code=index.token([name]);
    assert.deepEqual(index.decode(code),[name]);
    const rows=index.lookup([name]);
    assert.equal(rows.length,index.count(name));
    assert.equal(new Set(rows.map(x=>x.key)).size,rows.length);
    for(const r of rows){
      assert.deepEqual(index.line(code,r.ref),r.words);
      assert(line(r).includes(r.words[0]),r.ref+' '+name);
      assert(index.around(r.key).includes(name));
    }
  }
  for(const i of data.introductions){
    const row=index.lookup([i.name]).find(r=>r.key===i.ref);
    assert(line(row).includes(i.literal));
  }
  assert(index.lookup(['霍峻']).some(x=>x.ref==='62.30'));
  assert(index.lookup(['孙乾']).some(x=>x.ref==='12.11'));
});
test('同段不等于同场，校读库不会因编译姓名扩张',()=>{
  const pair=['徐盛','曹丕'];
  assert.deepEqual(index.lookup(pair).map(x=>x.ref),['86.19','86.22','86.23','86.24']);
  const mark=index.line(index.token(pair),'86.23');
  assert.deepEqual(mark,pair);
  const scene=model.years.get(224).find(s=>s.id==='xuchang');
  assert(scene&&!scene.roles.has(model.byName.get('曹丕')));
  for(const r of index.lookup(pair)){
    const parts=extract(line(r),r.words,34);
    for(const expected of r.words)assert(parts.some(([s,lit])=>lit&&s===expected));
  }
  assert(index.lookup(['曹操','关羽']).length>50);
});
test('同字、称号、不明姓名、截断参数和叠名均不能误归人',()=>{
  assert.equal(index.normalize('公明'),undefined);assert.equal(index.normalize('子远'),undefined);
  assert.equal(index.count('督邮'),0);assert.equal(index.count('李氏'),0);
  assert.equal(index.count('toString'),0);
  assert.equal(index.normalize('朱雋'),'朱儁');
  assert.equal(index.normalize('孫夫人'),'孙尚香');
  assert.deepEqual(index.parse('孔明、玄德'),['诸葛亮','刘备']);
  assert.equal(index.decode('refs-__proto__'),null);
  assert.equal(index.decode(index.token(['曹操','曹操'])),null);
  assert.equal(index.line(index.token(['徐盛']),'1.1'),undefined);
  for(const r of index.lookup(['张翼']))assert(line(r).replaceAll('張翼德','').includes(r.words[0]),r.ref);
});
test('424 件校订后纪事按自己所涉回目找原段，候选不会当成校读场景',()=>{
  for(const e of events){
    const chapters=links[e.id].chapters;
    const rows=index.passages(e,chapters);
    assert(rows.length,e.id);
    for(const row of rows){
      assert(chapters.includes(row.ch));
      assert(row.names.every(n=>e.figures.includes(n)));
      assert(row.words.every(w=>line(row).includes(w)));
    }
  }
  const report=review(result);
  assert(report.added.length>=20);
  assert(report.sample.length===424);
  assert(!report.sample.some(x=>x.e.id==='e365'));
  assert(report.sample.filter(x=>x.multiple).length>=400);
  assert(report.unselected.includes('徐盛'));
  assert(report.ambiguous.includes('公明'));
});
