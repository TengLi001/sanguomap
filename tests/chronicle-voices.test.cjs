const test=require('node:test');
const assert=require('node:assert/strict');
const {byPage,byScene,read,yearly}=require('../site/chronicle-voices');
global.window={};require('../site/data');require('../site/editorial').correct(window.SANGUO_DATA);
const {locations,events}=window.SANGUO_DATA;
const course=require('../site/chronicle').create(locations);
const model=require('../site/stars-model').create(require('../site/stars-data'),events);
test('十二章均可转读两人的原文，每边必须有独立角色依据、逐字引文与页码',()=>{
  assert.equal(new Set([...byPage.keys()].map(k=>course.find(k).number)).size,12);
  for(const [key,pair] of byPage){
    const step=course.find(key);
    assert.equal(pair.sides.length,2);
    assert.notEqual(pair.sides[0][1],pair.sides[1][1]);
    for(const side of [0,1]){
      const value=key+'-'+side,eye=read(value,model);
      assert(eye,value);
      const {scene,id,group:{ref,quote}}=eye;
      assert.equal(scene.roles.get(id).ref,ref);
      assert.equal(read(byScene.get(scene.id),model).scene,scene);
      const [c,n]=ref.split('.');
      const {text}=require('../site/data/reading/'+c.padStart(3,'0')+'.json').paragraphs[n-1];
      assert(text.includes(quote),value+' '+ref+' '+quote);
      assert(quote.length<=34&&eye.note.length<=67,value);
      if(scene.recalled)assert.equal(key,'banks');
      else if(scene.year!==step.year)assert(['crossing','capital','handover'].includes(key),value);
    }
  }
});
test('先读本页人物，再选当年代表段落。异年、异场和非法参数不混入',()=>{
  assert.equal(yearly(course,208).key,'fire');
  assert.equal(yearly(course,208,course.find('allies')).key,'allies');
  assert.equal(yearly(course,219,course.find('allies')).key,'home');
  assert.equal(yearly(course,220),undefined);
  for(const s of ['__proto__-1','a-0','fire','fire--1','fire-3','fire-11',null])assert.equal(read(s,model),null);
  assert.equal(read('home-0',model,model.byId.get('sails')),null);
  assert.equal(read('fire-1',model,model.byId.get('sails')).name,'曹操');
});
