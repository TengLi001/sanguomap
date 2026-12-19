'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {compile,library,links,events,model,annual,cn}=require('../scripts/index-original.cjs');
const guides=require('../scripts/index-guides.cjs'),markers=require('../site/novel-segments');
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const source=require('../site/book-stars');
const book=source.create(markers,{events,links,places,references,annual,stars:()=>model,thread:()=>thread});
const address=require('../site/atlas-address');
test('全书导读的起止与人名能从原文重建。引句补证不会把单字和官称变成全文别称',()=>{
  const data=compile(),fresh=guides.build(data,library,locations,model);
  assert.equal(guides.generated(fresh),fs.readFileSync(require.resolve('../site/novel-segments'),'utf8'));
  const proofKeys=new Set(data.occurrences.map(a=>[a.name,a.ref,a.index,a.literal].join('/')));
  const engine=require('../site/story-engine').createIndex(require('../site/story-scenes'),locations);
  const chapters=new Map([...library].map(([n,ch])=>[n,engine.compile(ch)]));
  assert.equal(book.byChapter.size,120);
  assert(book.byId.size>=1529);assert(book.byName.size>=345);
  let mentions=0,supplied=0,matched=0,dialogue=0;
  for(const part of book.byId.values()){
    const {ch,id,names,points,spans}=part;
    assert.equal(names.length,spans.size);
    assert(points.length&&points.every(p=>places[p.id]?.name===p.name&&p.kind));
    for(const name of names){
      const span=spans.get(name);
      const line=library.get(ch).paragraphs[span.n-1],guide=chapters.get(ch);
      assert.equal(guide.locate(line.id,span.index).id,id);
      assert.equal(guide.locate(line.id,span.index+span.length-1).id,id);
      const {word}=source.excerpt(line.text,span);
      if(span.verified){
        const who=model.byName.get(name);
        assert(Object.keys(part.proofs[who]).some(s=>model.byId.get(s).groups.some(g=>g.ids.includes(who)&&g.quote===word&&g.ref===span.ref)));
        supplied++;
      }else if(span.speaker){
        assert.equal(cn(word),name.at(-1)+'曰');
        assert(part.title.includes(name)||part.summary.includes(name));
        dialogue++;
      }else{
        assert(proofKeys.has([name,ch*1000+span.n,span.index,word].join('/')));
        mentions++;
      }
      const slot=book.choose(name,id,198,true);
      assert(slot.items[slot.index]===part);
      assert(slot.context.length&&slot.context.every(e=>links[e.id].chapters.includes(ch)));
      const capture=address.capture(book.address(slot));
      assert(capture&&address.read(capture)?.p.get('part')===id);
      for(const scene of slot.matches){
        matched++;
        assert(!scene.recalled);
        assert(scene.groups.some(g=>['solo','meet','death'].includes(g.kind)&&g.ids.includes(slot.who)&&+g.ref.split('.')[0]===ch));
      }
    }
  }
  assert.deepEqual([mentions,supplied,dialogue],[9367,73,71]);assert(matched>800);
  assert(!references.normalize('操'));assert(!references.normalize('李氏'));
  assert(book.byName.has('李氏'));assert.equal(book.choose('李氏',null,219).count,0);
});
test('逐条还原年图有明确演义在场证据的人物与引句，选择同篇他人时片段不变',()=>{
  let same=0;
  for(let year=184;year<=280;year++)for(const actor of annual.get(year).actors){
    const evidence=thread.fromActor(actor);
    if(!evidence?.scene)continue;
    const h=book.choose(actor.name,null,year);
    assert.equal(h.scene.id,evidence.scene.id);
    assert.equal(h.span.ref,evidence.ref);
    const raw=library.get(h.part.ch).paragraphs[h.span.n-1].text;
    const {word}=source.excerpt(raw,h.span);
    assert(h.scene.groups.some(g=>g.ids.includes(h.who)&&g.quote===word));
    for(const n of h.part.names)assert.equal(book.choose(n,h.part.id,year).part,h.part);
    same++;
  }
  assert(same>=57);
});
test('徐盛在场与同段、王粲的多地背景、末回跨年各自有边界',()=>{
  const xu=book.choose('徐盛',null,224);
  assert.equal(xu.span.ref,'86.23');
  assert.equal(xu.scene,null);
  assert.equal(xu.part.points[0].kind,'叙述背景');
  assert.equal(xu.part.points[0].name,'京口');
  assert.equal(xu.yearActor.where,'建业');
  assert.equal(book.choose('曹丕',xu.part.id,224).part,xu.part);
  assert.equal(book.choose('刘备',xu.part.id,224),null);
  const wang=book.choose('王粲',null,198);
  assert.equal(wang.part.ch,40);assert.deepEqual(wang.dates,[208]);assert.equal(wang.year,198);
  assert.deepEqual(wang.part.points.map(p=>p.name),['襄阳','江夏','新野']);
  assert.deepEqual(book.choose('孙皓',null,280).dates,[279,280]);
  assert.equal(book.choose('吕布',null,198).scene.id,'plead');
  assert.equal(book.choose('假名',null,208),null);
  assert.equal(book.choose('__proto__',null,208),null);
});
test('每条新增姓名都有见证，词中嵌名、误读和共用表字都按原文语境处理',()=>{
  const {witnesses,contexts}=require('../scripts/original-spellings.cjs');
  assert(witnesses.length>=316);
  for(const {name,ref} of witnesses){
    assert(references.lookup([name]).some(r=>r.key===ref),name);
    assert(book.byName.has(name),name);
  }
  assert.equal(references.normalize('奉孝'),undefined);
  assert(!references.lookup(['郭嘉']).some(r=>r.ref==='77.24'));
  assert(references.lookup(['郭嘉']).some(r=>r.ref==='33.23'));
  assert(references.lookup(['刘理']).some(r=>r.ref==='77.24'));
  assert.equal(references.normalize('单福'),'徐庶');
  assert.equal(references.normalize('陈元龙'),'陈登');
  assert.deepEqual(references.lookup(['陈元']).map(r=>r.ref),['120.9']);
  assert.deepEqual(references.lookup(['张先']).map(r=>r.ref),['17.25']);
  assert(!references.lookup(['王威']).some(r=>r.ref==='69.19'));
  assert(!references.lookup(['留平']).some(r=>r.ref==='10.12'));
  assert(!references.lookup(['何曾']).some(r=>r.ref==='29.16'));
  for(const name in contexts){
    const distinct=contexts[name];
    const parts=book.byName.get(name);
    for(const p of parts){
      const h=book.choose(name,p.id,208);
      assert.equal(h.groups.length,distinct.length);
      assert.equal(h.groups.flatMap(g=>g.items).length,parts.length);
      assert.equal(h.items[h.index],p);
      for(const row of h.items)assert.equal(references.context(name,row.ch),h.branch.label);
    }
  }
  const prisoner=book.choose('马忠',null,219);
  assert(prisoner.items.every(p=>p.ch<=83));
  assert.equal(prisoner.groups[1].label,'蜀军将领');
});
