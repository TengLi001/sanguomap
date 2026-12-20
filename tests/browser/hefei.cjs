'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
async function run(browser,width,height,offline=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900,offline,reducedMotion:offline?'reduce':'no-preference'});
  const errors=[];
  p.setDefaultTimeout(6500);p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const el=s=>p.locator(s).filter({visible:true}).first(),hit=s=>el(s).click(),see=s=>el(s).waitFor();
  const read=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const go=hash=>p.goto((offline?file:site)+'#world='+hash);
  async function view(n){
    await see('.inkDiagram[data-eye="'+n+'"]');
    assert(read('open').endsWith('sketch-hefei-'+n));
    assert.equal(await el('[data-see-sketch="'+n+'"]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(await p.locator('.inkPin').allTextContents(),n===1?['凌统↗','孙权↗']:['张辽↗','孙权↗']);
    const overlap=await p.evaluate(n=>{
      const q=s=>document.querySelector(s),box=e=>e.getBoundingClientRect();
      const a=box(q('.inkDiagram')),buttons=[...document.querySelectorAll('.inkPin')].map(box);
      const overlaps=(b,c)=>Math.min(b.right,c.right)-Math.max(b.left,c.left)>1&&Math.min(b.bottom,c.bottom)-Math.max(b.top,c.top)>1;
      const labels=[...document.querySelectorAll('.scene'+n+' text,.inkTown')].map(box);
      const invalid=b=>b.left<a.left||b.right>a.right||b.top<a.top||b.bottom>a.bottom||b.height<29||labels.some(l=>overlaps(b,l));
      return q('#drawer').scrollWidth>q('#drawer').clientWidth+1||overlaps(...buttons)||buttons.some(invalid);
    },n);
    assert.equal(overlap,false,'图签 '+width+'/'+n);
    if(offline)assert.equal(await el('.inkAdvance').evaluate(e=>getComputedStyle(e).animationName),'none');
  }
  await go('215');await hit('#intro [data-sketch]');await view(0);
  await hit('.inkPin[data-actor=张辽]');await see('[data-actor-back]');assert.equal(read('actor'),'张辽');
  await hit('[data-actor-back]');await view(0);
  await hit('[data-see-sketch="1"]');await view(1);
  await hit('.inkPin[data-actor=孙权]');await see('[data-actor-back]');assert.equal(read('site'),'xiaoyaojin');
  await hit('[data-actor-back]');await view(1);await hit('.inkRead');await see('#chapter mark');
  assert.match(await el('#chapter mark').textContent(),/橋南已拆/);
  await p.goBack();await view(1);
  await hit('.geoStudy [data-co]');await see('[data-co-back]');await see('#yearMarks [data-city=xiaoyaojin]');
  assert.deepEqual(await p.locator('#yearMarks .yearPlace').allInnerTexts(),['合肥','逍遥津']);
  await hit('[data-co-back]');await view(1);
  await hit('[data-see-sketch="2"]');await view(2);await p.reload();await view(2);
  await hit('.inkPin[data-hero=孙权]');await see('[data-hero-back]');
  assert.equal(read('within'),'67.29');assert.equal(read('hero'),'孙权');
  await hit('[data-hero-back]');await view(2);
  await go('215&at=hefei');await hit('#intro .sketchWord');await view(0);
  await go('215&at=xiaoyaojin');await hit('#intro .sketchWord');await view(1);
  await go('215&open=event-e229');await hit('#body .sketchWord');await view(2);
  await go('208&open=read-67-29');await see('#chapter #c067-p029');
  if(await p.locator('.roomFoot [data-act=names]').isVisible())await hit('.roomFoot [data-act=names]');
  await hit('#leafPlaces [data-sketch]');await view(2);
  assert.equal(read('at'),'xiaoyaojin');await hit('#drawer [data-act=close]');await see('#chapter #c067-p029');
  assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','年图、合肥、津北、两种进退、史事与演义换人、同图、回读');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{for(const args of [[390,844],[320,680,true],[820,1080],[1366,800]])await run(b,...args)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
