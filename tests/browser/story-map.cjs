'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const atlas=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const errors=[];
async function run(b,width,height,offline=false){
  const p=await b.newPage({viewport:{width,height},offline,reducedMotion:'reduce',hasTouch:width<1000});
  const base=offline?file:atlas;
  p.setDefaultTimeout(5500);
  p.on('pageerror',err=>errors.push(err.message));
  const goto=hash=>p.goto(base+'#'+hash);
  const see=s=>p.locator(s).first().waitFor();
  const click=s=>p.locator(s).filter({visible:true}).first().click();
  const at=key=>new URL(p.url()).hash.slice(1).split('&').includes(key);
  await goto('stories=letter&step=0');await click('[data-episode]');
  await see('[data-near-scene=news]');
  for(const [key,name] of [['writeletter','刘琮'],['news','刘备']]){
    await click('[data-near-scene='+key+']');
    await see('.starBook .starCopy');
    assert.ok(at('stars='+key));
    assert.ok((await p.locator('.starMap').innerText()).includes(name));
    await click('.starHead [data-exit]');await see('#intro [data-episode-return]');
  }
  assert.ok(at('episode=letter-0-0'));
  await click('#intro [data-episode-return]');await click('#film [data-act=forward]');
  await click('[data-view="1"]');await p.reload();
  await see('[data-view="1"][aria-pressed=true]');
  await click('#film [data-episode]');await see('#intro [data-episode-eye]');
  assert.match(await p.locator('#intro').innerText(),/关羽[\s\S]*将要渡江/);
  await click('#intro [data-story-proof]');await see('#chapter mark');
  assert.match(await p.locator('#chapter mark').first().innerText(),/宋忠/);
  await click('.roomHead [data-act=close]');await click('#intro [data-episode-eye]');
  assert.ok(at('episode=letter-1-0'));await click('[data-episode-return]');
  await see('[data-view="0"][aria-pressed=true]');
  assert.ok(at('step=1'));
  await goto('stories=oldfriend&step=3');await click('#film [data-episode]');
  assert.ok(at('world=200'));await click('[data-episode-point]');
  assert.ok(at('world=208'));assert.ok(at('episode=oldfriend-2-1'));
  await click('[data-episode-return]');await see('[data-view="1"][aria-pressed=true]');
  await goto('world=208&actor=曹操');await click('nav [data-act=outings]');
  await see('.outingLead[data-choice=choice-5]');
  assert.match(await p.locator('.outingRoutes summary').innerText(),/帆从哪里来/);
  await click('.outingRoutes summary');await click('.outingRoutes button:first-of-type[data-read-episode=river-3]');
  await click('#intro [data-episode]');await click('.actorChoices [data-story-star]');
  await see('.starCopy [data-voice-pick="fire-1"]');await click('.starHead [data-exit]');
  await click('[data-episode-return]');await see('.sBridge');
  await goto('river=4&order=book');await click('#intro [data-episode]');await p.reload();
  await click('#intro [data-episode-return]');await see('.sBridge');assert.ok(at('order=book'));
  await goto('life=6');await click('#intro [data-episode]');
  await see('#yearMarks [data-near-scene=receipt]');await click('[data-episode-return]');await see('#intro [data-episode]');
  assert.ok(at('life=6'));
  const keys=await p.evaluate(()=>StoryMap.create(Annals,Object.fromEntries(SANGUO_DATA.locations.map(p=>[p.id,p])),null,null).pages.keys().toArray());
  for(const key of keys){
    await goto('world=208&episode='+key);
    await see('[data-episode-return]');
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const issues=await p.evaluate(()=>{
      const boxes=Array.from(document.querySelectorAll('#yearMarks .yearLabel'),e=>e.getBoundingClientRect());
      const overlapping=boxes.some((x,i)=>boxes.slice(i+1).some(y=>Math.min(x.right,y.right)>Math.max(x.left,y.left)+1&&Math.min(x.bottom,y.bottom)>Math.max(x.top,y.top)+1));
      return {wide:document.documentElement.scrollWidth>innerWidth+1,overlapping,empty:!boxes.length};
    });
    assert.deepEqual(issues,{wide:false,overlapping:false,empty:false},key+' '+JSON.stringify(issues));
  }
  await p.close();console.log(width,offline?'断网':'站点','两岸、换人、跨年、年图与原段往返及 45 种选读位置');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{
    for(const dims of [[390,844],[1440,900],[820,1180],[320,710,true]])await run(b,...dims);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
