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
  const state='world=208&turn=banks-quan',base=src+'#'+state;
  await p.goto(base);
  await hit('#intro [data-choice=choice-2]');
  await see('.oneChoice [data-choice=choice-2-1]');
  await hit('.choiceQuote');await see('#chapter mark');
  assert.match(await at('#chapter mark').textContent(),/北軍不諳水戰/);
  await hit('#drawer [data-act=pop]');await hit('[data-choice=choice-2-1]');
  await see('.choiceAgain');assert.equal(key('open'),'choice-2.choice-2-1');
  await hit('.choiceQuote');await see('#chapter mark');await p.reload();await see('#chapter mark');
  assert.equal(await at('#chapter mark').textContent(),'便將此劍賜周瑜');
  await hit('#drawer [data-act=pop]');await hit('.choiceAgain');await hit('[data-choice=choice-2-2]');
  await see('.choiceThen');assert.match(await at('.oneChoice').innerText(),/先派人渡江/);
  assert.equal(key('open'),'choice-2.choice-2-2');
  if(offline)assert.equal(await p.locator('.oneChoice a').count(),0);
  else{
    await hit('.oneChoice a');await see('#journey-home');
    const check=async()=>{
      assert.equal(key('fromMap'),state);assert.equal(key('picks'),'002000000');
      assert.equal(key('step'),'2');
      assert.equal(await at('#journey-home').getAttribute('href'),'atlas.html#'+state);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    await check();
    // Hold the chapter open across a rapid refresh. An underlying guide
    // must not strip the reader from the address while fetch is in flight.
    let release;
    const delayed=new Promise(resolve=>{release=resolve});
    await p.route('**/reading/044.json*',async r=>{
      await delayed;await r.continue().catch(()=>{});
    },{times:1});
    await hit('.scene-source summary');await hit('.scene-source a');await see('#reader .journey-return');
    await see('#reader .reader-loading');
    assert.equal(key('r'),'44');assert.equal(key('p'),'c044-p018');
    assert.equal(key('fromMap'),state);
    const refresh=p.reload();release();await refresh;
    await see('#reader #c044-p018');
    await hit('#reader .journey-return');await see('#journey-home');await check();
    await hit('[data-spot=chaisang]');await see('.returnChibi');
    assert.equal(key('fromMap'),state);assert.equal(key('fromChibi'),'2x002000000');
    await p.reload();await hit('.returnChibi');await see('#journey-home');await check();
    await hit('a.full-reading');await hit('#app .journey-return');await see('#journey-home');await check();
    await hit('#journey-home');await see('#intro [data-choice=choice-2]');assert.equal(key('open'),null);
  }
  await p.goto(src+'#world=208&actor=孙权&open=outings');await hit('.outingLead[data-choice=choice-2]');
  await hit('.oneChoice [data-choice=choice-2-1]');await see('.choiceAgain');
  await hit('#drawer [data-act=close]');await see('.actorHeading');
  await p.waitForURL(url=>!url.hash.includes('open='));
  assert.equal(key('actor'),'孙权');
  for(const i of offline?[0,1,2,3,4,5,6,7,8]:[0,3,5,8]){
    await p.goto(base+'&open=choice-'+i);await see('.oneChoice [data-choice=choice-'+i+'-1]');
    const controls=await p.evaluate(()=>{
      const drawer=document.querySelector('#drawer');
      return [drawer.scrollWidth<=drawer.clientWidth+1,...[...drawer.querySelectorAll('.twoWays button')].map(el=>el.offsetHeight>=42)];
    });
    assert.deepEqual(controls,[true,true,true],width+' '+i);
    await hit('.oneChoice [data-choice=choice-'+i+'-1]');await hit('.choiceQuote');await see('#chapter mark');
  }
  assert.deepEqual(errors,[]);
  console.log(width,offline?'单文件':'网页','选、读、重选、带选择到九幕、回到原图');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const s of [[320,655,true],[390,844],[820,1080],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
