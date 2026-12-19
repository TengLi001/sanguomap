const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../site/games/alleys/engine');
const R=require('../site/games/alleys/replay');

test('洛阳夜路 · 用所有可达局面交叉验证回看所说的最后机会',()=>{
  const key=s=>[s.turn,s.pos,s.box,s.door,s.book,s.rescued].join('/');
  const seen=new Map(),routes=new Map(),queue=[E.create()];
  for(const s of queue){
    if(seen.has(key(s)))continue;
    seen.set(key(s),s);
    if(s.ending){
      assert.deepEqual(R.decode(R.code(s)),s);
      if(s.ending.success)routes.set(s.rescued+' '+s.book,s);
      continue;
    }
    for(const d of Object.keys(E.DIRS))if(!E.option(s,d).disabled)queue.push(E.step(s,d));
  }
  assert.equal(seen.size,561);
  assert.equal(routes.size,7);
  assert.ok(routes.has('3 false')&&routes.has('2 true')&&routes.has('1 true'));
  assert.ok(!routes.has('3 true'));
  const viable=new Set(),cache=new Map();
  for(const s of [...seen.values()].reverse()){
    if(s.ending?s.ending.success:Object.keys(E.DIRS).some(d=>!E.option(s,d).disabled&&viable.has(key(E.step(s,d)))))
      viable.add(key(s));
    assert.equal(R.canFinish(s,cache),viable.has(key(s)),key(s));
  }
  for(const s of seen.values()){
    if(s.ending){
      const frames=R.frames(s);
      assert.deepEqual(frames.at(-1),s);
      const chance=frames.findLastIndex(f=>viable.has(key(f)));
      assert.equal(R.lastChance(frames),chance);
    }
  }
});
test('洛阳夜路 · 抵门前差一步，退回第八步能带小满出城，分享拒绝无效路线',()=>{
  const old=R.decode('rrurluulluurrr');
  assert.equal(old.turn,14);
  assert.equal(old.pos,3);
  const frames=R.frames(old);
  assert.equal(R.turningPoint(frames).chance,8);
  assert.match(R.line(frames[6]).title,/开锁/);
  assert.match(R.line(frames[4]).title,/小满/);
  const again=['right','up','up','right','right'].reduce(E.step,frames[8]);
  assert.equal(again.ending.id,'companion');
  assert.equal(R.turningPoint(R.frames(again)),null);
  for(const p of [null,'','r','r'.repeat(15),'uuuurrrrr','uxr','__proto__',[]])assert.equal(R.decode(p),null);
});
