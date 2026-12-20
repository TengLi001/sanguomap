'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {model,events,annual}=require('../../scripts/index-original.cjs'),{locations}=window.SANGUO_DATA;
const byId=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../../site/atlas-thread').create(model,events,locations);
const tracks=require('../../site/person-track').create(annual,model,thread),Region=require('../../site/reading-region');
const states=[...model.byName.keys()].flatMap(name=>{
  return tracks.items(name).flatMap(entry=>(entry.scenes||[]).flatMap(scene=>{
    const moment=thread.moment(scene.id,entry.who),state=tracks.locate(null,moment);
    if(!state)return [];
    const {sites}=Region.subjects(state,moment.sites[0],byId);
    const hash='world='+scene.year+'&scene='+scene.id+'&role='+entry.who+'&trace=1';
    return [[hash,sites.length,state.index]];
  }));
});
const url=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const portable='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function inspect(browser,width,height,offline){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<=820,reducedMotion:width===390?'no-preference':'reduce'});
  const errors=[];p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(5300);
  const base=offline?portable:url;
  if(offline)await p.context().setOffline(true);
  const el=s=>p.locator(s).first(),hit=s=>el(s).click(),see=s=>el(s).waitFor();
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const get=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const first='#world=219&scene=rainwater&role=guan&trace=1';
  await p.goto(base+first);await see('.traceThere');await frame();
  assert.equal(await el('[data-layer=relief]').getAttribute('aria-pressed'),'true');
  const mark=async()=>p.evaluate(()=>{
    const s=document.querySelector('#chart'),rect=s.getBoundingClientRect();
    const ctx=s.getContext('2d'),pixels=ctx.getImageData(0,0,s.width,s.height).data;
    // A bright pin has a near-white core. Sample only the visible map.
    const found=[];
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]>250&&pixels[i+1]>243&&pixels[i+2]>203){
      const x=i/4%s.width,y=Math.floor(i/4/s.width);
      if(x>=(innerWidth>830?innerWidth*.35:0))found.push([x+rect.x,y+rect.y]);
    }
    return found;
  });
  const coord=id=>p.evaluate(id=>{
    const points=window.SANGUO_DATA.locations,spot=id=>points.find(p=>p.id===id);
    const chart=document.querySelector('#chart').getBoundingClientRect(),w=chart.width,h=chart.height;
    const mobile=w<=830,left=mobile?0:Math.min(440,w*(w<=1100?.35:.33));
    const camera=ReadingRegion.frame(['fancheng','jingzhou','maicheng'].map(spot),{
      w,h,left,mobile,s:Math.min((w-left)/(mobile?18:21),h/(mobile?13:15.8))
    });
    return [chart.left+camera.ox+(spot(id).lng-111)*.85*camera.s,chart.top+camera.oy+(33-spot(id).lat)*camera.s];
  },id);
  const [x,y]=await coord('fancheng');
  const atAnchor=async()=>(await mark()).some(([l,t])=>Math.hypot(x-l,y-t)<4);
  assert(await atAnchor(),width+' current pin');
  await hit('#zoom [data-act=in]');await frame();assert(await atAnchor(),width+' zoom anchor');
  await hit('#zoom [data-act=reset]');await frame();
  await p.mouse.click(...await coord('maicheng'));await frame();
  assert.equal(get('scene'),'smallcity');assert.match(await el('.geoRelation').textContent(),/北面/);
  await hit('[data-layer=events]');await frame();assert.equal(await p.locator('.traceThere').count(),0);
  await hit('[data-layer=realm]');await frame();assert.equal(get('layer'),'realm');
  await p.reload();await see('.traceThere');assert.equal(await el('[data-layer=realm]').getAttribute('aria-pressed'),'true');
  await hit('[data-layer=relief]');
  // Additional earlier entries move this stop along the rail.
  await p.locator('#yearMarks').getByRole('button',{name:/219 · 樊城 · 雨后相见/}).click();
  await frame();
  assert.equal(get('scene'),'rainwater');assert.equal(get('layer'),null);
  await hit('#intro [data-story-proof]');await see('#chapter mark');await p.goBack();await see('.traceHere');
  if(width===320||width>=1000){
    const bad=await p.evaluate(async states=>{
      const failures=[],q=s=>document.querySelector(s),frame=()=>new Promise(r=>requestAnimationFrame(r));
      const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
      for(const [hash,expected,index] of states){
        history.replaceState(null,'','#'+hash);dispatchEvent(new PopStateEvent('popstate'));await frame();
        const map=q('#map').getBoundingClientRect(),list=[...document.querySelectorAll('#yearMarks:not([hidden]) .yearLabel')];
        if(list.length!==expected||!q('.traceHere')||+q('#time').value!==index)failures.push([hash,expected,list.length]);
        for(const [i,item] of list.entries()){
          const r=item.getBoundingClientRect();
          if(!r.height||r.x<map.left||r.right>map.right||r.y<map.top||r.bottom>map.bottom)failures.push([hash,'出界',item.textContent]);
          for(const other of [...list.slice(i+1),q('#layers'),q('#legend'),q('#zoom')]){
            if(other.offsetWidth&&overlap(r,other.getBoundingClientRect()))failures.push([hash,item.textContent,other.id||other.textContent]);
          }
        }
      }
      return failures;
    },states);
    assert.deepEqual(bad.slice(0,5),[],bad.length+' failures @'+width);
  }
  await p.goto(base+'#world=198&hero=王粲&part=jingzhou-council&land=1');
  await see('#yearMarks [data-book-place=xiangyang]');
  await frame();
  const box=await el('#chart').boundingBox();
  for(let i=2;i<14;i++)await p.mouse.move(box.x+i*box.width/15,box.y+box.height*.53);
  await hit('[data-book-place=jiangxia]');await see('#drawer .localHero');
  assert.equal(errors.length,0,errors.join('\n'));
  console.log(width,offline?'断网':'站点','人物参照、缩放中心、河流地名、图层、刷新与原段返回',width===320||width>=1000?states.length:'抽查');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const a of [[390,844],[320,660,true],[1440,900],[820,1100]])await inspect(b,...a)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
