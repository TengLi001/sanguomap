'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
async function run(browser,width,height,offline=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900,offline,reducedMotion:width===390?'no-preference':'reduce'});
  const errors=[];
  p.setDefaultTimeout(6500);p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(offline&&/^https?:/.test(r.url()))errors.push(r.url())});
  const url=offline?file:site,el=s=>p.locator(s).first(),see=s=>el(s).waitFor(),hit=s=>el(s).click();
  const read=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  async function place(year,id){
    await p.goto(url+'#world='+year+'&at='+id);
    await see('#intro .placeClock');
    assert.equal(read('at'),id);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await place(228,'xicheng');
  assert.deepEqual(await p.locator('.placeClock .personInk').allTextContents(),['诸葛亮','司马懿']);
  assert.match(await el('.placeClock').innerText(),/二千五百/);
  await hit('.placeClock [data-role=yi]');await see('[data-story-return]');
  assert.equal(read('role'),'yi');assert.equal(read('scene'),'strings');
  await hit('[data-story-proof]');await see('#chapter mark');assert.equal(read('open'),'read-95-11');
  await p.goBack();await see('[data-story-person=liang]');await hit('[data-story-person=liang]');
  await hit('[data-story-star=liang]');await see('.starHead [data-exit]');
  assert.equal(read('follow'),'liang');
  await hit('.starHead [data-exit]');await hit('[data-story-return]');await see('[data-play-story=qin]');
  assert.equal(read('at'),'xicheng');
  await hit('[data-play-story=qin]');await hit('[data-play-return]');await see('[data-event=e343]');
  assert.equal(read('at'),'xicheng');
  await hit('[data-event=e343]');await hit('#drawer [data-role=yi]');await hit('[data-story-return]');
  await see('#drawer [data-ref="95.10"]');assert.equal(read('open'),'event-e343');
  await place(208,'huarong');await hit('.placeClock [data-role=guan]');
  assert.equal(read('role'),'guan');await hit('[data-story-return]');await see('[data-event=e166]');
  await place(225,'yinkengdong');await hit('.placeClock [data-person-scene=laughter]');
  await hit('[data-story-return]');await hit('[data-event=e320]');await hit('[data-who=马忠]');
  await see('#cast .castTag');assert.match(await el('.castTag').innerText(),/蜀军将领/);
  assert.deepEqual(await p.locator('.castYears button').allTextContents(),['225']);
  assert.match(await el('#cast .castQuote').getAttribute('data-refs'),/_90$/);
  await hit('#cast [data-hero=马忠]');await see('#intro [data-hero-back]');
  assert.match(await el('#intro').innerText(),/蜀军将领/);
  assert.equal(read('part'),'zhurong-captures-zhangni-and-mazhong');
  await p.goto(url+'#people=马忠&item=e264');await see('#cast .castTag');
  assert.match(await el('#cast .castTag').innerText(),/潘璋部将/);
  assert.deepEqual(await p.locator('.castYears button').allTextContents(),['219','222']);
  await p.goto(url+'#world=207&open=event-e127');await see('#drawer [data-ref="38.6"]');
  assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','地点正文、同幕换人、英雄如星、原文与游戏回城，南征纪事同名辨人及跨回选读');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{for(const args of [[390,844],[320,680,true],[820,1080],[1366,800]])await run(b,...args)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
