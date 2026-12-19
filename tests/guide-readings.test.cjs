'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {library,events,annual,links,model,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const segments=require('../site/novel-segments'),data=require('../site/novel-postings');
const readings=require('../site/guide-readings');
const {groups}=require('../site/story-scenes');
const thread=require('../site/atlas-thread').create(model,events,locations);
const references=require('../site/novel-references').create(data,cn);
const book=require('../site/book-stars').create(segments,{annual,events,links,places,stars:()=>model,thread:()=>thread,references});
const print=require('../site/novel-print').create(segments,cn);
const Link=require('../site/guide-link'),address=require('../site/atlas-address');
const Calendar=require('../site/book-calendar'),calendar=Calendar.create(model);
test('导读推荐复用现有篇目、名字、引句及地图纪年',()=>{
  const rows=require('../scripts/guide-readings.cjs').build(segments,data,library,locations,model,{annual,events,links});
  assert.deepEqual(JSON.parse(JSON.stringify(rows)),readings);
  let total=0,named=0,witnesses=0,options=0;
  for(const g of groups)for(const step of g.guide.steps){
    const u=g.units.find(u=>u.id===step.unit);
    ++total;
    for(const place of [null,...(u.places.length>1?u.places.map(p=>p.id):[])]){
      const d=Link.get(g,step,u,place);
      const hash=d.href.split('#')[1],p=new URLSearchParams(hash);
      const {origin,choice}=Calendar.from(p,Number(p.get('world')));
      assert.equal(address.capture(hash),hash);
      assert.equal(origin,g.year);
      const s=d.name?book.choose(d.name,p.get('part'),origin,true,p.get('within'),null,null,p.get('witness')):
        book.sample(print.parse(p.get('sample')),origin);
      const period=calendar.resolve(s,choice);
      assert.equal(s.part.id,step.unit);
      assert.equal(s.part.ch,g.chapter);
      assert.equal(s.span.n,d.paragraph);
      assert.equal(period.preferred,d.year);
      assert.equal(period.current.label,d.source);
      assert.equal(Calendar.address(book.address(s),period),hash);
      if(!place&&s.witness)++witnesses;
      if(place)++options;
      if(!s.sample){
        if(!place)++named;
        assert.equal(s.name,d.name);
        if(p.has('witness')){
          assert.equal(s.witness,p.get('witness'));
          assert.equal(s.scene.roles.get(s.who).ref,s.span.ref);
          assert(s.part.proofs[s.who][s.witness]);
        }
      }else{
        const {n,index,length}=s.span;
        const line=library.get(g.chapter).paragraphs[n-1];
        assert.equal(line.id,step.quote.paragraph);
        assert.equal(line.text.slice(index,index+length),step.quote.text);
      }
    }
  }
  assert.equal(total,1533);
  assert.equal(options,70);
  assert(named>=1492);
  assert(witnesses>=332);
});
test('仅从本站同一幕进入时，年图才返回原导读',()=>{
  const url='http://127.0.0.1:8788/sub/atlas.html',host='http://127.0.0.1:8788/sub/';
  const part=book.byId.get('fog-arrows-on-both-sides'),route='#s=67&su='+part.id;
  for(const prev of [host+route,host+'index.html'+route])assert.match(address.guideLabel(prev,url,part),/46/);
  for(const prev of [null,host+route+'&r=46',host+'#s=67',host+'#s=70&su=opening-oath',
    host+'games/'+route,'http://other.example/sub/'+route,'#'+route])assert.equal(address.guideLabel(prev,url,part),'');
});

test('回叙换图与小说先后相合，馆藏链接仍能按原编号找回',()=>{
  const years=ch=>groups.filter(g=>g.chapter===ch).flatMap(g=>g.guide.steps.map(s=>readings[s.unit][0][3]));
  assert.deepEqual(years(21),Array(10).fill(199));
  assert.deepEqual(years(38),[207,207,207,207,207,207,202,203,203,208,208,208]);
  assert.deepEqual(years(66),[215,215,215,215,215,215,215,215,215,214,214,214,214,214,215]);
  for(const [id,year] of [['wine',199],['rain',199],['parting',214],['empress',214]]){
    const scene=model.byId.get(id);
    assert.equal(scene.year,year);
    assert.equal(events.find(e=>e.id===scene.event).year,year);
  }
  for(const part of book.byId.values()){
    const t=part.shift;
    if(!t)continue;
    assert([38,66].includes(part.ch));
    if(t.stamp){
      assert.equal(t.stamp.ref,t.key);
      const raw=library.get(part.ch).paragraphs[t.stamp.n-1].text;
      assert(raw.startsWith(t.stamp.literal,t.stamp.index));
      assert.equal(t.stamp.year,t.year);
    }else{
      assert(links[t.key].chapters.includes(part.ch));
      assert.equal(events.find(e=>e.id===t.key).year,t.year);
    }
  }
});
