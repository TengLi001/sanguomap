'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {library,links,events,model,annual,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const thread=require('../site/atlas-thread').create(model,events,locations);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{
  events,links,places,references,annual,stars:()=>model,thread:()=>thread
});
const cal=require('../site/book-calendar').create(model);
const address=require('../site/atlas-address');
const Star=require('../site/book-stars');
const segments=require('../site/novel-segments');
test('所有选幕都能从角色读回原句。收信、追忆和提及不得扩充在场名单',()=>{
  const seen=new Set(),restore=new Set();
  let count=0,indirect=0,extra=0;
  const literal=new Set();
  for(const s of model.scenes)for(const [id,g] of s.roles){
    const name=model.people.get(id).name;
    const b=book.choose(name,null,s.year,false,g.ref,null,null,s.id);
    count++;
    assert.equal(b.witness,s.id);
    assert.equal(b.scene,s);
    assert.equal(b.span.ref,g.ref);
    assert.equal(b.within,g.ref);
    assert.equal(b.items[b.index],b.part);
    assert.equal(b.name,name);
    const raw=library.get(b.part.ch).paragraphs[b.span.n-1].text;
    assert(raw.includes(g.quote));
    const q=Star.excerpt(raw,b.span);
    assert((q.before+q.word+q.after).includes(g.quote));
    const p=address.read(address.capture(book.address(b))).p;
    const copy=book.choose(p.get('hero'),p.get('part'),+p.get('world'),true,p.get('within'),null,null,p.get('witness'));
    assert.equal(copy.witness,s.id);assert.equal(copy.span.ref,g.ref);
    copy.period=cal.resolve(copy);
    if(!b.aside)continue;
    indirect++;
    assert.equal(copy.aside,g);
    assert.equal(q.word,g.quote);
    assert(!thread.anchor(s,g).physical);
    assert(!b.part.proofs[id]?.[s.id]);
    assert.equal(book.staging(copy),null);
    assert.equal(book.witnesses(copy),null);
    assert(book.sky(copy).items.every(a=>!a.group));
    if(!book.atLine(b.part,name,g.ref))extra++;
    if(!b.part.spans.has(name)){
      assert(!book.byName.get(name).includes(b.part));
      assert(!b.part.names.includes(name));
      const forward=book.choose(name,b.part.id,s.year);
      assert.equal(forward.within,g.ref);
      restore.add(name+'/'+b.part.id);
    }
    for(const peer of book.peers(b)){
      if(!peer.same)continue;
      const next=book.choose(peer.name,b.part.id,s.year,true,peer.span.ref,null,null,peer.witness);
      assert.equal(next.span.ref,g.ref);
      const reverse=book.peers(next).find(p=>p.name===name);
      assert.equal(reverse?.span.ref,g.ref);
      if(reverse?.aside){
        const r=book.choose(name,b.part.id,s.year,true,reverse.span.ref,null,null,reverse.witness);
        assert.equal(r.aside,reverse.aside);
        assert.equal(r.within,g.ref);
      }
      seen.add(name+'/'+s.id);
    }
    if(!references.count(name))literal.add(name);
  }
  assert.deepEqual([count,indirect,extra,restore.size],[903,78,13,9]);
  assert.equal(segments.asides.length,indirect);
  assert(seen.size>50);
  assert.equal(literal.size,0);
});
test('追忆先帝与同场问话可以双向换读，姓名联查仍按字位工作',()=>{
  const s=book.choose('刘备',null,228,false,'96.6',null,null,'tears');
  assert.equal(s.aside.kind,'memory');
  assert(!book.both('诸葛亮','刘备',s.part.id,228));
  assert(!book.atLine(s.part,'刘备','96.6'));
  const subject=book.choose('诸葛亮',s.part.id,228,false,'96.6');
  subject.period=cal.resolve(subject);
  const peers=book.sky(subject).items;
  assert.equal(peers.find(p=>p.name==='蒋琬').relation,'meet');
  const memory=peers.find(p=>p.name==='刘备');
  assert.equal(memory.relation,'line');
  assert.equal(memory.aside.kind,'memory');
  assert.equal(memory.witness,'tears');
  assert.notEqual(book.choose('诸葛亮',null,228,false,'96.6',null,null,'riddle').witness,'riddle');
  assert.notEqual(book.choose('刘备',null,228,false,'1.10',null,null,'tears').witness,'tears');
});
