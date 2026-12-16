const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../site/homes'),M=require('../site/games/market/engine'),R=require('../site/games/register/engine');
const play=(...actions)=>actions.reduce(H.next,H.create());
const bird=['trade:wood:toy','give:child'],shoes=['trade:wood:shoes','trade:fisher:fish','give:elder'];
test('四处引文逐字核对两回原文',()=>{
  assert.equal(H.clues.length,4);
  for(const [ref,q] of H.clues){
    const [chapter,line]=ref.split('.');
    assert(require('../site/data/reading/'+chapter.padStart(3,'0')+'.json').paragraphs[line-1].text.includes(q),ref);
  }
});
test('逐一遍历可达的肩担和托付组合，每次都能收摊，回应与原局一致',()=>{
  const seen=new Set(),fates=new Set(),gifts=new Set();
  function visit(m){
    const key=[...m.traded,...m.helped].sort().join()+JSON.stringify(Object.entries(m.bag).sort());
    if(seen.has(key))return;
    seen.add(key);
    const raw={m:m.actions,r:null},end=m.ending?raw:H.next(raw,'finish');
    assert.equal(H.read(end).phase,'bridge');
    fates.add(H.artifact(m)[0]);gifts.add(m.helped.slice().sort().join());
    assert.deepEqual(H.responses(m).map(x=>x[1]),M.NEEDS.map(n=>m.helped.includes(n.id)));
    for(const {id} of M.options(m)){
      const n=M.act(m,id);
      assert.deepEqual(H.read(H.next(raw,id)).m,n);
      if(id!=='finish')visit(n);
    }
  }
  visit(M.create());assert.equal(gifts.size,8);assert.equal(fates.size,4);
});
test('四种木鸟去处及单开名簿，各配十六种归家结果，未核实的人名不写进信里',()=>{
  const pages=[bird,shoes,bird.slice(0,1),[]].map(a=>play(...a,'finish','cross')).concat(H.create(true));
  assert.equal(new Set(pages.map(x=>H.artifact(H.read(x).m)[2])).size,5);
  for(const page of pages)for(let mask=0;mask<16;mask++){
    let x=page;
    R.SOLUTION.forEach((pair,i)=>{if(mask&(1<<i))for(const card of pair)x=H.next(x,'assign:'+card+':'+i)});
    const end=H.next(x,mask===15?'check':'finish'),s=H.read(end);
    const {doors,first,close}=H.ending(s);
    assert.equal(s.phase,'end');assert.equal(close.includes('陶伯'),!!(mask&1));
    if(!page.m)assert.doesNotMatch(first+close,/木鸟|白帝/);
    doors.forEach(([,who],i)=>assert.equal(who!=='待核',!!(mask&(1<<i))));
    assert.deepEqual(H.next(end,'undo'),x);
    for(const [i,[,label,before]] of H.log(end).entries()){
      assert(label);assert.equal(H.log(before).length,i);
    }
  }
});
test('旧事簿保留同结局的不同路径，允许跨章回撤，重复不占位，只留十二页',()=>{
  let list=[];
  for(let i=0;i<14;i++)list=H.remember(list,play(...bird,'finish','cross',...Array(i).fill('check'),'finish'));
  assert.equal(list.length,12);
  const a=play(...bird,'finish'),b=play(...shoes,'finish');
  assert.equal(H.read(a).m.ending.id,H.read(b).m.ending.id);
  assert.deepEqual([a,b,a].reduce(H.remember,[]),[a,b]);
  assert.deepEqual(H.next(H.next(a,'cross'),'undo'),a);
});
test('只读接入原版当前局与旧结局，拒绝伪造、越界和跨章记录，长局可从任一步重走',()=>{
  const one={version:1,actions:[...bird,'finish']},two={version:1,actions:[...shoes,'finish']};
  const storage={getItem:()=>JSON.stringify({version:1,current:two,trophies:[one,two,{version:1,actions:['X']}]})};
  assert.deepEqual(H.legacy('market',storage),[two,one].map(x=>({m:x.actions,r:null})));
  for(const x of [null,{},[],{m:[],r:[]},{m:null,r:['assign:x:4']},{m:null,r:['finish','check']},{m:null,r:Array(10001).fill('check')},{m:['give:child'],r:null}])assert.equal(H.safe(x),null);
  const actions=Array(600).fill('assign:tao:0').concat('check','finish');
  const [imported]=H.legacy('register',{getItem:()=>JSON.stringify({version:1,current:{version:1,actions},trophies:[]})});
  const log=H.log(imported);assert.equal(log.length,actions.length);
  assert.match(log[555][1],/取回/);assert.deepEqual(log[555][2].r,actions.slice(0,555));
  assert.deepEqual(H.read(imported).r,R.restore({version:1,actions}));
});
