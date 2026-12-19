'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const atlas=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
async function check(b,width,height,offline){
  const errors=[],src=offline?file:atlas;
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce',offline});
  p.setDefaultTimeout(7200);p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const stop=async suffix=>{await p.goto(src+'#world='+suffix+'&open=outings');await see('.outingLead')};
  const looks=async()=>{
    const issue=await p.evaluate(()=>{
      const d=document.querySelector('#drawer'),links=[...d.querySelectorAll('button,summary,a')].filter(b=>b.offsetWidth&&(b.matches('summary')||!b.closest('details:not([open])')));
      const misses=links.filter(b=>{
        const r=b.getBoundingClientRect();
        const x=r.x+r.width/2,y=r.y+r.height/2;
        return !b.contains(document.elementFromPoint(x,y));
      }).map(b=>b.innerText);
      return {misses,h:d.scrollHeight-d.clientHeight,w:d.scrollWidth-d.clientWidth,count:links.length};
    });
    assert.deepEqual(issue.misses,[],p.url()+' '+JSON.stringify(issue));
    assert(!issue.w&&issue.count<=6,p.url()+' '+JSON.stringify(issue));
  };
  await stop('198');await looks();await hit('.outingLead');await hit('[data-story-person=cao]');
  await hit('[data-story-person=liu]');await hit('[data-story-return]');await see('.outingLead');
  assert.equal(new URL(p.url()).hash,'#world=198&open=outings');
  await stop('248');await hit('.outingLead');await see('.actorHeading');
  assert.match(await at('.actorHeading').innerText(),/费祎/);
  await hit('.actorBack');await see('.outingLead');await hit('.outingLead');
  await hit('nav [data-act=outings]');await hit('.outingLead');await see('#cityEvents');
  await stop('213&actor=孙权');await hit('.outingLead');await see('.collation');
  await stop('224&actor=徐盛');await hit('.outingLead');await see('#chapter #c086-p023');
  await stop('210&pair=周瑜.鲁肃&when=legacy');await hit('.outingLead');await see('#chapter mark');
  await stop('200&hero=郭图&with=袁绍&part=wenchou-falls-yanjin');await hit('.outingLead');await see('#chapter mark');
  await stop('198&sample=90.3.85.4');await hit('.outingLead');await see('#chapter mark');
  await stop('198&scene=plead&role=bu');await hit('.outingLead');await see('#chapter mark');
  await stop('208');await looks();await hit('[data-act=gameShelf]');
  await see('#gameShelf [data-play-story=oars]');
  if(!offline){
    await see('#gameShelf [data-side-play=letter]');
    assert.equal(await p.locator('#gameShelf .gameEntry').count(),2);
    await hit('#gameShelf [data-scope="1"]');
    assert.equal(await p.locator('#gameShelf .gameEntry').count(),3);
    await see('#gameShelf [data-side-play=letter]');await see('#gameShelf [data-play-story=oars]');
  }
  await hit('#drawer [data-act=pop]');await hit('.outingRoutes summary');
  await hit('.outingRoutes [data-mode=quest]');await p.waitForURL(/#quest/);
  let n=0;
  if(offline||width===1440)for(let y=184;y<=280;y++){
    await stop(y);await looks();n++;
    assert.match(await at('.outingLead small').innerText(),new RegExp(y+' 年'));
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,offline?'断网':'站点','目录选读、合读、两人、城市、人物、展开游历与按年入局',n);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const dim of [[320,608,true],[390,844],[820,1080],[1440,910]])await check(browser,...dim)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
