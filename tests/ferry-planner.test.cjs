const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../site/games/ferry/engine');
const P=require('../site/games/ferry/planner');

// Enumerate one representative per set of passengers on each voyage. The order
// of loading people into a boat doesn't affect space, departure or arrival.
const days=[];
function visit(s){
  if(s.ending){days.push(s);return}
  const local=E.JOBS.filter(j=>E.status(s,j)==='候船');
  function board(at,state){
    visit(E.sail(state));
    for(let i=at;i<local.length;i++){
      const next=E.toggle(state,local[i].id);
      if(next!==state)board(i+1,next);
    }
  }
  board(0,s);
}
visit(E.create());
const perfect=days.filter(s=>s.ending.id==='complete');
const same=(a,b)=>a.length===b.length&&a.every(id=>b.includes(id));
test('八件托付可在第二或第四班搬工具，载客顺序不改变可行性',()=>{
  assert.equal(perfect.length,2);
  assert.deepEqual(perfect.map(d=>d.manifest.findIndex(load=>load.includes('tools'))+1).sort(),[2,4]);
  for(const s of perfect){
    const tip=P.review(s);
    assert.equal(tip.turn,2);
    assert.match(tip.text,/修车工具/);
    for(let i=0;i<=6;i++)assert.equal(P.possible(s.manifest.slice(0,i)),true);
  }
});
test('独立穷举验证渡簿中每种排法的最晚重排班次和复原货物',t=>{
  t.diagnostic(days.length+' 种排法');
  assert.equal(P.review(E.create()),null);
  assert.throws(()=>P.rewind(E.create(),1));
  assert.throws(()=>P.rewind(days[0],0));
  for(const s of days){
    for(let i=1;i<=6;i++){
      const a=P.rewind(s,i);
      assert.equal(a.turn,i);
      assert.deepEqual(a.manifest,s.manifest.slice(0,i-1));
      assert.deepEqual(a.load,s.manifest[i-1]);
      assert.deepEqual(E.sail(a).manifest,s.manifest.slice(0,i));
      assert.equal(E.used(a),P.loadSize(a.load));
      for(const j of E.JOBS){
        const available=E.status(a,j)==='候船';
        if(available)assert.ok(P.eligible(j).includes(i));
        assert.equal(P.finalCall(a).includes(j),available&&j.due===i&&!a.load.includes(j.id));
      }
    }
    if(!s.missed.length)continue;
    const n=Math.max(...perfect.map(d=>d.manifest.findIndex((load,i)=>!same(load,s.manifest[i]))));
    assert.equal(P.review(s).turn,n+1);
    assert.equal(P.possible(s.manifest.slice(0,n)),true);
    assert.equal(P.possible(s.manifest.slice(0,n+1)),false);
  }
});
