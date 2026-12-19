const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {topics}=require('../../site/place-readings');
const site=new URL('atlas.html',process.env.ATLAS_BASE||'http://127.0.0.1:8788/').href;
const file=pathToFileURL(resolve(__dirname,'../../artifacts/sanguomap.html')).href;
async function tour(browser,width,offline){
  const p=await browser.newPage({viewport:{width,height:820},offline,reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const goto=hash=>p.goto((offline?file:site)+'#'+hash);
  const click=s=>p.locator(s).first().click();
  const see=s=>p.locator(s).first().waitFor({state:'visible'});
  for(const topic of topics){
    await goto('world='+topic.year+'&open=names-'+topic.id);
    await see('[data-place-line]');
    assert.equal(await p.locator('#drawer').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    for(const e of topic.entries){
      const selector='[data-line-ref="'+e.ref+'"]';
      await click(selector);
      await see('#chapter mark');
      assert.equal(await p.locator('#chapter mark').first().innerText(),e.quote);
      await p.reload();
      await see('#chapter mark');
      assert.equal(await p.locator('#chapter mark').first().innerText(),e.quote);
      if(await p.locator('[data-act=names]').isVisible())await click('[data-act=names]');
      await click('[data-chapter-names="'+topic.id+'"]');
      await see(selector);
    }
  }
  await goto('world=208&find=208%20鄂县');
  await see('.queryPlace');
  assert.match(await p.locator('.queryPlace').innerText(),/尚称鄂/);
  await click('[data-place-study=chang]');
  await click('.placeReading [data-place=wuchang]');
  await p.waitForURL(/world=221&at=wuchang/);
  assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{await tour(b,1360,false);await tour(b,320,true);console.log('地名小考 · 六处引用，站点与断网文件，回目与四邻往返通过')}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
