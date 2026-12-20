'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {library,events,annual,model,sources}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const thread=require('../site/atlas-thread').create(model,events,locations);
const tracks=require('../site/person-track').create(annual,model,thread);
const group=require('../site/year-group'),address=require('../site/atlas-address');
const index=group.create(tracks,n=>sources.includes(n));
const three=['刘备','曹操','孙权'];
const positions=s=>s.rows.map(r=>r.point?.where);
test('同图分读先取有共段的在场证据，异地不画成相遇，无同段的第三人保留自己的回次',()=>{
  const s=index.choose(three,208);
  assert.deepEqual(positions(s),['新野','宛城','柴桑']);
  assert.deepEqual(s.rows.map(r=>r.point.ref),['40.19','40.19','43.4']);
  assert.deepEqual(s.shared.map(p=>p.name),['刘备','曹操']);
  assert.equal(group.quotes(s,'40.19').length,2);
  assert.equal(group.quotes(s,'40.20'),undefined);
  const four=index.choose(['关羽','刘琮','曹操','刘备'],208);
  assert.equal(four.count,4);assert.equal(four.sites.length,3);
  assert.deepEqual(four.sites[0].actors.map(a=>a.name),['关羽','刘备']);
  assert.equal(group.quotes(four,'40.19').length,3);
  const mixed=index.choose(['徐盛','曹丕'],224);
  assert.deepEqual(positions(mixed),['建业','寿春']);
  assert(mixed.rows.every(r=>r.point.actor));
  assert(!mixed.shared);
  const empty=index.choose(three,280);
  assert(!empty.count&&!empty.after&&empty.before);
  assert.equal(index.choose(['陶璜','孙皓'],271).rows[0].point.id,null);
});
test('个人可独立换段，异年、不同人、非法链接不借用手头地点',()=>{
  const base=index.choose(three,208);
  const alt=index.choose(three,208,'crowd._._');
  assert.deepEqual(positions(alt),['樊城','宛城','柴桑']);
  assert.equal(alt.rows[0].point.ref,'41.5');
  const hash=group.address(base,'relief',base.rows[0],alt.rows[0].point);
  assert.equal(hash,group.address(alt));
  assert.equal(address.capture(hash),hash);
  assert.equal(address.read(hash).label,'208 年 · 刘备、曹操、孙权');
  for(const bad of ['crowd.plead._','crowd._','crowd._._._','<a>','plead._._','crowd.sleeve._','crowd.__._'])
    assert.equal(group.address(index.choose(three,208,bad)),group.address(base));
  for(const names of [[],three.slice(0,1),['假人','刘备'],[...three,'刘备'],[...three,'关羽','张飞'],['刘备','<script>']])
    assert(!index.choose(names,208));
  assert(!index.choose(three,183));assert(!index.choose(three,281));
  assert(!address.capture(hash+'&co=刘备.曹操'));
  assert.equal(address.capture('world=208&co=甲.<乙>&pick=1'),'world=208');
});
test('全量年表派生可选记录保留在场角色、回段、精确锚点，无依据的交趾不借坐标',()=>{
  let records=0;
  for(const name of new Set([...annual.people.keys(),...model.byName.keys()])){
    for(const [year,items] of index.index(name)){
      assert.equal(new Set(items.map(a=>a.key)).size,items.length);
      for(const a of items){
        records++;
        const caller=new URLSearchParams(a.hash);
        assert.equal(+caller.get('world'),year);
        if(a.actor){assert.equal(caller.get('actor'),name);continue}
        const [ch,n]=a.ref.split('.').map(Number);
        const actual=thread.moment(a.scene.id,a.who);
        assert.equal(actual.city.id,a.id);
        assert.equal(actual.certainty,'scene');
        assert.equal(actual.name,name);
        assert.equal(caller.get('scene'),a.scene.id);
        assert(library.get(ch).paragraphs[n-1].text.includes(a.quote),a.key);
      }
    }
  }
  // 117.15 reports the death after the fact. Only the conversation in
  // 117.14 puts Lady Li on the map, even though both take place at Jiangyou.
  assert.deepEqual(index.index('李氏').get(263).map(a=>a.ref),['117.14']);
  assert.equal(thread.moment('fireout').certainty,'event');
  assert.equal(index.index('刘备').get(209).find(a=>a.actor).id,'gongan');
  assert.equal(index.index('吕蒙').get(217).find(a=>a.actor).id,'lukou');
  assert.equal(index.index('孙权').get(208).find(a=>a.actor).id,'chaisang');
  assert.equal(records,720);
});

