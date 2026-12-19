'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {stories}=require('../../site/side-stories-data'),Path=require('../../site/game-path');
const root=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
async function run(b,width,height){
  const issues=[];
  const make=async()=>{
    const p=await b.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
    p.on('pageerror',e=>issues.push(e.message));p.setDefaultTimeout(6500);
    return p;
  };
  const p=await make();
  const at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const map=async suffix=>{await p.goto(root+'atlas.html#'+suffix);await see('nav [data-act=outings]')};
  const check=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
  const playNearby=async id=>{
    if(id==='letter'){
      await see('.outingLead[data-choice=choice-6]');
      assert.match(await at('[data-act=gameShelf]').innerText(),/208 年 · 一封军报/);
      await hit('[data-act=gameShelf]');
      assert.equal(await at('#gameShelf .gameEntry').getAttribute('data-side-play'),id);
    }
    await hit('[data-side-play="'+id+'"]');
  };
  for(const g of stories){
    const route='world='+g.year+'&at='+g.location;
    await map(route);await hit('nav [data-act=outings]');
    await playNearby(g.id);await see('.map-origin');
    assert.equal(Path.caller(new URL(p.url()).hash)?.value,route);
    await check();await hit('[data-action=start]');await see('.run-head');await check();
    await p.reload();await see('.run-head');await see('.map-origin');
    const active=await p.evaluate(id=>window.AtlasActivity.list().find(r=>r.key==='game:'+id),g.id);
    assert.equal(active?.href,'games/'+g.id+'/?resume=1'+Path.fragment(route));
    await hit('.map-origin');await see('.townTitle');assert.equal(new URL(p.url()).hash,'#'+route);
    assert(!await p.locator('#drawer').isVisible());
    await p.goto(root+Path.page(g));await see('#chapter mark');
    assert.equal(await at('#chapter mark').textContent(),g.quote);
    if(await p.locator('.roomFoot [data-act=names]').isVisible())await hit('.roomFoot [data-act=names]');
    await hit('#leafPlaces [data-side-play="'+g.id+'"]');await see('.map-origin');
    assert.match(await at('.map-origin').innerText(),new RegExp('第 '+g.chapter+' 回'));
    await hit('.map-origin');await see('#chapter mark');
    assert.equal(await p.locator('#choosePara').inputValue(),String(Number(g.anchor.slice(-3))));
    await p.goto(root+active.href);await see('.map-origin');
    assert.equal(Path.caller(new URL(p.url()).hash)?.value,route);
    await hit('.map-origin');await see('.townTitle');
  }
  await map('world=208&actor=周瑜');await hit('nav [data-act=outings]');
  assert.equal(await p.locator('#drawer [data-film=letter]').count(),0);
  await playNearby('letter');
  const cold=await make();await cold.goto(p.url());
  await cold.locator('.map-origin').click();await cold.locator('.actorHeading').waitFor();
  assert.equal(new URLSearchParams(new URL(cold.url()).hash.slice(1)).get('actor'),'周瑜');
  await cold.close();
  await map('world=208&at=chibi&along=jiang');await hit('nav [data-act=outings]');await playNearby('letter');
  await hit('.map-origin');await see('#vicinity .waterPin');assert.equal(new URL(p.url()).hash,'#world=208&at=chibi&along=jiang');
  await map('world=208&actor=刘琮');await hit('nav [data-act=outings]');
  assert.equal(await p.locator('#drawer [data-side-play]').count(),0);
  await hit('[data-act=gameShelf]');
  assert.ok((await p.locator('#gameShelf .gameEntry').count())<=4);
  await at('#gameShelf input').fill('匠');await hit('[data-side-play=planks]');await hit('.map-origin');await see('.actorHeading');
  assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('actor'),'刘琮');
  await p.goto(root+'games/letter/?night=wind');await see('[data-action=start]');
  assert.equal(await p.locator('.map-origin').count(),0);
  assert.deepEqual(issues,[]);await p.close();
  console.log(width,'七篇开局、地图和原文、刷新和续玩、人物与长江、冷开与挑战');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const view of [[320,692],[1440,910],[820,1100],[390,844]])await run(b,...view)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
