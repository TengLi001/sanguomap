'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const atlas=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function check(b,width,height,offline){
  const errors=[],src=offline?file:atlas;
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:offline?'reduce':'no-preference',offline});
  p.setDefaultTimeout(7600);p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const title=()=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get('open');
  const layout=async n=>{
    await see('.inkDiagram[data-eye="'+n+'"]');
    const box=await at('.inkDiagram svg').boundingBox();
    assert(box.width>=272&&box.height>=169&&Math.abs(box.width/box.height-462/294)<.02,JSON.stringify(box));
    assert.equal(await at('[data-see-sketch="'+n+'"]').getAttribute('aria-pressed'),'true');
    assert.equal((await at('.inkDiagram svg').getAttribute('aria-label')).includes('东门'),!!n);
    assert.equal(await p.locator('#drawer').evaluate(d=>d.scrollWidth>d.clientWidth+1),false);
    if(offline)assert.equal(await at('.inkCurrent').evaluate(e=>getComputedStyle(e).animationName),'none');
  };
  const mark=async value=>{
    await see('#chapter mark');
    assert.match(await at('#chapter mark').textContent(),value);
  };
  await p.goto(src+'#world=198');await hit('#intro [data-sketch]');await layout(0);
  assert.equal(title(),'sketch-xiapi-0');
  await hit('[data-see-sketch="1"]');await layout(1);
  await hit('.inkRead');await mark(/只剩得[东東][门門]/);await p.reload();await mark(/只剩得[东東][门門]/);
  assert.equal(title(),'sketch-xiapi-1.read-19-31');
  await p.goBack();await layout(1);
  await hit('.geoStudy summary');assert.equal(await p.locator('.inkSources a').count(),3);
  await hit('.geoStudy [data-read-pair]');await see('.pairNames');
  assert.match(decodeURIComponent(p.url()),/pair=吕布.曹操&when=plead/);
  await hit('[data-pair-back]');await layout(1);
  assert(await at('.geoStudy details').evaluate(el=>el.open));
  await hit('[data-see-sketch="0"]');await hit('.inkRead');await mark(/有泗水之/);
  if(await p.locator('.roomFoot [data-act=names]').isVisible())await hit('.roomFoot [data-act=names]');
  await hit('#leafPlaces [data-sketch]');await layout(0);assert.equal(title(),'sketch-xiapi-0');
  await hit('#drawer [data-act=close]');await see('#intro [data-sketch]');
  await p.goto(src+'#world=198&actor=曹操');await hit('#intro [data-sketch]');await layout(1);
  await p.goto(src+'#world=198&at=xiapi');await hit('#intro [data-sketch]');await layout(0);
  await p.goto(src+'#world=198&open=event-e070');await hit('#body [data-sketch]');await layout(1);
  await p.goto(src+'#world=224&find=沂水');await hit('#results [data-sketch]');await layout(0);
  await hit('.geoStudy [data-read-pair]');await see('.pairNames');
  assert.match(decodeURIComponent(p.url()),/world=198&pair=吕布.曹操&when=plead/);
  await p.goto(src+'#world=208&open=read-19-31');await see('#chapter #c019-p031');
  if(await p.locator('.roomFoot [data-act=names]').isVisible())await hit('.roomFoot [data-act=names]');
  await hit('#leafPlaces [data-sketch]');await layout(0);
  await hit('#drawer [data-act=close]');await see('#chapter #c019-p031');
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,offline?'断网':'站点','沂泗、两种观点、引文、白门楼、跨年查找和回原段');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const dim of [[320,608,true],[390,844],[820,1080],[1440,910]])await check(browser,...dim)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
