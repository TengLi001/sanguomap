const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../site/games/market/engine');
const G=require('../site/games/market/goods');
test('三条街坊托付，逐条复核收摊叙述、改换后重排与全日存档',t=>{
  const count={days:0,swaps:0,reordered:0};
  const visit=s=>{
    if(!s.ending){
      const choices=E.options(s);
      const id=G.nextSelection(s);
      assert.ok(s.bag[id]>0);
      if(choices.length>1)assert.ok(G.stalls(s,id).length||E.NEEDS.some(n=>n.want===id&&!s.helped.includes(n.id)));
      for(const choice of choices)visit(E.act(s,choice.id));
      return;
    }
    count.days++;
    const epilogue=G.farewell(s);
    assert.equal(epilogue.id,s.ending.id);
    assert.doesNotMatch(epilogue.text,/undefined|还有。/);
    if(s.helped.length)assert.ok(epilogue.text.includes(E.NEEDS.find(n=>n.id===s.helped.at(-1)).after));
    const plan=G.swap(s);
    if(!s.traded.includes('wood')){assert.equal(plan,null);return}
    count.swaps++;
    if(plan.reordered)count.reordered++;
    const changed=plan.state;
    assert.equal(changed.ending,null);
    assert.deepEqual(E.restore(E.save(changed)),changed);
    const once=id=>s.actions.includes(id);
    // The three branches are independent except for the two possible sources
    // of shoes. Count fish made possible by the cobbler even when sewn later.
    const possible=s.actions.filter(id=>{
      if(id==='finish'||id.startsWith('trade:wood:')||id==='give:child')return false;
      if(['trade:fisher:fish','give:elder'].includes(id))return once('trade:cobbler:shoes')||plan.choice==='shoes';
      return true;
    });
    possible.push('trade:wood:'+plan.choice);
    assert.deepEqual([...changed.actions].sort(),possible.sort());
    assert.equal(changed.actions.length+plan.skipped.length,s.log.length);
  };
  visit(E.create());
  assert.deepEqual(count,{days:13797,swaps:13588,reordered:2424});
  t.diagnostic(JSON.stringify(count));
});
test('货品图只配已有物件，不用外部图像',()=>{
  for(const good of Object.keys(E.GOODS)){
    const svg=G.image(good);
    assert.match(svg,/<path/);
    assert.match(svg,/aria-hidden="true"/);
    assert.doesNotMatch(svg,/undefined|NaN|href=/);
  }
});
