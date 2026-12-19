'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const site=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const errors=[];
const scenes=[
  [184,'涿郡','oath','刘备','1','14'],
  [208,'赤壁','sails','曹操','49','33'],
  [223,'白帝城','trust','刘备','85','14']
];
async function run(browser,width,height,offline=false){
  const page=await browser.newPage({viewport:{width,height},offline,hasTouch:width<1000,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  if(offline)page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network '+r.url())});
  page.setDefaultTimeout(5800);
  const home=offline?file+'#cover=':site+'#view=home';
  const atlas=offline?file:site+'atlas.html';
  const find=selector=>page.locator(selector).first();
  const click=selector=>find(selector).click();
  const at=key=>new URLSearchParams(new URL(page.url()).hash.slice(1)).get(key);
  await page.goto(home+'&season=223');
  await find('.folio-home[data-year="223"]').waitFor();
  for(const [i,[year,where,scene,actor,ch,n]] of scenes.entries()){
    await click('[data-season="'+i+'"]');
    assert.equal(at('season'),String(year));
    assert.ok((await find('.atlas-feature').innerText()).includes(where));
    await click('.stars-entry');
    await find('.starBook .starCopy [data-moment]').waitFor();
    assert.equal(at('stars'),scene);
    assert.ok((await find('.starHead button').innerText()).includes(String(year)));
    assert.ok((await find('.starDate').innerText()).includes(String(year)));
    await click('.starHead [data-exit]');
    await find('.starBook').waitFor({state:'detached'});
    assert.equal(await find('#intro .meta b').innerText(),String(year));
    await click('#brand');
    await find('.folio-home[data-year="'+year+'"]').waitFor();
    await click('.stop');
    await find('#chapter mark').waitFor();
    assert.equal(at('open'),'read-'+ch+'-'+n);
    assert.equal(await find('#choosePara').inputValue(),n);
    await click('.roomHead [data-act="close"]');
    assert.equal(at('scene'),scene);
    assert.match(await find('.actorHeading').innerText(),new RegExp(actor));
    await page.goBack();
    await find('.folio-home[data-year="'+year+'"]').waitFor();
    await click('.atlas-feature');
    assert.equal(await find('#intro .meta b').innerText(),String(year));
    await page.goBack();
    await find('.folio-home[data-year="'+year+'"]').waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await click('.scroll-entry');
  await find('.jStory').waitFor();
  assert.equal(at('journey'),'oath');
  await page.goto(atlas+'#world=223&stars=trust');
  await find('.starCopy [data-moment]').waitFor();
  assert.equal(await find('#intro .meta b').innerText(),'223');
  await page.goto(atlas+'#world=208&stars=sails&voices=fire-1');
  await find('.starCopy [data-voice-pick]').waitFor();
  assert.equal(await find('#intro .meta b').innerText(),'208');
  await page.goBack();
  await page.waitForFunction(()=>document.querySelector('#intro .meta b')?.textContent==='223');
  await page.close();
  console.log(width,offline?'断网':'站点','三幅卷首画对应年图、人物与原段，换星图连同年图返回');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{
    for(const profile of [[390,844],[1430,900],[820,1180],[320,690,true]])await run(b,...profile);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
