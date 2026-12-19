'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};require('../site/data');require('../site/editorial').correct(window.SANGUO_DATA);
const {locations,events}=window.SANGUO_DATA;
const m=require('../site/stars-model').create(require('../site/stars-data'),events);
const t=require('../site/atlas-thread').create(m,events,locations);
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const map=require('../site/story-map').create(require('../site/atlas-data'),places,m,t,require('../site/voyage').leads);
test('十七站、六泊两种顺序、两篇八幕双视角，使用现成原句与地名',()=>{
  assert.equal(map.pages.size,45);
  assert.equal(map.at('__proto__'),null);
  for(const [key,p] of map.pages){
    const page=map.at(key);
    assert.equal(map.route(key),'world='+page.year+'&episode='+key);
    const [c,n]=page.ref.split('.');
    const line=require('../site/data/reading/'+c.padStart(3,'0')+'.json').paragraphs[n-1];
    assert.ok(line.text.includes(page.g.quote),key);
    assert.equal(page.city.id,p.id);
    assert.equal(page.sites[0].id,p.id);
    assert.equal(new Set(page.sites.map(p=>p.id)).size,page.sites.length);
    for(const group of page.sites){
      assert.ok(places[group.id]);
      for(const person of group.actors){
        if(person.episode)assert.equal(map.at(person.episode).year,p.year);
        if(person.story)assert.ok(page.physical);
      }
    }
    if(page.scene){
      assert.equal(page.scene.year,page.year);
      assert.equal(page.scene.roles.get(page.who).ref,page.ref);
    }
    if(page.other)assert.equal(map.at(page.other).other,key);
  }
});
test('宛城收书、江岸问话、新野闻讯各自落图，不把后来的地点当成相遇地',()=>{
  const delivery=map.at('letter-0-0');
  assert.equal(delivery.scene.id,'receipt');
  assert.deepEqual(delivery.sites.map(p=>p.where+':'+p.actors[0].name),['宛城:曹操','襄阳:刘琮','新野:刘备']);
  assert.equal(map.at('letter-0-1').physical,false);
  const ferry=map.at('letter-1-1');
  assert.equal(ferry.scene.id,'catch');assert.equal(ferry.physical,false);
  assert.equal(ferry.sites[0].actors[0].name,'下一站');
  assert.equal(map.at('letter-2-1').scene.id,'news');
  assert.equal(map.at('life-6').scene.id,'news');
  assert.equal(map.at('letter-3-1').scene,null);
  assert.equal(map.at('oldfriend-3-0').year,200);
  assert.equal(map.at('oldfriend-3-1').sites[0].actors[0].name,'去向');
  assert.equal(map.at('oldfriend-2-1').scene.id,'lastreins');
  assert.equal(map.at('oldfriend-0-0').scene,null);
});
test('同件演义的其他地点逐项要求同年、在场及地名证据，目录也按此人此地选读',()=>{
  let n=0;
  for(const s of m.scenes)for(const role of s.roles.keys()){
    const at=t.moment(s.id,role);
    if(!at)continue;
    for(const side of at.sites.slice(1)){
      const [a]=side.actors,other=t.moment(a.related,a.role);
      assert.equal(other.certainty,'scene');assert.equal(other.city.id,side.id);
      assert.equal(other.year,at.year);assert.equal(other.scene.event,s.event);
      assert.notEqual(other.city.id,at.city.id);
      n++;
    }
  }
  assert.ok(n>15);
  assert.equal(map.suggest({year:208,id:'chibi',name:'曹操'}).key,'river-3');
  assert.equal(map.suggest({year:208,id:'xinye',name:'关羽',ref:'40.19'}).key,'letter-2-1');
  assert.equal(map.suggest({year:208,id:'xinye',name:'曹操'}),undefined);
  assert.equal(map.suggest({year:223,id:'baidicheng',name:'刘备'}).key,'life-16');
});
