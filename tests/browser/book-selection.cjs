'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {model,events,annual,cn,links}=require('../../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../../site/atlas-thread').create(model,events,locations);
const references=require('../../site/novel-references').create(require('../../site/novel-postings'),cn);
const book=require('../../site/book-stars').create(require('../../site/novel-segments'),{
  events,links,places,references,annual,stars:()=>model,thread:()=>thread
});
const selection=require('../../site/book-selection').create({book,model,references,thread,annual});
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const lists=[];
for(const [name,items] of book.byName){
  const s=book.choose(name,null,198);
  const branches=s.groups.length?s.groups:[{items}];
  for(const g of branches){
    const state=book.choose(name,g.items[0].id,198);
    const stops=selection.stops(state);
    if(!stops.length)continue;
    lists.push({hash:book.address(state)+'&open=bookParts',name,expected:stops.map(a=>a.part.id),lines:stops.filter(a=>!a.at).length});
  }
}
async function inspect(b,width,height,offline=false){
  const url=offline?file:site;
  const p=await b.newPage({viewport:{width,height},offline,reducedMotion:width===390?'no-preference':'reduce',hasTouch:width<=820});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6700);
  const at=s=>p.locator(s).filter({visible:true}).first(),see=s=>at(s).waitFor(),hit=s=>at(s).click();
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const go=hash=>p.goto(url+'#'+hash);
  try{
    const chosen=width===320||width===1366?lists:lists.filter(x=>['马忠','樊建','吕布','曹操','诸葛亮'].includes(x.name));
    for(const item of chosen){
      await go(item.hash);
      await p.waitForFunction(({expected,lines})=>{
        const rows=[...document.querySelectorAll('#bookParts .startHere')];
        return rows.length===expected.length&&rows.every((r,i)=>r.dataset.bookPart===expected[i])&&
          document.querySelectorAll('#bookParts .choiceExcerpt mark').length===lines;
      },item);
      const bad=await p.evaluate(()=>{
        const rows=[...document.querySelectorAll('#bookParts .startHere')];
        const invalid=rows.filter(el=>el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().height<44);
        return invalid.map(r=>[r.innerText,r.clientWidth,r.scrollWidth]);
      });
      assert.deepEqual(bad,[],item.name);
    }
    const step='#track [data-act=next]',lens='#track [data-book-land]',list='#track .personList';
    await go('world=198&hero=吕布&open=bookParts');
    await hit('#bookParts .startHere');
    await see(lens);
    assert.equal(key('brief'),'1');
    assert.equal(await at('#time').getAttribute('max'),'4');
    await hit(lens);
    for(const [i,city] of ['luoyang','hulao','changan','xuzhou','xiapi'].entries()){
      if(i)await hit(step);
      await see('#yearMarks [data-city="'+city+'"]');
      assert.equal(key('brief'),'1');
      assert.equal(key('hero'),'吕布');
      assert.equal(await at('#time').inputValue(),String(i));
    }
    await p.reload();
    await see('#yearMarks [data-city=xiapi]');
    assert.equal(key('witness'),'plead');
    await see('#yearMarks [data-witness=plead][data-role=liu]');
    await hit('#intro [data-book-read]');
    await see('#chapter mark');
    await p.goBack();
    await hit(list);
    await hit('#bookParts [data-scope="1"]');
    await see('#bookParts .choicePager');
    await hit('#bookParts [data-book-part]');
    await see(lens);
    assert.equal(key('brief'),null);
    assert.equal(await at('#time').getAttribute('max'),'112');
    await p.goBack();await see('#bookParts .choicePager');
    assert.equal(await at('#bookParts [aria-pressed=true]').getAttribute('data-scope'),'1');
    await at('#bookParts input').fill('虎牢关');
    await hit('#bookParts [data-book-part]');
    await see(lens);assert.equal(key('brief'),null);
    await go('world=198&hero=樊建&open=bookParts');
    await hit('#bookParts .startHere:has-text("111 回")');
    await see('#intro [data-book-read] mark');
    assert.equal(key('within'),'111.3');
    await hit('#intro [data-book-read]');
    await see('#chapter mark');
    assert.equal(await at('#chapter mark').textContent(),'樊建');
    await p.goBack();await see(lens);
    await go('world=219&hero=马忠');
    await hit('.actorHeading .nameBranch');
    await hit('#bookParts [data-scope="1"]');
    await hit('#bookParts [data-book-part]');
    await hit(list);
    assert.match(await at('#drawerTitle').textContent(),/蜀军将领/);
    await hit('#bookParts .startHere');
    await see(lens);
    for(let i=0;i<5;i++){
      if(i)await hit(step);
      await see('#intro [data-book-read] mark');
      assert.equal(references.context('马忠',book.byId.get(key('part')).ch),'蜀军将领');
      assert.equal(key('brief'),'1');
    }
    await go('world=198&hero=王粲&brief=1');
    await see('#intro [data-book-read] mark');
    assert.equal(key('brief'),null);
    assert.deepEqual(errors,[]);
    console.log(width,offline?'离线':'站点',chosen.length,'个选读目录，吕布五处、全文检索、樊建议论和吴蜀分读');
  }catch(e){console.error(width,decodeURI(p.url()),errors);throw e}
  finally{await p.close()}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{for(const args of [[320,630,true],[390,844],[820,1100],[1366,768]])await inspect(b,...args)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
