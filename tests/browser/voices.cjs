// A shared scene has no in-memory course, search or history behind it.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {byPage}=require('../../site/chronicle-voices');
global.window={};require('../../site/data');require('../../site/editorial');
const course=require('../../site/chronicle').create(window.SANGUO_DATA.locations);
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const offline=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
async function run(b,width,height,file,all){
  const url=file?offline:site;
  const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<980});
  if(file)await p.context().setOffline(true);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
  const click=sel=>p.locator(sel).first().click();
  const hash=()=>new URL(p.url()).hash;
  const base='#world=208&turn=fire';
  await p.goto(url+base+'&stars=sails&voices=fire-1');
  await p.waitForSelector('.twoVoices');
  assert.equal(await p.locator('.voiceNames [aria-pressed=true]').textContent(),'曹操');
  assert.equal(await p.locator('.starDot[aria-pressed=true] b').evaluate(b=>b.firstChild.textContent),'曹操');
  await click('.voiceQuote');await p.waitForSelector('.starDetail mark');
  assert.equal(await p.locator('.starDetail mark').textContent(),'公覆來降，此天助我也！');
  await p.keyboard.press('Escape');await click('.starHead [data-exit]');assert.equal(hash(),base);
  if(width===390){
    const trigger=await p.locator('#intro [data-voices]').boundingBox();
    const rail=await p.locator('#track').boundingBox();
    // Tall phones now share the year map's order: map, ruler, text.
    // Verify the actual first-screen hit target before scrolling.
    assert(trigger.y>=rail.y+rail.height&&trigger.height>=40&&trigger.y+trigger.height<=height);
    assert(await p.locator('#intro [data-voices]').evaluate(button=>{
      const r=button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }));
    await click('#intro [data-voices]');await p.waitForSelector('.twoVoices');
    await click('.starHead [data-exit]');assert.equal(hash(),base);
  }
  await click('#intro [data-act=events]');const underlay=hash();
  await click('#drawer [data-voices]');await click('.starDot[data-id=cao]');assert(hash().endsWith('voices=fire-1'));
  await p.reload();await p.waitForSelector('.twoVoices');await click('.starHead [data-exit]');
  await p.waitForSelector('#drawer[open]');assert.equal(hash(),underlay);
  await p.keyboard.press('Escape');await p.waitForSelector('#drawer[open]',{state:'hidden'});
  for(const [key,pair] of byPage){
    if(!all&&!['fire','grain','guest','home','fork','banks','handover','river','end'].includes(key))continue;
    const turn='#world='+course.find(key).year+'&turn='+key;
    await p.goto(url+turn);await click('#intro [data-voices="'+key+'"]');
    for(const i of [0,1]){
      if(i)await click('.twoVoices [data-voice-pick="'+key+'-1"]');
      const [id,name,quote,note]=pair.sides[i];
      assert.equal(hash(),turn+'&stars='+id+'&voices='+key+'-'+i);
      assert.equal(await p.locator('.voiceNames [aria-pressed=true]').textContent(),name);
      assert((await p.locator('.voiceQuote').textContent()).includes(quote));
      assert.equal(await p.locator('.twoVoices p').textContent(),note);
      assert.equal(await p.locator('.starDot[aria-pressed=true] b').evaluate(b=>b.firstChild.textContent),name);
      const clipped=await p.evaluate(()=>{
        const book=document.querySelector('.starBook');
        return [book.scrollWidth-book.clientWidth,[...document.querySelectorAll('.starDot b,.twoVoices button')].some(e=>{
          const box=e.getBoundingClientRect();
          return box.x<-1||box.right>innerWidth+1;
        })];
      });
      assert(clipped[0]<=1&&!clipped[1],key+'/'+i+' at '+width+' '+clipped);
      if(key==='banks')assert(!(await p.locator('.starStage').innerText()).includes('278'));
      if(all){await click('.voiceQuote');await p.waitForSelector('.starDetail mark');assert.equal(await p.locator('.starDetail mark').textContent(),quote);await p.keyboard.press('Escape')}
    }
    if(key==='home'){
      await click('.twoVoices [data-jump]');assert(!hash().includes('voices='));
      await click('.starCopy [data-voice-pick]');assert(hash().endsWith('voices=home-1'));
      await click('[data-next]');assert(!hash().includes('voices='));
    }
    await p.goBack();await p.waitForSelector('.starBook',{state:'detached'});assert.equal(hash(),turn);
  }
  assert.deepEqual(errors,[]);await p.close();console.log(width,file?'断网':'站点',all?'全书':'选读','通过');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const dims of [[390,844,false,true],[1366,768,false,false],[820,1080,false,false],[320,650,true,false]])await run(b,...dims)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
