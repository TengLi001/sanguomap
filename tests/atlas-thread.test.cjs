const test=require('node:test'),assert=require('node:assert/strict');
global.window={};require('../site/data');require('../site/editorial').correct(window.SANGUO_DATA);
const {events,locations}=window.SANGUO_DATA;
const m=require('../site/stars-model').create(require('../site/stars-data'),events);
const {create,pick,paragraphs}=require('../site/atlas-thread');
const voices=require('../site/chronicle-voices');
const actions=require('../site/year-people').create(require('../site/data/annual.json'),locations);
const t=create(m,events,locations);
const get=(year,name)=>t.fromActor(actions.find(year,name));
test('年图只跳到当事人的段落或有据的相关纪事，不能借用同年其他星',()=>{
  let n=0;
  for(const [year,{actors}] of actions.years)for(const actor of actors){
    const entry=t.fromActor(actor),key=year+actor.name;
    if(pick[key])assert.equal(entry?.scene?.id,pick[key],key);
    if(!entry)continue;
    if(entry.kind==='event'){
      assert.equal(entry.event.year,year);assert(entry.event.figures.includes(actor.name));
    }else if(entry.kind==='scene'){
      n++;
      const {scene,who,g}=entry,route=t.route(entry);
      assert(!scene.recalled&&scene.year===year);assert.equal(m.people.get(who).name,actor.name);
      assert.equal(scene.roles.get(who),g);assert(entry.physical);
      assert.equal(route.get('stars'),scene.id);
      if(route.has('voices'))assert.equal(voices.read(route.get('voices'),m,scene).id,who);
      else assert.equal(route.get('follow'),who);
      if(!pick[key]&&!entry.voice)assert(!entry.approx&&entry.city.id===actor.id);
    }
  }
  assert(n>=50);
  assert.equal(t.route(get(208,'曹操')).get('voices'),'fire-1');
  assert.equal(t.route(get(208,'周瑜')).get('stars'),'wake');
  assert.equal(get(219,'吕蒙').scene.id,'homemail');
  assert.equal(get(263,'姜维').scene.id,'dustgate');
  assert.equal(get(263,'钟会').event.id,'e404');
  assert.equal(get(209,'周瑜').event.id,'e167');
  assert.equal(get(216,'曹操'),null);
  assert.equal(get(275,'洛阳人'),null);
});
test('224 年同一段里分读两个人，核对篇段与繁体字',()=>{
  for(const [code,[ref,quote]] of Object.entries(paragraphs)){
    const [chapter,n]=ref.split('.');
    const source=require('../site/data/reading/'+chapter.padStart(3,'0')+'.json').paragraphs[n-1];
    assert(source.text.includes(quote),code);
    assert.equal(get(+code.slice(0,3),code.slice(3)).ref,ref);
  }
  assert.notEqual(get(224,'徐盛').quote,get(224,'曹丕').quote);
});
test('逐角色还原星图场景，有原段者保留原段，旧事不系年，提名与书信不标人所在',()=>{
  let count=0,exact=0,recalled=0;
  for(const s of m.scenes)for(const [id,role] of s.roles){
    const point=t.moment(s.id,id);
    count++;
    if(s.recalled){assert.equal(point,null);recalled++;continue}
    assert.equal(point.who,id);assert.equal(point.g,role);assert.equal(point.year,s.year);
    assert.equal(point.ref,role.ref);assert.equal(point.sites[0].id,point.city.id);
    const label=point.sites[0].actors[0];
    if(point.certainty==='scene'){
      exact++;
      assert(['solo','meet','death'].includes(role.kind));
      assert.equal(label.name,m.people.get(id).name);
      assert.equal(label.story,id);
    }else{
      assert.equal(point.context.locationId,point.city.id);
      assert.equal(label.event,s.event);
      assert.equal(label.name,'纪事');
    }
  }
  assert(count>=900&&exact>450&&recalled>0);
  assert.equal(t.moment('uncle','qi').city.name,'荆州');
  assert.equal(t.moment('sails','cao').ref,'49.33');
  assert.equal(t.moment('sails','gai').ref,'49.32');
  assert.equal(t.moment('distrust','zhao').physical,false);
  assert.equal(t.moment('potion','kang'),null);
  assert.equal(t.moment('toString','liu'),null);
});
