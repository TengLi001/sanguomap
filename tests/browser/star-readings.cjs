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
  const start='#world=208&stars=sails&voices=fire-1';
  const field='.starMatches .choiceQuery',source='.starMatches [data-star-reading]';
  await p.goto(src+start);await hit('.starTop [data-people]');
  await at(field).fill('王粲');await see(source+' small');
  await p.waitForFunction(()=>document.querySelector('.starMatches [data-star-reading] small')?.textContent.includes('粲曰'));
  await hit(source);await see('#intro [data-book-read] mark');
  assert.equal(key('hero'),'王粲');assert.equal(key('world'),'208');assert.equal(key('open'),null);
  await hit('[data-book-land]');await see('.bookPlaces');await hit('[data-hero-back]');
  await see(source);assert.equal(await at(field).inputValue(),'王粲');
  assert.equal(new URL(p.url()).hash,start);
  assert.equal(await p.evaluate(()=>document.activeElement?.dataset.starReading),'王粲');
  await at(field).fill('马忠');await hit(source);await see('#bookParts');
  assert.match(await at('#bookParts .choiceGroups').innerText(),/潘璋部将[\s\S]+蜀军将领/);
  await hit('#drawer [data-act=close]');await hit('[data-hero-back]');await see(source);
  await at(field).fill('');await hit('.starMatches [data-scope="1"]');
  for(let i=0;i<12&&!await p.locator(source).count();i++)await hit('.starMatches [data-page="1"]');
  await see(source);
  const name=await at(source).getAttribute('data-star-reading'),pager=await at('.starMatches .choicePager').innerText();
  await hit(source);await see('#intro [data-book-read] mark');
  assert.equal(key('hero'),name);assert.equal(key('world'),'208');
  await hit('[data-hero-back]');await see(source);assert.equal(await at('.starMatches .choicePager').innerText(),pager);
  await at(field).fill('凌操');
  await p.waitForFunction(()=>document.querySelector('.starMatches [data-star-reading] small')?.textContent.includes('杀凌操之事'));
  assert(await at('.starPopup').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','从星图查王粲、换图退回、两位马忠、当年目录及原句');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const s of [[320,655,true],[390,844],[820,1080],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
