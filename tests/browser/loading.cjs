// A cold Chrome context for each route. Assert request boundaries instead of wall-clock timings.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  const errors=[];
  async function cold(url){
    const p=await b.newPage({reducedMotion:'reduce'});
    p.setDefaultTimeout(6000);
    p.on('pageerror',e=>errors.push(e.message));
    const requests=[];
    await p.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin!==new URL(base).origin)errors.push(u.origin);
      requests.push(u.pathname);
      return r.continue();
    });
    await p.goto(base+url);
    const hits=name=>requests.filter(path=>path.endsWith('/'+name)).length;
    return {p,hits};
  }
  try{
    {
      const {p,hits}=await cold('');
      await p.locator('.coverFind').waitFor();
      assert.equal(hits('story-scenes.js'),0);
      assert.equal(hits('relief.webp'),0);
      await p.close();
    }
    {
      const {p,hits}=await cold('atlas.html#people=刘备&item=e002&stars=oath&journey=oath&flow=0');
      await p.locator('[data-mapstory]').waitFor();
      await p.waitForTimeout(300);
      assert.equal(hits('relief.webp'),0);
      await Promise.all([p.waitForResponse(r=>r.url().endsWith('relief.webp')),p.locator('[data-mapstory]').click()]);
      assert.equal(hits('atlas.json'),1);
      await p.locator('[data-exit]:visible').first().click();
      await p.locator('#cast .castName').waitFor();
      await p.close();
    }
    {
      const {p,hits}=await cold('atlas.html#world=209&open=study-gate');
      let fail=true;
      await p.route('**/051.json',r=>{
        if(!fail)return r.fallback();
        fail=false;
        return r.fulfill({status:503,body:''});
      });
      await p.locator('[data-literal]').click();
      await p.locator('[data-retry]').click();
      await p.locator('#chapter mark').waitFor();
      await p.locator('.roomHead [data-act=pop]').click();
      await p.locator('[data-literal]').click();
      await p.locator('#chapter mark').waitFor();
      assert.equal(hits('051.json'),1,'one successful chapter request across both readings');
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log('通过 · 卷首无外部请求，长卷按需取地形，章节失败重试与复用');
  }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
