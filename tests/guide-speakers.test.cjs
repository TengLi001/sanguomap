'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {events,links,model,annual,cn,library}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const markers=require('../site/novel-segments'),Book=require('../site/book-stars');
const create=data=>Book.create(data,{events,links,places,references,annual,stars:()=>model,thread:()=>thread});
const plain=create({...markers,speakers:{}}),book=create(markers);
const Address=require('../site/atlas-address');
test('按本篇导读辨认省称，标注限于字面、导读和段界都相合的这一声',()=>{
  const {selected,rows,names,parts,added}=require('../scripts/review-speakers.cjs').review();
  const print=require('../site/novel-print').create(markers,cn);
  assert.deepEqual([names,parts,added,selected.length],[91,233,71,308]);
  assert.deepEqual(Array.from(book.byName.keys()).sort(),Array.from(plain.byName.keys()).sort());
  assert.deepEqual(rows.filter(r=>r.reason==='conflict').map(r=>r.ch+'.'+r.n),['60.23','60.23','83.4']);
  for(const a of selected){
    const {name,id,ch,n,index}=a,ref=ch+'.'+n;
    const raw=library.get(ch).paragraphs[n-1].text;
    assert.equal(cn(raw.slice(index,index+2)),name.at(-1)+'曰');
    assert.equal(raw.slice(index+2,index+4),'：「');
    assert.equal(print.describe(ch,n,index,4).part,id);
    assert.deepEqual(a.selected,[name]);
    assert(!references.contexts(name)?.length);
    const s=book.choose(name,id,198,false,ref);
    assert.equal(s.span.ref,ref);assert.equal(s.span.index,index);assert.equal(s.span.length,2);
    assert.equal(s.span.verified,false);assert.equal(s.span.speaker,true);
    assert.equal(s.count,references.count(name));
    assert.equal(plain.atLine(plain.byId.get(id),name,ref),null);
    if(!a.inText.length)assert.equal(s.scene,null);
    const {p}=Address.read(Address.capture(book.address(s)));
    assert.deepEqual(book.choose(name,id,198,false,p.get('within')).span,s.span);
  }
});
test('没有证据时不猜测。既有姓名、引句、同名分读和合读段落不被省称覆盖',()=>{
  let shared=0,roles=0;
  for(const orig of plain.byId.values()){
    const p=book.byId.get(orig.id);
    for(const [i,a] of orig.names.entries()){
      assert.deepEqual(p.spans.get(a),orig.spans.get(a));roles++;
      for(const b of orig.names.slice(i+1)){
        const old=plain.both(a,b,p.id,208);
        if(old.shared){
          assert.deepEqual(book.both(a,b,p.id,208).spans,old.spans);
          shared++;
        }
      }
    }
  }
  assert.deepEqual([roles,shared],[9440,25295]);
  assert.equal(references.normalize('操'),undefined);
});
test('赤壁九幕都能从抉择者回同一篇原著，程昱进谏与曹操回答分两段读',()=>{
  const {stages}=require('../site/journey-data'),{dilemmas}=require('../site/journey-choices');
  const map=require('../site/decision-map');
  for(const [step,{unit}] of stages.entries()){
    const hero=book.choose(dilemmas[step].role,unit,208);
    assert.equal(hero.part.id,unit);
    assert.equal(map.match({year:208,hero}).step,step);
  }
  const s=book.both('曹操','程昱',stages[5].unit,208);
  assert.equal(s.shared,false);
  assert.deepEqual(s.spans.map(p=>p.ref),['48.13','48.12']);
  assert.equal(s.spans[0].speaker,true);assert(!s.spans[1].speaker);
  assert.equal(s.scene,null);
});
