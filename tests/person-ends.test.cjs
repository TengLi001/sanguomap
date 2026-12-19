'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {events,annual,model,library,links,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{annual,events,links,references,places,thread:()=>thread,stars:()=>model});
const Ends=require('../site/person-ends'),end=Ends.create({model,thread,references,book});
test('首尾对读 · 只回答能识别的单人问题，保留最早与最后',()=>{
  const known=n=>['关羽','王粲'].includes(n)?n:null;
  for(const q of ['关羽最后一次出现在哪里？','关羽在书中最后一次被提及','原著中关羽最后登场在哪一回','关羽 末次 出场'])
    assert.deepEqual(Ends.query(q,known),{name:'关羽',side:'last'});
  assert.deepEqual(Ends.query('王粲第一次出场',known),{name:'王粲',side:'first'});
  for(const q of ['关羽','刘备和关羽最后一次相见','第一次','关羽最后打赢了吗','&open=last-1'])assert.equal(Ends.query(q,known),undefined);
});
test('所有人名与同名身份的首尾都能回读原句，追述和提名不会记入在场',()=>{
  let total=0,scenes=0,exact=0,mentions=0;
  const raw=a=>library.get(a.ch).paragraphs[a.n-1].text;
  for(const n of book.byName.keys()){
    const base=end.entry(n);
    assert.equal(!!base.context,base.contexts.length===1);
    for(const g of base.contexts){
      const first=end.entry(n,'first',g.id),last=end.entry(n,'last',g.id);
      assert.notEqual(first.token,last.token);
      total++;scenes+=!!last.scene;exact+=!!(last.scene&&!last.scene.approx);mentions+=!!last.mention;
      if(last.scene)assert.ok(first.scene.key<=last.scene.key);
      for(const s of [first,last]){
        assert.equal(end.decode(s.token).context,g);
        const {scene:a,mention:b}=s;
        assert.ok(a||b);
        if(a){
          assert.ok(a.physical&&a.city&&!a.scene.recalled);
          assert.ok(raw(a).includes(a.g.quote),a.ref);
          assert.ok([end.quote(s,a.ref)].flat().includes(a.g.quote));
        }
        if(b){
          assert.ok(raw(b).includes(b.words[0]),b.ref);
          assert.ok([end.quote(s,b.ref)].flat().some(w=>w.includes(b.words[0])));
        }
        assert.equal(end.quote(s,'0.0'),undefined);
      }
    }
  }
  assert.deepEqual([total,scenes,exact,mentions],[724,179,115,720]);
});
test('末次在场与追忆分开，同名不混读，无法确认的称谓不跨段',()=>{
  const s=end.entry('关羽'),t=end.entry('周瑜'),u=end.entry('马忠');
  assert.deepEqual([s.scene.ref,s.scene.city.name,s.scene.approx,s.mention.ref],['77.8','临沮',true,'110.3']);
  assert.deepEqual([t.scene.city.name,t.mention.ref,t.scene.approx],['巴丘','83.28',false]);
  assert.equal(end.entry('牧童').mention,undefined);
  assert.equal(end.entry('王粲').scene,undefined);
  for(const [name,here,report] of [['陆逊','96.24','108.3'],['郭嘉','33.24','33.28'],['李氏','117.14','117.15']]){
    const a=end.entry(name);
    assert.deepEqual([a.scene.ref,a.report.ref,a.report.physical],[here,report,false]);
    assert.equal(end.quote(a,report),a.report.g.quote);
    assert.equal(end.entry(name,'first').report,null);
  }
  assert.deepEqual([0,1].map(id=>end.entry(u.name,'last',id).mention.ref),['83.17','102.44']);
  assert.equal(u.context,undefined);
  for(const bad of [u.token+'-2',u.token+'-00',s.token+'-0',u.token+'.read-1-1','last-bad','',undefined])assert.equal(end.decode(bad),null);
});
