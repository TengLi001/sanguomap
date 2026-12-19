const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../site/journey-choices');
const {stages}=require('../site/journey-data');

test('赤壁九幕 · 试选依据逐字在转折以前，十八个选项各有反馈',()=>{
  assert.equal(C.dilemmas.length,stages.length);
  const feedback=new Set();
  for(const [i,d] of C.dilemmas.entries()){
    const s=stages[i];
    const {paragraphs}=require('../site/data/reading/'+String(s.chapter).padStart(3,'0')+'.json');
    const clue=paragraphs[d.paragraph-1];
    assert.ok(clue.text.includes(d.clue));
    assert.ok(clue.id<s.quote.paragraph||clue.id===s.quote.paragraph&&clue.text.indexOf(d.clue)<clue.text.indexOf(s.quote.text));
    assert.equal(d.options.length,2);
    for(const [label,text] of d.options){assert.ok(label&&text);feedback.add(text)}
  }
  assert.equal(feedback.size,18);
});
test('赤壁九幕 · 全 512 条路线可单独换选，四段隔江对读只随相关选择改变',()=>{
  const readings=Array.from({length:4},()=>new Set());
  for(let n=0;n<512;n++){
    let code=C.blank;
    for(let i=0;i<9;i++)code=C.choose(code,i,1+(n>>i&1));
    const pairs=C.reflections(code);
    assert.equal(pairs.length,4);
    for(const [i,row] of pairs.entries()){
      assert.ok(row.text);
      readings[i].add(row.text);
    }
    for(let i=0;i<9;i++){
      const other=C.choose(code,i,3-Number(code[i]));
      assert.notEqual(other,code);
      const changes=C.reflections(other).filter((e,k)=>pairs[k].text!==e.text);
      assert.equal(changes.length,1);
      const {a,b,third}=changes[0];
      assert.ok([a,b,third].includes(i));
    }
  }
  assert.deepEqual(readings.map(s=>s.size),[4,4,8,4]);
  assert.deepEqual(C.reflections('100000000'),[]);
  assert.equal(C.reflections('100200001').length,0);
  for(const value of ['01000','0100x0000','1000000011','__proto__',null,Infinity,{}])assert.equal(C.clean(value),C.blank);
  assert.equal(C.choose(C.blank,9,1),C.blank);
  assert.equal(C.choose(C.blank,2,-1),C.blank);
});