test('窄屏 · 逐年枚举二至四人的首选对照，原坐标与控件之外给每地留一个名字区',()=>{
  const ym=require('../site/year-map'),reg=require('../site/reading-region');
  const byId=Object.fromEntries(locations.map(p=>[p.id,p]));
  const roster=[...new Set([...annual.people.keys(),...model.byName.keys()])];
  function *combinations(all,n,start=0,names=[]){
    if(!n){yield names;return}
    for(let i=start;i<=all.length-n;i++)yield*combinations(all,n-1,i+1,[...names,all[i]]);
  }
  let count=0;
  for(let y=184;y<=280;y++){
    const available=roster.filter(n=>index.index(n).get(y)?.some(a=>a.id));
    for(const n of [2,3,4])for(const names of combinations(available,n)){
      const {sites}=index.choose(names,y);
      const w=320,h=n===4?320:245;
      const bounds={w,h,left:0,mobile:true,s:Math.min(w/18,h/13)};
      const {s,ox,oy}=reg.frame(sites.map(p=>byId[p.id]),bounds);
      const points=sites.map(p=>({...p,x:ox+(byId[p.id].lng-111)*.85*s,y:oy+(33-byId[p.id].lat)*s}));
      const reserved=[[5,8,251,57],[w-46,-1,w+6,131],[7,h-26,w-7,h-4]];
      const rows=ym.layout(points,{...bounds,reserved});
      assert.equal(rows.length,sites.length,y+' '+names.join('、'));
      count++;
    }
  }
  assert(count>23000);
});

test('多人选择只收确有图上锚点的人，旧人换组保留手选的樊城，同年与历年排序稳定',()=>{
  const names=[...model.byName.keys(),...annual.people.keys()];
  const choices=index.roster(208,names,['刘备','曹操','孙权']);
  assert.equal(choices.all.length,184);
  assert.equal(choices.now.length,20);
  assert.deepEqual(choices.now.slice(0,3).map(r=>r.name),['刘备','曹操','孙权']);
  assert.ok(choices.all.every(r=>r.point.id&&r.name===r.point.name));
  assert(!choices.all.some(r=>r.name==='陶璜'));
  const before=index.choose(three,208,'crowd._._');
  const after=index.compose(['曹操','关羽','刘备','孙权'],208,before);
  assert.equal(group.picks(after),'_._.crowd._');
  assert.equal(after.rows[2].point.where,'樊城');
  assert(!index.compose(['曹操'],208,before));
  const fromActor=index.compose(three,208,null,index.index('刘备').get(208).filter(a=>a.actor));
  assert.equal(fromActor.rows[0].point.where,'长坂坡');
  assert.equal(group.picks(fromActor),'annal._._');
  assert.equal(index.compose(three,211,before).rows[0].point.year,211);
});
test('将合肥围城或逍遥津退兵带进多人同图，各自保留史事地点与原始入口',()=>{
  const q=index.index('孙权').get(215).filter(t=>t.actor);
  assert.deepEqual(q.map(t=>t.key),['annal','annalhefei','annalxiaoyaojin']);
  for(const point of q){
    const a=index.compose(['孙权','张辽'],215,null,[point]);
    const hash=group.address(a),p=address.read(hash).p;
    const b=index.choose(a.names,a.year,p.get('pick'));
    assert.equal(b.rows[0].point,point);
    assert.equal(b.rows[0].point.hash,point.actor.hash);
  }
});

test('在夏口与汉津选人，不因两人同段在别处就离开原地。保留个人手选优先',()=>{
  const names=[...annual.people.keys(),...model.byName.keys()];
  for(const [place,who] of [['xiakou',['刘备','刘琦']],['hanjin',['刘备','关羽']]]){
    const {now}=index.roster(208,names,['刘琮','刘备','孙权'],place);
    assert(now.slice(0,2).every(r=>r.point.id===place));
    const state=index.compose(who,208,null,[],place);
    assert.deepEqual(state.rows.map(r=>r.point.id),[place,place]);
    const param=address.read(group.address(state)).p.get('pick');
    assert.deepEqual(index.choose(who,208,param).rows.map(r=>r.point.id),[place,place]);
    const other=index.compose(who,208,null);
    assert(other.shared);assert.notEqual(other.rows[0].point.id,place);
    assert.equal(index.compose(who,208,other,[],place).rows[0].point,other.rows[0].point);
  }
});
