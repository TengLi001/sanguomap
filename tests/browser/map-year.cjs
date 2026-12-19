const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const file=pathToFileURL(resolve(__dirname,'../../artifacts/sanguomap.html')).href;
async function check(b,width,offline){
  const site=offline?file:new URL('atlas.html',base).href;
  const p=await b.newPage({viewport:{width,height:840},offline,reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message));
  const click=s=>p.locator(s).first().click();
  const see=s=>p.locator(s).first().waitFor({state:'visible'});
  const openSide=async()=>{
    if(!await p.locator('[data-leaf-year]').isVisible())await click('[data-act=names]');
    await see('[data-leaf-year]');
  };
  const fold=async()=>{if(await p.locator('[data-fold]').isVisible())await click('[data-fold]')};
  const value=s=>p.locator(s).inputValue();
  const go=async year=>{await p.goto(site+'#world='+year+'&read=120.45');await see('#chapter #c120-p045')};
  await go(280);await openSide();
  assert.equal(await value('[data-leaf-year]'),'280');
  await p.selectOption('[data-leaf-year]','279');
  await fold();
  await click('[data-ink-excerpt]');
  await p.selectOption('[data-pin]','jiangling');
  assert.equal(await value('[data-pin-year]'),'279');
  await p.selectOption('[data-pin-year]','280');
  await p.fill('.inkDialog textarea','卷末续记');
  await click('[data-save]');
  await openSide();
  await click('[data-map][aria-label*=江陵]');
  await see('[data-continue]');
  assert.ok(p.url().includes('world=279&at=jiangling&leaf=120.45'),p.url());
  await click('[data-continue]');
  await see('#chapter #c120-p045');
  assert.equal(await value('#choosePara'),'45');
  await click('[data-ink-excerpt]');
  assert.equal(await value('[data-pin-year]'),'280');
  assert.equal(await value('.inkDialog textarea'),'卷末续记');
  await p.fill('.inkDialog textarea','保留原来选的年份');
  await click('[data-save]');
  const saved=await p.evaluate(()=>Notebook.list());
  assert.equal(saved[0].year,280);
  assert.equal(saved[0].note,'保留原来选的年份');
  if(!offline){
    await click('.booktools a');
    await see('#reader #c120-p045');
    await click('[data-paper-ink]:visible');
    assert.equal(await value('[data-pin-year]'),'280');
    await p.selectOption('[data-pin-year]','279');
    await click('[data-dismiss]');
    await see('.inkConfirm:not([hidden])');
    await click('[data-no]');
    await click('[data-save]');
    assert.equal(await p.evaluate(()=>Notebook.list()[0].year),279);
  }
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('通过 · 跨年查图、关联摘句、来回修改与防误弃',width);
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{await check(b,1360,false);await check(b,360,true)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
