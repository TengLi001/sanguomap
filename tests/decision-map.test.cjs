'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {library,annual}=require('../scripts/index-original.cjs');
const decision=require('../site/decision-map'),address=require('../site/atlas-address');
const cx={cn:s=>s,text:s=>s,row:(key,name,label)=>key+label,origin:'world=208&turn=banks-quan'};
test('九幕、原著、两个推演结果共用证据。公开链接只带地图与选择',()=>{
  for(let i=0;i<9;i++){
    const start=decision.get('choice-'+i);
    assert.equal(decision.match({year:208,hero:{part:{id:start.s.unit}}}).step,i);
    for(const pick of [0,1,2]){
      const token=start.token+(pick?'-'+pick:'');
      const c=decision.get(token),{s,d,quote,ref,n}=c;
      assert.equal(c.step,i);assert.equal(c.pick,pick);
      assert(library.get(s.chapter).paragraphs[n-1].text.includes(quote),token);
      assert.equal(decision.citation(token,ref),quote);
      assert(!decision.citation(token,'1.3'));
      const {body}=decision.draw(c,cx);
      assert(body.includes(quote));
      assert(body.includes(pick?d.options[pick-1][1]:d.prompt));
      assert.equal(body.includes(s.after),!!pick);
      assert(!decision.draw(c,{...cx,off:true}).body.includes('journey.html'));
      const link=decision.launch(cx.origin+'&find=不带查找&fromMap=旧来路',c);
      const q=new URLSearchParams(link.split('#')[1]);
      assert.equal(q.get('step'),String(i));
      assert.equal(q.get('fromMap'),cx.origin);
      assert.equal(address.read(q.get('fromMap')).label,'208 年 · 赤壁战前');
      assert.equal(q.has('picks'),!!pick);
      if(pick)assert.equal(q.get('picks'),'0'.repeat(i)+pick+'0'.repeat(8-i));
      else assert.equal(q.get('phase'),'before');
    }
  }
  for(const bad of ['choice-1-3','choice-2-0','choice-9','0','choice-2-1-x',null])assert.equal(decision.get(bad),null);
});
test('演义抉择从本年、本地、同人或同篇开始，不抢走其他年份的入口',()=>{
  for(const actor of annual.get(208).actors){
    const card=decision.match({year:208,actor});
    assert.equal(card.d.role,actor.name);
    assert(!decision.match({year:209,actor}));
    assert.match(decision.cover(card).action,/^data-choice=/);
  }
  for(const [key,step] of [['banks-cao',5],['banks-bei',1],['banks-quan',2],['banks-yu',6],['fire',7]]){
    const card=decision.match({year:208,turn:{key}});
    assert.equal(card.step,step);assert(decision.link(card).includes(card.token));
  }
  assert.equal(decision.match({year:208,place:'chaisang'}).d.role,'孙权');
  assert.equal(decision.match({year:208,place:'huarong'}).d.role,'关羽');
  assert(!decision.match({year:208,place:'chaisang',pair:{}}));
  assert(!decision.match({year:208,place:'chaisang',hero:{part:{id:'another'}}}));
});
