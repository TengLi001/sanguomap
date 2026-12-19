'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Q=require('../site/qin'),Sound=require('../site/qin-sound'),Games=require('../site/interludes');
const {model,events,library}=require('../scripts/index-original.cjs');
test('六曲逐音重开、暂停、错音和分岔。示范不计时，重听只回本句开头',()=>{
  const melodies=new Set();
  for(let seed=0;seed<Q.pieces.length;seed++){
    let state=Q.start(seed);
    const cycle=s=>assert.deepEqual(s,Q.read(Q.code(s)));
    for(let i=0;i<3;i++){
      assert.equal(state.round,i);assert.equal(Q.play(state,1),state);cycle(state);
      const phrase=Q.phrase(state);assert.match(phrase,/^[1-7]+$/);
      assert.equal(phrase.length,3+i);
      const slow=Q.score(state,true),fast=Q.score(state,false);
      assert.ok(slow.at(-1).at>fast.at(-1).at);
      assert.equal(fast.map(v=>v.n).join(''),phrase);
      melodies.add(phrase);
      state=Q.listen(state);
      for(const [i,letter] of [...phrase].entries()){
        assert.equal(state.step,i);
        assert.equal(Q.letter(state),+letter);
        for(let n=1;n<=7;n++){
          if(n===+letter)continue;
          const miss=Q.play(state,n);
          assert.equal(miss.step,state.step);assert.equal(miss.round,state.round);cycle(miss);
          assert.equal(miss.tries,state.tries+1);
        }
        const restart=Q.listen(state);assert.equal(restart.round,state.round);assert.equal(restart.step,0);
        state=Q.play(state,+letter);cycle(state);
      }
    }
    assert.equal(state.round,3);assert.equal(state.heard,false);
    for(const answer of [1,2]){
      const result=Q.decide(state,answer);cycle(result);assert.equal(result.choice,answer);
      assert.equal(Q.play(result,1),result);
    }
  }
  assert.equal(melodies.size,18);
  for(const bad of [null,100000,'999999','022000','000011','030100','040000','12210','abcdef','0441999','0000000','001001','0001099x'])assert.equal(Q.read(bad),null);
});
test('合成音波形受限，无录音和外部素材，七弦独立并自然衰减',()=>{
  const rms=v=>Math.sqrt(v.reduce((s,f)=>s+f*f,0)/v.length);
  for(const hz of [44100,48000])for(let n=1;n<8;n++){
    const wave=Sound.waveform(n,hz);
    assert.ok(wave.every(v=>Math.abs(v)<1));
    assert.ok(rms(wave.slice(0,hz/10))>.04);
    assert.ok(rms(wave.slice(-hz/10))<.003);
    const f=Sound.pitches[n-1],tap=wave.slice(.12*hz,.6*hz);
    const energy=x=>Math.hypot(...[Math.cos,Math.sin].map(trig=>tap.reduce((s,v,i)=>s+v*trig(2*Math.PI*x*i/hz),0)));
    assert.ok(energy(f)>3*energy(f*.93));
    if(n>1)assert.ok(f>Sound.pitches[n-2]);
  }
});
test('由这一年的街亭读到西城须标演义。故事和原文入口只取确有该情节的段落',()=>{
  for(const game of Games.items){
    const event=events.find(e=>e.id===game.event);
    assert.equal(event.year,game.year);
    assert.equal(event.locationId,game.place);
    for(const name of game.scenes){
      const scene=model.scenes.find(s=>s.id===name);
      assert.equal(scene.event,game.event);
      assert.equal(Games.select({scene:name}),game);
    }
    for(const n of game.paragraphs){
      assert.ok(library.get(game.chapter).paragraphs[n-1]);
      assert.equal(Games.select({year:184,book:{part:{ch:game.chapter},span:{n}}}),game);
    }
    assert.equal(Games.select({year:game.year,place:'elsewhere'}),undefined);
  }
  assert.equal(Games.select({year:228,actor:'马谡'}).id,'water');
  assert.equal(Games.select({year:228,actor:'诸葛亮'}).id,'qin');
  assert.equal(Games.select({year:228,place:'xicheng',book:{part:{ch:95},span:{n:5}}}),undefined);
  assert.equal(Games.hash(Games.get('qin'),Q.start()),'world=228&at=xicheng&play=qin&take=000000');
});
