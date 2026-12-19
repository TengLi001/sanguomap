'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {compile,library,links,events,model,annual,cn}=require('../scripts/index-original.cjs');
const guides=require('../scripts/index-guides.cjs'),markers=require('../site/novel-segments');
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const source=require('../site/book-stars');
const book=source.create(markers,{events,links,places,references,annual,stars:()=>model,thread:()=>thread});
const address=require('../site/atlas-address');
test('后续提名与引文内名字逐字核对，前后都要在同一篇内',()=>{
  const print=require('../site/novel-print').create(markers,cn);
  const raw=new Set(compile().occurrences.map(a=>[a.name,a.ref,a.index,a.literal].join('/')));
  let more=0,ranges=0,coverage=0;
  for(const p of book.byId.values()){
    function check(name,n,index,length){
      const word=library.get(p.ch).paragraphs[n-1].text.slice(index,index+length);
      assert.ok(raw.has([name,p.ch*1000+n,index,word].join('/')));
      assert.equal(print.describe(p.ch,n,index,length).part,p.id);
    }
    for(const [key,t] of p.extra){
      const name=key.split('/')[0];
      assert.notEqual(t.ref,p.spans.get(name).ref);
      assert.equal(book.atLine(p,name,t.ref),t);
      check(name,t.n,t.index,t.length);
      const s=book.choose(name,p.id,198,true,t.ref);
      assert.equal(s.span.ref,t.ref);assert.equal(s.within,t.ref);
      assert.equal(address.read(address.capture(book.address(s))).p.get('within'),t.ref);
      more++;
    }
    for(const [who,refs] of Object.entries(p.proofs))for(const proof of Object.values(refs)){
      if(proof.length!==5)continue;
      const [n,index,length,at,len]=proof;
      assert(at>=index&&at+len<=index+length);
      check(model.people.get(who).name,n,at,len);
      ranges++;
    }
    for(const name of p.names){
      const s=book.choose(name,p.id,198),others=book.literalPeers(s);
      assert.equal(others.length,p.names.length-1);
      coverage+=others.some(r=>r.same);
      for(const peer of others){
        assert.equal(peer.same,peer.span.ref===s.span.ref);
        if(peer.same)assert.equal(book.choose(peer.name,p.id,198,true,s.span.ref).span.ref,s.span.ref);
      }
    }
  }
  assert.deepEqual([more,ranges,coverage],[3605,476,9494]);
});
test('同篇两人能合段时保留双引句，旧地址仍打开原来的两段',()=>{
  let shared=0,later=0,quotes=0;
  for(const part of book.byId.values())for(const [i,name] of part.names.entries())for(const b of part.names.slice(i+1)){
    const original=book.both(name,b,part.id,198);
    const s=original.inferred&&!original.shared?book.both(name,b,part.id,198,original.common):original;
    if(!s.shared)continue;
    shared++;
    assert.equal(s.spans[0].ref,s.spans[1].ref);
    if(!s.within)continue;
    const q=address.read(address.capture(book.address(s))).p;
    assert.equal(q.get('within'),s.within);
    assert.deepEqual(book.both(name,b,part.id,198,q.get('within')).spans,s.spans);
    assert(!book.both(name,b,part.id,198,null).shared);
    quotes+=s.spans.some(p=>p.verified);
    later++;
  }
  assert.deepEqual([shared,later,quotes],[26439,6101,112]);
});
test('读吕布转到刘备仍能看到完整问答，外部输入不能指定篇外段落',()=>{
  const id='baimenlou-decisions',s=book.choose('刘备',id,198,true,'19.44');
  const {before,word,after}=source.excerpt(library.get(19).paragraphs[43].text,s.span,39);
  assert.equal(word,'玄德');
  assert.equal(before+word+after,'操回顧玄德曰：「何如？」玄德答曰：「公不見丁建陽、董卓之事乎？」');
  assert.equal(book.choose('刘备',id,198,true,'19.38').within,undefined);
  assert.equal(book.choose('刘备',id,198,true,'18.44').within,undefined);
  assert.equal(address.capture('world=198&within=19.44'),'world=198');
  assert.equal(decodeURIComponent(address.capture('world=198&hero=吕布&within=19.44bad')),'world=198&hero=吕布');
});
