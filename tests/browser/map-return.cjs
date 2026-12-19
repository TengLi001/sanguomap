'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const fs=require('node:fs'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const portable=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const land='198&hero=吕布&part=baimenlou-decisions&land=1',river='219&at=fancheng&along=han&banks=hanshui';
const samples=['198','198&actor=吕布','198&scene=plead&role=bu','198&hero=吕布&part=baimenlou-decisions',
  land,'210&hero=周瑜&part=zhouyu-final-journey-to-baqiu&land=1','219&actor=关羽','217&turn=jing-upper',
  '208&turn=banks-quan','198&at=xiapi','208&pair=关羽.曹操&when=pass',
  '224&hero=徐盛&with=曹丕&part=reed-men-false-walls-and-storm','208&co=刘备.曹操.孙权&pick=crowd._._',
  '208&hero=曹操','208&turn=fire',river];
async function run(b,profile,width,height,offline=false){
  const errors=[],home=offline?portable:base,url=offline?portable:base+'atlas.html';
  const next=async c=>{
    const p=await c.newPage();
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7200);
    if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    return p;
  };
  const opts={viewport:{width,height},offline,hasTouch:width<=820,reducedMotion:width===390?'no-preference':'reduce'};
  // A file: origin cannot be exported with storageState. Reopen an actual
  // temporary Chrome profile for the portable reader.
  const open=state=>offline?chromium.launchPersistentContext(profile,{...opts,channel:'chrome',headless:true}):b.newContext({...opts,storageState:state});
  let c=await open(),p=await next(c);
  const see=s=>at(s).waitFor(),at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click();
  const hash=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const resume=async expected=>{
    // Destroy session history and in-memory caches, retain only the same profile's stored data.
    const state=offline?undefined:await c.storageState();
    await c.close();c=await open(state);p=await next(c);await p.goto(home);
    const entry='#welcome-resume>.welcome-resume';
    await see(entry);assert.match(await at(entry).innerText(),expected);
    await hit(entry);
  };
  await p.goto(url+'#world='+land);await see('#intro [data-book-read] mark');
  if(width>=831){
    for(const sample of samples){
      await p.goto(url+'#world='+sample);await frame();
      assert(await at('#track').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1&&e.offsetHeight>0&&
        document.documentElement.scrollWidth<=innerWidth+1),width+' '+sample);
    }
    await p.goto(url+'#world='+land);await see('#intro [data-book-read] mark');await frame();
    const pos=()=>at('#intro').evaluate(e=>e.scrollTop);
    assert.equal(await pos(),0);
    if(width===900){
      await p.mouse.move(141,358);await p.mouse.wheel(0,500);
      await p.waitForFunction(()=>document.querySelector('#intro').scrollTop>120);
      const top=await pos();
      await hit('#intro [data-book-peer=刘备]');await see('[data-witness][aria-current]');await frame();
      assert.equal(hash('hero'),'刘备');assert.equal(await pos(),0);
      await p.goBack();await see('#intro [data-book-read] mark');await frame();
      assert.equal(hash('hero'),'吕布');assert(Math.abs(await pos()-top)<3);
      await hit('#track [data-act=next]');await frame();
      assert.notEqual(hash('part'),'baimenlou-decisions');assert.equal(await pos(),0);
    }
  }
  await p.goto(url+'#world=219&scene=ill&role=xun');await see('#yearMarks [data-story-person=meng]');
  await resume(/夜探陆口 · 陆逊/);await see('#yearMarks [data-story-person=meng]');
  await p.evaluate(()=>Leaf.set('19.44',.43));
  await hit('#yearMarks [data-story-person=meng]');await hit('#intro [data-story-proof]');await see('#chapter mark');
  assert.equal(await p.evaluate(()=>Leaf.last().ref),'19.44');
  await resume(/第75回第14段/);await see('#chapter mark');
  assert.equal(hash('role'),'meng');
  assert.equal(await p.evaluate(()=>Leaf.last().ref),'19.44');
  await hit('.roomHead [data-act=close]');await see('#yearMarks [data-story-star=meng]');
  await p.goto(url+'#world='+river);await see('#vicinity .waterPin');
  await resume(/汉水沿线/);await see('#vicinity .waterPin');
  assert.equal(hash('at'),'fancheng');assert.equal(hash('banks'),'hanshui');
  await p.goto(url+'#world=208&turn=banks-quan');await hit('#intro [data-choice=choice-2]');
  await hit('[data-choice=choice-2-2]');await see('.choiceThen');
  await resume(/先派人渡江议和/);await see('.choiceAgain');assert.equal(hash('open'),'choice-2.choice-2-2');
  await hit('.choiceAgain');await hit('[data-choice=choice-2-1]');await hit('.choiceQuote');await see('#chapter mark');
  await resume(/第44回第18段/);await see('#chapter mark');
  assert.equal(await at('#chapter mark').textContent(),'便將此劍賜周瑜');
  await hit('.roomHead [data-act=pop]');await see('.choiceAgain');
  assert.match(await at('.oneChoice h3').innerText(),/交剑给周瑜/);
  assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','长短篇年尺、换人、陆口读原文、汉水沿线、柴桑两案五次重开');
  await c.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-reopen-'));
  try{for(const a of [[900,610],[390,844],[320,660,true],[1280,720],[820,1100],[1440,900]])await run(b,profile,...a)}
  finally{await b.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
