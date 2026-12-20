'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html',file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(b,width,height,offline){
  const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<900,reducedMotion:offline?'reduce':'no-preference'});
  const errors=[],src=offline?file:root;
  p.setDefaultTimeout(7700);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),see=s=>at(s).waitFor(),hit=s=>at(s).click();
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const list=[[198,'陈宫','xiapi',7],[198,'张辽','xiapi',17],[208,'张飞','changbanpo',36],
    [208,'赵云','changbanpo',36],[208,'鲁肃','changbanpo',54],[208,'关羽','hanjin',32],[208,'黄盖','chibi',54],
    [208,'刘琦','xiakou',32],[215,'李典','hefei',17],[215,'张辽','hefei',17],[215,'乐进','hefei',17],[215,'凌统','xiaoyaojin',67],
    [215,'甘宁','xiaoyaojin',67],[219,'曹仁','fancheng',9],[219,'徐晃','fancheng',9]];
  await p.goto(src+'#world=215&actor=张辽');
  for(const [y,name,city,book] of list){
    await p.goto(src+'#world='+y+'&actor='+name);
    await see('#intro [data-city="'+city+'"]');await see('#yearMarks [data-actor="'+name+'"]');
    await see('#intro .actorHeading');
    assert((await at('#intro .actorHeading').textContent()).includes(name));
    await hit('#intro [data-act=events]');await see('#drawer .yearEvidence a');
    assert((await at('.yearEvidence h3').textContent()).includes(name));
    assert((await at('.yearEvidence a').textContent()).includes('卷 '+book+' '));
    await hit('#drawer [data-act=close]');await see('#intro [data-actor-back]');
    if(name==='张飞'||name==='鲁肃'||name==='凌统'){
      await hit('#intro [data-year-reading]');await see('#nameSky');await see('#intro [data-book-read] mark');
      assert.equal(key('hero'),name);assert.equal(key('world'),String(y));
      await hit('[data-book-land]');
      const expected=name==='鲁肃'?'chaisang':city;
      await see('#intro .bookPlaces [data-city="'+expected+'"]');
      await hit('[data-hero-back]');await see('#intro .actorHeading');
      assert.equal(key('actor'),name);
    }
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await p.goto(src+'#world=208&co=张飞.刘表.甘夫人');
  for(const name of ['张飞','刘表','甘夫人'])await see('#yearMarks button:has-text("'+name+'")');
  assert.equal(await p.locator('#yearMarks [data-origin]').count(),3);
  await p.goto(src+'#world=208&at=changbanpo');await see('#intro .localPeople');
  assert.equal(await p.locator('#intro .localPeople [data-actor]').count(),2);
  await hit('#intro .localPeople [data-act=castShelf]');await see('#nameIndex [data-actor=鲁肃]');
  await hit('#nameIndex [data-actor=赵云]');await hit('#intro [data-actor-scenes]');
  await see('.starBook[open]');assert.equal(key('stars'),'lostmother');
  await hit('.starHead [data-exit]');await hit('#intro [data-actor-back]');await see('#nameIndex [data-actor=赵云]');
  await p.goto(src+'#world=215&at=hefei');
  await hit('#intro [data-actor=孙权]');await see('.annualStops [data-city=hefei]');
  assert.equal(key('site'),'hefei');await p.reload();
  await hit('.annualStops [data-person-stop]:last-child');await see('.annualStops [data-city=xiaoyaojin]');
  assert.equal(key('site'),'xiaoyaojin');
  await hit('#yearMarks [data-person-stop]:has-text("合肥")');
  assert.equal(key('site'),'hefei');
  await hit('[data-actor-back]');await see('.townTitle');assert.equal(key('at'),'hefei');
  await p.goto(src+'#world=215&co=孙权.张辽&pick=annalxiaoyaojin._');
  await hit('#yearMarks [data-co-read="0"]');await see('.annualStops [data-city=xiaoyaojin]');
  assert.equal(key('site'),'xiaoyaojin');
  await hit('[data-actor-back]');await see('.coLines');
  await p.goto(src+'#world=208&open=people.localPeople-hanjin');
  await hit('#localPeople [data-actor=刘备]');await see('.annualStops [data-city=hanjin]');
  assert.equal(key('site'),'hanjin');await hit('#track [data-act=prev]');
  await see('.annualStops [data-city=changbanpo]');assert.equal(key('site'),null);
  await hit('[data-actor-back]');await see('#localPeople');
  await p.goto(src+'#world=208&actor=刘备&site=xiakou&track=history');
  await hit('[data-year-reading]');await see('#nameSky');
  assert.equal(key('part'),'xiakou-jiangxia-divided-defense');
  await hit('[data-book-land]');
  for(const title of ['刘琦请整军','孔明请屯兵'])await see('#yearMarks button:has-text("'+title+'")');
  await hit('[data-hero-back]');await see('.annualStops [data-city=xiakou]');
  assert.equal(key('site'),'xiakou');assert.equal(key('track'),'history');
  await hit('#intro p [data-actor=刘琦]');await see('.actorHeading:has-text("刘琦")');
  await p.goto(src+'#world=208&at=hanjinkou&along=han');
  await hit('.localPeople [data-actor=刘备]');await see('.annualStops [data-city=hanjin]');
  await hit('#track [data-act=next]');await see('.annualStops [data-city=xiakou]');
  await hit('[data-actor-back]');await see('.waterBand');
  assert.equal(key('along'),'han');
  assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','地方史事、出处、年图、英雄如星和史演同图');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const s of [[320,630,true],[390,844],[820,1080],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
