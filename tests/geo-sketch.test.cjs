'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {annual,events,library}=require('../scripts/index-original.cjs');
const diagrams=require('../site/geo-sketch'),Address=require('../site/atlas-address');
test('图解的书证、两人视角和年份来自各自的记录。校读段逐字核对',()=>{
  for(const item of diagrams.sketches){
    assert.equal(diagrams.find(item.year,item.id),item);
    const event=events.find(e=>e.id===item.event);
    assert.equal(event.locationId,item.views[item.novel]?.site||item.id);
    const names=annual.get(item.year).subjects.filter(a=>a.id===item.id).map(a=>a.name);
    for(const [n,view] of item.views.entries()){
      const [ch,p]=view.ref.split('.').map(Number);
      assert.equal(ch,item.chapter);
      assert(library.get(ch).paragraphs[p-1].text.includes(view.quote));
      const s=diagrams.at(item.id,n);
      assert.deepEqual(diagrams.get(s.token),s);
      assert.equal(diagrams.citation(s.token,view.ref),view.quote);
      assert.equal(diagrams.citation(s.token,'49.8'),undefined);
      if(!view.pins)assert(names.includes(item.pair[n]));
      else for(const [name,x,y] of view.pins){
        assert(x>40&&x<420&&y>=30&&y<270);
        if(view.part)assert(library.get(ch).paragraphs[p-1].text.includes(name==='孙权'?'孫權':'張遼'));
        else assert.equal(annual.find(item.year,name,view.site).id,view.site);
      }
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
test('合肥与逍遥津按各人的处境分图，读小说另辨进退，标签内部不能再嵌按钮',()=>{
  const {find,phrase}=diagrams,site=find(215,'hefei');
  assert.equal(site,find(215,'xiaoyaojin'));
  assert.equal(find(209,'hefei'),undefined);
  const readers=annual.get(215).subjects.filter(a=>site.sites.includes(a.id));
  assert.equal(readers.length,7);
  for(const a of readers){
    const n=a.id==='hefei'?0:1;
    const line=phrase(215,a.id,a.note,a.name);
    assert(line.includes('data-sketch="sketch-hefei-'+n+'"'));
    assert.equal(line.replace(/<[^>]+>/g,''),a.note);
  }
  const e=events.find(e=>e.id==='e229');
  assert.match(phrase(e.year,e.locationId,e.summary,e.id),/sketch-hefei-2/);
  const link='<button data-actor="孙权">进围合肥</button>';
  assert.equal(phrase(215,'hefei',link),link);
  assert(phrase(215,'hefei',link+'合肥').startsWith(link+'<button class="sketchWord"'));
});
