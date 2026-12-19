'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html',file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const {stages}=require('../../site/journey-data'),{dilemmas}=require('../../site/journey-choices');
async function run(b,width,height,offline){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,offline,reducedMotion:offline?'reduce':'no-preference'});
  const errors=[],src=offline?file:root,go=x=>p.goto(src+'#world='+x);
  const at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
    [...document.querySelectorAll('#intro [data-book-read]')].every(el=>el.clientWidth+1>=el.scrollWidth)),p.url());
  const part=stages[5].unit,role='&hero=曹操&part='+part;
  await go('198'+role);
  await see('#intro [data-book-read] mark');
  assert.equal(await at('#intro mark').textContent(),'操曰');
  assert.match(await at('#intro [data-book-read] small').textContent(),/据导读，「操曰」指曹操/);
  await fits();await hit('#intro [data-book-read]');await see('#chapter mark');
  assert.equal(key('via'),'198');assert.equal(key('world'),'208');
  assert.equal(await at('#chapter mark').textContent(),'操曰');
  await p.reload();await see('#chapter mark');await hit('.roomHead [data-act=close]');
  await hit('#nameSky [data-book-peer=程昱]');await see('#intro [data-book-read] mark');
  assert.equal(key('part'),part);assert.equal(key('hero'),'程昱');
  assert.equal(await at('#intro mark').textContent(),'程昱');
  await go('208'+role+'&with=程昱');await see('#intro [data-book-read="48.13"] mark');
  assert.deepEqual(await p.locator('#intro [data-book-read] mark').allTextContents(),['程昱','操曰']);
  await fits();
  await go('198&hero=李意&with=陈震');await see('#intro [data-twin-ref="81.17"]');
  assert.equal(await p.locator('#intro [data-book-read]').count(),2);
  await hit('[data-twin-ref="81.17"]');await see('#intro [data-book-read="81.17"] mark');
  assert.equal(key('via'),'198');assert.equal(key('world'),'221');
  assert.equal(await p.locator('#intro [data-book-read]').count(),1);
  assert.match(await at('#intro [data-book-read] small').textContent(),/「震曰」指陈震/);
  await hit('#intro [data-book-read]');await see('#chapter mark');
  const marks=await p.locator('#chapter mark').allTextContents();
  assert(marks.includes('震曰')&&marks.includes('李意'));await fits();
  for(const [i,s] of stages.entries()){
    await go('208&hero='+dilemmas[i].role+'&part='+s.unit+'&open=outings');
    await see('.outingLead[data-choice=choice-'+i+']');
    assert.equal(key('hero'),dilemmas[i].role);
    if(i===5){await hit('.outingLead');await see('.oneChoice [data-choice=choice-5-1]')}
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,offline?'断网':'站点','辨人、保留原地与合读、原文和九幕入口');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const s of [[320,630,true],[390,844],[820,1100],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
