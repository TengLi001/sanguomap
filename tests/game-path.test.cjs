'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Game=require('../site/game-path'),Side=require('../site/side-stories-data');
const {events,library}=require('../scripts/index-original.cjs'),{locations}=window.SANGUO_DATA;
const Activity=require('../site/activity');
test('七篇对应年份、地点与锚句逐字核实。其他地点、年和章节不借用游戏',()=>{
  for(const g of Side.stories){
    assert.ok(events.find(e=>e.year===g.year&&e.locationId===g.location));
    assert.equal(locations.find(v=>v.id===g.location).name,g.locationName);
    assert.equal(Game.near(g.year),g);
    assert.equal(Game.near(g.year,g.location),g);
    assert.equal(Game.near(g.year,'outside'),null);
    assert.equal(Game.near(197,g.location),null);
    const ref=g.chapter+'.'+Number(g.anchor.slice(-3));
    const paragraph=library.get(g.chapter).paragraphs.find(p=>p.id===g.anchor);
    assert.ok(paragraph.text.includes(Game.quote(g.year,g.location,ref)));
    assert.equal(Game.quote(g.year+1,g.location,ref),undefined);
    assert.equal(Game.quote(g.year,null,ref),undefined);
    assert.ok(Game.page(g).endsWith('&open=read-'+ref.replace('.','-')));
    for(const line of g.paragraphs){
      const entry={part:{ch:g.chapter},span:{n:Number(line.slice(-3))}};
      assert.equal(Game.near(197,null,entry),g);
      entry.span.n=500;
      assert.equal(Game.near(g.year,g.location,entry),null);
    }
  }
});
test('来路只含审过的地图字段，能从本机记录续玩，挑战和站外链接不会变成来路',()=>{
  const hash='world=208&actor=周瑜';
  const part=Game.fragment(hash+'&find=私人&note=摘句');
  assert.equal(part,Game.fragment(hash));
  const link=Game.caller(part);
  assert.equal(link.p.get('actor'),'周瑜');
  assert.equal(Game.label(link,Side.get('letter')),'208 年 · 周瑜');
  assert.equal(Game.caller('#fromMap='+encodeURIComponent('https://invalid.test/')),null);
  assert.equal(Game.caller(part+'&fromMap=world%3D199'),null);
  assert.equal(Game.launch('../','world=208'),null);
  assert.equal(Game.launch('letter',''), 'games/letter/');
  const activity=Activity.create(undefined,undefined,undefined,null,id=>id==='letter'?part:'');
  activity.game('letter',{ending:null},1,'一封军报');
  assert.equal(activity.list()[0].href,'games/letter/?resume=1'+part);
  assert.equal(Game.label(Game.caller(Game.fragment('world=208&at=chibi&open=read-49-9')),Side.get('letter')),'第 49 回 · 第 9 段');
});
