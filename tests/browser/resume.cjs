// Close the tab without ever closing the book or invoking the home button.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const errors=[];
async function run(b,offline,temporary=false){
  const c=await b.newContext({viewport:offline?{width:375,height:812}:{width:1366,height:820},reducedMotion:'reduce',offline});
  c.setDefaultTimeout(7000);
  if(temporary)await c.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('storage disabled')}}));
  if(offline)c.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Offline request '+r.url())});
  c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  const url=offline?file:site+'atlas.html';
  let p=await c.newPage();
  await p.goto(url+'#world=184&stars=oath&journey=oath&via=home&flow=0');
  await p.locator('[data-nextstory]').click();
  await p.locator('[data-mapstory]').click();
  await p.locator('.jStory.mapped[data-scene=seats]').waitFor();
  if(temporary){
    await p.locator('.jStory [data-exit]').click();
    await p.locator('.welcome-resume').first().click();
    await p.locator('.jStory.mapped[data-scene=seats]').waitFor();
    await c.close();
    return;
  }
  await p.close();
  p=await c.newPage();
  await p.goto(url+'#world=209&at=jiangling&open=study-gate');
  await p.locator('[data-literal]').click();
  await p.locator('#chapter mark').waitFor();
  await p.locator('#choosePara').selectOption('32');
  await p.waitForFunction(()=>AtlasActivity.list()[0]?.href.endsWith('study-gate.read-51-32'));
  await p.close();
  p=await c.newPage();
  await p.goto(offline?file:site);
  const first=p.locator('#welcome-resume>.welcome-resume');
  assert.match(await first.innerText(),/第51回第32段/);
  await first.click();
  await p.locator('#chapter p.marked').waitFor();
  assert.equal(await p.locator('#choosePara').inputValue(),'32');
  await p.locator('.roomHead [data-act=pop]').click();
  await p.locator('[data-literal]').waitFor();
  assert.ok(p.url().endsWith('at=jiangling&open=study-gate'));
  await p.locator('#drawer [data-act=close]').click();
  await p.locator('#brand').click();
  await p.locator('.recent-activities summary').click();
  const rects=await p.locator('#welcome-resume a').evaluateAll(all=>all.map(a=>a.getBoundingClientRect().toJSON()));
  assert.ok(rects.every((r,i)=>i===0||r.top>=rects[i-1].bottom));
  await p.locator('a.welcome-resume[href*="journey=seats"]').click();
  await p.locator('.jStory.mapped[data-scene=seats]').waitFor();
  assert.equal(new URL(p.url()).pathname,new URL(url).pathname);
  await c.close();
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{
    await run(b,false);
    await run(b,true);
    await run(b,true,true);
    assert.deepEqual(errors,[]);
    console.log('通过 · 站点与离线重新开页续看，原段带史传路径，禁用存储时同页续看');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
