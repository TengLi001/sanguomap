'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const {events,annual,model,library,links,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{annual,events,links,references,places,thread:()=>thread,stars:()=>model});
const calendar=require('../site/book-calendar').create(model);
const index=require('../site/place-people').create({annual,model,events,thread,calendar,book});
test('地点人物按史事、在场选幕、导读、纪事落回同一地方和本年',()=>{
  const total={actor:0,scene:0,part:0,event:0};
  let locales=0;
  for(const year of annual.years.keys()){
    for(const place of Object.keys(places)){
      if(place==='hanjinkou'){
        assert.equal(index.read(year,place),index.read(year,'hanjin'));continue;
      }
      const local=index.read(year,place);
      if(local.size)locales++;
      assert.equal(local,index.read(year,place));
      for(const [name,row] of local){
        assert.equal(name,row.name);
        if(row.actor){
          assert.equal(annual.find(year,name,place)?.id,place);total.actor++;
        }else if(row.scene){
          const s=thread.moment(row.scene.id,row.who);
          assert.equal(s.year,year);assert.equal(s.city.id,place);
          assert.equal(s.name,name);assert.equal(s.certainty,'scene');
          assert(!s.reported&&!s.approx&&s.physical);total.scene++;
        }else if(row.part){
          assert(row.part.points.some(p=>p.id===place&&['frame','current','character'].includes(p.role)));
          const s=book.choose(name,row.part.id,year,true,null,place);
          assert(s&&!s.aside&&!calendar.afterword(s,year));
          assert.equal(calendar.resolve(s).year,year);
          const stable=calendar.yearsFor(book,s).get(year).find(r=>r.part===s.part);
          assert.equal(stable.span.ref,s.span.ref);
          total.part++;
        }else{
          assert(row.event.figures.includes(name));assert.equal(row.event.year,year);
          assert.equal(require('../site/localities').canonical(row.event.locationId),place);total.event++;
        }
      }
    }
  }
  assert(locales>=488&&total.actor>=212&&total.scene>=300&&total.part>=700&&total.event>=500);
});
test('长坂坡的曹操不会直去赤壁，下邳无本年记录先留在本年再按需回看',()=>{
  const po=index.read(208,'changbanpo');
  assert.equal(po.get('刘备').actor.action,'转向夏口');
  assert(po.get('甘夫人').scene&&po.get('赵云').actor);
  assert.equal(po.get('曹操').part.id,'broken-bridge-reveals-weakness');
  assert(Array.from(po.keys()).slice(0,5).includes('张飞'));
  assert.equal(index.read(253,'xiapi').size,0);
  const prev=index.closest(253,'xiapi');
  assert.equal(prev.year,200);assert.equal(prev.records.get('关羽').part.ch,24);
});
test('按地列出的例子是同一条选幕、导读或纪事内的姓名',()=>{
  let cards=0;
  for(const year of annual.years.keys()){
    for(const [place,records] of index.places(year)){
      const card=index.card(year,place);
      if(!card){assert([...records.values()].every(r=>r.actor));continue}
      assert(card.names.length&&card.names.length<=3);
      for(const name of card.names){
        assert(records.has(name));
        if(card.event)assert(card.event.figures.includes(name));
        if(card.scene)assert.equal(records.get(name).scene,card.scene);
        if(card.part)assert(card.part.spans.has(name)&&card.part.title.includes(name));
      }
      cards++;
    }
  }
  assert(cards>=420);
  assert.deepEqual([...index.places(208).keys()].slice(0,4),annual.get(208).sites.map(p=>p.id));
  const at=index.card(208,'chibi');
  assert(at.names.includes('黄盖')&&at.title.includes('火烧赤壁'));
});
test('走近后再显示的史事有独立出处，图签、年表、小说导读各自可核',()=>{
  let regional=0;
  for(const [year,day] of annual.years){
    assert.equal(day.subjects.filter(a=>!a.regional).length,day.actors.length);
    for(const a of day.subjects.filter(a=>a.regional)){
      regional++;
      assert.equal(annual.find(year,a.name,a.id),a);
      assert.equal(index.read(year,a.id).get(a.name).actor,a);
      assert(!day.actors.includes(a)&&!day.sites.some(p=>p.actors.includes(a)));
      assert(/^三國志\/卷\d+|^資治通鑑\/卷\d+/.test(a.source));
      const [site]=annual.focus(a);
      assert.equal(site.id,a.id);assert.equal(site.actors[0],a);assert(site.actors.length<=2);
      const reading=calendar.regional(book,a);
      assert.equal(reading.year,year);
      if(a.name!=='鲁肃')assert.equal(reading.at.id,a.id,a.name);
      else assert.equal(reading.at.id,'chaisang');
      const stage=thread.fromActor(a);
      if(stage?.scene)assert.equal(stage.city.id,a.id);
    }
  }
  assert.equal(regional,21);
  for(const name of ['刘琦','刘备']){
    const r=calendar.regional(book,annual.find(208,name,'xiakou'));
    assert.equal(r.at.role,'destination');
    assert.equal(r.span.ref,'42.18');
    assert.equal(r.part.id,'xiakou-jiangxia-divided-defense');
  }
  assert.equal(calendar.regional(book,annual.find(208,'张飞')).part.id,'changban-bridge');
});

test('同年三站各读各的，异地情节有出处，无本年条目先留在目录',()=>{
  let dated=0;
  for(const actors of annual.people.values())for(const a of actors){
    const hit=thread.fromActor(a),local=calendar.regional(book,a);
    if(hit?.kind==='scene'&&a.multiple)assert.equal(hit.city.id,a.id);
    if(hit?.kind==='event')assert.equal(hit.where,places[hit.event.locationId].name.split('（')[0]);
    if(!references.count(a.name)||hit?.kind==='scene'||hit?.kind==='passage')continue;
    const s=book.choose(a.name,local?.part.id,a.year);
    assert(s,a.name);
    if(!local)continue;
    assert.equal(calendar.resolve(s).year,a.year);
    if(!a.regional)assert.equal(local.at.id,a.id);
    assert(!calendar.afterword(s,a.year));
    assert(local.part.points.includes(local.at));
    dated++;
  }
  assert.equal(dated,45);
  const first=annual.find(208,'刘备'),second=annual.find(208,'刘备','hanjin');
  assert.equal(calendar.regional(book,first).span.ref,'42.2');
  assert.equal(thread.fromActor(second).scene.id,'boat');
  assert.equal(calendar.regional(book,annual.find(185,'皇甫嵩')),null);
});
