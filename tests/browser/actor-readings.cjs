'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const {annual}=require('../../scripts/index-original.cjs');
const routes=[...annual.people.values()].flat().map(a=>[a.name,String(a.year),a.hash]);
async function test(b,width,height,offline=false){
  const errors=[],p=await b.newPage({viewport:{width,height},offline,reducedMotion:'reduce',hasTouch:width<900});
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message));
  const url=offline?file:site,hit=s=>p.locator(s).first().click(),see=s=>p.locator(s).first().waitFor();
  const go=async hash=>{await p.goto(url+'#'+hash);await see('.actorHeading')};
  const get=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  await go('world=208&actor=刘备');
  await hit('#intro [data-year-reading]');
  await see('#nameSky');assert.equal(get('part'),'zhaoyun-returns-adou');
  await hit('[data-book-land]');await see('.bookPlaces [data-city=changbanpo]');
  await hit('[data-hero-back]');await see('.annualStops [data-city=changbanpo]');
  await hit('#track [data-act=next]');assert.equal(get('site'),'hanjin');
  await hit('#intro [data-actor-scenes]');await see('.starBook[open]');assert.equal(get('stars'),'boat');
  await hit('.starHead [data-exit]');await see('.annualStops [data-city=hanjin]');
  await hit('#intro [data-act=bookParts]');
  const selected='#bookParts [aria-current]';
  await see(selected);assert.match(await p.locator(selected).innerText(),/第 14 段[\s\S]*汉津相问/);
  await hit(selected);await see('#intro [data-book-read]');
  assert.equal(get('within'),'42.14');assert.equal(get('witness'),'boat');assert.equal(get('inYear'),'1');
  const reading=p.url();await p.reload();await hit('#track [data-act=bookParts]');
  assert.match(await p.locator(selected).innerText(),/第 14 段/);
  await hit(selected);await p.locator('#drawer').waitFor({state:'hidden'});
  assert.equal(p.url(),reading);await hit('#intro [data-hero-back]');await see(selected);
  await hit('#drawer [data-act=close]');await p.locator('#drawer').waitFor({state:'hidden'});
  await hit('#track [data-act=next]');assert.equal(get('site'),'xiakou');
  await hit('#intro [data-year-reading]');assert.equal(get('part'),'xiakou-jiangxia-divided-defense');
  await go('world=185&actor=皇甫嵩');
  await hit('#intro [data-act=bookParts]');await see('.readingOrigin');
  assert.equal(get('world'),'185');
  assert.equal(await p.locator('#bookParts [aria-current]').count(),0);
  assert.match(await p.locator('#bookParts').innerText(),/192 年图/);
  await p.reload();await see('.readingOrigin');
  await hit('#bookParts [data-brief]:has-text("192 年图")');
  await see('#nameSky');assert.equal(get('world'),'192');
  await hit('[data-hero-back]');await see('.readingOrigin');assert.equal(get('world'),'185');
  await go('world=222&actor=陆逊');assert.match(await p.locator('[data-actor-scenes]').innerText(),/江东/);
  const all=width===320||width>1000;
  const inspected=await p.evaluate(async rows=>{
    const failed=[],frame=()=>new Promise(r=>requestAnimationFrame(r));
    for(const [name,year,hash] of rows){
      if(location.hash.slice(1)!==hash){
        const moved=new Promise(res=>addEventListener('hashchange',res,{once:true}));
        location.hash=hash;await moved;
      }
      await frame();await frame();
      const e=document.getElementById('intro');
      if(!e.querySelector('.actorHeading')?.textContent.startsWith(name))failed.push([hash,'name']);
      const reading=e.querySelector('[data-year-reading]');
      if(reading&&(reading.dataset.hero!==name||reading.dataset.heroYear!==year))failed.push([hash,'year']);
      if(e.scrollWidth>e.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1)failed.push([hash,'width']);
      if(e.querySelectorAll('.actorChoices button').length>2)failed.push([hash,'actions']);
    }
    return {count:rows.length,failed};
  },routes.filter(([,y])=>all||['185','198','208','219','245'].includes(y)));
  assert.deepEqual(inspected.failed,[]);assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点',inspected.count,'史事与同地选读、跨地预告、未定年目录和换年返回');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{for(const args of [[390,844],[320,708,true],[820,1080],[1366,800]])await test(b,...args)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
