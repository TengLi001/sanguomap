'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const base=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function verify(browser,width,height,offline){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(5000);
  if(offline)await p.context().setOffline(true);
  const url=offline?file:base,params=()=>new URL(p.url()).hash;
  const click=s=>p.locator(s).first().click(),ready=s=>p.locator(s).first().waitFor();
  const label=who=>'#yearMarks [data-actor="'+who+'"]',bridge='#intro [data-actor-scenes]';
  await p.goto(url+'#world=224');
  for(const [name,quote] of [['徐盛',/徐盛/],['曹丕',/江南/]]){
    await click(label(name));const hash=params();
    await click(bridge);await ready('#drawer mark');assert.match(await p.innerText('#drawer mark'),quote);
    assert.match(params(),/open=read-86-23/);
    await p.reload();await ready('#drawer mark');assert.match(await p.innerText('#drawer mark'),quote);
    await p.goBack();await ready('#intro .actorHeading');assert.equal(params(),hash);
  }
  await click('#intro [data-actor-back]');await p.waitForURL(url+'#world=224');
  await p.goto(url+'#world=208');
  for(const [who,end] of [['曹操','stars=sails&voices=fire-1'],['周瑜','stars=wake&follow=']]){
    await click(label(who));const hash=params();
    await ready(label(who)+'[aria-pressed=true]');
    const pos=await p.locator(label(who)).boundingBox();
    await click(bridge);await ready('.starBook[open]');
    assert(params().includes(end));
    assert.match(await p.innerText('.starHead [data-exit]'),new RegExp(who));
    if(who==='曹操')assert.equal(await p.innerText('.voiceNames [aria-pressed=true]'),who);
    await p.reload();await ready('.starBook[open]');
    assert(params().includes(end));
    await click('.starHead [data-exit]');await p.waitForURL(url+hash);
    await ready(label(who)+'[aria-pressed=true]');
    const now=await p.locator(label(who)).boundingBox();assert(Math.abs(pos.x-now.x)<2);
  }
  await p.goto(url+'#world=263&actor=钟会');
  await click(bridge);await ready('#drawer[open]');assert.match(params(),/event-e404/);
  await p.goBack();await ready(bridge);
  const sky='#world=208&turn=fire&stars=elderson&sky=208&look=uncle&camp=lords';
  await p.goto(url+sky);await ready('.skyToAtlas');
  await click('.skyToAtlas');
  await ready('#intro .actorHeading');
  assert.match(params(),/world=208&scene=uncle&role=qi/);
  await ready('#yearMarks [data-story-star=qi]');
  assert.match(await p.innerText('#yearMarks'),/刘琦/);
  assert.match(await p.innerText('#yearMarks'),/荆州/);
  await p.reload();await click('.returnStar');await ready('.skyPlot');
  assert.equal(params(),sky);
  await p.goto(url+sky.replace('208&look=uncle','220&look=pulse'));
  await click('.skyToAtlas');await ready('#intro .anchorNote');
  assert.match(params(),/world=220&scene=pulse/);
  await ready('#yearMarks [data-event]');
  assert.match(await p.innerText('#yearMarks'),/纪事/);
  assert(!/华佗/.test(await p.innerText('#yearMarks')));
  await p.goBack();await ready('.skyPlot');
  assert.match(params(),/sky=220&look=pulse/);
  await click('[data-detail=pulse]');await ready('.starDate');
  assert(!await p.locator('.starFilters [data-sky]').isVisible());
  await p.goto(url+'#world=208&actor=曹操&stars=sails&voices=fire-1');
  await click('.starDate');await ready('[data-story-proof]');assert.match(params(),/scene=sails&role=cao/);
  await click('[data-story-proof]');await ready('#drawer mark');
  assert.match(params(),/read-49-33/);
  await p.goBack();await ready('[data-story-proof]');
  await click('[data-story-history]');await ready('#intro [data-actor-scenes]');
  assert.equal(decodeURI(params()),'#world=208&actor=曹操');
  await p.goto(url+'#world=280&scene=uncle&role=qi');await ready('#intro .actorHeading');
  assert.equal(await p.locator('#time').inputValue(),'208');
  await p.goto(url+'#world=239&scene=remember&role=liu');await ready('#yearMarks [data-story-person=rui]');
  assert.match(await p.innerText('#intro'),/对刘备的追忆/);
  assert(!/襄平|刘备/.test(await p.innerText('#yearMarks')));
  await click('#yearMarks [data-story-person=rui]');await ready('#yearMarks [data-story-star=rui]');
  assert.match(params(),/scene=remember&role=rui/);
  await p.goto(url+'#world=245&scene=oldmarshal&role=xun');await ready('#yearMarks [data-story-history]');
  assert.match(await p.innerText('#intro'),/非陆逊病故地点/);
  await click('#yearMarks [data-story-history]');await ready('#intro [data-actor-back]');
  assert.match(decodeURI(params()),/world=245&actor=陆逊/);
  await p.goto(url+'#world=248&scene=warning&role=lu');await ready('#yearMarks [data-event]');
  assert.match(await p.innerText('#yearMarks'),/249 年纪事/);
  await click('#yearMarks [data-event]');await ready('#drawerTitle');
  assert.equal(await p.innerText('#drawerTitle'),'高平陵之变');
  assert.deepEqual(errors,[]);
  console.log('年图、原句、同幕人物与带回年图',width,offline?'断网':'站点');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const size of [[390,844],[1440,900],[820,1110],[320,662,true]])await verify(b,...size)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
