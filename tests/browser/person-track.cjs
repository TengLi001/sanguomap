'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const errors=[];
async function run(b,width,height,offline=false){
  const base=offline?file:site+'atlas.html';
  const fresh=async url=>{
    const p=await b.newPage({viewport:{width,height},offline,reducedMotion:'reduce',hasTouch:width<1000});
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(5500);
    await p.goto(url);
    return p;
  };
  const p=await fresh(base+'#world=219');
  const click=s=>p.locator(s).filter({visible:true}).first().click();
  const see=s=>p.locator(s).first().waitFor();
  const at=key=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(key);
  await click('#yearMarks [data-actor=关羽]');
  await see('.personRail');
  assert.match(await p.locator('.personList').innerText(),/关羽年表/);
  await click('#track [data-act=next]');
  assert.equal(at('role'),'guan');
  assert.equal(at('world'),'219');
  await click('[data-story-proof]');await see('#chapter mark');
  assert.equal(at('trace'),'1');
  const q=await fresh(p.url());
  await q.locator('#chapter mark').first().waitFor();
  await q.locator('.roomHead [data-act=close]').click();
  assert.equal(await q.locator('#time').inputValue(),await p.locator('#time').inputValue());
  await q.close();
  await p.goBack();await see('.actorChoices');
  await click('.personList');
  await see('#personStops');
  assert.equal(at('open'),'personList');
  await click('#personStops [data-scope="1"]');
  assert.equal(await p.locator('#personStops .stopRow').count(),3);
  await p.locator('#personStops input').fill('华容');
  await click('#personStops [data-stop-scene=lastreins]');
  await see('#intro .actorHeading');
  assert.equal(at('world'),'208');assert.equal(at('scene'),'lastreins');
  await click('#intro [data-story-star]');await see('.starBook');await p.reload();
  await click('.starDate[data-moment]');await see('.personRail');
  assert.equal(at('stars'),null);
  assert.equal(at('trace'),'1');
  await p.goBack();if(at('stars'))await p.goBack();
  await see('#personStops');
  assert.equal(await p.locator('#personStops input').inputValue(),'华容');
  await p.goBack();await see('.actorNext');
  const results=await p.evaluate(async()=>{
    const problems=[];
    const scroll=document.getElementById('time');
    const max=Number(scroll.max);
    for(let i=0;i<=max;i++){
      scroll.value=i;scroll.dispatchEvent(new Event('input'));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const title=document.querySelector('#intro h1').innerText;
      const boxes=[...document.querySelectorAll('.names [data-person-stop]')].map(n=>n.getBoundingClientRect());
      const current=document.querySelector('.names [aria-current=step]');
      if(!title.startsWith('关羽')||!current?.clientWidth||+current.dataset.personStop!==i)problems.push(['current',i,title]);
      if(document.documentElement.scrollWidth>innerWidth+1)problems.push(['wide',i]);
      if(boxes.some((b,j)=>b.width===0||b.left < -1||b.right>innerWidth+1||j&&boxes[j-1].right>b.left))problems.push(['labels',i]);
      const mark=document.querySelector('#yearMarks [data-actor=关羽], #yearMarks [data-story-star=guan]');
      if(!mark?.clientWidth)problems.push(['map',i,title]);
    }
    return problems;
  });
  assert.deepEqual(results,[]);
  assert.match(await p.locator('.names [aria-current]').innerText(),/麦城/);
  await click('#play');await click('#play');
  assert.equal(await p.locator('#time').inputValue(),'0');
  await click('[data-end-trace]');
  assert.equal(await p.locator('#time').inputValue(),'184');
  await p.goto(base+'#world=208&scene=news&role=liu');
  await click('#intro [data-begin-trace]');await see('.personRail');
  assert.match(await p.locator('.personList').innerText(),/刘备/);
  await p.goto(base+'#world=224&actor=徐盛');
  await see('#intro .actorHeading');
  assert.equal(await p.locator('#time').inputValue(),'224');
  assert.equal(await p.locator('.personRail').count(),0);
  await p.close();console.log(width,offline?'离线':'站点','沿关羽逐地读、反查段落、换主题和返回年图');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{
    for(const dims of [[390,844],[1440,900],[820,1180],[320,710,true]])await run(b,...dims);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
