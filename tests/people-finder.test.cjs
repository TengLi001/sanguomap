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
test('南中军将、女眷与非典型称谓从段落进入导读和地点',()=>{
  const rows=n=>references.lookup([n]).map(r=>r.ref);
  const subjects={关索:6,阿会喃:7,忙牙长:3,金环三结:3,带来洞主:6,杨锋:2,土安:1,奚泥:1,辛宪英:3,严氏:7,徐氏:5};
  for(const [n,count] of Object.entries(subjects)){
    assert.equal(references.count(n),count,n);
    const items=book.byName.get(n);
    assert(items?.length);
    for(const ref of rows(n))assert(items.some(t=>book.atLine(t,n,ref)),n+' '+ref);
  }
  const s=book.choose('带来洞主',null,225);
  assert.equal(s.span.ref,'90.3');
  assert(s.part.points.some(p=>p.name==='银坑洞'));
  assert(book.both('阿会喃','董荼那',null,225));
  assert.deepEqual(rows('张扬'),['11.19','13.33','14.1','14.14','19.30']);
  assert(!rows('严氏').includes('15.36'));
  for(const [word,name] of Object.entries({水镜先生:'司马徽',万安隐者:'孟节',何后:'何太后',郭太后:'郭皇后',伏后:'伏皇后',蔡氏:'蔡夫人'}))
    assert.equal(references.normalize(word),name);
});
test('刘氏按上下文分成三人，排除泛称和宗族',()=>{
  assert.deepEqual(references.lookup(['刘氏']).map(r=>r.ref),['31.6','32.1','32.3','33.1','33.2','33.3','33.4','68.16','78.18','107.2']);
  const {groups}=book.choose('刘氏',null,249);
  assert.deepEqual(groups.map(g=>[g.label,...new Set(g.items.map(p=>p.ch))]),[
    ['袁绍之妻',31,32,33],['曹昂之母',68,78],['曹爽之妻',107]]);
  for(const g of groups)for(const part of g.items){
    const other=book.choose('刘氏',part.id,184);
    assert.equal(other.branch.label,g.label);
    assert.deepEqual(other.items,g.items);
  }
});
test('两端年尺都指向本年才推荐导读。日后读到同一个名字能回到身故原段',t=>{
  const calendar=require('../site/book-calendar').create(model);
  const track=require('../site/person-track').create(annual,model,thread);
  const groups=require('../site/year-group').create(track,()=>true);
  const fallback=new Set(),echoes=new Set();
  let additions=0,count=0;
  for(const name of book.byName.keys()){
    const s=book.choose(name,null,208);
    if(s.groups.length>1){
      for(const branch of s.groups){
        const item=book.choose(name,branch.items[0].id,208);
        assert.equal(calendar.suggestion(book,item,208),null);
        for(const list of calendar.yearsFor(book,item).values())assert(list.every(r=>branch.items.includes(r.part)));
      }
      continue;
    }
    for(const [y,list] of calendar.yearsFor(book,s)){
      for(const {part,basis,span} of list){
        assert(!['prior','later'].includes(basis.kind));
        assert.equal(calendar.resolve(book.choose(name,part.id,184)).year,y);
        assert.equal(calendar.resolve(book.choose(name,part.id,280)).year,y);
        const memory=calendar.afterword({name,span,part},y);
        if(memory){
          echoes.add(name);count++;
          const here=thread.moment(memory.scene.id,memory.who);
          assert(here?.city&&here.year<y);
          assert.equal(here.ref,memory.ref);
          assert.equal(calendar.afterword({name,span,part},here.year),null);
        }
      }
      const best=calendar.suggestion(book,s,y);
      if(!best)continue;
      const actual=book.choose(name,best.part.id,y,true);
      assert.equal(actual.span.ref,best.span.ref);
      assert.equal(calendar.resolve(actual).year,y);
      if(best.basis.kind==='chapter')assert(actual.context.some(e=>e.year===y&&e.figures.includes(name)));
      if(!groups.index(name).has(y)){additions++;fallback.add(name)}
    }
  }
  t.diagnostic(JSON.stringify({additions,names:fallback.size,mentions:count,echoes:echoes.size}));
  assert(additions>=1000&&fallback.size>=450&&count>=170&&echoes.size>=30);
  const at=(name,y)=>calendar.suggestion(book,book.choose(name,null,y),y);
  assert.equal(at('张飞',208).span.ref,'41.27');
  assert.equal(at('诸葛亮',263).echo.scene.id,'wind');
  assert.equal(at('关羽',280),null);
});
