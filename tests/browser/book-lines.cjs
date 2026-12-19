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
  const start='#world=198&hero=吕布&part=baimenlou-decisions';
  await p.goto(src+start);
  await see('#nameSky [data-book-peer=刘备][data-same=true]');
  assert(await at('.bookOrbit').evaluate(el=>!!el.querySelector('line.elsewhere')&&!!el.querySelector('line.sameLine')));
  await hit('#nameSky [data-book-peer=刘备]');await see('#intro [data-book-read] mark');
  assert.equal(key('within'),'19.44');
  assert.match(await at('#intro [data-book-read]').textContent(),/玄德答曰/);
  await hit('[data-book-land]');await see('.linePeople');
  await hit('#intro [data-act=bookPeers]');await see('#bookPeers .choiceGroups');
  assert.match(await at('#bookPeers .choiceGroups').textContent(),/本段4同篇其他段7/);
  await hit('#bookPeers [data-scope="1"]');await see('#bookPeers [data-book-peer=侯成]');
  await hit('#bookPeers [data-page="1"]');await see('#bookPeers [data-book-peer=陈宫]');
  await hit('#bookPeers [data-scope="0"]');await hit('#bookPeers [data-book-peer=董卓]');
  await see('#intro [data-book-read] mark');assert.equal(key('hero'),'董卓');
  assert.equal(key('within'),'19.44');assert.equal(key('land'),'1');
  await hit('[data-hero-back]');await see('#bookPeers [data-book-peer=董卓]');
  await hit('#drawer [data-act=close]');await see('.linePeople');
  await hit('#intro [data-book-read]');await see('#chapter mark');
  assert.equal(await at('#chapter mark').textContent(),'玄德');
  if(!offline){
    const u=new URL(await at('.booktools a').getAttribute('href'),p.url());
    const params=new URLSearchParams(u.hash.slice(1));
    assert.equal(new URLSearchParams(params.get('fromMap')).get('within'),'19.44');
    assert.match(params.get('cite'),/044\.90\.2/);
  }
  const cold=await b.newPage({viewport:{width,height},offline});
  await cold.goto(p.url());await cold.locator('#chapter mark').first().waitFor({timeout:8500});
  assert.equal(await cold.locator('#chapter mark').first().textContent(),'玄德');await cold.close();
  await p.goto(src+'#world=198&hero=吕布&with=董卓&part=baimenlou-decisions');
  await see('#intro [data-book-read="19.39"]');await hit('[data-twin-ref="19.44"]');
  await see('#intro [data-book-read="19.44"] mark');
  assert.equal(key('within'),'19.44');
  assert.equal(await p.locator('#intro [data-book-read]').count(),1);
  await hit('#intro [data-book-read]');await see('#chapter mark');
  assert.deepEqual(await p.locator('#chapter mark').allTextContents(),['董卓','呂布']);
  await p.reload();await see('#chapter mark');
  assert.deepEqual(await p.locator('#chapter mark').allTextContents(),['董卓','呂布']);
  await p.goBack();await see('#intro .pairNames');
  await hit('#intro [data-book-peer=吕布]');await see('#nameSky strong');
  assert.equal(key('within'),'19.44');assert.equal(key('with'),null);
  await p.goto(src+start+'&within=19.38');await see('#intro [data-book-read] mark');
  assert.equal(key('within'),null);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  // From here the nearest name is the exhausted rider at the bridge,
  // not the first mention near the beginning of this long paragraph.
  const bridge='#world=208&hero=张飞&part=zhaoyun-reaches-zhangfei-bridge&within=42.1&inYear=1&land=1';
  await p.goto(src+bridge);await hit('#intro [data-book-peer=赵云]');
  await see('#intro [data-book-read] mark');
  assert.equal(key('near'),'张飞.184');
  assert.match(await at('#intro [data-book-read]').innerText(),/赵云到得桥边.*张飞.*翼德援我/);
  await p.reload();await hit('#intro [data-book-read]');await see('#chapter mark');
  const marked=await at('#chapter mark').evaluate(e=>[e.textContent,e.nextSibling?.textContent]);
  assert.equal(marked[0],'趙雲');assert.match(marked[1],/^到得橋邊/);
  await hit('.roomHead [data-act=close]');await see('#intro [data-book-peer=张飞]');
  await hit('#intro [data-book-peer=张飞]');await see('#intro [data-book-read] mark');
  assert.equal(key('inYear'),'1');assert.equal(key('near'),'赵云.171');
  assert.match(await at('#intro [data-book-read]').innerText(),/赵云到得桥边.*张飞/);
  await hit('#track [data-act=next]');
  assert.equal(key('near'),null);
  await p.goto(src+bridge+'&near=赵云.9999');await see('#intro [data-book-read] mark');
  assert.equal(key('near'),null);
  assert.deepEqual(errors,[]);
  console.log(width,offline?'断网':'站点','白门楼段内换人、跨段、对读、纸本、双引句、刷新与旧地址');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{for(const s of [[320,655,true],[390,844],[820,1080],[1440,900]])await run(b,...s)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
