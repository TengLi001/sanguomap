'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {model,events,annual,cn,library,links}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const pairs=require('../site/pair-reading').create({annual,model,thread,references,places});
const Stars=require('../site/book-stars');
const book=Stars.create(require('../site/novel-segments'),{events,links,places,references,annual,stars:()=>model,thread:()=>thread});
const People=require('../site/reading-partners'),partners=People.create({references,book,pairs});
const Address=require('../site/atlas-address');
test('合读索引双向一致。年度活动、卷中人物、同段同篇分开整理，可覆盖每个收录写法',()=>{
  const keys=new Map();
  for(const name of partners.roster){
    assert.equal(partners.decode(People.token(name)),name);
    const list=partners.gather(name);
    assert.ok(list.length,name);
    for(const row of list){
      assert.notEqual(row.name,name);
      const key=[name,row.name].sort().join('.');
      if(keys.has(key)){
        const other=keys.get(key);
        assert.deepEqual(other.parts.map(p=>p.id),row.parts.map(p=>p.id));
        assert.deepEqual(other.refs,row.refs);assert.equal(other.dated,row.dated);
      }else keys.set(key,row);
    }
  }
  const rows=[...keys.values()];
  assert.ok(rows.filter(a=>a.parts.length).length>=11413);
  assert.ok(rows.filter(a=>a.refs.length).length>=8784);
  assert.equal(rows.filter(a=>a.dated).length,pairs.pairs.size);
  assert.equal(partners.decode('links-__proto__'),undefined);
  const current=book.choose('吕布','baimenlou-decisions',198);
  const menu=partners.list('吕布',{part:current.part,year:198});
  assert.equal(menu.groups[0].label,'同篇');
  assert.equal(menu.groups[0].items.find(v=>v.name==='刘备').selection.point.key,'plead');
  assert.equal(menu.items.filter(i=>i.name==='刘备').length,1);
});
test('逐个核对双人原句和纸本偏移量，内含短句只画一次',()=>{
  let count=0;
  for(const p of book.byId.values()){
    for(const [i,a] of p.names.entries())for(const b of p.names.slice(i+1)){
      const spans=[p.spans.get(a),p.spans.get(b)];
      for(const ref of new Set(spans.map(x=>x.ref))){
        const id=Number(ref.split('.')[1]);
        const line=library.get(p.ch).paragraphs[id-1];
        const bounds=Stars.ranges(spans,ref);
        const clipped=Stars.lines(line.text,bounds,42);
        assert.deepEqual(clipped.filter(v=>v[1]).map(v=>v[0]),bounds.map(([i,n])=>line.text.slice(i,i+n)));
        const cited=Address.citeAt(line,bounds).split('=')[1];
        assert.deepEqual(Address.spans(cited,line),bounds);
        for(const span of spans.filter(s=>s.ref===ref)){
          assert.ok(bounds.some(([i,n])=>i<=span.index&&i+n>=span.index+span.length));
        }
      }
      count++;
    }
  }
  assert.ok(count>=33665);
});
test('按上下文选篇，同名分组，地点来自段落导读，不能据此给两个人添加日期',()=>{
  const q=book.both('郭图','袁绍',null,200);
  assert.equal(q.items.length,11);
  const recovered=q.items.filter(p=>p.spans.get('袁绍').speaker);
  assert.deepEqual(recovered.map(p=>p.spans.get('袁绍').ref),['22.5']);
  assert.equal(q.part.id,'wenchou-falls-yanjin');assert.equal(q.shared,true);
  assert.equal(q.scene,null);
  const read=Address.read(book.address(q));
  assert.equal(read.p.get('with'),'袁绍');assert.equal(read.p.get('world'),'200');
  assert.equal(read.label,'英雄如星 · 郭图与袁绍');
  const both=book.both('李意','陈震',null,221);
  assert.equal(both.inferred,true);assert.equal(both.common,'81.17');
  const dialogue=book.both('李意','陈震',both.part.id,221,both.common);
  assert.equal(dialogue.spans[1].speaker,true);assert.equal(dialogue.shared,true);
  assert.equal(both.shared,false);assert.equal(both.count,0);assert.equal(both.items.length,1);
  const a=book.both('马忠','关羽',null,219);
  assert.equal(a.branch.label,'潘璋部将');
  for(const row of a.items)assert.equal(references.context('马忠',row.ch),a.branch.label);
  for(const [n,k,id] of [['郭图','曹操','baimenlou-decisions'],['曹操','曹操'],['关羽','__proto__']]){
    assert.equal(book.both(n,k,id,200),null);
  }
});
