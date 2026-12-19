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
  const find=async q=>{
    await at('#query').fill(q);
    await at('#query').press('Enter');
  };
  await p.goto(src+'#world=208&find=关羽最后一次出现在哪里');
  await see('.endExcerpt mark');
  assert.match(await at('.endScene').innerText(),/纪事相关地 · 临沮/);
  await hit('[data-edge-map]');await see('[data-story-return]');
  assert.equal(key('scene'),'autumn');assert.equal(key('world'),'219');
  await hit('[data-story-return]');await see('.endExcerpt mark');
  await hit('.endMention [data-edge-read]');await see('#chapter mark');
  assert.equal(await at('#chapter mark').innerText(),'關雲長');
  await p.reload();await see('#chapter mark');assert.equal(await at('#chapter mark').innerText(),'關雲長');
  await p.goBack();await see('.endTitle');
  await hit('.endTitle [data-edge^=first]');await see('.endExcerpt mark');
  assert.equal(key('find'),'关羽第一次出场');
  assert.match(await at('.endMention').innerText(),/第 1 回 · 第 13 段/);
  await find('周瑜最后一次出场');await see('.endExcerpt mark');
  assert.match(await at('.endScene').innerText(),/在场地点 · 巴丘/);
  await hit('[data-edge-map]');await see('[data-story-return]');
  assert.equal(key('scene'),'baqiu');assert.equal(key('world'),'210');
  await hit('[data-story-return]');await see('.endExcerpt mark');
  await find('王粲最后一次出场');await see('.endExcerpt mark');
  assert.equal(await p.locator('[data-edge-map]').count(),0);
  await hit('.endGround [data-sample]');await see('[data-hero-back]');
  assert.match(key('sample'),/^66\.20\./);
  await hit('[data-hero-back]');await see('.endExcerpt mark');
  await find('陆逊最后一次出现在哪一回');await see('[data-edge-ref="108.3"]');
  assert.match(await at('.endScene').innerText(),/武昌/);
  await hit('[data-edge-ref="108.3"]');await see('#chapter mark');
  assert.equal(await at('#chapter mark').innerText(),'此時陸遜、諸葛瑾皆亡');
  await p.goBack();await see('.endTitle');
  await find('牧童最后一次出现');await see('.endScene');
  assert.equal(await p.locator('.endMention').count(),0);
  await find('马忠最后一次出现');await see('[data-edge$="-1"]');
  assert.match(await at('.personEnds').innerText(),/潘璋部将[\s\S]*蜀军将领/);
  await hit('[data-edge$="-1"]');await see('#endReading .endExcerpt mark');
  assert.match(await at('#endReading').innerText(),/蜀军将领[\s\S]*第 102 回/);
  await hit('#endReading [data-edge^=first]');await see('#endReading .endExcerpt mark');
  assert.match(key('open'),/^first-\w+-1$/);
  await p.reload();await see('#endReading .endExcerpt mark');
  assert.match(await at('#endReading').innerText(),/蜀军将领[\s\S]*第 87 回/);
  assert(await at('#drawer').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
  await p.goto(src+'#world=224&open=refs-ivknh7');
  await hit('.readEnds');await see('#endReading .endExcerpt mark');
  assert.match(await at('#endReading .endTitle').innerText(),/徐盛/);
  await hit('#endReading [data-hero]');await see('[data-hero-back]');
  assert.equal(key('hero'),'徐盛');await hit('[data-hero-back]');await see('#endReading .endExcerpt mark');
  assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','在场、身后与姓名首尾分读，地图、原文、同名身份和刷新往返');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const screen of [[320,690,true],[390,844],[820,1080],[1440,900]])await run(b,...screen)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
