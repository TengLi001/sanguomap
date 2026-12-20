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

test('按篇核对原著纪年与导读图签，检验每个年号和原句偏移',()=>{
  let marks=0,captions=0;
  const groups=require('../site/story-scenes').groups;
  const print=require('../site/novel-print').create(require('../site/novel-segments'),cn);
  for(const part of book.byId.values()){
    const g=groups.find(g=>g.guide.storyIndex===part.guide.index);
    assert(g.units.some(u=>u.id===part.id));
    for(const stamp of part.stamps){
      const {year,n,index,literal,ref}=stamp;
      if(!ref){
        ++captions;
        assert(g.guide.steps.some(step=>step.unit===part.id&&step.placeLabel===literal));
        assert(literal.includes(year+'年'));
        continue;
      }
      ++marks;
      const raw=library.get(part.ch).paragraphs[n-1].text;
      assert.equal(raw.slice(index,index+literal.length),literal);
      assert.equal(print.describe(part.ch,n,index,literal.length).part,part.id);
      assert(events.some(e=>e.year===year&&e.yearLabel===cn(literal)));
      const s=book.sample(print.describe(part.ch,n,index,literal.length),198);
      assert.equal(clock.resolve(s,year).current.stamp.literal,literal);
    }
  }
  assert(marks>=62&&captions>=4);
  const at=(name,id,ref,y)=>clock.resolve(book.choose(name,id,y,true,ref));
  assert.equal(at('诸葛亮','liyan-demoted-lifeng-retained-three-years-rest','101.35',231).year,231);
  assert.equal(at('诸葛亮','jianxing-twelve-liushan-asks-peace','101.35',231).year,234);
  assert.equal(at('姜维','sunjun-rule-old-letter-prompts-jiangwei','108.22',252).year,253);
  assert.equal(at('孙休','sunxiu-dies-sunhao-replaces-child-heir','120.1',264).year,264);
  const result=at('司马懿','lisheng-visits-sima-feigned-deafness','106.24',238);
  assert.equal(result.year,249);
  assert.equal(result.current.stamp.ref,'106.22');
  assert(![...book.byId.values()].flatMap(p=>p.stamps).some(x=>['119.38','106.1','120.2','48.4'].includes(x.ref)));
});

test('跨年导读借用邻幕时始终可读回出处，不把前图当作人物与事件的日期',()=>{
  const print=require('../site/novel-print').create(require('../site/novel-segments'),cn);
  const years=new Map();
  const sources=new Set();
  for(const part of book.byId.values()){
    const s=book.sample(print.parse(part.opening),part.guide.year);
    s.period=clock.resolve(s);
    const {year,current:o}=s.period;
    if(part.ch===120)years.set(part.id,year);
    if(!o.source)continue;
    sources.add(o.source.scene?'scene':o.source.stamp.ref?'stamp':'caption');
    assert.equal(o.source.unit.ch,part.ch);
    assert.equal(o.source.year,year);
    assert(!o.scenes.length&&!o.stamp);
    assert.equal(part.guide.units[o.source.at],o.source.unit);
    assert(o.kind==='prior'?o.source.at<part.ordinal:o.source.at>part.ordinal);
    const linked=clock.follow(s,book,print);
    assert.equal(linked.part.id,o.source.unit.id);
    const target=clock.resolve(linked,year);
    assert.equal(target.year,year);
    assert(target.current.stamp||target.current.scenes.length);
  }
  assert.deepEqual(sources,new Set(['scene','stamp','caption']));
  for(const s of [book.both('徐盛','曹丕','reed-men-false-walls-and-storm',198),
      book.choose('徐盛','reed-men-false-walls-and-storm',224,true,'86.23')]){
    assert.equal(clock.resolve(s).year,224);
    assert.equal(clock.resolve(s).current.kind,'chapter');
  }
  assert.deepEqual([...new Set(years.values())],[264,278,279,280]);
  const all=[...years.values()];
  assert.deepEqual(all,all.slice().sort((a,b)=>a-b));
});
test('从史事读人物选段。优先同地选幕，保留这一人的原段，年图不能随默认项跳到别年',()=>{
  const counts={scene:0,other:0,rail:0,full:0,none:0};
  for(const a of [...annual.people.values()].flat()){
    const lead=thread.fromActor(a),s=clock.fromActor(book,a,lead);
    if(!s?.originCue){counts.none++;continue}
    const {originCue:cue}=s;
    assert.equal(s.originActor,a);
    assert.equal(s.span.ref,cue.ref);
    assert.equal(clock.resolve(s).year,a.year);
    if(cue.ref===lead?.ref){
      counts.scene++;
      if(lead.scene)assert.equal(s.scene,lead.scene);
    }else{
      counts.other++;
      assert.equal(s.part,clock.regional(book,a).part);
    }
    const rail=clock.withinYear(book,s,a.year);
    if(rail){
      counts.rail++;assert.equal(rail.items[rail.index],s.part);assert.equal(rail.span.ref,cue.ref);
    }else counts.full++;
  }
  assert.deepEqual(counts,{scene:66,other:48,rail:106,full:8,none:101});
  for(const [name,year,id,ref] of [['刘备',208,'hanjin','42.14'],['吕布',198,'xiapi','19.44']]){
    const a=annual.find(year,name,id),s=clock.fromActor(book,a,thread.fromActor(a));
    assert.equal(s.span.ref,ref);
    const rail=clock.withinYear(book,s,year);
    assert.equal(new URLSearchParams(book.address(rail)).get('within'),ref);
  }
});
