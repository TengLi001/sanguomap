'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {model,events,annual,cn,library,links}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const Stars=require('../site/book-stars'),Address=require('../site/atlas-address');
const book=Stars.create(require('../site/novel-segments'),{events,links,places,references,annual,stars:()=>model,thread:()=>thread});
const editor=require('../site/story-engine').createIndex(require('../site/story-scenes'),locations);
const eligible=require('../scripts/guide-toponyms.cjs').eligible;
test('每一处地名起讫落在同一篇与标点范围内。逐字核对底本，兼顾同名、地理参照、方向和官职',()=>{
  const found=new Map();
  let total=0,units=0;
  for(const [ch,chapter] of library){
    const guide=editor.compile(chapter);
    for(const part of book.byChapter.get(ch)){
      if(part.terms.length)units++;
      for(const term of part.terms){
        const {index:i,length:l,start,end,n,word,ref}=term;
        const p=chapter.paragraphs[n-1];
        assert.equal(cn(p.text.slice(i,i+l)),word,ref);
        assert.equal(guide.locate(p.id,i).id,part.id);
        assert.equal(guide.locate(p.id,i+l-1).id,part.id);
        assert.ok(places[term.id]&&i>=start&&i+l<=end&&end<=p.text.length);
        assert.doesNotMatch(p.text.slice(start,end),/[。！？；]/);
        found.set(ref+word,term);total++;
      }
    }
  }
  assert.ok(units>=1083&&total>=3574);
  for(const [ref,name] of [['108.12新城','合肥新城'],['94.12新城','新城'],['7.21汉江','汉水中游'],['74.16汉水','汉水中游'],['81.17青城','青城山']]){
    assert.equal(found.get(ref).name,name,ref);
  }
  for(const [w,ch,n,s] of [['当阳',10,1,'当阳平关'],['汉中',78,1,'汉中王'],['白马',1,2,'白马'],['土山',25,24,'土山'],['许昌',2,1,'许昌']]){
    assert.equal(eligible(w,ch,n,s,0),false);
  }
});
test('同篇合读与单读的地名均可分页。引文同时保存地名与人名，复读引用互不覆盖',()=>{
  let singles=0,pairs=0;
  for(const part of book.byId.values()){
    for(const [j,name] of part.names.entries()){
      const span=part.spans.get(name);
      const first=Stars.geography({part,span});
      assert.equal(first.page,0);
      if(first.max)singles++;
      for(const partner of part.names.slice(j+1)){
        const spans=[span,part.spans.get(partner)];
        const s={partner,spans,part,land:true},g=Stars.geography(s);
        assert.equal(g.page,g.max?1:0);
        const ids=new Set();
        if(g.max)pairs++;
        for(let n=1;n<=g.max;n++){
          const geo=s.geography=Stars.geography(s,String(n));
          assert.ok(geo.visible.length<=2);
          for(const t of geo.visible){
            assert.ok(spans.some(a=>a.ref===t.ref));
            assert.ok(!ids.has(t.id));
            ids.add(t.id);
            const line=library.get(part.ch).paragraphs[t.n-1];
            const bounds=Stars.bounds(s,t.ref);
            assert.ok(bounds.some(([i,l])=>i<=t.index&&i+l>=t.index+t.length));
            const hit=Address.citeAt(line,bounds).slice(6);
            assert.deepEqual(Address.spans(hit,line),bounds);
          }
        }
        assert.equal(ids.size,g.mentions.length);
      }
    }
  }
  assert.ok(singles>=5672&&pairs>=24302);
});
test('单人与双人的图层默认值、来源和分享链接可还原，越界组号还原默认',()=>{
  const s=book.both('刘备','袁尚','liubiao-welcomes-liubei',201);
  for(const [key,page] of [[null,1],['3',3],['0',0],['-1',1],['9',1],['02',1]]){
    s.geography=Stars.geography(s,key);
    assert.equal(s.geography.page,page);
    const url=book.address(s);
    const p=Address.read(Address.capture(url)).p;
    assert.equal(p.get('marks'),page===1?null:''+page);
  }
  const r=book.both('徐盛','曹丕','reed-men-false-walls-and-storm',224);
  assert.equal(Stars.geography(r).max,0);
  assert.equal(r.part.points[0].id,'jingkou');
});
test('子午谷六处均有原文和导读入口，北口参照不算作本人所在地或纪事',()=>{
  const place=places.ziwu,readings=new Map();
  assert.equal(place.eventCount,0);assert(!events.some(e=>e.locationId===place.id));
  assert(place.lat<places.changan.lat&&place.lat>places.hanzhong.lat&&place.lng>places.xiegu.lng);
  for(const part of book.byId.values()){
    const hit=part.terms.find(r=>r.id==='ziwu');
    if(!hit)continue;
    const line=part.points.find(p=>p.id==='ziwu');
    assert(line&&['history','frame'].includes(line.role));
    assert.equal(hit.word,'子午谷');
    readings.set(hit.ref,place.inGuide[part.id].pin);
  }
  assert.deepEqual([...readings],[['59.26','避乱南下'],['92.1','魏延献计'],['95.1','设想北取'],['100.9','重提旧计'],['114.13','廖化一路'],['116.3','魏军一路']]);
});
