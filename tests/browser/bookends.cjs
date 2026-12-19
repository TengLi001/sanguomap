const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const B=require('../../site/bookends');
const end=require('../../site/data/reading/120.json').paragraphs;
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const site=new URL('atlas.html',base).href;
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
async function session(b,width,height,offline){
  const errors=[];
  const p=await b.newPage({viewport:{width,height},offline,reducedMotion:'reduce'});
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const click=s=>p.locator(s).first().click();
  const see=s=>p.locator(s).first().waitFor({state:'visible'});
  await p.goto((offline?file:site)+'#world=280&read=120.47');
  await see('#chapter .bookVerse');
  const v=p.locator('#chapter #'+B.verse);
  assert.equal(await v.textContent(),end[46].text);
  assert.equal(await p.locator('#leafPos').innerText(),'47 / 47 段');
  for(let i=0;i<4;i++)await click('[data-act=larger]');
  await click('[data-act=night]');
  await click('[data-act=convert]');
  assert.ok((await v.innerText()).startsWith('高祖提剑入咸阳'));
  assert.ok(await v.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await p.locator('#leafScroll').evaluate(el=>el.scrollTop=el.scrollHeight);
  await p.waitForFunction(()=>document.querySelector('#choosePara').value==='48');
  assert.ok(await p.locator('.bookEnd strong').evaluate(e=>{
    const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;
  }));
  assert.equal(await p.locator('#leafPos').innerText(),'卷末');
  await click('[data-ink-excerpt]');
  await see('.bookEnd details[open]');
  assert.equal(await p.locator('.editionMarker').textContent(),end[47].text);
  await click('[data-act=convert]');
  for(const [i,e] of B.edges.entries()){
    await click('[data-book-edge="'+i+'"]');
    await see('#'+e.id+' mark');
    assert.equal(await p.locator('#'+e.id+' mark').textContent(),e.quote);
    if(!i)assert.equal(await p.locator('#'+B.lyric+' br').count()>0,true);
    await click('[data-act=anchor]');
    await see('.bookEnd');
    assert.ok(p.url().includes('read=120.48'),p.url());
  }
  if(!offline){
    await click('.booktools a');
    await see('#reader .bookEnd');
    await click('#reader [data-book-edge="0"]');
    await see('#reader #c001-p003 [data-credit-return]');
    await click('[data-credit-return]');
    await see('#reader .bookEnd');
    if(!await p.locator('#reader-paragraphs').isVisible())await click('#reader-open-catalog');
    await p.selectOption('#reader-paragraphs',B.verse);
    if(await p.locator('#reader-mobile-tools-close').isVisible())await click('#reader-mobile-tools-close');
    await see('#reader p.bookVerse');
    assert.ok(await p.locator('#reader p.bookVerse').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  }
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('通过 · 卷首尾、旧地址、末诗、版本、简繁与大字',width,offline?'断网文件':'站点与纸本');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{await session(b,1440,900,false);await session(b,390,844,false);await session(b,320,680,true)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
