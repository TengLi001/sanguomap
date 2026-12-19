'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const Shelf=require('../site/story-shelf');
const games=require('../site/interlude-catalog');
const {aliases}=require('../site/search-engine');
const {groups}=require('../site/story-scenes');
const {events,links,cn:normalize}=require('../scripts/index-original.cjs');
const {chapters}=require('../site/data/reading/index.json');
const references=require('../site/novel-references').create(require('../site/novel-postings'),normalize);
const cards=groups.map(g=>({index:g.guide.storyIndex,group:g.id,year:g.year,title:g.guide.title,summary:g.guide.intro,era:g.year>220?'三国':'东汉'}));
const shelf=Shelf.create({cards,groups,events,links,aliases,normalize,chapters,references});
const read=(q,year=208,rest={})=>shelf.read({year,q,...rest});

test('目录覆盖全书，以原段对准卷首，每页至多四篇',()=>{
  const all=[];
  for(let page=0;page<read('').pages;page++){
    const {visible,current}=read('',208,{page});
    assert.equal(current,page);
    assert(visible.length&&visible.length<=4);
    all.push(...visible.map(s=>s.row.card.group));
  }
  assert.equal(new Set(all).size,138);
  for(const row of shelf.all){
    assert.equal(shelf.locate(row.ch,row.from).row,row);
    assert(row.steps.every(s=>Number.isFinite(s.from)));
  }
  for(const [year,ref,unit] of [[184,'1.14','opening-oath'],[208,'49.33','caihe-executed-fireboats-depart'],[223,'85.14','trust-children-as-father-zhaoyun-charge']]){
    const {visible,active}=read('',year,{ref});
    assert.equal(active.step.id,unit);
    assert.deepEqual(visible.filter(s=>s.current),[active]);
  }
  const old=read('',208,{index:0});
  assert.equal(old.visible.filter(s=>s.current).length,1);
  assert.equal(old.active.row.card.index,0);
  assert.equal(read('',208,{page:999}).current,34);
  assert.equal(read('',208,{page:-1}).current,0);
});
test('纪事标题对应回次，按回目、年号数字、简繁姓名及字同查',()=>{
  for(const e of events){
    const result=read(e.title);
    assert(result.visible.some(x=>links[e.id].chapters.includes(x.row.ch)),e.title);
  }
  for(const name of references.names){
    const result=read(name);
    assert.equal(result.person,name);
    assert(result.count>0,name);
  }
  assert(read('馬忠').separate);
  assert.equal(read('孟德').person,'曹操');
  assert.equal(read('孟德').visible[0].row.card.year,208);
  assert.equal(read('曹操').visible.length,4);
  assert.equal(read('草船借箭',208,{era:'三国'}).count,0);
  for(const q of ['第一百二十回','第120回','１２０','薦杜預老將獻新謀','280年','三分归一统']){
    assert.equal(read(q).visible[0].row.ch,120,q);
  }
  const leaf=require('../site/leaf')();
  for(let n=1;n<=120;n++){
    const ar=read('第'+n+'回'),cn=read('第'+leaf.ordinal(n)+'回');
    assert(ar.count>0&&ar.visible.every(s=>s.row.ch===n));
    assert.equal(ar.count,cn.count);
  }
  assert.equal(read('第121回').count,0);
});
test('目录用游戏本身的词表、地点和回次，直接进入对应导读',()=>{
  for(const game of games.items){
    for(const term of [game.name,...game.terms]){
      const result=read(term),top=result.visible[0];
      assert.equal(result.game.id,game.id);
      assert.equal(top.row.ch,game.chapter);
      assert.equal(top.step.id,shelf.locate(game.chapter,game.paragraphs[1]).step.id);
      assert.match(games.route(game),new RegExp('^world='+game.year+'&at='+game.place+'&play='+game.id+'$'));
    }
  }
});
