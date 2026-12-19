'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const {events,annual,model,library,links,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{annual,events,links,references,places,thread:()=>thread,stars:()=>model});
const calendar=require('../site/book-calendar').create(model);
const segments=require('../site/novel-segments');
const index=require('../site/star-readings').create({segments,book:()=>book,calendar:()=>calendar});
test('星图按年找人保留选幕，补入全年导读，只有同回资料的名字须查全书',()=>{
  const totals=[0,0,0];
  for(let year=184;year<=280;year++){
    const scenes=model.years.get(year)||[];
    for(const [name,hint] of index.at(year)){
      const who=model.byName.get(name);
      assert(!who||scenes.every(s=>!s.roles.has(who)));
      const first=index.opening(name,year),s=index.read(name,year);
      assert(s&&s.groups.length<2);
      assert.equal(first.part,s.part);
      assert.equal(first.span.ref,s.span.ref);
      assert.equal(s.part.id,hint.id);
      assert.equal(calendar.resolve(s).year,year);
      const r=calendar.suggestion(book,s,year);
      assert.equal(hint.kind,r?.echo?2:r?1:0);
      const row=index.describe(name,year);
      assert(row.label.includes('第 '+s.part.ch+' 回'));
      const raw=library.get(s.part.ch).paragraphs[s.span.n-1].text;
      const clip=require('../site/book-stars').excerpt(raw,{...s.span,clip:null},16);
      assert(clip&&clip.word.length);
      totals[hint.kind]++;
    }
  }
  assert(totals[0]>700&&totals[1]>900&&totals[2]>40);
  assert.equal(index.at(208).get('王粲').kind,0);
  assert(!index.at(208).has('黄盖'));
  assert.equal(index.at(208).get('凌操').ch,38);
});
test('全书姓名有直接落点，同名先分读，找不到同年时明示要去的年图',()=>{
  for(const name of references.names){
    const entry=index.describe(name,208);
    assert(entry&&index.read(name,208));
    if(references.contexts(name).length>1)assert(entry.split&&!entry.hint);
  }
  assert.match(index.describe('霍峻',224).label,/213 年图/);
  assert.equal(index.read('未录',208),null);
});
