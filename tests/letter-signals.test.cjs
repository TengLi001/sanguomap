const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../site/games/letter/engine');
const S=require('../site/games/letter/signals');
const book=require('../site/data/reading/049.json');
test('第四十九回周瑜三道军令的信号和引文都可回到第十九段',()=>{
  const p=book.paragraphs.find(x=>x.id==='c049-p019');
  assert.deepEqual(S.orders.map(q=>[q.who,q.answer]),[['凌统','乌林火起'],['太史慈','红旗'],['董袭','白旗']]);
  for(const q of S.orders)assert.ok(p.text.includes(q.quote));
});
test('走完三种夜况全部路径，用已见线索辨灯，回到江心水路与原来一致',t=>{
  const endings=new Set(),questions=new Set();
  let complete=0;
  function walk(s){
    if(s.node==='river'){
      const before=E.save(s);
      const clues=S.evidence(s);
      const log=clues.map(pair=>pair.join('')).join('');
      assert.equal(log.includes('军士作证'),s.path[2]==='ask');
      assert.equal(log.includes('换防簿早一天'),s.path[2]==='ledger');
      assert.equal(log.includes('老妇'),s.route==='town'&&s.path[2]==='rest');
      assert.equal(log.includes('值哨小吏'),s.path[3]==='question');
      assert.equal(log.includes('伤兵'),s.route==='reed');
      assert.ok(!log.includes('空哨，旗'));
      assert.match(S.observe(s,'low'),/低灯/);
      assert.ok(S.observe(s,'high').includes(clues[1][1]));
      assert.deepEqual(E.save(s),before);
    }
    if(s.ending){
      complete++;
      const previous=S.beforeRiver(s);
      assert.equal(previous.node,'river');
      assert.deepEqual(previous.log,s.log.slice(0,5));
      const replay=s.path.slice(5).reduce(E.choose,previous);
      assert.deepEqual(E.save(s),E.save(replay));
      assert.deepEqual(replay.ending,s.ending);
      endings.add(s.night+'/'+s.ending.id);
      questions.add(S.order(s));
      return;
    }
    for(const c of E.view(s).choices)if(!c.disabled)walk(E.choose(s,c.id));
  }
  for(const night of Object.keys(E.NIGHTS))walk(E.create(night));
  assert.equal(endings.size,21);
  assert.equal(questions.size,3);
  assert.equal(S.beforeRiver(E.create()),null);
  t.diagnostic(complete+' 条路径');
});
