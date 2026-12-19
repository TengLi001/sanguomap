const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {stages}=require('../../site/journey-data');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  const errors=[];
  try{
    for(const [width,height] of [[1440,900],[820,1024],[360,780]]){
      const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
      p.setDefaultTimeout(6500);
      p.on('pageerror',e=>errors.push(e.message));
      const click=s=>p.locator(s).first().click();
      const phase=side=>click('button[data-phase='+side+']');
      await p.goto(base+'journey.html');
      await p.waitForFunction(()=>document.querySelector('.rivers path')!==null);
      for(const [i,s] of stages.entries()){
        if(i)await p.locator('#stage-select').selectOption(String(i));
        await p.locator('[data-spot]').first().waitFor();
        const canvas=await p.locator('.scene-terrain canvas').elementHandle();
        for(const view of ['before','after']){
          await phase(view);
          assert.equal(await p.locator('#map-description').innerText(),s[view]);
          assert.equal(await p.locator('.map-arrows path:visible').count(),view==='before'?0:s.links.length);
          assert.equal(await canvas.evaluate(c=>c.isConnected),true,'no terrain redraw on phase change');
          assert.equal(await p.locator('[data-spot]').count(),s.spots.length);
          const clipped=await p.locator('[data-spot]').evaluateAll(anchors=>anchors.filter(a=>{
            const rect=a.querySelector('rect').getBoundingClientRect();
            const label=a.querySelector('.place-state').getBoundingClientRect();
            const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
            return label.width>rect.width-2 || (hit && hit.closest('svg') && hit.closest('a')!==a);
          }).map(a=>a.dataset.spot));
          assert.deepEqual(clipped,[]);
          assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        }
      }
      await phase('before');
      await p.reload();
      await p.locator('button[data-phase=before][aria-pressed=true]').waitFor();
      await click('[data-spot=jiangling]');
      await click('.returnChibi');
      assert.ok(p.url().endsWith('step=8&phase=before&part=map'),p.url());
      await click('.scene-source summary');
      await click('.scene-source a');
      await click('#reader .journey-return');
      assert.ok(p.url().endsWith('step=8&phase=before'),p.url());
      await click('a.full-reading');
      await click('#app .journey-return');
      assert.ok(p.url().endsWith('step=8&phase=before'),p.url());
      console.log('通过 · 赤壁九幕、地图、原著与导读',width);
      await p.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
