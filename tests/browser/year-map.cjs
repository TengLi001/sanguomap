'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const portable='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function walk(b,width,height,offline=false){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<=820,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  if(offline)await p.context().setOffline(true);
  const url=(offline?portable:base+'atlas.html')+'#world=224';
  await p.goto(url);
  await p.waitForSelector('#yearMarks [data-actor="曹丕"]');
  const problems=await p.evaluate(async()=>{
    const failures=[],q=s=>document.querySelector(s);
    const next=()=>new Promise(requestAnimationFrame);
    const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    for(const layer of ['realm','events','relief']){
      q('[data-layer="'+layer+'"]').click();
      for(const year of layer==='realm'?Array.from({length:97},(_,i)=>184+i):[184,194,199,200,208,219,224,234,249,263,271,280]){
        const time=q('#time');
        time.value=year;time.dispatchEvent(new Event('input',{bubbles:true}));await next();
        const actors=[...document.querySelectorAll('#intro p [data-actor]')].map(e=>e.dataset.actor);
        const buttons=[...document.querySelectorAll('#yearMarks:not([hidden]) button')];
        const who=buttons.filter(e=>e.dataset.actor).map(e=>e.dataset.actor);
        const report=(...msg)=>failures.push([year,layer,...msg]);
        if(year===271?who.length:(!actors.length||actors.sort().join()!==who.sort().join()))report('人名',who.join(),actors.join());
        if(document.documentElement.scrollWidth>innerWidth+1)report('横向溢出');
        const map=q('#map').getBoundingClientRect();
        for(const [i,el] of buttons.entries()){
          const box=el.getBoundingClientRect(),name=el.textContent;
          if(!box.height||box.left<map.left||box.right>map.right||box.top<map.top||box.bottom>map.bottom)report('出界',name);
          for(const peer of [...buttons.slice(i+1),q('#layers'),q('#legend'),q('#zoom')]){
            if(peer.offsetWidth&&overlap(box,peer.getBoundingClientRect()))report('覆盖',name,peer.id||peer.textContent);
          }
        }
      }
    }
    return failures;
  });
  console.log(width,'检查地图',problems.length,'处异常',problems.slice(0,6));
  await p.goto(url);await p.reload();
  const click=s=>p.locator(s).first().click({timeout:5000});
  await click('#yearMarks [data-actor="曹丕"]');
  await p.waitForSelector('#intro .actorHeading');
  assert.equal(new URL(p.url()).hash.includes('actor='),true);
  assert.match(await p.title(),/曹丕/);
  await click('#yearMarks [data-actor="徐盛"]');
  const same=p.url();await p.reload();
  await p.waitForSelector('#yearMarks [data-actor="徐盛"][aria-pressed=true]');
  assert.match(await p.innerText('#intro'),/建业/);
  await click('#intro [data-act=events]');
  assert.match(await p.textContent('#drawer'),/徐盛/);
  await p.goBack();await p.waitForSelector('#drawer:not([open])',{state:'attached'});
  assert.equal(p.url(),same);
  await click('[data-actor-back]');
  await p.waitForURL(url);
  await click('#yearMarks [data-city=jianye]');
  await p.waitForSelector('#drawer[open]');
  assert.match(await p.innerText('#drawer'),/建业/);
  await p.goBack();await p.waitForURL(url);
  assert.equal(await p.getByRole('button',{name:'选地',exact:true}).count(),0);
  await p.keyboard.press('g');await p.waitForSelector('#pointName');
  await p.keyboard.press('Escape');
  await p.goto(url.replace('world=224','world=198'));
  await click('#intro [data-year-lead="吕布"]');
  await p.waitForSelector('#intro .actorEarlier');
  assert.match(await p.innerText('#intro .actorEarlier'),/196.*下邳/);
  assert(!p.url().includes('world=196'));
  await click('#yearMarks [data-actor=曹操]');
  assert.match(await p.innerText('#intro .actorEarlier'),/197.*宛城/);
  await click('#intro .actorEarlier');
  assert(p.url().includes('world=197'));
  await click('#intro [data-actor-back]');
  await p.waitForURL(/world=198&actor=/);
  await p.waitForSelector('#intro .actorEarlier');
  assert.match(await p.innerText('#intro .actorHeading'),/曹操/);
  if(width<=830)assert(await p.evaluate(()=>document.querySelector('#track').getBoundingClientRect().bottom<=document.querySelector('#intro').getBoundingClientRect().top+1));
  await click('#intro [data-act=events]');
  await p.waitForSelector('#yearEvents');
  await p.close();
  assert.deepEqual(errors,[]);assert.deepEqual(problems,[]);
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const [w,h,off] of [[320,640],[390,844],[820,1110],[1440,900,true]])await walk(b,w,h,off);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
