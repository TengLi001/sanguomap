'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {events,annual,links,library}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const data=require('../site/novel-segments'),print=require('../site/novel-print').create(data,s=>s);
const book=require('../site/book-stars').create(data,{events,links,places});
const history=new Map(require('../site/data/annual.json').map(([y,name,title,summary])=>[y,{title,summary,id:locations.find(p=>p.name===name)?.id}]));
const course=require('../site/chronicle').create(locations),local=require('../site/localities').create(locations,events),evidence=require('../site/duet').evidence;
const api=require('../site/city-book');
const cities=api.create({annual,course,local,evidence,history,book:()=>book});
test('一城一历。关心当年有谁、有何依据，去向、回忆与消息不凭同回系年',()=>{
  const keyed=new Set(),historic=new Set(),novel=new Set(),guides=new Set(),empty=[];
  for(const {id} of locations){
    const c=cities.read(id);
    assert.deepEqual(c.keys,[...new Set(c.rows.map(r=>r.year))]);
    if(!c.keys.length)empty.push(id);
    for(const [year,d] of c.dates){
      assert(year>=184&&year<=280);
      keyed.add(id+year);
      assert(d.actors.length||d.events.length||d.chapters.length||d.annual||d.proof);
      for(const a of d.actors){
        assert(c.ids.includes(a.id)&&a.year===year);
        assert.equal(a,annual.find(year,a.name,a.id));historic.add(a);
      }
      for(const e of d.events){assert(c.ids.includes(e.locationId)&&e.year===year);novel.add(e)}
      for(const t of d.chapters)assert(t.pins.some(p=>c.ids.includes(p.id))&&t.year===year);
      if(d.annual)assert(c.ids.includes(history.get(year).id));
      if(d.proof)assert.equal(evidence(id,year).current,d.proof);
    }
    for(let year=184;year<=280;year++){
      const {prev,next,today,closest}=c.between(year);
      if(prev)assert(prev<year&&c.dates.has(prev));
      if(next)assert(next>year&&c.dates.has(next));
      if(today)assert.equal(closest,year);
      if(c.keys.length)assert.equal(Math.abs(closest-year),Math.min(...c.keys.map(y=>Math.abs(y-year))));
      for(const width of [246,320,500,910]){
        const printed=api.labels(c.keys,year,width,38);
        assert(printed.includes(year));
        for(let i=1;i<printed.length;i++)assert((printed[i]-printed[i-1])*width/96>=38);
      }
    }
    const pages=cities.passages(c);
    assert(pages.length||c.rows.length);
    assert.equal(pages.length,new Set(pages.map(x=>x.part)).size);
    for(const {point,part} of pages){
      assert(c.ids.includes(point.id)&&part.points.includes(point));
      const span=print.parse(part.opening);
      assert.equal(span?.part,part.id);
      assert.equal(book.sample(span,198).part,part);
      assert(library.get(part.ch).paragraphs[span.n-1].text.slice(span.index,span.index+span.length).trim());
      guides.add(part);
    }
  }
  const marked=[...annual.people.values()].flat().filter(a=>a.id);
  assert.equal(historic.size,214);
  assert.equal(cities.read('chaisang').dates.get(208).actors[0].name,'孙权');
  assert.equal(historic.size,marked.length);
  assert.deepEqual(cities.read('ruxukou').dates.get(213).actors.map(a=>a.name),['孙权','曹操']);
  assert.equal(novel.size,424);
  assert.equal(guides.size,1535);assert.equal(keyed.size,433);
  assert.deepEqual(cities.read('wuzhangyuan').dates.get(234).actors.map(a=>a.name),['诸葛亮','司马懿']);
  assert(!cities.read('weishui').dates.get(234));
  assert.deepEqual(empty,['huayin','liucheng','hanmiddle','qingcheng','ziwu']);
});
test('从江陵找年与从下邳看人。江陵、荆州与南郡只在部分地点标注上共用考订',()=>{
  assert.deepEqual(cities.read('gongan').dates.get(209).actors.map(a=>a.name),['刘备']);
  assert.deepEqual(cities.read('lukou').dates.get(217).actors.map(a=>a.name),['吕蒙']);
  const city=cities.read('jiangling'),actors=y=>city.dates.get(y).actors.map(a=>a.name);
  assert.deepEqual(actors(209),['周瑜','曹仁']);assert.deepEqual(actors(210),['刘备','鲁肃']);
  assert.deepEqual(actors(219),['吕蒙']);
  assert.equal(city.dates.get(219).events.length,0);
  assert(!cities.read('jingzhou').dates.get(219).actors.length);
  assert(!cities.read('nanjun').dates.get(219).actors.length);
  assert(cities.read('jingzhou').dates.get(219).events.some(e=>e.id==='e258'));
  assert.equal(cities.read('xiapi').between(198).prev,196);
  assert.equal(cities.read('xiapi').between(198).next,199);
  assert.equal(cities.read('xiapi').dates.get(199).actors[0].name,'关羽');
});
