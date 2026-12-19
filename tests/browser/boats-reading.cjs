'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const atlas=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function check(b,width,height,offline){
  const errors=[],src=offline?file:atlas;
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,offline});
  p.setDefaultTimeout(7200);p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const hash=()=>decodeURIComponent(new URL(p.url()).hash);
  await p.goto(src+'#world=213');await see('#yearMarks [data-actor=孙权]');
  assert.equal(await p.locator('#yearMarks [data-actor]').count(),4);
  await hit('#yearMarks [data-actor=孙权]');await hit('#intro [data-collate=arrows]');
  await see('.collation');assert.equal(hash(),'#world=213&actor=孙权&open=study-arrows');
  assert.equal(await p.locator('.collation blockquote').count(),2);
  assert.match(await at('.sourceLeaf').innerText(),/213 年 · 濡须口/);
  assert.match(await at('.novelLeaf').innerText(),/208 年 · 三江口/);
  await hit('[data-literal=arrows]');await see('#chapter #c046-p010');
  assert.match(await at('#chapter #c046-p010').textContent(),/孔明教把船掉/);
  await p.reload();await see('#chapter #c046-p010');
  await p.goBack();await see('.collation');
  await hit('#drawer [data-act=close]');await see('#intro [data-collate=arrows]');
  assert.equal(hash(),'#world=213&actor=孙权');
  await hit('#intro [data-collate=arrows]');await hit('[data-world="208"][data-place=sanjiangkou]');
  await see('#intro [data-collate=arrows]');assert.equal(hash(),'#world=208&at=sanjiangkou');
  await hit('#intro [data-collate=arrows]');await hit('[data-world="213"][data-place=ruxukou]');
  await see('#intro [data-collate=arrows]');assert.equal(hash(),'#world=213&at=ruxukou&layer=realm');
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,offline?'断网':'站点','孙权、两种注文、演义原段、前后两年与地图');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const dim of [[320,608,true],[390,844],[820,1080],[1440,910]])await check(browser,...dim)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
