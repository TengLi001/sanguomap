const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../site/games/cart/engine');
const R=require('../site/games/cart/road');
const cart=R.unpack('rain','000010202200622033207030');
const play=(s,choices)=>choices.reduce(E.choose,E.depart(s));

test('同一车到断沟边换一次走法，旧木牌和老妇各有后文',()=>{
  const a=play(cart,['detour','help','family']);
  const b=E.choose(E.choose(R.rewind(a,1),'share'),'family');
  assert.equal(a.ending.id,'company');
  assert.equal(b.ending.id,'home');
  assert.equal(R.compare(a,b).name,'断沟边');
  assert.equal(a.energy,5);assert.equal(b.energy,8);
  assert.match(R.words(a).text,/姨母.+老妇/);
  assert.match(R.words(b).text,/姨母.+老妇/);
  assert.deepEqual(R.rewind(a,1),E.choose(E.depart(cart),'detour'));
  assert.throws(()=>R.rewind(cart,0));
  assert.throws(()=>R.rewind(a,3));
  assert.equal(R.compare(a,a),null);
  assert.equal(R.compare(E.restore({...E.save(a),weather:'clear'}),a),null);
});
test('分享只含天候与装车图样，所有家当可旋转复原，损坏、越界、重物重叠均不接受',()=>{
  const result=play(cart,['detour','help','family']);
  assert.equal(R.pack(result),R.pack(cart));
  for(const weather of Object.keys(E.WEATHER)){
    assert.deepEqual(R.unpack(weather,'empty'),E.create(weather));
    for(const id of Object.keys(E.ITEMS))for(let rotation=0;rotation<4;rotation++){
      const loaded=E.place(E.create(weather),id,0,0,rotation);
      assert.deepEqual(R.unpack(weather,R.pack(loaded)),loaded);
    }
  }
  for(const code of [null,'','0x10','0001help','0330','00001000','00000220','00005','7000'.repeat(15)])
    assert.equal(R.unpack('rain',code),null);
  assert.equal(R.unpack('__proto__',R.pack(cart)),null);
});
test('两种天气、空车、工具、旧物、缺粮等走法可逐程回退，五个结局都有可读后文',()=>{
  const endings=new Set();
  function walk(s){
    if(!s.ending){
      for(const c of E.view(s).choices)if(!c.disabled)walk(E.choose(s,c.id));
      return;
    }
    endings.add(s.ending.id);
    const w=R.words(s);
    assert.ok(w.text&&w.tip);
    assert.doesNotMatch(w.text,/undefined|null/);
    for(let i=0;i<s.choices.length;i++)
      assert.deepEqual(s.choices.slice(i).reduce(E.choose,R.rewind(s,i)),s);
  }
  for(const weather of Object.keys(E.WEATHER)){
    for(const code of ['empty',R.pack(cart),'00001020520070308220','000010204201','000010208220','3000']){
      const c=R.unpack(weather,code);
      assert.ok(c,code);
      walk(E.depart(c));
    }
    for(const id of Object.keys(E.ITEMS))walk(E.depart(E.place(E.create(weather),id,0,0)));
  }
  assert.equal(endings.size,5);
});
