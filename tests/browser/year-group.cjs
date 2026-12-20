'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {annual,model,events,sources}=require('../../scripts/index-original.cjs');
const thread=require('../../site/atlas-thread').create(model,events,window.SANGUO_DATA.locations);
const tracks=require('../../site/person-track').create(annual,model,thread);
const groups=require('../../site/year-group').create(tracks,n=>sources.includes(n));
const base=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const names=[...new Set([...annual.people.keys(),...model.byName.keys()])];
const scenarios=[[190,'洛阳百姓.曹操.曹仁',3]];
for(let y=184;y<=280;y++){
  const available=names.filter(n=>groups.index(n).get(y)?.some(a=>a.id));
  if(available.length<2)continue;
  let most=new Set(),list=[];
  for(const n of available){
    const site=groups.index(n).get(y)[0].id;
    if(!most.has(site)&&list.length<4){list.push(n);most.add(site)}
  }
  const first=[...new Set([...list,...available])].slice(0,4);
  const sets=new Set([first.join('.'),available.slice(-4).join('.')]);
  for(const s of sets)scenarios.push([y,s,groups.choose(s.split('.'),y).count]);
}
async function run(b,width,height,offline=false){
  const errors=[],src=offline?file:base;
  const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<900,reducedMotion:offline?'reduce':'no-preference'});
  p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const hash=key=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(key);
  const url='world=208&co=刘备.曹操.孙权';
  await p.goto(src+'#world=198&find=公元２０８年劉備、曹操、孫權分別在哪裡？');
  await hit('#results [data-co]');await see('#yearMarks [data-co-read="2"]');
  assert.equal(hash('world'),'208');
  assert.equal(hash('co'),'刘备.曹操.孙权');
  assert.deepEqual(await p.locator('#yearMarks .yearPlace').allInnerTexts(),['新野','宛城','柴桑']);
  await hit('[data-co-quote="40.19"]');await see('#drawer mark');
  assert.equal(await p.locator('#drawer mark').count(),2);
  await p.reload();await see('#drawer mark');assert.equal(await p.locator('#drawer mark').count(),2);
  await hit('#drawer [data-act=close]');await p.locator('#drawer').waitFor({state:'hidden'});
  await hit('#intro [data-co-select="0"]');await hit('#coEntries [data-scope="1"]');await hit('[data-co-key=crowd]');
  await see('#yearMarks [data-city=fancheng]');
  assert.equal(hash('pick'),'crowd._._');
  await hit('#yearMarks [data-co-read="0"]');await see('[data-story-return]');
  assert.equal(hash('scene'),'crowd');assert.equal(hash('role'),'liu');
  await hit('[data-story-return]');await see('#intro [data-co-read="0"]');
  assert.equal(hash('pick'),'crowd._._');
  await see('#yearMarks [data-co-read="2"]');
  assert.deepEqual(await p.locator('#yearMarks .yearPlace').allInnerTexts(),['樊城','宛城','柴桑']);
  await p.goto(src+'#'+url);
  await hit('#track [data-act=next]');await see('#intro .missing');
  assert.equal(hash('world'),'211');await see('#yearMarks [data-city=tongguan]');
  assert.equal(await p.locator('#yearMarks [data-co-read]').count(),2);
  await hit('#track [data-act=prev]');await see('#intro [data-co-quote]');
  await hit('#track [data-act=coYears]');await see('#coEntries');
  await at('#coEntries input').fill('218');await hit('[data-co-jump="218"]');
  await p.waitForFunction(()=>location.hash.includes('world=218'));
  await p.goto(src+'#world=224&co=徐盛.曹丕');
  await see('#yearMarks [data-city=jianye]');
  await hit('#yearMarks [data-co-read="0"]');await see('[data-actor-back]');
  assert.equal(hash('actor'),'徐盛');await hit('[data-actor-back]');await see('[data-co-back]');
  assert.equal(hash('co'),'徐盛.曹丕');
  await p.goto(src+'#world=208&co=刘琮.曹操.关羽.刘备');
  await hit('[data-co-quote]');await see('#drawer mark');
  assert.equal(await p.locator('#drawer mark').count(),3);
  await hit('#drawer [data-act=close]');await p.locator('#drawer').waitFor({state:'hidden'});
  await p.goto(src+'#world=280&co=刘备.曹操.孙权');
  await see('#intro .missing');assert.equal(await p.locator('#yearMarks').isVisible(),false);
  await hit('#track [data-act=prev]');await see('#yearMarks [data-co-read]');
  await p.goto(src+'#world=200&co=曹操.袁绍&pick=annal.annal');
  await see('#yearMarks [data-city=wuchao] em');
  assert.match(await at('#yearMarks [data-city=wuchao]').innerText(),/乌巢 · 粮屯/);
  assert.match(await at('#intro [data-co-read="1"]').innerText(),/乌巢 · 粮屯/);
  assert.equal(await p.locator('#yearMarks [data-origin]').count(),0);
  await hit('[data-co-select="1"]');await hit('[data-co-key=refuse]');
  await see('#yearMarks [data-origin="演"]');
  assert.deepEqual(await p.locator('#yearMarks [data-co-read]').evaluateAll(rows=>rows.map(b=>b.dataset.origin)),['史','演']);
  assert.deepEqual(await p.locator('#yearMarks .yearPlace').allInnerTexts(),['官渡']);
  await hit('#yearMarks [data-origin="演"]');await see('[data-story-return]');
  await hit('[data-story-return]');await see('#yearMarks [data-origin="演"]');
  await hit('#yearMarks [data-origin="史"]');await see('.actorLocation');
  await hit('[data-actor-back]');await see('#yearMarks [data-origin="史"]');
  await p.goto(src+'#world=200&pair=袁绍.曹操&when=y200');await see('.pairAction');
  assert.match(await at('.pairAction').innerText(),/乌巢 · 粮屯/);
  await hit('#yearMarks [data-actor=袁绍]');await see('.actorLocation');
  assert.match(await at('.actorLocation').innerText(),/乌巢 · 粮屯/);
  const tests=width===320||width===1440?scenarios:scenarios.filter(([y])=>[198,208,219,224,228,234,263,280].includes(y));
  const failures=await p.evaluate(async samples=>{
    const wait=()=>new Promise(requestAnimationFrame),fail=[];
    for(const [y,names,n] of samples){
      location.hash='world='+y+'&co='+encodeURIComponent(names);
      await wait();scrollTo(0,0);await wait();
      const mark=[...document.querySelectorAll('#yearMarks:not([hidden]) [data-co-read]')];
      if(mark.length!==n)fail.push([y,names,'数量',mark.map(m=>m.innerText)]);
      if(document.documentElement.scrollWidth>innerWidth+1)fail.push([y,names,'横向溢出']);
      for(const el of document.querySelectorAll('#yearMarks:not([hidden]) button')){
        const r=el.getBoundingClientRect(),x=r.x+r.width/2,yc=r.y+r.height/2;
        const actual=document.elementFromPoint(x,yc);
        if(actual!==el)fail.push([y,names,el.innerText,actual?.outerHTML.slice(0,50)]);
      }
    }
    return fail;
  },tests);
  console.log(width,offline?'离线':'站点',tests.length,'组',failures.length,'异常',failures.slice(0,6));
  assert.deepEqual(failures.slice(0,2),[]);assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const s of [[320,608,true],[390,844],[820,1100],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
