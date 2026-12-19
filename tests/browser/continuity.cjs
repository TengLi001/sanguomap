// Start preview.py and build-atlas.cjs first. Uses a disposable profile, never a personal browser.
const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {leaves}=require('../../site/collation');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const site=new URL('atlas.html',base).href;
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const errors=[];
async function open(browser,width,height,offline=false){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',offline});
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  if(offline)page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Offline request '+r.url())});
  return page;
}
async function series(browser,width,height,offline){
  const p=await open(browser,width,height,offline);
  const base=offline?file:site;
  const click=selector=>p.locator(selector).first().click();
  const see=selector=>p.locator(selector).first().waitFor({state:'visible'});
  for(const leaf of leaves){
    await p.goto(base+'#world='+leaf.year);
    await click('#intro [data-act=events]');
    await click('[data-collate="'+leaf.id+'"]');
    assert.ok(p.url().endsWith('open=year.study-'+leaf.id),p.url());
    assert.equal(await p.locator('#drawer').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    await click('[data-literal]');
    await see('#chapter mark');
    assert.equal(await p.locator('#chapter mark').innerText(),leaf.quote);
    assert.equal(await p.locator('.leafPage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    if(leaf.id==='gate'){
      await p.reload();
      await see('#chapter mark');
      await p.goBack();await see('[data-literal]');
      await p.goForward();await see('#chapter mark');
    }
    await click('.roomHead [data-act=pop]');
    await see('[data-literal]');
    await click('#drawer [data-act=close]');
    await p.locator('#drawer').waitFor({state:'hidden'});
    assert.equal(p.url(),base+'#world='+leaf.year);
  }
  await p.goto(base+'#world=219&vs=209&lens=jiangling');
  await click('[data-act=chronicle]');
  await click('.intervalStrip [data-date="210"]');
  await click('[data-collate=loan]');
  await p.reload();await see('[data-literal=loan]');
  await click('#drawer [data-act=pop]');await see('.rulingHead');
  await click('#drawer [data-act=pop]');await see('.intervalStrip');
  await click('#drawer [data-act=close]');await see('#changes');
  await p.goto(base+'#world=209&open=study-gate');
  await click('[data-event=e168]');
  await click('[data-who="周瑜"]');
  await click('[data-cast=return]');
  await see('[data-who="周瑜"]');
  await click('#drawer [data-act=pop]');await see('[data-literal=gate]');
  await p.goto(base+'#read=54.5');
  await see('#c054-p005');
  if(await p.locator('[data-act=names]').isVisible())await click('[data-act=names]');
  await click('[data-chapter-study=loan]');await see('[data-literal=loan]');
  await p.goBack();await see('#c054-p005');
  await p.goto(base+'#world=208&open=case-fire');
  for(const k of [0,2,'check'])await click('[data-fragment="'+k+'"]');
  await see('.finding');
  for(const k of [3,1,'check'])await click('[data-fragment="'+k+'"]');
  await see('[data-sheet-next]');
  await p.reload();await see('[data-sheet-next]');
  await click('.proofLinks [data-ref]');await see('#c049-p034');
  await click('.roomHead [data-act=pop]');await see('[data-sheet-next]');
  for(const k of ['again',4,0,'check'])await click('[data-fragment="'+k+'"]');
  await click('[data-sheet-next]');
  await see('[data-sheet="gate"]');
  await p.goto(base+'#world=208&find='+encodeURIComponent('208 劉備 曹操 孫權'));
  await click('.parallelText [data-starhit=news]');await see('.starBook');
  await p.goBack();await see('.parallelText');
  await p.locator('#query').fill('云长和孟德');
  await click('[data-with-person]');
  await see('#cast [data-cast=clear]');
  await click('[data-cast=return]');await see('[data-with-person]');
  await p.goto(base+'#world=209&open=proof-__proto__-199');
  await see('#intro [data-act=events]');
  assert.equal(await p.locator('#drawer').isVisible(),false);
  await p.close();
  console.log('通过',width,height,offline?'单文件断网':'站点');
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{
    for(const size of [[390,844,false],[820,1024,false],[1440,900,false],[375,812,true]])await series(browser,...size);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(error=>{console.error(error,errors);process.exitCode=1});
