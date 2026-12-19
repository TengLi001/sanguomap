'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {model,events,annual}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const G=require('../site/outing-guide'),Games=require('../site/interludes'),Path=require('../site/game-path'),C=require('../site/collation');
const guide=G.create({annual,events,places,thread:()=>thread,collate:C.find});
function first(year,actor,place=actor?.id){
  return guide.select({year,actor,place,local:Path.near(year,place),game:Games.select({year,actor:actor?.name,place})})[0];
}
test('每张年图有本年选读，查看某地不会误配同年另一方的行动',()=>{
  for(let year=184;year<=280;year++){
    const feature=first(year);
    assert.match(feature.tag,new RegExp(year+' 年'));
    for(const actor of annual.get(year).actors){
      const pick=first(year,actor);
      assert(pick.side||pick.action);
      assert(pick.title&&pick.detail&&!JSON.stringify(pick).includes('undefined'));
      if(pick.id)assert.equal(pick.id,actor.id,pick.title);
      if(pick.action?.startsWith('data-person-scene'))assert(pick.title.includes(actor.name));
    }
  }
  for(const {id} of locations){
    const item=first(208,null,id);
    assert(item.title&&item.detail);
    if(item.id)assert.equal(item.id,id);
  }
  assert.match(first(198).action,/person-scene="plead"/);
  assert.equal(first(248).title,'费祎 · 出驻汉中');
  assert.match(first(213,annual.find(213,'孙权')).action,/collate="arrows"/);
  assert.match(first(224,annual.find(224,'徐盛')).action,/ref="86.23"/);
  assert.equal(first(208,annual.find(208,'周瑜')).side.id,'letter');
  assert.equal(first(208,annual.find(208,'刘琮')).side,undefined);
});
test('整部书里的角色仍能从游历回读本幕，沿原文只取当前的人与段',()=>{
  let n=0;
  for(const scene of model.scenes)for(const role of scene.roles.keys()){
    const moment=thread.moment(scene.id,role);
    if(!moment)continue;
    const [item]=guide.select({year:moment.year,place:moment.city.id,moment});
    assert.equal(item.action,'data-story-proof');
    assert.equal(item.detail,moment.g.quote);
    assert.ok(item.tag.includes(moment.ref.split('.')[0]+' 回'));n++;
  }
  assert(n>=891);
});
test('查找小游戏先见本年。全部按年排列，每页三局，不把同年两地拆散',()=>{
  const all=[...Games.items,...require('../site/side-stories-data').stories].sort((a,b)=>a.year-b.year);
  for(let y=184;y<=280;y++){
    const match=all.filter(g=>g.year===y);
    const groups=G.groups(all,y);
    assert.equal(!!groups.length,!!match.length);
    if(!match.length)continue;
    assert.deepEqual(groups[0].items,match);
    assert.equal(groups[1].items,all);
    for(const g of match){
      const ordered=G.groups(all,y,g.location||g.place);
      assert.equal(ordered[0].items[0],g);
      assert.deepEqual(ordered[1].items,all);
    }
    assert.equal(Math.floor(all.indexOf(match[0])/3),Math.floor(all.indexOf(match.at(-1))/3));
  }
});
