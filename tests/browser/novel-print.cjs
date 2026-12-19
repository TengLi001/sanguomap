'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function test(browser,width,height,offline){
  const url=offline?file:root,errors=[];
  let requests=0;
  const make=async hash=>{
    const p=await browser.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
    p.setDefaultTimeout(6000);
    p.on('pageerror',e=>errors.push(e.message));
    if(offline)await p.context().setOffline(true);
    p.on('request',r=>{
      if(offline&&/^https?:/.test(r.url()))errors.push(r.url());
      if(r.url().endsWith('source.txt'))requests++;
    });
    await p.goto(url+hash);
    return p;
  };
  const p=await make('#world=198&open=people');
  const el=s=>p.locator(s).first(),wait=s=>el(s).waitFor(),hit=s=>el(s).click();
  const args=()=>new URLSearchParams(new URL(p.url()).hash.slice(1));
  await el('#nameIndex input').fill('士孙瑞');
  await p.locator('#nameIndex .choiceRows').filter({hasText:'士孙瑞'}).waitFor();
  await el('#nameIndex input').fill('仆射士孙瑞');await wait('[data-whole]');
  assert.equal(requests,0);
  if(width===390){
    await p.route('**/source.txt',route=>route.abort(),{times:1});
    await hit('[data-whole]');await hit('[data-print-retry]');
  }else await hit('[data-whole]');
  await wait('#printLedger .citation mark');
  assert.equal(await p.locator('#printLedger .citation').count(),1);
  assert.equal(await el('#printLedger .citation mark').textContent(),'仆射士孙瑞');
  await hit('#printLedger .citation');await wait('#chapter mark');
  assert.equal(await el('#chapter mark').textContent(),'僕射士孫瑞');
  await p.reload();await wait('#chapter mark');await hit('#drawer [data-act=pop]');
  await wait('#printLedger .citation mark');
  const again=requests;
  await p.goto(url+'#world=198&find=带来洞主');
  await wait('#results [data-hero=带来洞主]');
  await hit('#results .profileMore summary');
  await hit('#results [data-whole]');await wait('#printLedger .citation mark');
  assert.equal(requests,again);
  assert.match(await el('.choicePager').textContent(),/1–4 \/ 6/);
  await hit('[data-sample]');await wait('#intro [data-book-read] mark');
  assert.equal(args().get('sample'),'90.3.85.4');
  assert.equal(args().has('hero'),false);
  assert.match(await el('.bookPlaces').textContent(),/银坑洞/);
  assert.match(await el('[data-act=bookDates]').textContent(),/225/);
  const copy=await make(new URL(p.url()).hash+'&open=read-90-3');
  await copy.locator('#chapter mark').first().waitFor();
  assert.equal(await copy.locator('#chapter mark').first().textContent(),'帶來洞主');
  await copy.locator('#drawer [data-act=close]').click();
  await copy.locator('#intro [data-book-read] mark').waitFor();await copy.close();
  await hit('[data-book-land]');await wait('#nameSky [data-book-peer]');
  await hit('#nameSky [data-book-peer=孟获]');await wait('#intro [data-book-read] mark');
  assert.equal(args().get('hero'),'孟获');assert.match(args().get('part'),/silver-cave/);
  await hit('[data-hero-back]');await wait('#nameSky [data-book-peer=孟获]');
  await hit('[data-hero-back]');await wait('#printLedger .choiceRows mark');
  await hit('#printLedger [data-page="1"]');await hit('#printLedger [data-ref]');
  await wait('#chapter mark');await p.goBack();await wait('#printLedger .choiceRows mark');
  assert.match(await el('#printLedger .choicePager').textContent(),/5–6 \/ 6/);
  await el('#printLedger input').fill('银坑洞');await wait('#printLedger mark');
  await hit('[data-sample]');await wait('#intro .bookPlaces');
  await hit('[data-hero-back]');await wait('#printLedger .choiceQuery');
  assert.equal(await el('#printLedger input').inputValue(),'银坑洞');
  await p.goto(url+'#world=198&find=九百&open=fullText');
  await p.getByText(/通查 120 回/).waitFor();
  assert.equal(await p.locator('#printLedger [data-sample]').count(),0);
  await p.goto(url+'#world=198&sample=90.3.99999.4');
  await wait('#intro .overviewActions');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(errors,[]);
  console.log('未收录写法 → 原句、地点、人物、同回纪事、查找位置',width,offline?'断网':'站点');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const size of [[390,844],[1440,900],[820,1110],[320,650,true]])await test(b,...size)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
