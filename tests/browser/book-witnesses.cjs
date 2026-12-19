'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {model,events,annual,cn,links}=require('../../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../../site/atlas-thread').create(model,events,locations);
const references=require('../../site/novel-references').create(require('../../site/novel-postings'),cn);
const book=require('../../site/book-stars').create(require('../../site/novel-segments'),{
  events,links,places,references,annual,stars:()=>model,thread:()=>thread
});
const BC=require('../../site/book-calendar'),cal=BC.create(model);
const cases=new Map();
for(const part of book.byId.values())for(const [role,proofs] of Object.entries(part.proofs)){
  const name=model.people.get(role).name;
  for(const ref of [null,...Object.values(proofs).map(([n])=>part.ch+'.'+n)]){
    const s=book.choose(name,part.id,198,true,ref);
    s.period=cal.resolve(s);
    const w=book.witnesses(s);
    if(!w)continue;
    const key=BC.address(book.address(s),s.period);
    cases.set(key,[key,w.city.id,w.people.map(p=>p.name),name]);
  }
}
const url=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const portable='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(browser,width,height,offline=false){
  const errors=[];
  async function fresh(){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<=820,reducedMotion:width===390?'no-preference':'reduce'});
    if(offline)await page.context().setOffline(true);
    page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5800);
    return page;
  }
  const p=await fresh(),base=offline?portable:url;
  const el=s=>p.locator(s).first(),hit=s=>el(s).click(),see=s=>el(s).waitFor();
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const hash=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const id='beacons-block-lumeng-feigns-ill-luxun-sees';
  const first=base+'#world=219&hero=吕蒙&part='+id+'&via=217';
  await p.goto(first);await see('#nameSky strong');
  await hit('[data-book-land]');const where='#yearMarks [data-witness=ill]';
  await see(where);
  assert.deepEqual(await p.locator(where).allTextContents(),['陆逊','吕蒙']);
  assert.equal(await el(where+'[aria-current]').textContent(),'吕蒙');
  assert.match(await el('#intro [data-book-read]').innerText(),/第 13 段/);
  assert.match(await el('.bookPlaces').innerText(),/第 14 段 · 陆逊、吕蒙同场/);
  assert.equal(hash('via'),'217');
  await hit('[data-book-marks="1"]');await see('#yearMarks [data-book-read]');
  assert.equal(await p.locator(where).count(),0);
  await hit('[data-book-marks="0"]');await see(where);
  await hit(where+'[data-role=xun]');await see('#intro [data-story-proof]');await frame();
  const rect=async()=>p.locator('#yearMarks .yearLabel:has([aria-current]) div button').evaluateAll(ns=>ns.map(n=>[n.innerText,n.offsetLeft,n.offsetWidth]));
  const before=await rect();assert.equal(hash('role'),'xun');
  await hit('#yearMarks [data-story-person=meng]');await frame();
  assert.equal(hash('role'),'meng');assert.deepEqual(await rect(),before);
  await hit('#intro [data-story-proof]');await see('#chapter mark');
  assert.match(await el('#chapter mark').textContent(),/夜至陸口寨中，來見呂蒙/);
  await p.reload();await see('#chapter mark');
  const cold=await fresh();await cold.goto(p.url());
  await cold.locator('#chapter mark').first().waitFor();await cold.close();
  await p.goBack();await hit('#intro [data-story-return]');await see(where);
  assert.equal(hash('via'),'217');assert.equal(hash('hero'),'吕蒙');
  await p.goto(base+'#world=219&hero=孙权&part='+id+'&land=1');await p.locator('#intro .actorHeading').filter({hasText:'孙权'}).waitFor();await frame();
  assert.equal(await p.locator(where).count(),0);
  await p.goto(base+'#world=219&hero=吕蒙&with=陆逊&part='+id+'&marks=0');await see(where);
  assert.match(await el('#intro .anchorNote').innerText(),/14 段在陆口同场/);
  const states=Array.from(cases.values()).filter((a,i)=>width===320||width>1000||i%25===0);
  const bad=await p.evaluate(async states=>{
    const failures=[],q=s=>document.querySelector(s);
    const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    for(const [hash,place,names,current] of states){
      history.replaceState(null,'','#'+hash);dispatchEvent(new PopStateEvent('popstate'));
      await new Promise(r=>requestAnimationFrame(r));
      const map=q('#map').getBoundingClientRect(),root=q('#yearMarks:not([hidden])');
      const list=Array.from(root?.querySelectorAll('.yearLabel')||[]);
      const active=root?.querySelector('[data-witness][aria-current]');
      const marked=active?.closest('.yearLabel');
      if(!marked||active.textContent!==current||marked.querySelector('[data-city]')?.dataset.city!==place||
        Array.from(marked.querySelectorAll('[data-witness]'),n=>n.textContent).join()!=names.join())failures.push([hash,'选幕缺失',root?.innerText]);
      for(const [i,item] of list.entries()){
        const r=item.getBoundingClientRect();
        if(!r.height||r.x<map.left||r.right>map.right||r.y<map.top||r.bottom>map.bottom)failures.push([hash,'出界',item.textContent]);
        for(const other of [...list.slice(i+1),q('#layers'),q('#legend'),q('#zoom')]){
          if(other.offsetWidth&&overlap(r,other.getBoundingClientRect()))failures.push([hash,item.textContent,other.id||other.textContent]);
        }
        for(const name of item.querySelectorAll('[data-witness]')){
          const a=name.getBoundingClientRect();
          if(a.left<r.left-1||a.right>r.right+1)failures.push([hash,'姓名出界',name.textContent]);
        }
      }
    }
    return failures;
  },states);
  assert.deepEqual(errors,[]);assert.deepEqual(bad.slice(0,6),[],bad.length+' failures @'+width);
  console.log(width,offline?'断网':'站点',states.length,'在场、地点、人物顺序、逐字对读和独立重开');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const a of [[390,844],[320,660,true],[1440,900],[820,1100]])await run(b,...a)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
