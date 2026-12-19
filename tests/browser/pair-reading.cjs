'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {model,events,annual,cn}=require('../../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../../site/atlas-thread').create(model,events,locations);
const references=require('../../site/novel-references').create(require('../../site/novel-postings'),cn);
const pairs=require('../../site/pair-reading').create({annual,model,thread,references,places});
const frames=[...pairs.pairs.keys()].flatMap(code=>pairs.read(code,208).items.map(p=>
  [p.hash,p.sites.flatMap(s=>s.actors.map(a=>a.name)),p.proofs.length,p.index]));
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function run(b,width,height,offline=false){
  const base=offline?file:site,errors=[];
  async function fresh(address){
    const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<900,reducedMotion:width===390?'no-preference':'reduce'});
    p.on('request',r=>{if(offline&&/^https?:/.test(r.url()))errors.push(r.url())});
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6500);
    await p.goto(address);return p;
  }
  const p=await fresh(base+'#world=208&find='+encodeURIComponent('云长和孟德'));
  const el=s=>p.locator(s).filter({visible:true}).first(),hit=s=>el(s).click(),see=s=>el(s).waitFor();
  const get=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  await hit('#results .pairLead');await see('.pairNames');
  assert.equal(get('when'),'pass');assert.equal(get('pair'),'关羽.曹操');
  await hit('.pairLine');await see('#chapter mark');assert.match(await el('#chapter mark').textContent(),/雲長|云长/);
  await p.goBack();await see('.pairNames');
  await hit('[data-pair-stars]');await see('.starBook');await p.reload();
  await hit('.starHead [data-exit]');await see('.pairNames');
  await hit('#track [data-act=next]');await see('.pairAction');
  assert.equal(get('world'),'219');assert.match(await el('#yearMarks').innerText(),/樊城/);
  await hit('[data-layer=events]');await see('#yearMarks [data-actor=曹操]');
  await hit('[data-layer=relief]');await hit('.pairAction[data-pair-eye="0"]');await see('[data-actor-back]');
  await hit('[data-actor-back]');await see('.pairAction');assert.equal(get('when'),'y219');
  await hit('.personList');await el('#personStops input').fill('赠马');
  await hit('#personStops [data-person-stop]');await see('.pairLine');assert.equal(get('when'),'redsteed');
  await hit('#track [data-act=prev]');await p.reload();await hit('.actorBack');await see('#personStops');
  assert(await el('#personStops input').inputValue());
  await p.goBack();await see('.pairNames');await hit('.actorBack');await see('#query');
  assert.equal(await el('#query').inputValue(),'云长和孟德');
  await p.goto(base+'#world=208&pair=周瑜.鲁肃&when=legacy');
  await see('.pairLine');assert.equal(get('world'),'210');
  assert.doesNotMatch(await el('#yearMarks').innerText(),/周瑜|鲁肃/);
  await hit('[data-pair-read="1"]');await see('#chapter mark');assert.equal(await p.locator('#chapter mark').count(),2);
  const cold=await fresh(p.url());
  await cold.locator('#chapter mark').first().waitFor();assert.equal(await cold.locator('#chapter mark').count(),2);
  await cold.locator('.roomHead [data-act=close]').click();await cold.locator('.pairNames').waitFor();
  await cold.locator('.actorBack').click();await cold.locator('.overviewActions').waitFor();await cold.close();
  await p.goto(base+'#world=224&find=徐盛%20曹丕');await hit('#results .pairLead');await see('.pairAction');
  assert.equal(get('when'),'y224');assert(!await p.locator('#track').isVisible());
  await hit('.actorChoices [data-refs]');await see('#concordance');await p.goBack();await see('.pairAction');
  await p.goto(base+'#world=208&pair=关羽.曹操&when=legacy');await see('.overviewActions');
  const sample=width===320||width>=1300?frames:frames.filter((_,i)=>i%16===0);
  const issues=await p.evaluate(async frames=>{
    const issues=[],one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
    const frame=()=>new Promise(done=>requestAnimationFrame(done));
    for(const [hash,names,count,index] of frames){
      history.replaceState(null,'','#'+hash);dispatchEvent(new PopStateEvent('popstate'));await frame();
      const focus=one('.pairNames');
      if(!focus?.clientWidth||all('.pairLine').length!==count)issues.push([hash,'quotes']);
      const map=one('#map').getBoundingClientRect(),labels=all('#yearMarks .yearLabel');
      const people=all('#yearMarks .yearLabel>div button').map(n=>n.textContent);
      if(names.length!==people.length||!names.every(n=>people.includes(n)))issues.push([hash,'missing',names,people]);
      const intersects=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
      for(const [i,item] of labels.entries()){
        const r=item.getBoundingClientRect();
        if(!r.height||r.left<map.left||r.right>map.right||r.top<map.top||r.bottom>map.bottom)issues.push([hash,'edge']);
        for(const other of [...labels.slice(i+1),one('#layers'),one('#legend'),one('#zoom')]){
          if(other.offsetWidth&&intersects(r,other.getBoundingClientRect()))issues.push([hash,'markers',other.id]);
        }
      }
      if(document.documentElement.scrollWidth>innerWidth+1)issues.push([hash,'page']);
      if(!one('#track').hidden){
        if(+one('#time').value!==index)issues.push([hash,'step']);
        const names=all('#track .names button').map(n=>n.getBoundingClientRect());
        if(names.some((a,i)=>a.left< -1||a.right>innerWidth+1||i&&intersects(a,names[i-1])))issues.push([hash,'ticks']);
      }
    }
    return issues;
  },sample);
  console.log(width,offline?'断网':'站点','合读',sample.length,'异常',issues.length,issues.slice(0,5));
  assert.deepEqual(errors,[]);assert.equal(issues.length,0);await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const d of [[390,844],[320,690,true],[1440,910],[820,1110]])await run(b,...d)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
