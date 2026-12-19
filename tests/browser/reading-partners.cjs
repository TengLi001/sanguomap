'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const online=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(b,width,height,offline){
  const root=offline?file:online,issues=[];
  async function page(url){
    const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<=830,reducedMotion:width===390?'no-preference':'reduce'});
    p.on('pageerror',e=>issues.push(e.message));p.setDefaultTimeout(6800);
    if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
    await p.goto(url);return p;
  }
  const p=await page(root+'#world=198&actor=吕布');
  const el=s=>p.locator(s).filter({visible:true}).first(),hit=s=>el(s).click(),see=s=>el(s).waitFor();
  const get=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  await hit('nav [data-act=castShelf]');await hit('#body [data-partners]');
  await see('#partners');await el('#partners input').fill('孟德');await hit('#partners [data-read-pair]');
  await see('.pairNames');assert.equal(get('pair'),'吕布.曹操');
  await hit('#intro .actorBack');await see('#partners');assert.equal(await el('#partners input').inputValue(),'孟德');
  await hit('#drawer [data-act=close]');await see('#intro [data-act=bookParts]');
  await hit('#intro [data-act=bookParts]');
  await hit('#bookParts [data-book-part=baimenlou-decisions]');await hit('#nameSky [data-partners]');
  assert.equal(await p.locator('#partners .choiceRows button').count(),5);
  await hit('#partners [data-read-pair="吕布.刘备"]');await see('.pairNames');
  assert.equal(get('when'),'plead');
  await hit('#intro .actorBack');await see('#partners');
  await hit('#partners [data-twin="吕布.董卓"]');await see('[data-book-read] mark');
  assert.equal(get('part'),'baimenlou-decisions');assert.equal(get('with'),'董卓');
  await hit('[data-book-read="19.44"]');await see('#chapter mark');
  assert.match(await el('#chapter mark').textContent(),/董卓/);
  await p.goBack();await see('#intro [data-read-pair]');
  await hit('#intro [data-read-pair]');await see('.pairLine');assert.equal(get('when'),'carriage');
  await hit('#intro .actorBack');await see('[data-book-read="19.44"]');
  await hit('#track [data-act=prev]');assert.equal(get('with'),'董卓');
  await hit('#track [data-act=next]');assert.equal(get('part'),'baimenlou-decisions');
  await hit('#intro [data-book-peer=董卓]');await see('#nameSky strong');assert.equal(get('with'),null);
  await hit('#intro .actorBack');await see('.pairNames');
  await p.goto(root+'#world=200&find=郭图和袁绍');await hit('#results [data-twin]');
  await see('[data-book-read] mark');assert.equal(get('with'),'袁绍');
  await hit('[data-book-read]');await see('#chapter mark');assert.deepEqual(await p.locator('#chapter mark').allTextContents(),['袁紹','官渡','郭圖']);
  const cold=await page(p.url());await cold.locator('#chapter mark').first().waitFor();
  assert.deepEqual(await cold.locator('#chapter mark').allTextContents(),await p.locator('#chapter mark').allTextContents());
  if(!offline)assert.match(await cold.locator('.booktools a').getAttribute('href'),/cite=c026-p008\.137\.2\.141\.2\.149\.2/);
  await cold.locator('.roomHead [data-act=close]').click();await cold.locator('.pairNames').waitFor();await cold.close();
  await p.goto(root+'#world=221&find=李意%20陈震');await hit('#results [data-twin]');
  await see('[data-book-read] mark');assert.equal(await p.locator('#intro [data-book-read]').count(),2);
  assert(!await p.locator('#track').isVisible());
  await p.goto(root+'#world=219&hero=马忠&with=关羽');await see('.nameBranch');
  assert.match(await el('.nameBranch').textContent(),/潘璋部将/);
  await hit('.personList');await see('#bookParts');await hit('#drawer [data-act=close]');
  await p.goto(root+'#world=207&find=刘氏');
  await p.locator('#results [data-hero=刘氏]').filter({hasText:'曹爽之妻'}).click();
  await see('#intro [data-refs]');
  const branch='sima-seizes-camps-dowager-armory';
  assert.equal(get('part'),branch);
  assert.match(await el('#intro [data-refs]').innerText(),/1 段/);
  await hit('#nameSky [data-partners]');
  await see('#partners input');
  assert.match(await el('#drawerTitle').innerText(),/曹爽之妻/);
  await el('#partners input').fill('袁绍');assert.equal(await p.locator('#partners [data-twin]').count(),0);
  await el('#partners input').fill('司马懿');
  const here='#partners [data-twin="刘氏.司马懿"]';
  await see(here);
  assert.match(await el(here).innerText(),/同篇 1 处/);
  await hit(here);await see('.pairNames');
  assert.equal(get('part'),branch);await p.reload();
  await see('.nameBranch');
  assert.match(await el('.nameBranch').textContent(),/曹爽之妻/);
  await p.goBack();await see('#partners input');await hit('#drawer [data-act=close]');
  await hit('#intro [data-refs]');
  await see('#concordance [data-ref="107.2"]');
  assert.equal(await p.locator('#concordance [data-ref]').count(),1);
  await hit('.readEnds');
  await see('#endReading');
  const reopened=await page(p.url());
  await reopened.locator('#endReading').filter({hasText:'曹爽之妻'}).waitFor();
  assert.doesNotMatch(await reopened.locator('#endReading').innerText(),/袁绍之妻|曹昂之母/);
  await reopened.close();
  await p.goBack();await hit('#concordance [data-ref="107.2"]');
  await p.reload();await see('#chapter mark');
  assert.equal(await el('#chapter mark').innerText(),'劉氏');
  const circle='#world=208&stars=pass&sky=208&look=pass&circle=guan&withstar=cao&meeting=pass';
  await p.goto(root+circle);await hit('.starCircle [data-read-both]');await see('.pairLine');
  await hit('#track [data-act=prev]');await p.reload();await hit('#intro .actorBack');await see('.starCircle');
  assert.equal(new URL(p.url()).hash,circle);await hit('.starCircle [data-locate]');await see('.skyPlot');
  for(const test of ['郭图&with=袁绍','吕布&with=董卓','徐盛&with=曹丕','祝融夫人&with=孟获','李意&with=陈震','关羽&with=曹操','王粲']){
    await p.goto(root+'#world=198&hero='+test);await see('#intro [data-book-read]');
    const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
    if(overflow>1)issues.push([test,overflow]);
  }
  assert.deepEqual(issues,[]);await p.close();
  console.log(width,offline?'断网':'站点','人物、交游、合读年图、同篇分段、纸本引文、跨人返回和冷重开');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const dim of [[390,844],[320,690,true],[820,1110],[1440,910]])await run(b,...dim)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
