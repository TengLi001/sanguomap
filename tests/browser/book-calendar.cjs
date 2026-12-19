'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(b,width,height,offline=false){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,offline,reducedMotion:offline?'reduce':'no-preference'});
  const src=offline?file:site,errors=[];
  p.setDefaultTimeout(8100);p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),see=s=>at(s).waitFor(),hit=s=>at(s).click();
  const parameters=()=>new URLSearchParams(new URL(p.url()).hash.slice(1)),key=k=>parameters().get(k);
  const time=async (year,via,kind)=>{
    await see('#intro .bookOverline [data-act=bookDates]');
    assert.equal(+key('world'),year);
    assert.equal(key('via'),via?String(via):null);
    const source=await at('#intro [data-act=bookDates]').innerText();
    assert(source.includes(String(year))&&source.includes(kind),source);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  const city=async id=>{await hit('#intro [data-city="'+id+'"]');await see('#cityEvents');return at('#drawerTitle').innerText()};
  const close=async()=>{await hit('#drawer [data-act=close]');await p.locator('#drawer').waitFor({state:'hidden'})};
  await p.goto(src+'#world=198&hero=王粲&part=jingzhou-council&land=1');
  await time(208,198,'同回纪事');
  assert.match(await at('#legend').innerText(),/208.*同回纪事/);
  assert.equal(await city('xiangyang'),'襄阳 · 208 年');
  await see('#cityEvents [data-actor=刘琮]');
  await p.reload();await see('#cityEvents [data-actor=刘琮]');await close();
  if(!offline){
    const href=new URL(await at('#paper-switch').getAttribute('href'),p.url());
    const q=new URLSearchParams(href.hash.slice(1));
    assert.equal(q.get('y'),'208');assert.equal(q.get('l'),'xiangyang');
    await hit('#paper-switch');
    await p.waitForFunction(()=>document.querySelector('#atlas-jump')?.innerText.includes('←'));
    await p.reload();await p.waitForFunction(()=>document.querySelector('#atlas-jump')?.innerText.includes('←'));
    await hit('#atlas-jump');await time(208,198,'同回纪事');
    assert.equal(key('part'),'jingzhou-council');assert.equal(key('land'),'1');
  }
  await hit('[data-book-land]');await hit('#nameSky [data-book-peer=刘琮]');
  await time(208,198,'同回纪事');assert.equal(key('hero'),'刘琮');await hit('[data-hero-back]');
  await see('#nameSky [data-book-peer=刘琮]');await time(208,198,'同回纪事');
  await hit('#track [data-act=next]');await hit('#track [data-act=next]');
  assert.notEqual(key('world'),'198');assert.equal(key('via'),'198');
  await hit('[data-hero-back]');await see('.overviewActions');assert.equal(key('world'),'198');
  await p.goto(src+'#world=198&hero=周瑜&part=zhouyu-final-journey-to-baqiu&land=1');
  await time(210,198,'同篇选幕');
  await hit('[data-act=bookDates]');await see('#bookDates');
  await hit('[data-book-context="211"]');await time(211,198,'同回纪事');
  await p.reload();await time(211,198,'同回纪事');
  await hit('[data-hero-back]');await time(210,198,'同篇选幕');
  await p.goto(src+'#world=198&sample=90.3.85.4');
  await time(225,198,'同回纪事');await hit('#intro [data-book-read]');await see('#drawer mark');
  await p.reload();await see('#drawer mark');assert.equal(key('via'),'198');await close();
  await hit('[data-hero-back]');await see('.overviewActions');assert.equal(key('world'),'198');
  await p.goto(src+'#world=198&hero=徐盛&with=曹丕&part=reed-men-false-walls-and-storm');
  await time(224,198,'同回纪事');await see('.pairNames');
  await p.goto(src+'#world=280&hero=王粲&part=jingzhou-council&via=219');
  await time(208,219,'同回纪事');
  const scene='&hero=诸葛亮&part=';
  await p.goto(src+'#world=231'+scene+'liyan-demoted-lifeng-retained-three-years-rest&within=101.35&land=1');
  await time(231,null,'同回纪事');
  await p.goto(src+'#world=231'+scene+'jianxing-twelve-liushan-asks-peace&within=101.35&land=1&open=bookDates');
  await see('[data-book-stamp]');
  assert.equal(key('world'),'234');
  await hit('[data-book-stamp]');await see('#chapter mark');
  assert.match(await at('#chapter mark').innerText(),/建[興兴]十二年/);
  await p.goto(src+'#world=238&hero=司马懿&part=lisheng-visits-sima-feigned-deafness&within=106.24&land=1');
  await time(249,238,'同篇纪年');
  await hit('[data-act=bookDates]');await hit('[data-book-stamp]');
  await see('#chapter mark');await p.reload();
  assert.equal(await at('#chapter mark').innerText(),'嘉平元年');
  await p.goBack();await see('#bookDates');
  await hit('[data-book-context="238"]');await time(238,238,'同回纪事');
  await p.goto(src+'#world=264&hero=孙休&part=sunxiu-dies-sunhao-replaces-child-heir&within=120.1&land=1');
  await time(264,null,'导读标年');
  await hit('[data-act=bookDates]');await see('#bookDates');
  assert.match(await at('#drawer').innerText(),/回叙264年继位/);
  assert.equal(await at('[data-book-context="264"] span').evaluate(e=>getComputedStyle(e).color),'rgb(79, 64, 41)');
  for(const [part,year,sample,label] of [
    ['world=192&hero=李傕&part=emperor-demands&within=10.1&land=1&via=193','192',false,'后文参照'],
    ['world=198&hero=张绣&part=nanyang-siege-feint&within=17.25&land=1&via=197','198',true,'沿用前图'],
    ['world=264&hero=羊祜&part=yanghu-lukang-hunting-wine-medicine&within=120.7&land=1','264',true,'沿用前图']
  ]){
    await p.goto(src+'#'+part+'&open=bookDates');await see('[data-year-source]');
    const old=p.url();
    assert.match(await at('#drawer [data-book-context][aria-pressed=true]').innerText(),new RegExp(label));
    await hit('[data-year-source]');await see('#intro [data-hero-back]');
    assert.equal(key('world'),year);
    assert.equal(!!key('sample'),sample);
    assert.match(await at('#intro [data-hero-back]').innerText(),/读图年份/);
    await hit('#intro [data-hero-back]');await see('[data-year-source]');
    assert.equal(p.url(),old);
  }
  await hit('[data-book-context="278"]');
  await time(278,264,'后文参照');
  assert.equal(key('hero'),'羊祜');assert.equal(key('within'),'120.7');
  await p.goto(src+'#world=208&hero=孙权&part=jiangdong-refuses-hostage&within=38.18&land=1');
  await time(202,208,'江东回叙');await hit('[data-act=bookDates]');
  await see('[data-book-context="203"]');
  assert.match(await at('#drawer').innerText(),/新野转到孙权/);
  await hit('[data-book-context="203"]');await time(203,208,'同篇纪年');
  await hit('[data-act=bookDates]');await hit('[data-book-stamp]');await see('#chapter mark');
  assert.match(await at('#chapter mark').innerText(),/建安八年/);
  await p.goto(src+'#world=215&hero=伏完&part=empress-fu-entrusts-mushun-letter&within=66.23&land=1');
  await time(214,215,'转叙许都');
  await hit('[data-act=bookDates]');await see('#bookDates');
  assert.match(await at('#drawer').innerText(),/伏皇后遇害/);
  await p.goto(src+'#world=200&scene=rain&role=zhang&trace=1');
  await see('#yearMarks [data-story-star=zhang]');
  assert.equal(key('world'),'199');
  assert.equal(await p.locator('#yearMarks .yearLabel.traceHere :is([data-story-person],[data-story-star])').count(),4);
  assert.deepEqual(errors,[]);
  console.log(width,offline?'离线':'站点','来路、换人、换年、原句、合读与分享',offline?'':'含纸本');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const s of [[320,690,true],[390,844],[820,1024],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
