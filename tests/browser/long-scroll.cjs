// A reader may move between the illustrated roll, proof, full chapter and city map.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const route=p=>new URLSearchParams(new URL(p.url()).hash.slice(1));
(async()=>{
  const browser=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  const errors=[];
  async function page(width,height,motion='no-preference'){
    const p=await browser.newPage({viewport:{width,height},reducedMotion:motion});
    p.setDefaultTimeout(6500);
    p.on('pageerror',e=>errors.push(e.message));
    return p;
  }
  try{
    const p=await page(393,852);
    await p.goto(base+'atlas.html#world=219&at=jingzhou&stars=homemail&journey=homemail&through=lettersback&flow=0');
    await p.locator('[data-playstory]').click();
    await p.waitForTimeout(520);
    await p.locator('[data-playstory]').click();
    const frame=route(p).get('frame');
    assert.ok(+frame>320 && +frame<900);
    await p.locator('[data-mapstory]').click();
    await p.locator('.jStory.mapped').waitFor();
    await p.locator('[data-sharebeat]').click();
    const link=await p.locator('.jLink').inputValue();
    const q=await page(1366,820,'reduce');
    await q.goto(link);
    async function atMap(tab){
      await tab.locator('.jStory.mapped[data-scene=homemail]').waitFor();
      const args=route(tab);
      assert.equal(args.get('flow'),'0');
      assert.equal(args.get('through'),'lettersback');
      assert.equal(args.get('frame'),frame);
      assert.deepEqual(args.getAll('viewpoint'),['map']);
      assert.equal(await tab.locator('.jPins button').count(),3);
    }
    await atMap(q);
    await q.reload();
    await atMap(q);
    await q.locator('[data-detailstory]').click();
    await q.locator('.starHead [data-exit]').click();
    await atMap(q);
    await q.locator('[data-readstory]').click();
    await q.locator('a.starRow[href*="j=stars"]').click();
    await q.getByText('← 回到英雄如星',{exact:true}).click();
    await atMap(q);
    await q.locator('[data-here]').click();
    await q.locator('[data-openworld]').click();
    await q.locator('.returnStar').click();
    await atMap(q);
    await q.locator('[data-mapstory]').click();
    await q.reload();
    await q.locator('.jStory:not(.mapped)').waitFor();
    assert.equal(route(q).get('viewpoint'),'sky');
    await q.locator('.jClock input').press('ArrowRight');
    await q.locator('.jStory[data-scene=lettersback]').waitFor();
    assert.equal(route(q).get('frame'),'320');
    assert.equal(route(q).get('viewpoint'),null);
    await q.goto(base+'atlas.html?test#world=184&stars=oath&journey=oath&flow=0&frame=1e99&viewpoint=untrusted');
    await q.locator('.jStory:not(.mapped)').waitFor();
    assert.equal(route(q).get('frame'),'320');
    assert.equal(route(q).get('viewpoint'),null);
    assert.deepEqual(errors,[]);
    console.log('通过 · 长卷暂停、切图、无存档分享、缩减动画、同场与全回往返、城图往返、换幕、错误参数');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
