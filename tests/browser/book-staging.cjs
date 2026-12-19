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
const shapes=new Map();
for(const part of book.byId.values())for(const name of part.names){
  const s=book.choose(name,part.id,198);
  s.period=cal.resolve(s);
  const {main,items}=book.sky(s);
  const key=[!!main,main?.n!==s.span.n,name.length,items.slice(0,6).map(p=>p.name.length+p.relation[0]).join('')].join('/');
  const url=BC.address(book.address(s),s.period);
  shapes.set(key,url);
}
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function inspect(b,width,height,offline=false){
  const p=await b.newPage({viewport:{width,height},offline,reducedMotion:width===390?'no-preference':'reduce',hasTouch:width<=820});
  const errors=[],url=offline?file:site;
  p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(6400);
  const at=s=>p.locator(s).filter({visible:true}).first(),see=s=>at(s).waitFor(),hit=s=>at(s).click();
  const sky='#nameSky ',read='#intro [data-book-read]',frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  await p.goto(url+'#world=208&stars=sails&voices=fire-1');
  await hit('.twoVoices [data-id=cao]');await hit('.starDetail [data-hero=曹操]');await see(read+' mark');
  assert.equal(key('witness'),'sails');assert.equal(key('within'),'49.33');
  assert.equal(await at(sky+'[data-book-peer=黄盖] small').innerText(),'江上');
  assert.equal(await at(sky+'strong').getAttribute('data-place'),'曹营');
  await hit(sky+'[data-book-peer=黄盖]');await see(read+' mark');
  assert.equal(key('within'),'49.32');assert.match(await at(read).innerText(),/黄盖在第三只火船上/);
  await hit(sky+'[data-book-peer=曹操]');await see(read+' mark');assert.equal(key('within'),'49.33');
  await p.goto(url+'#world=207&hero=刘备&part=liubiao-misses-chance');
  await see(sky+'[data-book-peer=蔡夫人][data-relation=parallel]');
  assert.equal(await at(sky+'[data-book-peer=蔡夫人] small').innerText(),'屏后');
  assert.equal(await at(sky+'[data-book-peer=刘表] small').innerText(),'同场');
  assert.equal(await at(sky+'[data-book-peer=曹操] small').innerText(),'同段');
  await p.goto(url+'#world=220&hero=卞太后&part=same-root-beans-immediate-poem-spares-zhi');
  await see(sky+'[data-book-peer=曹丕][data-relation=meet]');
  await hit(sky+'[data-book-peer=曹丕]');await see(read+' mark');
  assert.equal(key('witness'),'frombehind');assert.match(await at(read).innerText(),/兄何逼弟/);
  await hit('#track [data-book-land]');await see('#yearMarks [data-witness=frombehind]');
  await hit(read);await see('#chapter mark');await p.reload();await see('#chapter mark');
  assert.match(await at('#chapter mark').textContent(),/兄何逼弟/);
  await hit('#drawer [data-act=close]');await see('#yearMarks [data-witness=frombehind]');
  await hit('#track [data-book-land]');await see(sky+'strong');await frame();
  const list=Array.from(shapes.values()).filter((_,i)=>width===320||width===1366||i%31===0);
  const bad=await p.evaluate(async list=>{
    const q=s=>document.querySelector(s),pos=e=>e.getBoundingClientRect(),issues=[];
    const inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
    const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    for(const hash of list){
      history.replaceState(null,'','#'+hash);dispatchEvent(new PopStateEvent('popstate'));
      await new Promise(r=>requestAnimationFrame(r));
      const sky=pos(q('#nameSky')),key=pos(q('.bookLegend')),buttons=[...document.querySelectorAll('.bookOrbit button,.bookOrbit strong')];
      const failed=(reason,who='')=>issues.push([hash,reason,who]);
      if(!inside(key,sky))failed('图注');
      for(const [i,el] of buttons.entries()){
        const r=pos(el),name=el.textContent;
        if(!inside(r,sky)||overlap(r,key))failed('出界',name);
        if(buttons.slice(i+1).some(n=>overlap(r,pos(n))))failed('相叠',name);
        const icon=pos(el.querySelector('i'));
        if(el.matches('button')&&!el.contains(document.elementFromPoint(icon.x+icon.width/2,icon.y+icon.height/2)))failed('点按',name);
      }
    }
    return issues;
  },list);
  assert.deepEqual(errors,[]);assert.deepEqual(bad.slice(0,5),[],bad.length+' issues at '+width);
  console.log(width,offline?'断网':'站点',list.length,'同场、隔江、屏后与同段双幕，换人、引文与刷新');
  await p.close();
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{for(const args of [[320,630,true],[390,844],[820,1100],[1366,768]])await inspect(b,...args)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
