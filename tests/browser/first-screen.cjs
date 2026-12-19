'use strict';
// Run against preview.py. Source and combined requests must produce the same atlas.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
async function run(b,width,height){
  const page=await b.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
  page.setDefaultTimeout(9000);
  const bad=[];
  page.on('pageerror',e=>bad.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.status()!==503)bad.push(r.url())});
  const read=()=>page.evaluate(()=>({
    title:document.querySelector('#intro h1').textContent,
    summary:document.querySelector('#intro p').textContent,
    controls:document.querySelector('#track').innerText,
    locations:Array.from(document.querySelectorAll('#yearMarks button')).map(el=>el.textContent)
  }));
  let release;
  const held=new Promise(r=>{release=r});
  await page.route('**/data/annual.json',async route=>{await held;await route.continue()},{times:1});
  const response=page.goto(base+'atlas.html#world=198');
  await page.locator('#opening').waitFor();
  assert.match(await page.locator('#opening').innerText(),/下邳城破/);
  assert.equal(await page.locator('header').isVisible(),false);
  assert.equal(await page.locator('#opening button').isVisible(),false);
  release();await response;
  await page.locator('#intro h1').waitFor();
  await page.locator('#yearMarks button').first().waitFor();
  const first=await read();
  assert.equal(first.title,'下邳城破');
  assert.equal(await page.locator('#opening').count(),0);
  const files=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname));
  for(const name of ['atlas.json','annual.json','territory_gis.json','index.json','event-links.json']){
    assert.equal(files.filter(s=>s.endsWith('/'+name)).length,1,name);
  }
  assert(files.includes('/atlas-pack.js')&&files.includes('/atlas-pack.css'));
  assert(files.length<=24);
  await page.goto(base+'atlas.html?source#world=198');
  await page.locator('#yearMarks button').first().waitFor();
  assert.deepEqual(await read(),first);
  await page.route('**/data/annual.json',r=>r.fulfill({status:503,body:''}),{times:1});
  await page.goto(base+'atlas.html#world=208&turn=banks-yu');
  await page.locator('#opening button').click();
  await page.locator('#intro [data-choice=choice-6]').waitFor();
  assert.equal(await page.locator('#intro h1').innerText(),'船有了，谁来驾船');
  await page.goto(base+'#s=65&su=sunquan-cuts-the-table');
  await page.locator('.guide-story-text').waitFor();
  assert.equal(await page.locator('.guide-illustration img').count(),0);
  assert.deepEqual(bad,[]);
  console.log(width,'等待、进入、重试、纸本导读。题名、地点与控件一致');
  await page.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const s of [[320,650],[390,844],[820,1080],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
