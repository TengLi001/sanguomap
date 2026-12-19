'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {events,annual,model,library,links,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{annual,events,links,references,places,thread:()=>thread,stars:()=>model});
const BC=require('../site/book-calendar'),clock=BC.create(model),Address=require('../site/atlas-address');
test('原文选读 · 读图年份与入口年份可分离，拒绝自行提供的无关年代',()=>{
  const s=book.choose('王粲',null,198,true),r=clock.resolve(s);
  assert.deepEqual([s.year,r.origin,r.year,r.current.kind],[198,198,208,'chapter']);
  const hash=BC.address(book.address(s),r);
  assert.equal(decodeURIComponent(hash),'world=208&hero=王粲&part=jingzhou-council&land=1&via=198');
  assert.equal(Address.read(hash).p.get('via'),'198');
  assert.equal(clock.resolve(s,280).year,208);
  assert.equal(BC.from(new URLSearchParams('via=180'),222).origin,222);
  assert.equal(BC.from(new URLSearchParams('via=219x'),222).origin,222);
  assert.equal(Address.capture('world=208&via=200&actor=刘备'),Address.capture('world=208&actor=刘备'));
});
test('跨年 · 星落巴丘的同篇选幕与第五十七回的纪事保留两条依据',()=>{
  const s=book.choose('周瑜','zhouyu-final-journey-to-baqiu',198);
  const chart=clock.resolve(s);
  assert.equal(chart.year,210);
  assert.equal(chart.current.scenes[0].id,'baqiu');
  assert.deepEqual(chart.options.map(o=>o.year),[210,211]);
  const next=clock.resolve(s,211);
  assert.equal(next.year,211);
  assert.equal(next.current.kind,'chapter');assert(next.custom);
  const src=book.choose('周瑜',s.part.id,211);
  const choice=clock.resolve(src,211);
  const url=BC.address(book.address(src),choice);
  assert.deepEqual(BC.from(new URLSearchParams(url),211),{origin:211,choice:211});
});
test('逐篇核对锚点、标题来源、分享重建与来路，不引用追叙作为本段年份',()=>{
  const kinds=new Map();
  for(const [name,list] of book.byName)for(const part of list){
    const s=book.choose(name,part.id,198),r=clock.resolve(s);
    assert(r.current&&r.current.year===r.year);
    if(r.current.kind==='chapter')assert(s.dates.includes(r.year));
    for(const o of r.options)for(const scene of o.scenes){
      assert(!scene.recalled&&scene.year===o.year);
      const rows=Object.values(part.proofs).map(byId=>byId[scene.id]).filter(Boolean);
      assert(rows.length);
      for(const [n,i,l] of rows)assert(library.get(part.ch).paragraphs[n-1].text.slice(i,i+l));
      if(o.kind==='passage')assert(rows.some(a=>a[0]===s.span.n));
    }
    const hash=BC.address(book.address(s),r);
    const p=Address.read(hash).p;
    const incoming=BC.from(p,+p.get('world'));
    assert.equal(incoming.origin,198);
    const again=clock.resolve(s,incoming.choice);
    assert.equal(again.year,r.year);
    kinds.set(r.current.kind,(kinds.get(r.current.kind)||0)+1);
  }
  for(const k of ['passage','guide','chapter'])assert(kinds.get(k)>100);
});
