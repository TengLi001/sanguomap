'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const atlas=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function check(b,width,height,offline){
  const errors=[],src=offline?file:atlas;
  const view={viewport:{width,height},hasTouch:width<900,reducedMotion:width<390||width===820?'reduce':'no-preference',offline};
  const p=await b.newPage(view);p.setDefaultTimeout(8200);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{async writeText(s){window.savedLink=s}}}));
  const at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const state=()=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get('take');
  const ready=()=>see('[data-oars-drum][aria-disabled=false]');
  const helm=at('.oarsHelm');
  const layout=async()=>{
    const bad=await p.evaluate(()=>{
      const d=document.querySelector('#interlude');
      const hit=[...d.querySelectorAll('button,[role=slider]')].filter(b=>b.offsetWidth).filter(b=>{
        const r=b.getBoundingClientRect();
        return r.x<-.1||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).map(a=>a.outerHTML.slice(0,95));
      return [Math.max(0,d.scrollWidth-d.clientWidth),...hit];
    });
    assert.deepEqual(bad,[0],width+' '+p.url()+' '+JSON.stringify(bad));
  };
  const shot=async()=>{await hit('[data-oars-drum]');await ready()};
  await p.goto(src+'#world=208&at=sanjiangkou');
  await hit('#intro [data-play-story=oars]');await ready();await layout();
  if(width===320)await hit('[data-play-sound]');
  if(width<900){
    const r=await at('.oarsWater canvas').boundingBox(),u=Math.min(r.width*.121,r.height*.228,165);
    await p.touchscreen.tap(width/2-2*u,r.height*.45);
    assert.equal(await helm.getAttribute('aria-valuenow'),'2');
    await shot();
    await p.touchscreen.tap(width/2+2*u,r.height*.46);
  }else{
    const r=await at('.oarsWater canvas').boundingBox(),u=Math.min(r.width*.121,r.height*.228,165);
    await p.mouse.move(width/2,r.height*.65);await p.mouse.down();
    await p.mouse.move(width/2-u,r.height*.65,{steps:6});await p.mouse.up();
    await p.keyboard.press('d');await p.keyboard.press('d');
    await ready();assert.equal(state(),'011');await p.keyboard.press('4');
  }
  assert.equal(await helm.getAttribute('aria-valuenow'),'4');
  await shot();assert.equal(state(),'0133');await see('[data-oars-turn].playMain');
  await p.reload();await ready();assert.equal(await at('.oarsTally .north').textContent(),'右舷');
  assert.equal(await at('[data-play-sound]').getAttribute('aria-pressed'),String(width!==320));
  await hit('[data-oars-turn]');await ready();await layout();
  assert.equal(await at('.oarsTally .north').textContent(),'左舷');
  assert.equal(state(),'0138');
  if(!offline){
    await hit('[data-play-share]');
    const link=await p.evaluate(()=>window.savedLink);
    assert.equal(link,atlas+'#world=208&at=sanjiangkou&play=oars&take=02');
    const cold=await b.newPage(view);await cold.goto(link);await cold.locator('[data-oars-turn]').waitFor();
    assert.equal(await cold.locator('.oarsTally .full').count(),0);
    await cold.locator('[data-play-return]').click();await cold.locator('#intro [data-play-story=oars]').waitFor();
    assert.equal(new URL(cold.url()).hash,'#world=208&at=sanjiangkou');await cold.close();
  }
  assert.equal(state(),'0138');await shot();
  await p.keyboard.press('2');await hit('[data-oars-drum]');await see('.oarsFinish');
  assert.equal(state(),'013866');assert.match(await at('.oarsFinish h2').innerText(),/谢丞相箭/);await layout();
  if(width===820)for(const dim of [[320,608],[390,730],[710,331],[842,440],[1024,612],[1440,822]]){
    await p.setViewportSize({width:dim[0],height:dim[1]});await layout();
  }
  await hit('[data-oars-open=pair]');await see('[data-hero-back]');
  assert.match(decodeURIComponent(p.url()),/hero=诸葛亮&with=鲁肃&part=fog-arrows-on-both-sides/);
  await hit('[data-hero-back]');await see('.oarsFinish');assert.equal(state(),'013866');
  await hit('[data-oars-open=study]');await see('.collation');await hit('#drawer [data-act=close]');
  await see('.oarsFinish');assert.equal(state(),'013866');
  await hit('[data-oars-next]');await ready();assert.equal(state(),'12');
  await hit('[data-play-return]');await see('#intro [data-play-story=oars]');
  await p.goto(src+'#world=208&at=sanjiangkou&play=oars&take=0222222');await see('.oarsFinish');
  assert.match(await at('.oarsFinish h2').innerText(),/还差/);await layout();
  await hit('[data-oars-undo]');await ready();assert.equal(state(),'022222');
  await hit('[data-oars-drum]');await see('[data-oars-again]');await hit('[data-oars-again]');await ready();assert.equal(state(),'02');
  if(width===820)for(const dim of [[320,608],[710,331],[816,408],[1024,612],[1480,832]]){
    await p.setViewportSize({width:dim[0],height:dim[1]});await layout();
  }
  await p.goto(src+'#world=208&at=sanjiangkou&open=read-46-10');await see('#chapter #c046-p010');
  if(await p.locator('.roomFoot [data-act=names]').isVisible())await hit('.roomFoot [data-act=names]');
  await hit('#leafPlaces [data-play-story=oars]');await ready();await p.keyboard.press('Escape');
  await see('#chapter #c046-p010');
  await p.goto(src+'#world=198&find=草船借箭');await hit('#results [data-play-story=oars]');await ready();
  await hit('[data-play-return]');await see('#results');assert.equal(await at('#query').inputValue(),'草船借箭');
  await p.goto(src+'#world=208&hero=诸葛亮&with=鲁肃&part=fog-arrows-on-both-sides');
  await hit('nav [data-act=outings]');await hit('#drawer [data-play-story=oars]');await ready();
  await hit('[data-play-return]');await see('#drawer [data-play-story=oars]');
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,offline?'断网':'站点','江上转船、两舷、再试、孔明与鲁肃、孙权、原段与返回');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const dim of [[320,608,true],[390,844],[820,1080],[1440,910]])await check(browser,...dim)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
