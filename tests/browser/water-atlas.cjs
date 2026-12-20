'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {specs}=require('../../site/water-atlas');
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(browser,width,height,offline){
  const url=offline?file:root,errors=[];
  async function launch(hash){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:width===390?'no-preference':'reduce'});
    page.setDefaultTimeout(6800);
    if(offline)await page.context().setOffline(true);
    page.on('request',r=>{if(offline&&/^https?:/.test(r.url()))errors.push(r.url())});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url+hash);
    return page;
  }
  const p=await launch('#world=219&at=hanshui');
  const el=s=>p.locator(s).first(),hit=s=>el(s).click(),wait=s=>el(s).waitFor();
  const read=()=>new URLSearchParams(new URL(p.url()).hash.slice(1));
  const key='[data-act=openWater]';
  await hit(key);await wait('.waterPin[data-city=hanshui]');
  assert.equal(read().get('along'),'han');
  assert.match(await el('#vicinity').innerText(),/赵云[\s\S]*关羽/);
  await hit('.readingWater');await wait('.actorHeading');assert.equal(read().get('scene'),'rescue');
  await hit('#intro .actorBack');await wait('#intro .waterBand');
  await hit('.waterPin[data-visit=fancheng]');await wait('#intro [data-actor=关羽]');
  assert.equal(read().get('banks'),'hanshui');assert.equal(read().get('world'),'219');
  await hit('#intro [data-actor=关羽]');await wait('.actorHeading');await hit('[data-actor-back]');
  await wait('.waterBand');assert.equal(read().get('banks'),'hanshui');
  const shared=await launch(new URL(p.url()).hash);
  await shared.locator('#vicinity [data-visit=hanshui]').waitFor();
  assert.match(await shared.locator('#vicinity').innerText(),/赵云[\s\S]*关羽/);
  await shared.close();
  await hit('#modernKey');await wait('#waterIndex');
  await el('#waterIndex input').fill('夏侯渊');await hit('#waterIndex [data-visit=dingjunshan]');
  await wait('#intro [data-actor=夏侯渊]');assert.equal(read().get('banks'),'fancheng');
  await p.goBack();await wait('#waterIndex');assert.equal(await el('#waterIndex input').inputValue(),'夏侯渊');
  await hit('#drawer [data-act=close]');await wait('.waterPin[data-city=fancheng]');
  await hit('#track [data-act=next]');await wait('[data-city=yangpingguan]');
  assert.equal(read().get('world'),'223');assert(!read().has('banks'));
  await hit('#track [data-act=compare]');await wait('#duet');await hit('#track [data-act=compare]');
  await wait('.waterPin[data-city=yangpingguan]');
  await hit('[data-layer=near]');await wait('#vicinity .neighbor');assert(!read().has('along'));
  await hit('#intro .modern');await wait('#drawer[open]');assert.equal(read().get('open'),'gazetteer');
  await p.reload();await wait('#drawer [data-visit]');
  await p.goto(url+'#world=198&open=names-han');await hit('[data-along=han]');await wait('.waterPin');
  assert.equal(read().get('world'),'219');
  await p.goto(url+'#world=222&find=长江');await hit('#results [data-along=jiang]');await wait('.waterPin');
  assert.match(await el('#vicinity').innerText(),/刘备[\s\S]*陆逊/);
  await p.goto(url+'#world=200&find=黄河');await hit('#results [data-along=huang]');await wait('#modernKey.along');
  await hit('[data-layer=relief]');assert(!read().has('along'));
  await p.goto(url+'#world=219&at=jiangxia&along=han');await hit('#vicinity [data-city=jiangxia]');
  await hit('#drawer [data-along=jiang]');await wait('#intro .waterBand');
  assert.equal(read().get('along'),'jiang');assert.equal(read().get('at'),'jiangxia');
  await p.goto(url+'#world=208&at=xiakou&along=han');
  await wait('#vicinity [data-city=xiakou]');
  assert.match(await el('.waterBand').innerText(),/江汉交汇/);
  assert.doesNotMatch(await el('.rulingLink').innerText(),/孙氏/);
  for(const next of ['jiang','han']){
    await hit('.waterBand [data-along='+next+']');
    assert.equal(read().get('along'),next);assert.equal(read().get('at'),'xiakou');
    assert.equal(read().get('world'),'208');await wait('.localPeople [data-actor=刘琦]');
    await p.reload();await wait('.waterBand');
  }
  await p.goto(url+'#world=219&at=luoyang&along=han&banks=hanshui');
  await wait('#vicinity .neighbor');assert.equal(await p.locator('.waterPin').count(),0);
  const attempts=specs.flatMap(s=>s.zones.flatMap(([, ,v])=>v.split(' ').map(id=>[id,s.id,s.zones.length])));
  const failures=await p.evaluate(async rows=>{
    const frame=()=>new Promise(done=>requestAnimationFrame(done)),bad=[];
    for(const [i,[id,along,expected]] of rows.entries()){
      const year=[219,208,222,280,200][i%5];
      const ready=new Promise(done=>addEventListener('hashchange',done,{once:true}));
      location.hash='world='+year+'&at='+id+'&along='+along;await ready;await frame();await frame();
      const pulse=document.getElementById('signal').getAnimations()[0];
      if(pulse){pulse.currentTime=2550;await frame()}
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const labels=Array.from(document.querySelectorAll('#vicinity .waterPin'),b=>b.getBoundingClientRect());
      if(labels.length!==expected)bad.push([id,'count',labels.length]);
      const boxes=[...labels,rect('#modernKey'),rect('#layers'),rect('#legend')];
      const map=rect('#map');
      if(document.documentElement.scrollWidth>innerWidth+1)bad.push([id,'overflow']);
      boxes.forEach((a,j)=>{
        if(a.left<map.left-1||a.right>map.right+1||a.top<map.top||a.bottom>map.bottom)bad.push([id,'offscreen',j]);
        if(boxes.some((b,k)=>j<k&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1))bad.push([id,'overlap',j]);
      });
      const c=document.getElementById('chart'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let found=0;
      for(let k=0;k<pixels.length;k+=4)if(pixels[k]<200&&pixels[k+1]>190&&pixels[k+2]>200)found++;
      if(found<100)bad.push([id,'river',found]);
    }
    return bad;
  },attempts);
  console.log('河段目录、同年保留、沿河翻年、选人、换水与无存档分享',width,offline?'断网':'站点',attempts.length,failures.length,failures.slice(0,4));
  assert.deepEqual(errors,[]);assert.equal(failures.length,0);await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const size of [[320,685,true],[390,844],[820,1110],[1440,900]])await run(b,...size)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
