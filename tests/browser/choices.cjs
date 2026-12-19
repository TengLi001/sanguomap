'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const base=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const portable='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function visit(b,width,height,offline){
  const url=offline?portable:base;
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
  if(offline)await p.context().setOffline(true);
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(5300);
  const el=s=>p.locator(s).first(),click=s=>el(s).click(),see=s=>el(s).waitFor();
  const key=()=>decodeURI(new URL(p.url()).hash);
  const check=async(selector,max=5)=>{
    await see(selector+' .choiceRows button');
    const info=await el(selector).evaluate(q=>({
      count:q.querySelectorAll('.choiceRows button').length,
      overflow:q.scrollWidth-q.clientWidth
    }));
    assert(info.count>0&&info.count<=max);assert(info.overflow<=1,selector+' '+info.overflow);
  };
  await p.goto(url+'#world=208');await see('#yearMarks button');
  assert.equal(await p.locator('header nav button').count(),3);
  await click('nav [data-act=castShelf]');await check('#nameIndex',4);
  assert.equal(key(),'#world=208&open=people');
  await click('#nameIndex [data-actor="刘备"]');await see('.actorHeading');
  assert.match(key(),/actor=刘备/);await click('[data-actor-back]');
  await check('#nameIndex',4);
  await el('#nameIndex input').fill('孔明');await click('#nameIndex [data-who="诸葛亮"]');
  await see('#cast .starEnter');assert.match(key(),/people=诸葛亮&item=e164/);
  await click('.starEnter');await see('.starBook[open]');assert.match(key(),/stars=away&follow=liang/);
  await click('.starHead [data-exit]');await see('[data-cast=return]');
  await click('[data-cast=peers]');await check('#readTogether');await click('#drawer [data-act=close]');
  await click('[data-cast=all]');await check('#personEvents');await click('#drawer [data-act=close]');
  await click('[data-cast=return]');await check('#nameIndex');
  assert.equal(await el('#nameIndex input').inputValue(),'孔明');
  await click('#drawer [data-act=close]');await p.waitForURL(url+'#world=208');
  await click('#intro [data-act=events]');await check('#yearEvents');
  await click('#yearEvents [data-scope="1"]');await click('#yearEvents [data-page="1"]');
  const selection=await el('#yearEvents .choiceRows').innerText();
  await click('#yearEvents [data-event]');await see('#body [data-who]');
  await click('#drawer [data-act=pop]');await check('#yearEvents');
  assert.equal(await el('#yearEvents .choiceRows').innerText(),selection);
  await el('#yearEvents input').fill('赤壁');
  await click('#yearEvents [data-event]');await see('#body [data-who]');
  await p.goBack();await check('#yearEvents');
  assert.equal(await el('#yearEvents input').inputValue(),'赤壁');
  await click('#drawer [data-act=close]');await p.waitForURL(url+'#world=208');
  await click('#yearMarks [data-city=chibi]');await check('#cityEvents');
  await click('#body [data-actor="周瑜"]');await see('.actorHeading');
  await click('[data-actor-back]');await check('#cityEvents');
  await click('#drawer [data-act=close]');await p.waitForURL(url+'#world=208');
  await click('nav [data-act=outings]');await click('#drawer [data-act=contents]');await check('#novelContents',6);
  await el('#novelContents input').fill('第120回');await click('#novelContents [data-ref="120.1"]');await see('#chapter');
  assert.match(key(),/open=outings.novel.read-120-/);
  await p.goto(url+'#world=208&stars=oath&journey=oath&flow=0');
  await click('[data-peoplemap]');await check('.journeyFind',4);
  await el('.journeyFind input').fill('玄德');await click('.journeyFind [data-personstar=liu]');
  await check('.journeyClips');await p.keyboard.press('Escape');await check('.journeyFind');
  assert.equal(await el('.journeyFind input').inputValue(),'玄德');
  assert.deepEqual(errors,[]);console.log('人物、纪事、城池、目录、合读与长卷往返',width,offline?'断网':'站点');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const size of [[390,844],[1440,900],[820,1110],[320,640,true]])await visit(b,...size)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
