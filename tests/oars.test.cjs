'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const M=require('../site/oars'),sound=require('../site/oars-sound'),G=require('../site/interludes');
const score=(s,n)=>M.drum(M.move(s,n));
test('北岸在上，船头向西时右舷受箭。转船时束草次序反转，原有箭留在原舷',()=>{
  const first=M.start();
  assert.equal(M.gain(first),1);
  assert.equal(M.aim(first,1),2);
  assert.equal(M.aim(first,2),2);
  assert.equal(M.aim(first,5),first.x);
  const a=score(first,2);
  assert.deepEqual(M.preview(a),[{x:5,slot:4,hit:'water'}]);
  assert.equal(M.aim(a,5),4);
  assert.equal(M.count(first),0);
  assert.deepEqual(a.straw,[[true,true,false],[false,false,false]]);
  const b=score(a,M.aim(a,5)),turn=M.turn(b);
  assert.equal(M.count(b,0),3);
  assert.equal(M.gain(b),0);
  assert.equal(M.lane(b,0),3);
  assert.equal(M.lane(turn,0),5);
  assert.equal(M.gain(turn),2);
  assert.equal(M.count(turn,1),0);
  assert.equal(M.count(turn,0),3);
  assert.deepEqual(M.turn(turn),b);
  const c=M.drum(turn);
  assert.equal(M.aim(c,2),2);
  const d=score(c,2);
  assert(M.won(d)&&M.done(d));
  assert.equal(M.left(d),1);
  assert.equal(M.code(d),'013866');
  assert.deepEqual(M.read('013866'),d);
  assert.equal(M.turn(d),d);
  assert.equal(M.drum(d),d);
  assert.equal(M.move(d,5),d);
});
test('六阵都能先西后东只掉一次头。逐通验证链接、落空、换阵和撤回',()=>{
  const wins=['1386','3159','2096','00269','1195','02066'];
  for(const i of M.trips.keys()){
    let s=M.start(i);
    for(const n of wins[i]){
      if(+n>=5&&s.side===0){
        assert.equal(M.count(s),3);
        s=M.turn(s);
      }
      s=M.move(s,1+(+n%5));
      const next=M.drum(s);
      assert.deepEqual(M.read(M.code(s)),s);
      assert.deepEqual(M.read(M.code(next)),next);
      assert.deepEqual(M.undo(next),s);
      assert.equal(M.count(next),M.count(s)+M.gain(s));
      s=next;
    }
    assert(M.won(s),M.course(s));
    assert.equal(s.side,1);
    const loss=Array.from({length:5}).reduce(s=>M.drum(s),M.start(i));
    assert(M.done(loss)&&!M.won(loss));
    assert.deepEqual(M.read(M.code(loss)),loss);
    assert.equal(M.left(M.undo(loss)),1);
    assert.equal(M.read(M.code(loss)+'0'),null);
  }
  for(const bad of [null,'','9','600','TO','00000000','013860','0138661','2.5','-15','61012','00#'])assert.equal(M.read(bad),null);
});
test('每一种船位的落点合乎船宽。点金光只能帮忙挪船，绝不改变朝向、鼓数或进度',()=>{
  const seen=new Set();
  for(const seed of M.trips.keys()){
    let todo=[M.start(seed)];
    while(todo.length){
      const s=todo.pop(),id=[seed,M.left(s),...s.straw.flat()].join('/');
      if(seen.has(id)||M.done(s))continue;
      seen.add(id);
      for(const v of [s,M.turn(s)])for(let x=1;x<=5;x++){
        const p=M.move(v,x);
        const arrows=M.preview(p);
        assert.equal(new Set(arrows.map(a=>a.x)).size,arrows.length);
        for(const a of arrows){
          assert(a.x>=0&&a.x<=6);
          assert.equal(M.lane(p,a.slot),a.x);
          const target=M.aim(p,a.x);
          const clear=u=>M.preview(u).some(h=>h.x===a.x&&h.hit==='new');
          const can=[1,2,3,4,5].map(offset=>M.move(p,offset)).filter(clear);
          assert(target>=1&&target<=5);
          if(can.length){
            assert(clear(M.move(p,target)));
            assert.equal(M.gain(M.move(p,target)),Math.max(...can.map(M.gain)));
          }else assert.equal(target,p.x);
        }
        const next=M.drum(p);
        assert.equal(next.side,p.side);
        assert.equal(M.count(next)-M.count(p),M.gain(p));
        assert.equal(M.left(next),M.left(p)-1);
        todo.push(next);
      }
    }
  }
  assert(seen.size>300);
});
test('鼓点、落水、掉头和划桨声音由本地合成，有限幅和渐隐',()=>{
  for(const cue of ['drum','drumMiss','turn','move']){
    const w=sound.waveform(cue,22050);
    assert(w.every(x=>Math.abs(x)<1));assert(w.some(x=>Math.abs(x)>.025));
    assert.equal(Math.abs(w[0]),0);
    assert(Math.abs(w.at(-1))<.01);
  }
});
test('草船只取演义段落，濡须口与赤壁的其他人另有自己的入口',()=>{
  const g=G.get('oars');
  assert.equal(G.select({year:208,actor:'周瑜'}),undefined);
  assert.equal(G.select({year:208,actor:'曹操'}),g);
  assert.equal(G.select({year:208,place:'chibi'}),undefined);
  assert.equal(G.select({year:213,actor:'孙权',place:'ruxukou'}),undefined);
  assert.equal(G.select({book:{part:{ch:46},span:{n:11}}}),undefined);
  assert.equal(G.hash(g,M.start(1)),'world=208&at=sanjiangkou&play=oars&take=12');
});
