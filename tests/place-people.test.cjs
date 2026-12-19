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
      const local=index.read(year,place);
      if(local.size)locales++;
      assert.equal(local,index.read(year,place));
      for(const [name,row] of local){
        assert.equal(name,row.name);
        if(row.actor){
          assert.equal(annual.find(year,name)?.id,place);total.actor++;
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
          assert.equal(row.point.span.ref,s.span.ref);
          assert.equal(row.point.part,s.part);
          total.part++;
        }else{
          assert(row.event.figures.includes(name));assert.equal(row.event.year,year);
          assert.equal(row.event.locationId,place);total.event++;
        }
      }
    }
  }
  assert(locales>=488&&total.actor>=193&&total.scene>=300&&total.part>=700&&total.event>=500);
});
test('长坂坡的曹操不会直去赤壁，下邳无本年记录先留在本年再按需回看',()=>{
  const po=index.read(208,'changbanpo');
  assert.equal(po.get('刘备').actor.action,'转向夏口');
  assert(po.get('甘夫人').scene&&po.get('赵云').scene);
  assert.equal(po.get('曹操').part.id,'broken-bridge-reveals-weakness');
  assert(Array.from(po.keys()).slice(0,5).includes('张飞'));
  assert.equal(index.read(253,'xiapi').size,0);
  const prev=index.closest(253,'xiapi');
  assert.equal(prev.year,200);assert.equal(prev.records.get('关羽').part.ch,24);
});
