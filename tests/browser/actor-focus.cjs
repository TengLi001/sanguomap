'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {annual}=require('../../scripts/index-original.cjs');
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const one='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const years=Array.from(annual.years,([y,{actors,sites}])=>[y,actors.map(a=>a.name),sites.flatMap(s=>s.actors.map(a=>a.name))]);
async function inspect(b,width,height,offline=false){
  const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<900,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(7600);
  const src=offline?one:site;
  const hit=s=>p.locator(s).filter({visible:true}).first().click();
  const active=s=>p.locator('#yearMarks [data-actor="'+s+'"][aria-pressed=true]').first();
  await p.goto(src+'#world=198');
  await p.locator('#yearMarks [data-actor=吕布]').waitFor();
  for(let i=0;i<4;i++)await hit('#zoom [data-act=in]');
  await hit('#intro [data-actor=吕布]');await active('吕布').waitFor();
  const original=await active('吕布').boundingBox();
  await hit('#zoom [data-act=reset]');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const reset=await active('吕布').boundingBox();
  assert(Math.hypot(reset.x-original.x,reset.y-original.y)<2);
  await hit('#yearMarks [data-actor=曹操]');await active('曹操').waitFor();
  const after=await p.locator('#yearMarks [data-actor=吕布]').boundingBox();
  assert(Math.hypot(reset.x-after.x,reset.y-after.y)<2);
  const sample=width===320||width===1440?years:years.filter(([y])=>[184,190,198,200,208,213,219,224,234,245,271,280].includes(y));
  const fails=await p.evaluate(async list=>{
    const errors=[],wait=()=>new Promise(requestAnimationFrame);
    const overlaps=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    for(const [y,names,expected] of list)for(const name of names){
      location.hash='world='+y+'&actor='+encodeURIComponent(name);
      await wait();await wait();
      const buttons=[...document.querySelectorAll('#yearMarks:not([hidden]) [data-actor]')];
      if(buttons.some(b=>!expected.includes(b.dataset.actor)))errors.push([y,name,'异年人物']);
      const near=y===224?['徐盛','曹丕']:y===219?(['关羽','吕蒙'].includes(name)?['关羽','吕蒙']:['曹操','夏侯渊']):[];
      if(near.some(n=>!buttons.some(b=>b.dataset.actor===n)))errors.push([y,name,'近邻缺失']);
      if(y===217&&name==='吕蒙'&&buttons.length!==1)errors.push([y,name,'陆口应可独读']);
      if(expected.length&&!buttons.some(b=>b.dataset.actor===name&&b.matches('[aria-pressed=true]')))errors.push([y,name,'当前人物']);
      const inspect=()=>{
        const marks=[...document.querySelectorAll('#yearMarks:not([hidden]) button')];
        const map=document.querySelector('#map').getBoundingClientRect();
        for(const [i,button] of marks.entries()){
          const box=button.getBoundingClientRect();
          if(!box.width||!box.height||box.top<map.top||box.left<map.left||box.right>map.right||box.bottom>map.bottom)errors.push([y,name,'不可见']);
          for(const peer of [...marks.slice(i+1),...document.querySelectorAll('#layers,#legend,#zoom')]){
            if(peer.offsetWidth&&overlaps(box,peer.getBoundingClientRect()))errors.push([y,name,button.textContent,peer.id||peer.textContent]);
          }
        }
      };
      inspect();
      if(buttons.length<expected.length){
        for(let n=0;n<8;n++)document.querySelector('#zoom [data-act=out]').click();
        await wait();await wait();
        const wide=[...document.querySelectorAll('#yearMarks:not([hidden]) [data-actor]')];
        if(wide.map(b=>b.dataset.actor).sort().join()!=expected.slice().sort().join())errors.push([y,name,'缩小后同年人物',wide.map(b=>b.dataset.actor)]);
        inspect();
      }
    }
    return errors;
  },sample);
  const routes=[...annual.people.values()].flat().filter(a=>a.multiple||a.regional);
  const additional=await p.evaluate(async routes=>{
    const errors=[],frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    for(const {hash,name,id,multiple} of routes){
      if(location.hash.slice(1)!==hash){
        const moved=new Promise(done=>addEventListener('hashchange',done,{once:true}));
        location.hash=hash;await moved;
      }
      await frame();
      const markers=()=>[...document.querySelectorAll('#yearMarks [data-actor]')];
      const check=(wide)=>{
        const all=markers(),active=all.find(b=>b.dataset.actor===name&&b.matches('[aria-pressed=true]'));
        if(!active||active.closest('.yearLabel').querySelector('[data-city]')?.dataset.city!==id)errors.push([hash,wide,'焦点']);
        if(wide&&all.length<2)errors.push([hash,'同年人物']);
        if(!wide&&multiple&&document.querySelectorAll('#yearMarks [data-person-stop]').length!==2)errors.push([hash,'另两处']);
      };
      check(false);
      for(let i=0;i<7;i++)document.querySelector('#zoom [data-act=out]').click();
      await frame();check(true);
      document.querySelector('#zoom [data-act=reset]').click();await frame();check(false);
    }
    return errors;
  },routes.map(({hash,name,id,multiple})=>({hash,name,id,multiple})));
  assert.deepEqual(additional,[]);
  assert.deepEqual(fails.slice(0,6),[],fails.length+' 处');assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','放大后选人、同年换人、检查同图人物',sample.flatMap(a=>a[1]).length);
  await p.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const screen of [[320,608,true],[390,844],[820,1100],[1440,900]])await inspect(browser,...screen)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
