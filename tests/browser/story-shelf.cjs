'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const site=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const covers={184:'opening-oath',208:'caihe-executed-fireboats-depart',223:'trust-children-as-father-zhaoyun-charge'};
async function inspect(b,width,height,year){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.stack));
  p.setDefaultTimeout(6200);
  const at=s=>p.locator(s).first(),click=s=>at(s).click(),see=s=>at(s).waitFor();
  const modal='#story-library[open]',query='#library-search',active='.story-library-card[aria-current]';
  const fill=q=>at(query).fill(q);
  async function shelf(){
    await see(modal);
    await p.waitForFunction(()=>document.querySelector('#story-library-items').children.length>0);
    const frame=await at(modal).evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight,el.querySelectorAll('[data-library-story]').length]);
    assert(frame[0]<=1&&frame[1]<=835&&frame[2]<=4,JSON.stringify(frame));
  }
  const focused=async sel=>p.waitForFunction(s=>document.activeElement.matches(s),sel);
  async function opened(unit){
    await see('#story-view .guide-heading');
    await p.waitForURL(url=>url.hash.includes('su='+unit));
    assert.match(await at('#story-view [data-story-exit]').textContent(),/返回故事目录/);
    await click('#story-view [data-story-exit]');
    await shelf();
  }
  try{
    await p.goto(site+'#view=home&season='+year);
    await click('[data-open-stories]');
    await shelf();
    assert.equal(await at('#library-map').getAttribute('href'),'atlas.html#world='+year+'&shelf=1');
    assert.equal(await at(active).getAttribute('data-library-unit'),covers[year]);
    assert.equal(await at('#story-library').evaluate(a=>a.scrollTop),0);
    const shown=await at('#library-pages').getAttribute('data-page');
    await click(active);await opened(covers[year]);
    await focused(active);await see('[data-library-resume]');
    assert.equal(await at('#library-pages').getAttribute('data-page'),shown);
    const current=()=>new URLSearchParams(new URL(p.url()).hash.slice(1));
    assert.equal(current().get('view'),'library');
    assert.equal(current().get('season'),String(year));
    await fill('孟德');await see('#library-topics a[href*="bookParts"]');
    assert.equal(await p.locator('#library-topics a:visible').count(),1);
    await click('[data-library-page="1"]');
    assert.equal(await at('#library-pages').getAttribute('data-page'),'1');
    const second=await at('.story-library-card').getAttribute('data-library-story');
    assert.equal(current().get('page'),'2');assert.equal(current().get('q'),'孟德');
    await p.reload();await shelf();await see('#library-topics a[href*="bookParts"]');
    assert.equal(await at('.story-library-card').getAttribute('data-library-story'),second);
    await click('#library-topics a[href*="bookParts"]');await see('#bookParts');
    assert(!current().has('shelf'));await click('#drawer .toLibrary');await shelf();
    await focused('#library-topics a[href*="bookParts"]');
    assert.equal(current().get('page'),'2');
    assert.equal(await at(query).inputValue(),'孟德');
    await click('.story-library-card');
    await see('#story-view .guide-heading');
    await p.reload();await click('#story-view [data-story-exit]');await shelf();
    await focused('[data-library-story="'+second+'"]');
    assert.equal(await at(query).inputValue(),'孟德');
    assert.equal(await at('#library-pages').getAttribute('data-page'),'1');
    await fill('馬忠');await click('#library-topics a[href*="bookNames"]');
    await see('#bookParts .choiceGroups');
    assert.match(await at('#bookParts .choiceGroups').innerText(),/潘璋部将[\s\S]*蜀军将领/);
    await click('#drawer .toLibrary');await shelf();
    assert.equal(await at(query).inputValue(),'馬忠');
    await fill('第一百二十回');
    assert.equal(await p.locator('.story-library-card').count(),1);
    assert.match(await at('.story-library-card').innerText(),/楼船东下/);
    await at('#library-era').selectOption('chibi');await see('#library-count');
    assert.equal(await p.locator('.story-library-card').count(),0);
    await fill('草船借箭');
    await see('.story-library-card[data-library-unit="fog-arrows-on-both-sides"]');
    await click('.story-library-card');await opened('fog-arrows-on-both-sides');
    assert.equal(await at('#library-era').inputValue(),'chibi');
    await click('#library-topics a[href*="play=oars"]');await see('#interlude[open]');
    assert.match(await at('[data-play-return]').innerText(),/故事目录/);
    assert(!current().has('shelf'));
    await click('[data-play-return]');await shelf();
    assert.equal(current().get('era'),'chibi');
    assert.equal(await at(query).inputValue(),'草船借箭');
    await click('[data-library-book]');await see('#reader-close:visible,#reader-mobile-back:visible');
    assert.match(await at('#reader-close:visible,#reader-mobile-back:visible').innerText(),/返回故事目录/);
    await click('#reader-close:visible,#reader-mobile-back:visible');await shelf();
    assert.equal(await at(query).inputValue(),'草船借箭');
    await fill('吕布');await click('#library-map');await see('#query');
    await p.waitForFunction(()=>document.querySelector('#query').value==='吕布');
    await click('#drawer .toLibrary');await shelf();
    assert.equal(await at(query).inputValue(),'吕布');
    await p.keyboard.press('Escape');await at(modal).waitFor({state:'hidden'});
    await click('[data-season="0"]');await click('[data-open-stories]');await fill('');
    await at('#library-era').selectOption('');await shelf();
    assert.equal(await at(active).getAttribute('data-library-unit'),covers[184]);
    await click('[data-library-resume]');await opened('fog-arrows-on-both-sides');
    await p.goto(site+'?shelf#view=atlas&y=198&l=xiapi');
    await click('#btn-stories');await shelf();
    await fill('街亭');await see('#library-topics a[href*="play=water"]');
    assert.equal(current().get('library'),'1');
    assert.equal(current().get('l'),'xiapi');
    await p.reload();await shelf();
    assert.equal(await at(query).inputValue(),'街亭');
    await click('#library-topics a[href*="play=water"]');await see('.runStage');
    const hot=p.url();
    assert.match(await at('[data-play-return]').innerText(),/故事目录/);
    const fresh=await b.newPage({viewport:{width,height}});
    await fresh.goto(hot);await fresh.locator('.runStage').waitFor();
    assert.match(await fresh.locator('[data-play-return]').innerText(),/街亭/);
    await fresh.close();
    await click('[data-play-return]');await shelf();
    await click('[data-library-close]');await at(modal).waitFor({state:'hidden'});
    await p.waitForURL(url=>!url.hash.includes('library'));
    assert.equal(current().get('l'),'xiapi');assert.equal(current().get('y'),'198');
    assert.deepEqual(errors,[]);
    console.log('卷首、按原段接读、检索、翻页、人物、游历和原著往返',width,year);
  }catch(e){console.error(width,decodeURI(p.url()),errors);throw e}
  finally{await p.close()}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const dims of [[320,630,223],[390,844,184],[820,1050,208],[1440,900,223]])await inspect(b,...dims)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
