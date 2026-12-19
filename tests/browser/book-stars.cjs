'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function test(browser,width,height,offline){
  const url=offline?file:root,errors=[];
  async function make(link){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:width===390?'no-preference':'reduce'});
    page.setDefaultTimeout(5900);
    page.on('pageerror',e=>errors.push(e.message));
    if(offline){
      await page.context().setOffline(true);
      page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    }
    await page.goto(link);
    return page;
  }
  const p=await make(url+'#world=224&actor=徐盛');
  const el=s=>p.locator(s).first(),hit=s=>el(s).click(),wait=s=>el(s).waitFor();
  const hash=()=>new URLSearchParams(new URL(p.url()).hash.slice(1));
  const sky=async name=>{
    await wait('#intro [data-book-read] mark');
    assert.equal(await el('#nameSky strong').textContent(),name);
    const good=await p.evaluate(()=>{
      const a=[...document.querySelectorAll('.bookOrbit button,.bookOrbit strong')].map(v=>v.getBoundingClientRect());
      return a.every((r,i)=>r.x>=0&&r.right<=innerWidth&&a.every((o,j)=>i===j||r.x>=o.right||r.right<=o.x||r.y>=o.bottom||r.bottom<=o.y))&&
        document.documentElement.scrollWidth<=innerWidth+1;
    });
    assert(good,'Names overlapped at '+width+' '+p.url());
  };
  await hit('#intro [data-hero]');await sky('徐盛');
  const original=hash().get('part');assert.equal(original,'reed-men-false-walls-and-storm');
  await hit('[data-book-peer=曹丕]');await sky('曹丕');
  assert.equal(hash().get('part'),original);
  const line=await el('#intro [data-book-read]').innerText();
  assert(await el('#track [data-book-land]').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
  await hit('#track [data-book-land]');await wait('#yearMarks [data-city=jingkou]');
  await wait('#intro [data-book-read] mark');
  assert.equal(await el('#intro [data-book-read]').innerText(),line);
  await hit('#intro [data-act=bookPeers]');await wait('#bookPeers [data-book-peer=徐盛]');
  await p.goBack();await wait('#intro .bookPlaces');
  assert(await el('#track').evaluate(t=>t.scrollWidth<=t.clientWidth+1));

  assert.equal(hash().get('land'),'1');
  assert.match(await el('.bookPlaces').innerText(),/叙述背景/);
  await p.reload();await hit('[data-book-place=jingkou]');await wait('#drawer .localHero');
  await p.goBack();await wait('#intro .bookPlaces');
  await hit('[data-hero-back]');await sky('徐盛');await hit('[data-hero-back]');await wait('[data-actor-back]');
  assert.equal(hash().get('actor'),'徐盛');
  await p.goto(url+'#world=198&hero=王粲');await sky('王粲');
  await hit('[data-book-read]');await wait('#chapter mark');
  assert.match(await el('#chapter mark').textContent(),/姓王/);
  const cold=await make(p.url());
  await cold.locator('#chapter mark').first().waitFor();
  assert.match(await cold.locator('#chapter mark').first().textContent(),/名粲/);
  await cold.locator('#drawer [data-act=close]').first().click();
  await cold.locator('#nameSky strong').waitFor();await cold.close();
  await p.goBack();await hit('[data-book-land]');await wait('[data-book-place=jiangxia]');
  assert.equal(await p.locator('[data-book-place]').count(),3);
  await hit('[data-act=bookDates]');await wait('#bookDates');
  assert.equal(await p.locator('[data-book-year]').count(),1);
  await hit('[data-book-year="208"]');await wait('#intro .overviewActions');assert.equal(hash().get('world'),'208');
  await hit('#intro .related');await wait('#bookDates');
  await p.goto(url+'#world=198&hero=吕布');await sky('吕布');
  await hit('[data-act=bookPeers]');await wait('#bookPeers');await el('#bookPeers input').fill('丁原');
  await hit('[data-book-peer=丁原]:visible');await sky('丁原');
  assert.equal(hash().get('part'),'baimenlou-decisions');
  await p.goBack();await wait('#bookPeers');assert.equal(await el('#bookPeers input').inputValue(),'丁原');
  await p.goBack();await wait('#intro [data-book-scene=plead]');await hit('[data-book-scene=plead]');
  await wait('.starBook[open]');assert.equal(hash().get('follow'),'bu');
  await p.reload();await hit('.starHead [data-exit]');await sky('吕布');
  await p.goto(url+'#world=208&hero=曹操');await sky('曹操');
  assert(+await el('#time').getAttribute('max')>460);
  await hit('[data-act=bookParts]');await el('#bookParts input').fill('白门楼');
  assert((await p.locator('#bookParts [data-book-part]').count())<=5);
  await hit('#bookParts [data-book-part]');await sky('曹操');
  const step=+await el('#time').inputValue();
  await hit('#track [data-act=next]');assert.equal(+await el('#time').inputValue(),step+1);
  await hit('#track [data-act=prev]');assert.equal(+await el('#time').inputValue(),step);
  await p.goto(url+'#world=219&hero=马忠');await sky('马忠');
  assert.equal(await el('#time').getAttribute('max'),'6');
  await hit('.nameBranch');await hit('#bookParts [data-scope="1"]');await hit('#bookParts [data-book-part]');await sky('马忠');
  assert.equal(await el('#time').getAttribute('max'),'25');
  assert.match(await el('.nameBranch').textContent(),/蜀军/);
  await p.reload();await sky('马忠');assert.equal(await el('#time').getAttribute('max'),'25');
  await hit('#intro [data-refs]');await wait('#concordance .citation mark');
  assert.match(await el('#concordance').textContent(),/潘璋部将|蜀军将领/);
  await p.goto(url+'#world=200&open=people');await el('#nameIndex input').fill('郭图');
  await hit('#nameIndex [data-refs]');await hit('#drawer [data-hero]');await sky('郭图');
  await p.goto(url+'#world=280&hero=孙皓');await sky('孙皓');await hit('[data-act=bookDates]');
  await wait('#bookDates');assert.equal(await p.locator('[data-book-year]').count(),2);
  await p.goto(url+'#world=198&hero=王垕');await sky('王垕');assert(await el('#track').isHidden());
  await hit('#intro [data-book-land]');await wait('#intro .bookPlaces');await wait('#intro [data-book-read] mark');
  await hit('#intro [data-book-land]');await sky('王垕');
  await p.goto(url+'#world=198&hero=曹操&part=not-real');await wait('#intro .overviewActions');
  await hit('nav [data-act=castShelf]');await wait('#nameIndex');
  assert.equal(await el('#drawer [data-starscene]').getAttribute('data-starscene'),'plead');
  assert.deepEqual(errors,[]);
  console.log('原著片段、同篇换人、按地读、跨年、在场与冷启动',width,offline?'断网':'站点');await p.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const profile of [[390,844],[1380,900],[820,1030],[320,685,true]])await test(browser,...profile)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
