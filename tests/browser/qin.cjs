'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const atlas=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function check(b,width,height,offline){
  const errors=[],src=offline?file:atlas;
  const view={viewport:{width,height},hasTouch:width<900,reducedMotion:width===320?'reduce':'no-preference',offline};
  const p=await b.newPage(view);p.setDefaultTimeout(8300);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const state=()=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get('take');
  const layout=async()=>{
    const bad=await p.evaluate(()=>{
      const d=document.querySelector('#interlude');
      const hit=[...d.querySelectorAll('button')].filter(b=>b.offsetWidth).filter(b=>{
        const r=b.getBoundingClientRect();
        return r.x<-.1||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).map(a=>a.outerHTML.slice(0,100));
      return [Math.max(0,d.scrollWidth-d.clientWidth),...hit];
    });
    assert.deepEqual(bad,[0],width+' '+p.url()+' '+JSON.stringify(bad));
  };
  await p.goto(src+'#world=228&actor=诸葛亮');await hit('nav [data-act=outings]');await hit('[data-play-story=qin]');await see('#playTitle');
  await layout();
  const score=async(word)=>{
    await hit('[data-qin-listen]');await see('.qinNotes .ringing');
    await p.keyboard.press('7'); // ignored while a phrase is playing
    await p.waitForFunction(()=>document.querySelector('[data-qin-listen]').getAttribute('aria-disabled')==='false');
    assert.match(state(),/^0[012]01/);await layout();
    for(const n of word)await p.keyboard.press(n);
  };
  // Exercise real cue timing on desktop and a reduced-motion offline phone.
  if(width===320||width>=1200){
    if(offline)await hit('[data-play-sound]');
    await score('1');await hit('[data-string="7"]');await see('[data-string="3"].nextNote');
    assert.equal(state(),'001101');
    await p.reload();await see('#playTitle');
    assert.equal(await at('[data-play-sound]').getAttribute('aria-pressed'),String(!offline));
    await hit('[data-qin-guide]');await hit('[data-string="3"]');await see('[data-string="5"].nextNote');
    if(width===320)await at('[data-string="5"]').tap();else await p.keyboard.press('5');
    await hit('[data-qin-guide]');
    await score('3563');await score('53213');await see('[data-qin-finish]');
  }else{
    await p.goto(src+'#world=228&at=xicheng&play=qin&take=020100');
    await see('#playTitle');await layout();
    for(const n of '53213')await hit('[data-string="'+n+'"]');
  }
  await hit('[data-qin-finish="2"]');
  const done=state();
  await see('.qinEnd p');assert.match(await at('.qinEnd').innerText(),/司马昭/);
  await hit('[data-qin-open=read]');await see('#chapter #c095-p012');await hit('.roomHead [data-act=close]');
  await see('.qinEnd p');assert.equal(state(),done);
  await hit('[data-qin-open=pair]');await see('#intro [data-pair-back]');
  assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('when'),'strings');
  await hit('#intro [data-pair-back]');await see('.qinEnd p');assert.equal(state(),done);
  await hit('[data-qin-all]');await see('.qinNotes .ringing');await hit('[data-qin-listen]');await see('.qinEnd p');
  await hit('[data-qin-another]');assert.equal(state(),'100000');
  await p.keyboard.press('Escape');
  if(width===320||width>=1200){
    await see('[data-play-story=qin]');assert(!await p.locator('#interlude').isVisible());
    assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('actor'),'诸葛亮');
  }
  await p.goto(src+'#world=228&at=xicheng');await hit('#intro [data-play-story=qin]');await see('#playTitle');
  await hit('[data-play-return]');await see('.townTitle');
  await p.goto(src+'#world=228&scene=strings&role=liang&trace=1');await hit('#intro [data-story-proof]');await see('#chapter mark');
  if(await p.locator('.roomFoot [data-act=names]').isVisible())await hit('.roomFoot [data-act=names]');
  await hit('#leafPlaces [data-play-story=qin]');await hit('[data-play-return]');await see('#chapter mark');
  assert.match(await at('#chapter mark').textContent(),/焚香操琴/);
  await p.goto(src+'#world=208&find=空城计');await hit('#results [data-play-story=qin]');await see('#playTitle');
  await hit('[data-play-return]');await see('#results');assert.equal(await at('#query').inputValue(),'空城计');
  await p.goto(src+'#world=228&at=xicheng&play=qin&take=020100');await see('#playTitle');
  if(width===820)for(const dim of [[750,382],[832,513],[320,608],[368,690],[1280,680],[1450,815]]){
    await p.setViewportSize({width:dim[0],height:dim[1]});await layout();
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,offline?'断网':'站点','琴句、两人、原段、同一局返回、地名和查找');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const dim of [[320,608,true],[390,844],[820,1080],[1440,910]])await check(browser,...dim)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
