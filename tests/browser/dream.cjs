// Check the iframe boundary, including tabs opened from a copied still or reading.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const errors=[];
global.window={};require('../../site/dream/world-data');
const {stories}=window.World;
const times=[23,29,35,46,54,60,66,71,79];
async function tab(b,offline,motion='reduce'){
  const p=await b.newPage({viewport:offline?{width:375,height:812}:{width:1280,height:800},offline,reducedMotion:motion});
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Offline request '+r.url())});
  return p;
}
async function still(p,time){
  await p.locator('.dream-screen[data-ready]').waitFor();
  const f=p.frameLocator('.dream-screen');
  assert.equal(await f.locator('#time').inputValue(),String(time));
  assert.notEqual(await f.locator('#toggle').getAttribute('aria-label'),'暂停');
  return f;
}
async function read(p,offline,i){
  const t=times[i],act=stories[i];
  const f=await still(p,t);
  assert.equal(await f.locator('#tale h2').innerText(),act.title);
  await f.locator('#cite').click();
  assert.equal(await f.locator('#excerpt mark').textContent(),act.quote);
  await f.locator('#chapterLink').click();
  assert.equal(await p.locator('#chapter mark').textContent(),act.quote);
  assert.equal(await p.locator('#choosePara').inputValue(),String(act.para),p.url());
  assert.ok(await p.locator('.roomHead').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.ok(await p.locator('#chapter mark').evaluate(mark=>{
    const box=mark.getBoundingClientRect(),r=document.querySelector('#leafScroll').getBoundingClientRect();
    return box.bottom>r.top && box.top<r.bottom;
  }));
  const link=p.url();
  await p.locator('.returnFilm').click();
  await still(p,t);
  console.log(offline?'断网':'站点',act.title,act.source);
  return link;
}
async function run(b,offline){
  const p=await tab(b,offline);
  const home=offline?file+'#cover=':site+'#view=home';
  await p.goto(home);
  await p.locator('.dream-entry').click();
  const f=await still(p,0);
  await f.locator('#toggle').click();
  assert.equal(await f.locator('#time').inputValue(),'8');
  await f.locator('[data-t="46"]').click();
  assert.ok(p.url().endsWith('dream=46'));
  assert.equal(await f.locator('#shareShot').isVisible(),!offline);
  if(!offline){
    await f.locator('#shareShot').click();
    assert.equal(await f.locator('#shotLink').inputValue(),home+'&dream=46');
    await f.locator('#shot form button').click();
  }
  await p.goBack();
  await p.locator('.dream-screen').waitFor({state:'detached'});
  await p.goForward();
  await still(p,46);
  await p.reload();
  await still(p,46);
  const link=await read(p,offline,3);
  await f.locator('#leave').click();
  await p.locator('.dream-screen').waitFor({state:'detached'});
  await p.waitForURL(home);
  for(const i of offline?[8]:[0,1,2,4,5,6,7,8]){
    await p.goto(home+'&dream='+times[i]);
    await read(p,offline,i);
    await f.locator('#leave').click();
    await p.locator('.dream-screen').waitFor({state:'detached'});
  }
  await p.close();
  const q=await tab(b,offline,'no-preference');
  await q.goto(link);
  await q.locator('.returnFilm').click();
  const movie=await still(q,46);
  await movie.locator('#leave').click();
  await q.locator('.dream-screen').waitFor({state:'detached'});
  await q.goto((offline?file:site+'atlas.html')+'#river=3');
  await q.locator('.dream-port').click();
  await q.locator('.dream-screen[data-ready]').waitFor();
  await movie.locator('[data-t="46"]').click();
  await movie.locator('#skip').click();
  await q.locator('.dream-screen').waitFor({state:'detached'});
  await q.waitForURL(/#river=3$/);
  await q.close();
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{await run(b,false);await run(b,true);assert.deepEqual(errors,[])}
  finally{await b.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
