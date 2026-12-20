'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
async function run(b,width,height,offline=false){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,offline,reducedMotion:'reduce'});
  const errors=[],base=offline?file:site;
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(offline&&/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(8000);
  const get=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const hit=s=>p.locator(s).first().click(),see=s=>p.locator(s).first().waitFor();
  const step=async n=>{await hit('[data-mention-move="'+n+'"]');await see('#intro [data-book-read] mark')};
  await p.goto(base+'#world=225&hero=杨锋&part=yangfeng-banquet-fifth-capture-release&land=1');
  await see('.lineTurns');
  for(const offset of [65,144,218,279,383,407]){
    await step(1);assert.equal(get('hit'),String(offset));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await step(-1);assert.equal(get('hit'),'383');
  await hit('#intro [data-book-read]');await see('#chapter mark');await p.reload();await see('#chapter mark');
  assert.match(await p.locator('#chapter mark').first().evaluate(m=>m.nextSibling.textContent),/^將孟獲/);
  await p.goBack();await see('.lineTurns');
  assert.match(await p.locator('.lineTurns').innerText(),/6\s*\/\s*7/);
  await hit('#track [data-book-land]');assert.equal(get('hit'),'383');
  await p.goto(base+'#world=254&hero=司马师&part=caomao-enthroned-huainan-rising');
  await step(1);assert.equal(get('world'),'255');
  await p.reload();await see('.lineTurns');assert.equal(get('hit'),'116');
  await step(-1);assert.equal(get('world'),'254');
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,offline?'断网':'站点','段内逐处、重载原文、切换地图、同段跨年');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{for(const args of [[390,844],[320,680,true],[820,1080],[1366,800]])await run(b,...args)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
