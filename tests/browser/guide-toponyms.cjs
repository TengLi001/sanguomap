'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const online=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(b,width,height,offline){
  const base=offline?file:online,issues=[];
  const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<=830,reducedMotion:width===390?'no-preference':'reduce'});
  p.on('pageerror',e=>issues.push(e.message));p.setDefaultTimeout(6500);
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  const el=s=>p.locator(s).filter({visible:true}).first(),hit=s=>el(s).click(),see=s=>el(s).waitFor();
  const get=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const land='#yearMarks [data-book-read]',places='#yearMarks .yearPlace',group='#layers [data-book-marks=next]';
  const layer=n=>'#layers [data-book-marks="'+n+'"]';
  await p.goto(base+'#world=221&hero=李意&with=陈震');
  await see(land);
  assert.deepEqual(await p.locator(places).allTextContents(),['成都','青城山']);
  await hit(land);await see('#chapter mark');await p.reload();await see('#chapter mark');
  assert.deepEqual(await p.locator('#chapter mark').allTextContents(),['陳震','成都','青城山']);
  await hit('.roomHead [data-act=close]');await hit(layer(0));await see('#yearMarks [data-book-place=qingcheng]');
  assert.equal(get('marks'),'0');
  await p.reload();await see('#yearMarks [data-book-place=qingcheng]');
  assert.deepEqual((await p.locator(places).allTextContents()).sort(),['巴郡','青城山']);
  await hit(layer(1));await hit('#yearMarks .yearPlace[data-city=qingcheng]');await see('#drawer .localHero');
  await p.goBack();await see(land);assert.equal(get('marks'),null);
  await p.goto(base+'#world=201&hero=刘备&with=袁尚&part=liubiao-welcomes-liubei');
  const list=[];
  for(let i=1;i<=4;i++){
    await see(group);
    await p.waitForFunction(page=>document.querySelector('[data-book-marks=next]').textContent.startsWith(page+' / '),i);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    list.push(...await p.locator(places).allTextContents());
    const accessible=await p.evaluate(()=>{
      const visible=[...document.querySelectorAll('#layers button,#yearMarks button')].filter(el=>el.offsetWidth>0);
      return visible.every(el=>{
        const {x,y,width,height}=el.getBoundingClientRect();
        return x>=0&&x+width<=innerWidth+1&&el.contains(document.elementFromPoint(x+width/2,y+height/2));
      });
    });
    assert.ok(accessible,p.url());
    if(i===3){
      await hit(land);await see('#chapter mark');
      const words=await p.locator('#chapter mark').allTextContents();
      assert.ok(words.includes('官渡'));await p.reload();await see('#chapter mark');
      assert.deepEqual(await p.locator('#chapter mark').allTextContents(),words);
      await hit('.roomHead [data-act=close]');await see(group);assert.equal(get('marks'),'3');
    }
    await hit(group);
  }
  assert.deepEqual(list,['荆州','青州','冀州','幽州','官渡','汝南','江东']);
  assert.equal(get('marks'),null);
  await p.goto(base+'#world=201&hero=刘备&part=liubiao-welcomes-liubei&land=1');
  await hit(layer(1));await see(land);assert.equal(get('marks'),'1');
  await hit(land);await see('#chapter mark');assert.ok((await p.locator('#chapter mark').allTextContents()).length>=2);
  await p.goBack();await hit('[data-book-land]');await see('#nameSky strong');
  assert(!await p.locator('#layers').isVisible());await hit('[data-book-land]');await see(land);
  await p.goto(base+'#world=224&hero=徐盛&with=曹丕&part=reed-men-false-walls-and-storm');
  await see('[data-book-place=jingkou]');assert(!await p.locator('#layers').isVisible());
  await p.goto(base+'#world=224');await see('[data-layer=realm]');
  assert(!await p.locator(layer(0)).isVisible());
  assert.deepEqual(issues,[]);await p.close();
  console.log(width,offline?'断网':'站点','原文地名、导读背景、合读四组、冷开与单人星图');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const dim of [[320,690,true],[390,844],[820,1110],[1440,910]])await run(b,...dim)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
