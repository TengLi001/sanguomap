'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../site/water-run'),games=require('../site/interludes');
const {events,model,library}=require('../scripts/index-original.cjs');
test('六幅山势从溪边穷举至营门，半途、断路和送达可重开，悔步保留其它水担',t=>{
  const totals={walk:0,full:0,cut:0};
  for(const seed of W.names.keys())for(const low of [true,false]){
    let wins=0,cuts=0;
    function walk(s){
      const {next,loads,depth,phase,trail,sealed}=W.inspect(s);
      assert.equal(new Set(s.path).size,s.path.length);
      assert.deepEqual(W.read(W.code(s)),s);
      assert.equal(sealed.length,loads*depth);
      assert.equal(sealed+trail,s.path);
      totals[phase]++;
      for(const id of next){
        assert.ok(W.gradients[trail.length].includes(id));
        assert(!sealed.includes(id));
        const after=W.move(s,id);
        assert.deepEqual(W.undo(after),s);
        walk(after);
      }
      if(phase==='walk')return;
      assert(!next);
      if(phase==='full'){
        assert.equal(loads,3);
        assert.equal(s.path.length,low?6:12);
        assert.equal(W.hint(s),null);
        wins++;
      }else{
        cuts++;
        const {from}=W.hint(s);
        assert(s.path.startsWith(from.path));
        assert(from.path.length<s.path.length);
        let resume=from;
        for(let i=0;i<12&&W.hint(resume);i++){
          const hint=W.hint(resume);
          assert.equal(hint.from,resume);
          resume=W.move(resume,hint.id);
        }
        assert.equal(W.inspect(resume).phase,'full');
      }
    }
    walk(W.start(seed,low));
    assert.ok(wins>0&&cuts>0);
  }
  t.diagnostic(JSON.stringify(totals));
});
test('途中分享、换营和年图入口，只认由下及上的有效路径',()=>{
  const g=games.get('water');
  assert.equal(games.hash(g,W.start(0)),'world=228&at=jieting&play=water&take=0s');
  assert.equal(games.hash(g,W.start(5,true)),'world=228&at=jieting&play=water&take=5d');
  for(const bad of [null,undefined,3,'6d','0dzz','0sadhladhl','1saa','3sfa','4sq','3dah','0sadhlbeimcfjna','0dadbecfg']){
    assert.equal(W.read(bad),null);
  }
  for(const id of ['','ab',null,undefined,3,'h','-']){
    const fresh=W.start();
    assert.equal(W.move(fresh,id),fresh);
  }
  assert.equal(games.select({year:228,place:'jieting'}),g);
  assert.equal(games.select({year:228,actor:'马谡'}),g);
  assert.equal(games.select({year:228,actor:'诸葛亮'}).id,'qin');
  assert.equal(games.select({year:228,scene:'twoviews'}),g);
  assert.equal(games.select({year:228,place:'xicheng'}).id,'qin');
  assert.equal(games.select({year:228,book:{part:{ch:95},span:{n:10}}}).id,'qin');
  const entry=events.find(e=>e.id===g.event);
  assert(entry.summary.includes('张郃拦住王平'));
  assert(entry.editorialNote.includes('张郃传'));
  assert.match(library.get(95).paragraphs[3].text,/斷我汲水之道/);
  assert.match(library.get(95).paragraphs[5].text,/張郃引一軍，當住王平來路/);
  assert.equal(model.byId.get('twoviews').groups[0].ref,'95.4');
});
