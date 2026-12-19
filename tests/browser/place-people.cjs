'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html',file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(b,width,height,offline){
  const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<900,reducedMotion:offline?'reduce':'no-preference'});
  const errors=[],src=offline?file:root;
  p.setDefaultTimeout(7700);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),see=s=>at(s).waitFor(),hit=s=>at(s).click();
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  await p.goto(src+'#world=208&at=changbanpo');
  await hit('nav [data-act=castShelf]');await see('#nameIndex [data-hero=张飞]');
  const local='#nameIndex .choiceRows ';
  assert.match(await at('#nameIndex [aria-pressed=true]').innerText(),/此地/);
  assert.equal(await p.locator(local+'.indexEntry').count(),5);
  await hit(local+'[data-actor=刘备]');await see('[data-actor-back]');
  assert.equal(key('actor'),'刘备');await hit('[data-actor-back]');
  await hit(local+'[data-person-scene]:has-text("甘夫人")');await see('[data-story-return]');
  assert.equal(key('world'),'208');await hit('[data-story-return]');
  await hit(local+'[data-hero=张飞]');await see('[data-hero-back]');
  assert.equal(key('part'),'changban-bridge');assert.equal(key('inYear'),'1');
  await hit('[data-hero-back]');await hit('#nameIndex [data-page="1"]');
  await hit(local+'[data-hero=曹操]');await see('[data-hero-back]');
  assert.equal(key('part'),'broken-bridge-reveals-weakness');assert.equal(key('land'),'1');
  await hit('[data-hero-back]');await hit(local+'[data-who=刘禅]');
  await see('[data-cast=return]');assert.equal(key('item'),'e137');
  await hit('[data-cast=return]');await see(local+'[data-who=刘禅]');
  assert.equal(key('at'),'changbanpo');
  await p.goto(src+'#world=253&at=xiapi&open=people');await see('#nameIndex [data-actor=诸葛恪]');
  assert.match(await at('#body .localNote').textContent(),/下邳本年暂无人物记录/);
  await hit('#nameIndex [data-scope="1"]');await hit(local+'[data-hero=关羽]');
  await see('[data-hero-back]');assert.equal(key('world'),'200');
  await hit('[data-hero-back]');await see(local+'[data-hero=关羽]');
  assert.equal(key('world'),'253');assert.equal(key('at'),'xiapi');
  await p.goto(src+'#world=219&at=fancheng&along=han&open=people');
  await hit(local+'[data-actor=关羽]');await hit('[data-actor-back]');await see(local+'[data-actor=关羽]');
  assert.equal(key('along'),'han');assert.equal(key('at'),'fancheng');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#drawer').scrollWidth<=document.querySelector('#drawer').clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','长坂坡四种证据、下邳借读、樊城沿汉水与翻页返回');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const s of [[320,655,true],[390,844],[820,1080],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
