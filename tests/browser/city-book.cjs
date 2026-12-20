'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function test(browser,width,height,offline){
  const url=offline?file:root,errors=[];
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:width===390?'no-preference':'reduce'});
  p.setDefaultTimeout(6300);
  if(offline)await p.context().setOffline(true);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(offline&&/^https?:/.test(r.url()))errors.push(r.url())});
  const el=s=>p.locator(s).first(),wait=s=>el(s).waitFor(),hit=s=>el(s).click();
  const read=()=>new URLSearchParams(new URL(p.url()).hash.slice(1));
  const visit=(y,id)=>p.goto(url+'#world='+y+'&at='+id);
  await visit(219,'jiangling');await wait('.localPeople [data-actor=吕蒙]');
  assert.match(await el('#vicinity .origin').textContent(),/吕蒙/);
  assert(!/未单列/.test(await el('#intro').textContent()));
  await hit('.localPeople [data-actor=吕蒙]');await wait('#intro [data-actor-back]');
  await hit('[data-actor-back]');await wait('.localPeople [data-actor=吕蒙]');
  assert.equal(read().get('at'),'jiangling');
  await hit('.townActs [data-city]');await wait('#cityEvents .choiceRows');
  assert.match(await el('#cityEvents [aria-pressed=true]').innerText(),/历年/);
  await el('#cityEvents input').fill('周瑜');await hit('#cityEvents [data-actor=周瑜]');
  await wait('.actorHeading');assert.equal(read().get('world'),'209');
  await hit('[data-actor-back]');await wait('#cityEvents .choiceRows');
  assert.equal(await el('#cityEvents input').inputValue(),'周瑜');
  await el('#cityEvents input').fill('');
  await hit('#cityEvents [data-scope="1"]');await hit('#cityEvents [data-sample]');
  await wait('#intro [data-book-read] mark');
  // This selection opens chapter 41 in its own context. The year of the
  // caller belongs to the city list, which must still restore the exact tab.
  assert.equal(read().get('sample'),'41.21.0.10');
  assert.equal(read().get('world'),'208');assert.equal(read().get('via'),'219');
  assert.match(await el('[data-act=bookDates]').innerText(),/208/);
  await p.reload();await wait('#intro [data-book-read] mark');
  await hit('[data-hero-back]');await wait('#cityEvents [data-sample]');
  assert.equal(read().get('world'),'219');assert.equal(read().get('at'),'jiangling');
  await hit('#drawer [data-act=close]');await wait('.localPeople [data-actor=吕蒙]');
  await visit(198,'xiapi');await wait('#intro [data-actor=吕布]');
  assert.equal(await el('#track [data-act=prev]').getAttribute('data-hop'),'196');
  assert.equal(await el('#track [data-act=next]').getAttribute('data-hop'),'199');
  await hit('#track [data-act=next]');await wait('#intro [data-actor=关羽]');
  await hit('#track [data-act=prev]');await wait('#intro [data-actor=吕布]');
  if(width===390){
    await hit('#play');await wait('#play[aria-label="暂停播放"]');
    await p.locator('#intro [data-actor=关羽]').waitFor({timeout:8500});await hit('#play');
    await p.reload();await wait('#intro [data-actor=关羽]');
    assert.equal(read().get('world'),'199');
  }
  await el('#time').focus();await p.keyboard.press('End');await wait('[data-year-here="200"]');
  assert.equal(read().get('world'),'280');assert.equal(read().get('at'),'xiapi');
  await hit('[data-year-here]');assert.equal(read().get('world'),'200');
  await visit(217,'huayin');await wait('[data-city=huayin]');
  assert(await el('#track .playback').isHidden());
  await hit('.townActs [data-city]');await wait('#cityEvents [data-sample]');
  await hit('#cityEvents [data-sample]');await wait('#intro [data-book-read] mark');
  assert.equal(read().get('sample'),'13.24.0.36');
  assert.equal(read().get('world'),'195');assert.equal(read().get('via'),'217');
  await hit('[data-hero-back]');await wait('#cityEvents [data-sample]');
  assert.equal(read().get('world'),'217');assert.equal(read().get('at'),'huayin');
  await hit('#drawer [data-act=close]');
  await visit(208,'chibi');await wait('#intro [data-actor=周瑜]');
  await hit('#track [data-act=compare]');await wait('#duet');await hit('#track [data-act=compare]');
  await wait('#intro [data-actor=周瑜]');
  const trial=await p.evaluate(async({sample,frames})=>{
    const {events,locations}=SANGUO_DATA;
    const local=Localities.create(locations,events),annual=YearPeople.create(frames,locations);
    const history=new Map(frames.map(([y,name,title,summary])=>[y,{title,summary,id:locations.find(p=>p.name===name)?.id}]));
    const cities=CityBook.create({local,annual,history,evidence:Duet.evidence,course:Chronicle.create(locations)});
    const tick=()=>new Promise(done=>requestAnimationFrame(done));
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const check=(selectors,rect,why,key)=>{
      const boxes=[...document.querySelectorAll(selectors)].map(el=>el.getBoundingClientRect());
      boxes.forEach((r,i)=>{
        if(r.width<1||r.left<rect.left-1||r.right>rect.right+1||r.top<rect.top-2||r.bottom>rect.bottom+2)fail.push([why,key,'bounds',i]);
        if(boxes.some((b,j)=>i<j&&r.left<b.right-1&&b.left<r.right-1&&r.top<b.bottom-1&&b.top<r.bottom-1))fail.push([why,key,'overlap',i]);
      });
    };
    const fail=[];let total=0;
    for(const [index,p] of locations.entries()){
      if(sample&&index%11)continue;
      const c=cities.read(p.id);
      for(const y of c.keys.length?c.keys:[209]){
        const key='world='+y+'&at='+p.id;
        if(location.hash!=='#'+key){
          const navigated=new Promise(done=>addEventListener('hashchange',done,{once:true}));
          location.hash=key;
          await navigated;
        }
        await tick();await tick();
        const localActors=c.dates.get(y)?.actors||[];
        const names=localActors.slice(0,2).map(a=>a.name).join('、')+(localActors.length>2?'等':'');
        if(localActors.length>2&&!document.querySelector('#intro [data-act=castShelf]'))fail.push(['more',key]);
        const actual=document.querySelector('#vicinity .origin small')?.textContent||'';
        if(names!==actual)fail.push(['names',key,names,actual]);
        check('#vicinity button',box('#map'),'city',key);
        check('#track .ticks button',box('#track'),'year',key);
        if(document.documentElement.scrollWidth>innerWidth+1||document.querySelector('#intro').scrollWidth>box('#intro').width+1)fail.push(['overflow',key]);
        total++;
        if(total%80===0)await new Promise(done=>setTimeout(done,440));
      }
    }
    return {fail,total};
  },{sample:width!==1440&&width!==320,frames:require('../../site/data/annual.json')});
  console.log('城市日历、原著、人物、比较与返程',width,offline?'断网':'站点',trial.total,trial.fail.length,trial.fail.slice(0,5));
  assert.deepEqual(errors,[]);assert.equal(trial.fail.length,0);
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const size of [[390,844],[820,1110],[320,685,true],[1440,900]])await test(b,...size)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
