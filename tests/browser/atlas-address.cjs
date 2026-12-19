'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const site=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const errors=[];
const hash=p=>new URLSearchParams(new URL(p.url()).hash.slice(1));
const click=(p,s)=>p.locator(s).filter({visible:true}).first().click();
const see=(p,s)=>p.locator(s).first().waitFor({state:'visible'});
const showCitation=(p,word)=>p.waitForFunction(word=>{
  const [range]=CSS.highlights.get('atlas-citation')||[];
  const top=range?.getBoundingClientRect().top;
  return range?.toString().includes(word)&&top>0&&top<innerHeight;
},word);
const checkXu=async p=>{
  await see(p,'#chapter mark');
  assert.equal(hash(p).get('actor'),'徐盛');
  assert.equal(hash(p).get('open'),'refs-ivknh7.read-86-23');
  assert.equal(await p.locator('#chapter mark').first().innerText(),'徐盛');
};
async function run(b,width,height,offline=false){
  const at=offline?file:site+'atlas.html';
  const fresh=async url=>{
    const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<1000,reducedMotion:'reduce'});
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(7000);await p.goto(url);return p;
  };
  const closePaper=p=>click(p,'#reader-close,#reader-mobile-back');
  const p=await fresh(at+'#world=224&actor=徐盛&open=refs-ivknh7.read-86-23');
  await checkXu(p);
  if(!await p.locator('[data-map][aria-label*=建业]').isVisible())await click(p,'[data-act=names]');
  await click(p,'[data-map][aria-label*=建业]');
  await see(p,'#intro [data-continue]');
  assert.equal(hash(p).get('at'),'jianye');
  const city=await fresh(p.url());
  for(const tab of [city,p]){
    await click(tab,'#intro [data-continue]');
    await checkXu(tab);
  }
  await city.close();
  if(!offline){
    await click(p,'.booktools a');
    await showCitation(p,'徐盛');
    assert.equal(await p.locator('#reader .journey-return').count(),0);
    const friend=await fresh(p.url());
    await showCitation(friend,'徐盛');
    await friend.reload();await showCitation(friend,'徐盛');
    await friend.waitForFunction(()=>location.hash.includes('ru=reed-men-false-walls-and-storm'));
    for(const tab of [friend,p]){
      await closePaper(tab);await checkXu(tab);
      await click(tab,'.roomHead [data-act=pop]');
      await see(tab,'#concordance');
      assert.equal(hash(tab).get('open'),'refs-ivknh7');
    }
    await friend.close();
    for(const dest of ['world=224&actor=徐盛','world=208&turn=fire','world=208&scene=sails&role=cao']){
      await p.goto(at+'#'+dest);await click(p,'#paper-switch');
      await p.waitForFunction(()=>document.querySelector('#atlas-jump')?.textContent.includes('←'));
      await p.reload();
      await p.waitForFunction(()=>document.querySelector('#atlas-jump')?.textContent.includes('←'));
      await click(p,'#atlas-jump');
      await see(p,'#intro h1');
      assert.equal(decodeURI(new URL(p.url()).hash.slice(1)),dest);
    }
    await p.goto(at+'#world=208&turn=fire&stars=sails&voices=fire-1');
    await click(p,'[data-voice-proof]');
    await see(p,'.starPopup article mark');
    await click(p,'[data-full-proof]');
    await showCitation(p,'公覆');
    const cold=await fresh(p.url());
    await showCitation(cold,'公覆');
    await closePaper(cold);
    await see(cold,'.starCopy [data-voice-pick="fire-1"][aria-pressed=true]');
    await click(cold,'.starHead [data-exit]');
    await see(cold,'#intro [data-voices=fire]');
    await cold.close();
  }
  await p.close();
  console.log(width,offline?'离线卷中查图与分享':'建业、徐盛、纸本高亮、重开、朋友读原文与星图返回');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{
    for(const dims of [[390,844],[1440,900],[820,1180],[320,710,true]])await run(b,...dims);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
