const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const {stages}=require('../../site/journey-data');
const C=require('../../site/journey-choices');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const route=base+'journey.html';
async function walk(browser,width,height,routeCode){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  p.setDefaultTimeout(7000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const click=selector=>p.locator(selector).first().click();
  const see=selector=>p.locator(selector).first().waitFor({state:'visible'});
  const overflow=()=>p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  await p.goto(route);
  let code=C.blank;
  for(const [i,d] of C.dilemmas.entries()){
    await see('.dilemma');
    assert.equal(await p.locator('#scene-title').innerText(),d.title);
    assert.equal(await p.locator('.scene-text:visible').count(),0);
    assert.equal(await p.locator('.clue span').innerText(),d.clue);
    assert.equal(await overflow(),false);
    if(width===360){
      await click('.clue');
      const target='#c'+String(stages[i].chapter).padStart(3,'0')+'-p'+String(d.paragraph).padStart(3,'0');
      await see('#reader '+target);
      await p.waitForFunction(id=>{
        const box=document.querySelector('#reader '+id)?.getBoundingClientRect();
        return box&&box.bottom>0&&box.top<innerHeight;
      },target);
      await click('#reader .journey-return');
      await see('.dilemma');
      assert.ok(p.url().includes('step='+i+'&phase=before'));
    }
    const pick=Number(routeCode[i]);
    code=C.choose(code,i,pick);
    await click('[data-pick="'+pick+'"]');
    assert.equal(await p.locator('.consequence p').innerText(),d.options[pick-1][1]);
    assert.equal(await p.locator('.scene-text').innerText(),stages[i].text);
    assert.equal(await overflow(),false);
    assert.ok(p.url().endsWith('picks='+code),p.url());
    if(i===3){
      await click('[data-spot=wulin]');
      await click('.returnChibi');
      await see('.consequence');
      assert.ok(p.url().includes('step=3&part=map&picks='+code),p.url());
    }
    if(i===5){
      await p.reload();
      await see('.consequence');
      await click('.consequence button');
      assert.equal(await p.locator('.options [aria-pressed=true]').getAttribute('data-pick'),String(pick));
      await click('[data-side=after]');
    }
    if(i<8)await click('.scene-navigation .next');
  }
  const summary='.echoes section p';
  await see(summary);
  assert.deepEqual(await p.locator(summary).allTextContents(),C.reflections(routeCode).map(x=>x.text));
  await click('[data-replay="3"]');
  const newPick=3-Number(routeCode[3]);
  await click('[data-pick="'+newPick+'"]');
  await click('.toEchoes');
  await see(summary);
  assert.deepEqual(await p.locator(summary).allTextContents(),C.reflections(C.choose(routeCode,3,newPick)).map(x=>x.text));
  await click('.restart');
  await see('.dilemma');
  assert.ok(p.url().endsWith('#step=0&phase=before'));
  assert.equal(await p.locator('.chosen').count(),0);
  await p.goto(route+'#step=8&phase=before&picks=XX');
  await click('[data-side=after]');
  assert.equal(await p.locator(summary).count(),0);
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('通过 · 九幕试选、原文与地图往返、选择对读及重走',width);
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{await walk(b,360,790,'121211212');await walk(b,1410,920,'212122121')}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
