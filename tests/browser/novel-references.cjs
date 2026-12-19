'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const base=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const portable='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const {token}=require('../../site/novel-references');
async function visit(b,width,height,offline){
  const url=offline?portable:base;
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
  if(offline)await p.context().setOffline(true);
  p.setDefaultTimeout(6200);
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const el=s=>p.locator(s).first(),click=s=>el(s).click(),see=s=>el(s).waitFor();
  const args=()=>new URLSearchParams(new URL(p.url()).hash.slice(1));
  const show=async()=>{
    await see('#concordance .citation mark');
    assert((await p.locator('.citation').count())<=4);
    assert(await p.locator('#drawer').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
  };
  const pair=token(['徐盛','曹丕']);
  await p.goto(url+'#world=224&actor=徐盛');
  await click('#intro .actorBooks');await show();
  assert.match(await el('#drawerTitle').innerText(),/44/);
  await click('.citation[data-ref="86.23"]');
  await see('#chapter mark');assert.equal(await el('#chapter mark').innerText(),'徐盛');
  await p.goBack();await show();
  await el('#concordance input').fill('曹丕');await see('.citation mark');
  assert.equal(await p.locator('.citation').count(),4);
  await p.goto(url+'#world=224&find=徐盛%20曹丕');
  await click('[data-refs="'+pair+'"]');await show();
  await click('.citation[data-ref="86.23"]');await see('#chapter mark');
  assert.deepEqual(await p.locator('#chapter mark').allTextContents(),['曹丕','徐盛']);
  const copied=p.url();
  await p.reload();await see('#chapter mark');
  assert.deepEqual(await p.locator('#chapter mark').allTextContents(),['曹丕','徐盛']);
  const other=await b.newPage({viewport:{width,height}});if(offline)await other.context().setOffline(true);
  await other.goto(copied);await other.locator('#chapter mark').first().waitFor({timeout:6500});
  assert.deepEqual(await other.locator('#chapter mark').allTextContents(),['曹丕','徐盛']);
  await other.locator('.roomHead [data-act=pop]').click();
  await other.locator('#concordance').waitFor();await other.close();
  await p.goto(url+'#world=224&open=event-e309');
  assert.equal(await p.locator('#body [data-starscene=xuchang]').count(),0);
  await click('[data-refs=passages-e309]');await show();
  assert.equal(args().get('open'),'event-e309.passages-e309');
  await el('#concordance .choiceQuery').fill('86.23');
  await click('.citation');await see('#chapter mark');
  assert((await p.locator('#chapter mark').count())>=2);
  await p.goBack();await show();assert.equal(await el('#concordance input').inputValue(),'86.23');
  const sky='#world=224&stars=xuchang&sky=224&look=xuchang';
  await p.goto(url+sky);
  await click('.starTop [data-people]');await el('.choiceQuery').fill('霍峻');
  await click('.starMatches [data-refs]');await show();
  await click('#drawer [data-act=close]');await see('.skyPlot');assert.equal(new URL(p.url()).hash,sky);
  await p.goto(url+'#world=208&open=people');
  await el('#nameIndex input').fill('王粲');await click('#nameIndex [data-refs]');await show();
  assert.match(await el('#drawerTitle').innerText(),/王粲/);
  await p.goto(url+'#world=208&open=refs-__proto__');
  await see('#intro h1');assert.equal(await p.locator('#drawer[open]').count(),0);
  assert.deepEqual(errors,[]);console.log('原著提及、同段对照、星图补录、抽屉恢复与无状态分享',width,offline?'断网':'站点');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const size of [[390,844],[1440,900],[820,1110],[320,650,true]])await visit(b,...size)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
