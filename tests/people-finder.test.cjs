'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const {start,excerpt}=require('../site/people-finder');
const {events,annual,model,library,links,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{annual,events,links,references,places,thread:()=>thread,stars:()=>model});
test('查人只在相同年份优先读原来那座城，缺年找最近，等距取早',()=>{
  const records=new Map([[223,[{id:'a'}]],[219,[{id:'b'},{id:'c'}]]]);
  assert.equal(start(records,221,'a').id,'b');
  assert.equal(start(records,219,'c').id,'c');
  assert.equal(start(records,222,'b').id,'a');
  assert.equal(start(new Map(),203),null);
});
test('姓名预览沿原句截取并保留命中的确切位置，传记分支不能串读',()=>{
  let total=0;
  for(const [name,parts] of book.byName){
    for(const a of parts){
      const span=a.spans.get(name),line=library.get(a.ch).paragraphs[span.n-1].text;
      const [before,word,after]=excerpt(line,span);
      assert(word&&word===line.slice(span.index,span.index+span.length));
      assert(line.includes(before.replace(/^…/,'')+word+after.replace(/…$/,'')));
      total++;
    }
    const sub=book.choose(name,null,198);
    for(const g of sub.groups){
      const pick=book.choose(name,g.items[0].id,198);
      assert.equal(pick.branch.label,g.label);
      assert(pick.items.every(part=>references.context(name,part.ch)===g.label));
    }
  }
  assert(total>=9440);
});
