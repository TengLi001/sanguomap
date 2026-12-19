'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const site=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html';
const file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const river=require('../../site/river-plate'),{plates}=river;
const {model,locations,events}=require('../../scripts/index-original.cjs');
const thread=require('../../site/atlas-thread').create(model,events,locations||window.SANGUO_DATA.locations);
async function inspect(b,width,height,offline=false){
  const url=offline?file:site;
  const errors=[],reduce=width!==390;
  const p=await b.newPage({viewport:{width,height},offline,reducedMotion:reduce?'reduce':'no-preference',hasTouch:width<=820});
  p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(5000);
  const go=async hash=>p.goto(url+'#world=208&'+hash);
  const click=async sel=>p.locator(sel).click();
  const query=()=>new URLSearchParams(new URL(p.url()).hash.slice(1));
  const plate=async (item,role)=>{
    await p.waitForSelector('[data-plate-role="'+role.id+'"][aria-current=true]');
    await p.waitForSelector('#yearMarks [data-city="'+item.places[0][0]+'"]');
    await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>window.scrollTo(0,0));
    await p.waitForTimeout(100);
    const state=await p.evaluate(()=>{
      const take=sel=>[...document.querySelectorAll(sel)];
      const visible=e=>e.getBoundingClientRect().width>0;
      const buttons=take('#yearMarks button, #riverPlate button, #layers button, #zoom button').filter(visible);
      const bad=[];
      for(const b of buttons){
        const r=b.getBoundingClientRect();
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if(!b.contains(hit)||r.x<0||r.right>innerWidth||b.closest('#riverPlate,#yearMarks')&&r.height<42)
          bad.push([b.outerHTML.slice(0,107),hit?.outerHTML.slice(0,74),r.x,r.y,r.width,r.height]);
      }
      const regions=take('#chart,#riverPlate').map(e=>e.getBoundingClientRect());
      const plate=regions[1],labels=take('#riverPlate button, #riverPlate .plateCaption, .plateBoat span');
      for(const [i,el] of labels.entries()){
        const r=el.getBoundingClientRect();
        if(r.x<plate.x||r.right>plate.right||r.y<plate.y||r.bottom>plate.bottom)bad.push(['clipped',el.textContent,r.x,r.y,r.width,r.height]);
        for(const other of labels.slice(i+1)){
          if(el.contains(other))continue;
          const s=other.getBoundingClientRect();
          if(Math.min(r.right,s.right)>Math.max(r.left,s.left)&&Math.min(r.bottom,s.bottom)>Math.max(r.top,s.top))
            bad.push(['overlap',el.textContent,other.textContent]);
        }
      }
      return {bad,roles:take('#riverPlate [data-plate-role]').map(e=>e.dataset.plateRole),
        places:take('#yearMarks [data-book-place]').map(e=>e.dataset.city),
        animation:take('.platePage svg *').some(e=>getComputedStyle(e).animationName!=='none'),
        gap:regions[1].top-regions[0].bottom,overflow:document.documentElement.scrollWidth-innerWidth,
        picture:document.querySelector('.platePage img').naturalWidth};
    });
    assert.deepEqual(state.bad,[],width+' '+JSON.stringify(state.bad));
    assert.deepEqual(state.roles,item.roles.map(r=>r.id));
    assert.deepEqual(state.places.sort(),item.places.map(([id])=>id).sort());
    assert.equal(state.animation,!reduce);
    assert(Math.abs(state.gap)<1&&state.overflow<=0&&state.picture>700,JSON.stringify(state));
  };
  const proof=async (role,line=role.line)=>{
    const [ch,n]=role.ref.split('.');
    await click('[data-plate-role="'+role.id+'"]');
    const marked=p.locator('#chapter mark').filter({hasText:line});
    await marked.waitFor();
    assert(query().get('open').endsWith('read-'+ch+'-'+n));
    await p.reload();
    await marked.waitFor();
    await p.goBack();
    await p.waitForSelector('#drawer',{state:'hidden'});
  };
  try{
    const s=plates.sails,[cao,gai]=s.roles;
    await go('actor=曹操&stars=sails&voices=fire-1');
    const start=p.url();
    await click('.starDate');
    await plate(s,cao);
    await click('[data-plate-role=gai]');
    await plate(s,gai);
    assert.equal(query().get('role'),'gai');
    await click('#yearMarks [data-city=chibi]');
    await p.waitForSelector('#drawer[open]');
    assert.equal(query().get('open'),'city-chibi');
    await p.goBack();
    await proof(gai);
    await click('#intro [data-story-return]');
    await p.waitForSelector('.starDate');
    assert.equal(p.url(),start);
    await go('hero=曹操&part='+s.part+'&within=49.33&witness=sails&land=1');
    await plate(s,cao);
    await click('#zoom [data-act=in]');
    await p.waitForTimeout(250);
    const x=async()=> (await p.locator('#yearMarks [data-city=sanjiangkou]').boundingBox()).x;
    const zoomed=await x();
    await click('[data-plate-role=gai]');
    await plate(s,gai);
    assert(Math.abs(await x()-zoomed)<2,'retain zoom');
    assert.equal(query().get('hero'),'黄盖');
    await click('#zoom [data-act=reset]');
    await click('[data-book-marks="1"]');
    await p.waitForSelector('#riverPlate',{state:'hidden'});
    assert.equal(query().get('marks'),'1');
    assert.equal(await p.locator('[data-book-marks="0"]').textContent(),'江面图');
    await click('[data-book-marks="0"]');
    await plate(s,gai);
    await proof(gai);
    await click('#yearMarks [data-city=sanjiangkou]');
    await p.waitForSelector('#drawer[open]');
    assert.equal(query().get('open'),'city-sanjiangkou');
    await p.goBack();
    await go('hero=黄盖&part='+s.part+'&within=49.33&land=1');
    await p.waitForSelector('#riverPlate',{state:'hidden'});
    assert.notEqual(await p.locator('#layers [data-book-marks="0"]:visible').count()?await p.locator('[data-book-marks="0"]').textContent():'','江面图');
    const fog=plates.fog;
    for(const isBook of [false,true]){
      await go(isBook?'hero=诸葛亮&part='+fog.part+'&land=1':'scene=fog&role=liang');
      await plate(fog,fog.roles[0]);
      for(const role of fog.roles){
        const reading=river.select(null,thread.moment(fog.id,role.id),null,model.pairs);
        if(role!==fog.roles[0])await click('[data-plate-role="'+role.id+'"]');
        await plate(fog,role);
        assert.equal(query().get(isBook?'hero':'role'),isBook?role.name:role.id);
        if((width===320||width===1366)||role.id==='cao')await proof(role,reading.line);
      }
      const end=p.url();
      await click('.plateBoat');
      await p.waitForSelector('#interlude[open]');
      assert.equal(query().get('play'),'oars');
      await click('[data-play-return]');
      await plate(fog,fog.roles[2]);
      assert.equal(p.url(),end);
      await click('#intro [data-collate=arrows]');
      await p.waitForSelector('#drawer[open]');
      assert.equal(query().get('open'),'study-arrows');
      await click('#drawer [data-literal=arrows]');
      await p.locator('#chapter mark').filter({hasText:'孔明教把船掉轉'}).waitFor();
      await p.goBack();
      await p.waitForSelector('#drawer [data-literal=arrows]');
      await p.goBack();
      await plate(fog,fog.roles[2]);
      assert.equal(p.url(),end);
    }
    // The boat game hands off to a two-person reading. A different
    // viewpoint must still let the reader recover both original marks.
    await go('hero=诸葛亮&with=鲁肃&part='+fog.part);
    await plate(fog,fog.roles[0]);
    assert.equal(await p.locator('#riverPlate [aria-current=true]').count(),2);
    assert.match(await p.locator('#intro .anchorNote').innerText(),/同舟/);
    assert.doesNotMatch(await p.locator('#intro .anchorNote').innerText(),/提及未必/);
    const both=p.url();
    await click('[data-plate-role=su]');
    for(const repeat of [false,true]){
      if(repeat)await p.reload();
      await p.waitForSelector('#chapter mark');
      assert.deepEqual(await p.locator('#chapter mark').allTextContents(),['孔明','魯肅']);
    }
    await click('#drawer [data-act=close]');await plate(fog,fog.roles[0]);
    await click('[data-plate-role=cao]');await plate(fog,fog.roles[2]);
    assert.equal(query().get('within'),'46.9');
    await click('[data-hero-back]');await plate(fog,fog.roles[1]);
    assert.equal(p.url(),both);
    await go('hero=鲁肃&with=曹操&part='+fog.part);
    await p.locator('#intro .anchorNote').filter({hasText:'曹营'}).waitFor();
    assert.equal(await p.locator('#riverPlate:visible').count(),0);
    await go('hero=黄盖&with=曹操&part='+s.part);
    await plate(s,gai);
    await click('[data-book-marks="1"]');
    await p.waitForSelector('#yearMarks [data-book-read]');
    assert.equal(query().get('marks'),'1');
    await p.reload();
    await click('[data-book-marks="0"]');await plate(s,cao);
    await click('#intro [data-twin-ref="49.33"]');
    await p.waitForSelector('#intro .anchorNote');
    assert.equal(query().get('within'),'49.33');
    assert.equal(await p.locator('#riverPlate:visible').count(),0);
    assert.deepEqual(errors,[]);
    console.log('ok',width,height,offline?'offline':'web');
  }catch(e){console.error(width,decodeURI(p.url()),errors);throw e}
  finally{await p.close()}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const dims of [[320,640,true],[390,844],[820,1080],[930,560],[1366,800]])await inspect(b,...dims)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
