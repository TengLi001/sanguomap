'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {annual,events,library}=require('../scripts/index-original.cjs');
const diagrams=require('../site/geo-sketch'),Address=require('../site/atlas-address');
test('图解的书证、两人视角和年份来自各自的记录。校读段逐字核对',()=>{
  for(const item of diagrams.sketches){
    assert.equal(diagrams.find(item.year,item.id),item);
    assert.equal(events.find(e=>e.id===item.event).locationId,item.id);
    const names=annual.get(item.year).actors.filter(a=>a.id===item.id).map(a=>a.name);
    for(const [n,view] of item.views.entries()){
      const [ch,p]=view.ref.split('.').map(Number);
      assert.equal(ch,item.chapter);
      assert(library.get(ch).paragraphs[p-1].text.includes(view.quote));
      const s=diagrams.at(item.id,n);
      assert.deepEqual(diagrams.get(s.token),s);
      assert.equal(diagrams.citation(s.token,view.ref),view.quote);
      assert.equal(diagrams.citation(s.token,'49.8'),undefined);
      assert(names.includes(item.pair[n]));
      const h='world='+item.year+'&at='+item.id+'&open='+s.token+'.read-'+ch+'-'+p;
      assert.equal(Address.capture(h),h);
    }
  }
});
test('从正文点水名取相应视角。跨年、异地与坏参数不借用本图',()=>{
  const line='曹军引沂、泗水灌城。';
  assert.match(diagrams.phrase(198,null,line),/data-sketch="sketch-xiapi-0"/);
  assert.match(diagrams.phrase(198,'xiapi',line,'曹操'),/data-sketch="sketch-xiapi-1"/);
  assert.equal(diagrams.phrase(199,'xiapi',line,'曹操'),line);
  assert.equal(diagrams.phrase(198,'xuzhou',line,'曹操'),line);
  for(const bad of ['sketch-xiapi--1','sketch-xiapi-2','sketch-xiapi-1-0','sketch-xiapi-0.e01','sketch-foo-1','sketch-__proto__-0',undefined])assert(!diagrams.get(bad));
});
