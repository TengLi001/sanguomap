'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {annual,events,model,links,cn}=require('../../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const references=require('../../site/novel-references').create(require('../../site/novel-postings'),cn);
const thread=require('../../site/atlas-thread').create(model,events,locations);
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const book=require('../../site/book-stars').create(require('../../site/novel-segments'),{annual,events,links,references,places,thread:()=>thread,stars:()=>model});
const roster=[...book.byName.keys()].map(name=>[name,references.contexts(name).length]);
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html',file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(b,width,height,offline){
  const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<900,reducedMotion:offline?'reduce':'no-preference'});
  const errors=[],src=offline?file:root;
  p.setDefaultTimeout(7700);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),see=s=>at(s).waitFor(),hit=s=>at(s).click();
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const find=async q=>{
    await at('#query').fill(q);
    await at('#query').press('Enter');
  };
  await p.goto(src+'#world=198&find=陈宫');
  await see('[data-find-person=陈宫]');await hit('[data-find-person=陈宫]');
  await see('[data-actor-back]');assert.equal(key('actor'),'陈宫');
  await hit('[data-actor-scenes]');await see('.starBook');assert.equal(key('stars'),'question');
  await hit('.starHead [data-exit]');await hit('[data-actor-back]');await see('[data-find-person=陈宫]');
  await find('280 关羽');
  assert.match(await at('#results').innerText(),/280 年图暂未标出关羽[\s\S]*219 年/);
  await hit('[data-find-person=关羽]');await see('#intro [data-actor-back]');assert.equal(+key('world'),219);
  await hit('[data-actor-back]');await see('#query');assert.equal(await at('#query').inputValue(),'280 关羽');
  await find('王粲');await see('.findPerson b');
  const clip=await at('.findPerson b').innerText();
  assert.match(clip,/王.*粲/);
  await hit('.findPerson');await see('#intro [data-hero-back]');
  assert.equal(key('hero'),'王粲');assert.equal(key('part'),'jingzhou-council');
  await hit('#intro [data-hero-back]');await see('#query');
  await find('李丰');
  assert.equal(await p.locator('#results [data-hero-part]').count(),3);
  const branch=at('#results [data-hero-part]').last();
  assert.equal(await branch.getAttribute('data-hero'),'李丰');
  await p.locator('#results [data-hero-part]').nth(1).click();
  await see('.nameBranch');assert.match(await at('.nameBranch').innerText(),/李严之子/);
  await p.reload();await see('.nameBranch');assert.match(await at('.nameBranch').innerText(),/李严之子/);
  await hit('[data-hero-back]');await see('#query');
  await find('208 刘备 曹操 孙权');
  await see('#results [data-co]');
  assert.equal(await p.locator('#results .queryMarks').count(),0);
  await hit('#results .yearRoute summary');await hit('#results [data-find="208 孙权"]');
  await see('[data-find-person=孙权]');
  await find('刘备');await hit('.profileMore summary');
  await at('.profileMore .choiceQuery').fill('白门楼');
  await hit('.profileMore [data-event]');
  await p.goBack();await see('.profileMore[open]');
  assert.equal(await at('.profileMore .choiceQuery').inputValue(),'白门楼');
  for(const name of ['张飞','208年张飞在哪里']){
    await p.goto(src+'#world=208&find='+name);await see('[data-year-reading]');
    assert.match(await at('.findPerson').innerText(),/208 年[\s\S]*长坂[\s\S]*断桥/);
    await hit('.findPerson');await see('#intro [data-actor-back]');
    assert.equal(key('actor'),'张飞');await hit('[data-actor-back]');
    await hit('[data-year-reading]');await see('#intro [data-hero-back]');
    assert.equal(key('world'),'208');assert.equal(key('land'),'1');
    assert.equal(key('part'),'changban-bridge');
    await hit('#intro [data-hero-back]');await see('#query');assert.equal(await at('#query').inputValue(),name);
  }
  await p.goto(src+'#world=208&find=张飞');await hit('[data-year-reading]');
  const track='#track .personList',range='#track #time';
  const check=async(size,year)=>{
    await p.waitForFunction(([sel,n])=>document.querySelector(sel)?.max===String(n-1),[range,size]);
    assert.equal(key('world'),String(year));
    assert.equal(key('inYear'),'1');
    assert.equal(await at(track+' b').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    assert.match(await at(track).getAttribute('aria-label'),new RegExp(year+' 年'));
  };
  await check(21,208);
  await hit('#track [data-act=next]');await hit('#track [data-act=next]');
  await check(21,208);assert.equal(key('within'),'42.1');
  await hit('#track [data-book-land]');await hit('#nameSky [data-book-peer=赵云]');
  await check(27,208);assert.equal(key('within'),'42.1');
  await hit('#track [data-book-land]');await p.reload();
  await check(27,208);assert.equal(key('hero'),'赵云');
  await hit(track);await see('#bookParts [data-in-year][aria-current]');
  await hit('#bookParts [data-scope="1"]');await hit('#bookParts [aria-current]');
  assert.equal(key('inYear'),null);
  await see(track);assert((+await at(range).getAttribute('max'))>27);
  await p.goto(src+'#world=184&hero=张飞&part=opening-oath&within=1.14&witness=oath&brief=1&land=1&via=208');
  await hit(track);await hit('#bookParts [data-scope="2"]');await hit('#bookParts [data-in-year]');
  await check(8,184);assert.equal(key('via'),'208');assert.equal(key('brief'),null);
  await at(range).press('End');await check(8,184);assert.equal(await at(range).inputValue(),'7');
  await p.reload();await check(8,184);assert.equal(await at(range).inputValue(),'7');
  await p.goto(src+'#world=263&find=诸葛亮');await see('.findPerson b');
  assert.match(await at('.findPerson').innerText(),/身后提及/);
  await hit('.findPerson');await see('.bookEcho button');
  const origin=p.url();await p.reload();await see('.bookEcho button');
  await hit('.bookEcho button');await see('[data-story-return]');
  assert.equal(key('world'),'234');assert.equal(key('scene'),'wind');
  await hit('[data-story-return]');await see('.bookEcho');assert.equal(p.url(),origin);
  await hit('#intro [data-hero-back]');await see('#query');
  await p.goto(src+'#world=198&find=陈宫');await see('[data-find-person=陈宫]');
  const cases=offline?roster:roster.filter(([name,count])=>count||['王粲','刘备','牧童','李氏','陈宫'].includes(name));
  const result=await p.evaluate(async list=>{
    const input=document.getElementById('query'),out=document.getElementById('results'),panel=document.getElementById('drawer');
    const time=[],fail=[],missing=[];
    let maxHeight=0;
    for(const [i,[name,count]] of list.entries()){
      const t=performance.now();
      input.value=name;input.dispatchEvent(new Event('input'));
      time.push(performance.now()-t);
      const entries=[...out.querySelectorAll('[data-hero]')];
      if(!entries.length||entries.some(e=>e.dataset.hero!==name))missing.push([name,entries.map(e=>e.dataset.hero)]);
      if(count&&entries.length!==count)fail.push([name,'分组',entries.length]);
      if(panel.scrollWidth>panel.clientWidth+1)fail.push([name,'宽度']);
      if(out.querySelectorAll('button.row:not(details button)').length>5)fail.push([name,'入口拥挤']);
      if(out.innerText.includes('undefined'))fail.push([name,'缺字']);
      maxHeight=Math.max(maxHeight,out.offsetHeight);
      if(i%32===31)await new Promise(requestAnimationFrame);
    }
    time.sort((a,b)=>a-b);
    return {fail:fail.slice(0,5),missing:missing.slice(0,10),p95:time[Math.floor(time.length*.95)],maxHeight};
  },cases);
  console.log(width,offline?'离线':'站点',cases.length,'人',result);
  assert.deepEqual(result.fail,[]);assert.deepEqual(result.missing,[]);assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const screen of [[320,690,true],[390,844],[820,1080],[1440,900]])await run(b,...screen)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
