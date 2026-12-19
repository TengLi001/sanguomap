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
  await p.goto(src+'#world=198&find=');
  await see('.findExamples button');
  const years=offline?Array.from({length:97},(_,i)=>i+184):[184,195,198,208,219,224,239,248,271,275,280];
  const failures=[],times=[];
  for(const y of years){
    await p.goto(src+'#world='+y+'&find=');
    await p.waitForFunction(y=>document.querySelector('.findExamples span')?.textContent.startsWith(y),String(y));
    const r=await p.evaluate(y=>{
      const one=s=>document.querySelector(s),field=one('#query'),out=one('#results');
      const expect={'读图':'#results [data-turn]','同图':'[data-co]','当年':'[data-find-person]','编年':'[data-world="'+y+'"]','全书':'[data-end-token]','对照':'[data-compare-place]'};
      const errors=[],cost=[];
      if(one('#drawer').scrollWidth>one('#drawer').clientWidth+1)errors.push('overflow '+y);
      for(let i=0;i<3;i++){
        const examples=out.querySelectorAll('.findExamples [data-find]');
        if(examples.length!==3){errors.push(y+' missing');break}
        const button=examples[i],tag=button.querySelector('small').textContent;
        const start=performance.now();
        button.click();
        if(!out.querySelector(expect[tag])||field.value!==button.dataset.find)
          errors.push([button.dataset.find,tag,out.innerText.slice(0,60)]);
        field.value='';field.dispatchEvent(new Event('input'));
        field.dispatchEvent(new Event('change'));
        cost.push(performance.now()-start);
      }
      return {errors,cost};
    },y);
    failures.push(...r.errors);times.push(...r.cost);
  }
  times.sort((a,b)=>a-b);
  console.log(width,offline?'离线':'站点',times.length,'问，点击并返回 p95',times[Math.floor(.95*times.length)],'ms');
  assert.deepEqual(failures.slice(0,5),[]);
  await p.goto(src+'#world=198&scene=question&role=gong&find=');
  await see('.findExamples [data-find^=陈宫]');
  await hit('.findExamples [data-find^=陈宫]');await see('.endScene');
  assert.equal(key('find'),'陈宫最后一次出现在哪里？');
  await p.reload();await see('.endScene');
  await at('#query').fill('');await hit('.findExamples [data-find^=下邳]');
  await hit('[data-compare-place]');await see('#duetCity');
  assert.deepEqual([key('vs'),key('world'),key('lens')],['198','199','xiapi']);
  await p.goBack();await see('[data-compare-place]');
  assert.equal(key('role'),'gong');
  await hit('#drawer [data-act=close]');await see('#intro .actorHeading');
  assert.equal(key('role'),'gong');assert.equal(key('find'),null);
  assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const screen of [[320,690,true],[390,844],[820,1080],[1440,900]])await run(b,...screen)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
