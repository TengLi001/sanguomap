'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {model,events,annual,cn,links}=require('../../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../../site/atlas-thread').create(model,events,locations);
const references=require('../../site/novel-references').create(require('../../site/novel-postings'),cn);
const book=require('../../site/book-stars').create(require('../../site/novel-segments'),{
  events,links,places,references,annual,stars:()=>model,thread:()=>thread
});
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const roles=[],actors=[];
for(const scene of model.scenes)for(const [role,g] of scene.roles){
  const name=model.people.get(role).name;
  const view=book.choose(name,null,scene.year,false,g.ref,null,null,scene.id);
  if(view.aside||!references.count(name))roles.push({scene,g,role,name});
}
for(let year=184;year<=280;year++)for(const a of annual.get(year).actors){
  const entry=thread.fromActor(a);
  if(entry?.kind==='scene')actors.push({year,name:a.name,entry});
}
async function inspect(b,width,height,offline=false){
  const url=offline?file:site;
  const p=await b.newPage({viewport:{width,height},offline,reducedMotion:width===390?'no-preference':'reduce',hasTouch:width<=820});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5300);
  const at=s=>p.locator(s).filter({visible:true}).first(),see=s=>at(s).waitFor(),hit=s=>at(s).click();
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const go=hash=>p.goto(url+'#'+hash);
  const wide=width===320||width===1366;
  try{
    let n=0,d=0;
    for(const {scene,g,role,name} of roles){
      if(!wide&&!['riddle','tears','edictwest','shortflute','returngame','cupagain','message'].includes(scene.id))continue;
      await go('world='+scene.year+'&stars='+scene.id+'&follow='+role);
      await hit('.starDot[data-id="'+role+'"]');
      const target='.starDetail [data-hero="'+name+'"]';
      assert.match(await at(target).innerText(),new RegExp('第 '+g.ref.split('.')[0]+' 回'));
      await hit(target);
      await see('#intro [data-book-read] mark');
      assert.equal(key('within'),g.ref);
      assert.equal(key('witness'),scene.id);
      if(scene.id==='tears'&&name==='刘备'){
        await hit('#nameSky [data-book-peer=诸葛亮]');
        await see('#nameSky [data-book-peer=刘备][data-relation=line]');
        assert.equal(key('within'),'96.6');
        assert.equal(await at('#nameSky [data-book-peer=刘备] small').textContent(),'被追忆');
        await hit('#nameSky [data-book-peer=刘备]');
        await see('#intro [data-book-read] mark');
        assert.equal(key('witness'),'tears');
        await hit('#intro [data-book-read]');
        await see('#chapter mark');
        assert.equal(await at('#chapter mark').textContent(),g.quote);
        await p.reload();await see('#chapter mark');
        assert.equal(await at('#chapter mark').textContent(),g.quote);
        await p.goBack();await see('#intro [data-book-read]');
        await hit('[data-book-land]');
        await see('#intro .bookPlaces');
        assert.equal(await p.locator('#yearMarks [data-witness]').count(),0);
        await hit('#intro [data-act=bookPeers]');await hit('#bookPeers [data-book-peer=诸葛亮]');
        await see('#intro .actorHeading');
        assert.equal(key('within'),'96.6');
      }else{
        const label=at('#intro [data-book-read]');
        assert((await label.innerText()).includes(cn(g.quote).slice(0,9)));
        await hit('#intro [data-hero-back]');
        await see('.starDot[data-id="'+role+'"]');
        assert.equal(key('stars'),scene.id);
      }
      n++;
    }
    for(const {year,name,entry} of actors){
      if(!wide&&![198,208,219].includes(year))continue;
      await go('world='+year+'&actor='+name);
      await see('#intro [data-actor-scenes]');
      assert.match(await at('#intro [data-actor-scenes]').textContent(),/英雄如星/);
      assert.equal(await p.locator('#intro [data-hero]').count(),0);
      await hit('#intro [data-act=bookParts]');
      await see('#bookParts [data-book-part]');
      assert.equal(key('open'),'bookParts');
      assert.equal(key('actor'),name);
      if(name==='吕布'&&year===198){
        await p.reload();await see('#bookParts .startHere');
        await hit('#bookParts [data-book-part=baimenlou-decisions]');
        await see('#intro [data-book-read] mark');assert.equal(key('within'),'19.44');
        await hit('#intro [data-hero-back]');await see('#bookParts .startHere');
      }
      await hit('#drawer [data-act=close]');
      await hit('#intro [data-actor-scenes]');
      await see('.starBook[open] .starDate');
      assert.equal(key('stars'),entry.scene.id);
      await hit('.starHead [data-exit]');
      await see('#intro [data-actor-scenes]');
      assert.equal(key('actor'),name);
      d++;
    }
    assert.deepEqual(errors,[]);
    console.log(width,offline?'离线':'站点',n,'个引句入口',d,'个年图入口');
  }catch(e){console.error(width,decodeURI(p.url()),errors);throw e}
  finally{await p.close()}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const args of [[320,630,true],[390,844],[820,1100],[1366,768]])await inspect(b,...args)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
