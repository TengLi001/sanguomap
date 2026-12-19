'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const root=(process.env.ATLAS_BASE||'http://127.0.0.1:8788/')+'atlas.html',file='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const inspect=()=>{
  const rect=e=>e.getBoundingClientRect();
  const box=rect(document.querySelector('#map'));
  const areas=[...document.querySelectorAll('#courseMap button')];
  const marks=[...document.querySelectorAll('#courseMap i')];
  const legend=document.querySelector('#legend'),zoom=document.querySelector('#zoom');
  const errors=[];
  const overlap=(x,y,g=0)=>x.left<y.right+g&&y.left<x.right+g&&x.top<y.bottom+g&&y.top<x.bottom+g;
  const hidden=x=>x.top<box.top-1||x.left<-1||x.right>box.right+1||x.bottom>box.bottom+1;
  const stops=[...areas,...marks,zoom,legend,document.querySelector("#courseKey")];
  for(let i=0;i<areas.length+marks.length;i++){
    const el=stops[i],a=rect(el);
    if(!a.height||hidden(a))errors.push('边缘 '+i);
    for(let j=i+1;j<stops.length;j++){
      if(overlap(a,rect(stops[j]),-2))errors.push('相碰 '+i+'/'+j);
    }
  }
  const meta=document.querySelector('#intro h1');
  if(document.documentElement.scrollWidth>innerWidth+1)errors.push('横向溢出');
  const active=[...document.querySelectorAll('#track .names button')].filter(e=>e.offsetWidth);
  if(active.some((e,i)=>i>0&&overlap(rect(active[i-1]),rect(e))))errors.push('年签相碰');
  return [location.hash,meta.textContent,errors];
};
async function run(b,width,height,offline){
  const p=await b.newPage({viewport:{width,height},offline,hasTouch:width<900,reducedMotion:offline?'reduce':'no-preference'});
  const errors=[],src=offline?file:root;
  p.setDefaultTimeout(7700);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const at=s=>p.locator(s).filter({visible:true}).first(),see=s=>at(s).waitFor(),hit=s=>at(s).click();
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const titles=['chase','banks','north','upper','rear'],years=[208,209,210,217,219];
  const query='荆州为什么如此重要？';
  const mark=(name)=>p.evaluate(id=>{
    const pins=[...document.querySelectorAll('#courseMap i')],buttons=[...document.querySelectorAll('#courseMap button')];
    const anchor=pins[buttons.findIndex(b=>b.dataset.city===id)];
    return [parseFloat(anchor.style.left),parseFloat(anchor.style.top)];
  },name);
  const check=async(i)=>{
    await see('#track [data-turn=jing-'+titles[i]+'][aria-current=step]');
    await p.waitForTimeout(offline?65:470);
    const [hash,title,bad]=await p.evaluate(inspect);
    assert.deepEqual(bad,[],width+' '+title+' '+hash+' '+bad);
    assert.equal(key('world'),String(years[i]));
    assert.equal(key('turn'),'jing-'+titles[i]);
    if([1,3,4].includes(i)){
      const jiang=await at('#courseMap [data-city=jiangling]').boundingBox();
      const gong=await at('#courseMap [data-city=gongan]').boundingBox();
      assert(jiang.y<gong.y,width+' '+title+' 江陵应在公安上方');
    }
  };
  const page=i=>hit('#track [data-turn=jing-'+titles[i]+']');
  await p.goto(src+'#world=198&find='+encodeURIComponent(query));
  await hit('#results [data-turn=jing-chase]');await check(0);
  const first=await mark('jiangling');
  for(let i=1;i<5;i++){
    if(i===1)await hit('#intro [data-act=next]');
    else if(i===3)await at('#time').press('ArrowRight');
    else await page(i);
    await check(i);
    assert.deepEqual(await mark('jiangling'),first);
  }
  await hit('[data-act=questionBack]');await see('#results [data-turn=jing-chase]');
  assert.equal(key('find'),query);assert.equal(key('world'),'198');
  await hit('#results [data-turn=jing-chase]');await page(1);
  await hit('#intro [data-actor=刘备]');await see('[data-actor-back]');
  assert.equal(key('actor'),'刘备');assert.equal(key('world'),'209');
  await hit('[data-actor-back]');await see('#courseMap [data-city=gongan]');
  await hit('#zoom [data-act=in]');await p.waitForTimeout(495);
  const magnified=await mark('jiangling');
  assert.notDeepEqual(magnified,first);
  await page(2);await p.waitForTimeout(450);
  assert.deepEqual(await mark('jiangling'),magnified);
  await hit('#zoom [data-act=reset]');await page(3);
  await hit('#courseMap [data-city=lukou]');
  await see('#drawer [data-actor=吕蒙]');
  assert.match(await at('#drawer').textContent(),/益阳/);
  await hit('#drawer [data-actor=吕蒙]');await see('[data-actor-back]');
  assert.match(await at('#intro').textContent(),/严畯/);
  await hit('[data-actor-back]');await see('#drawer [data-actor=吕蒙]');
  await hit('#drawer [data-act=close]');await hit('#track [data-act=sources]');
  await see('#drawer [href*="068"]');assert.equal(key('open'),'basis');
  await p.reload();await see('#drawer [href*="068"]');
  assert.match(await at('#drawer').textContent(),/资治通鉴》卷 68/);
  await hit('#drawer [data-act=close]');await hit('#intro [data-act=next]');
  await check(4);
  if(width===390){
    await page(3);await hit('#play');
    await p.waitForSelector('#track [data-turn=jing-rear][aria-current=step]',{timeout:17000});
    assert.equal(await at('#play').getAttribute('aria-label'),'自动播放');
  }
  await hit('#intro [data-act=freeMap]');await see('#intro [data-actor=关羽]');
  assert.equal(key('turn'),null);assert.equal(key('world'),'219');
  await p.goto(src+'#world=208');
  await hit('#intro [data-turn=banks-cao]');
  const views=['cao','bei','quan','yu'];
  for(const [i,name] of ['曹操','刘备','孙权','周瑜'].entries()){
    if(i)await hit('#intro [data-act=next]');
    await see('#track [data-turn=banks-'+views[i]+'][aria-current=step]');
    assert.equal(key('world'),'208');assert.equal(key('turn'),'banks-'+views[i]);
    await p.waitForTimeout(offline?60:620);
    const [hash,title,bad]=await p.evaluate(inspect);
    assert.deepEqual(bad,[],width+' '+hash+' '+title+' '+bad);
    assert.equal(await at('#track [aria-current=step]').textContent(),name);
    assert.equal(await p.locator('#intro [data-actor="'+name+'"]').count(),1);
    if(i===2){
      await hit('#intro [data-actor=孙权]');await see('[data-actor-back]');
      assert.equal(key('actor'),name);assert.match(await at('#intro').textContent(),/柴桑/);
      await hit('[data-actor-back]');await see('#intro [data-actor=孙权]');
    }
  }
  assert.equal(await p.locator('#courseMap .courseCurrent').count(),2);
  const overlap=await p.evaluate(()=>{
    const markers=[...document.querySelectorAll('#courseMap .courseCurrent')].map(s=>s.getBoundingClientRect());
    const targets=document.querySelectorAll('#courseMap button,#courseMap i,#zoom,#courseKey,#legend');
    return [...targets].filter(el=>{
      const r=el.getBoundingClientRect();
      return markers.some(m=>m.width<6||r.left<m.right&&m.left<r.right&&r.top<m.bottom&&m.top<r.bottom);
    }).map(t=>t.outerHTML.slice(0,50));
  });
  assert.deepEqual(overlap,[],width+' 船队方向应能读到');
  await hit('#intro [data-turn=fire]');await see('#intro [data-voices=fire]');
  assert.equal(key('turn'),'fire');
  await hit('#intro .sketchWord');await see('#track [data-turn=banks-cao][aria-current=step]');
  await hit('#intro [data-act=questionBack]');await see('#intro [data-voices=fire]');
  const step=k=>'#track [data-turn="'+k+'"][aria-current=step]';
  const entries=[
    [208,'刘琮','banks-cao'],[208,'刘备','banks-bei'],[208,'曹操','banks-cao'],
    [208,'周瑜','banks-yu'],[208,'孙权','banks-quan'],[209,'周瑜','jing-banks'],
    [209,'刘备','jing-banks'],[209,'曹仁','jing-banks'],[210,'刘备','jing-north'],
    [210,'鲁肃','jing-north'],[219,'关羽','jing-rear'],[219,'吕蒙','jing-rear'],[217,'吕蒙','jing-upper']
  ];
  for(const [y,name,k] of entries){
    await p.goto(src+'#world='+y+'&actor='+name);
    await hit('#intro .sketchWord[data-turn="'+k+'"]');await see(step(k));
    assert.equal(key('world'),String(y));
    assert.equal(await at('[data-act=questionBack]').innerText(),'← '+name+' · '+y+' 年');
    if(width<=830){
      const placement=await p.evaluate(()=>{
        const rect=id=>document.querySelector(id).getBoundingClientRect();
        return [Math.abs(rect('#map').bottom-rect('#track').top)<2,
          rect('#track').bottom<=rect('#intro').top+1,document.documentElement.scrollWidth<=innerWidth];
      });
      assert.deepEqual(placement,[true,true,true],width+' '+name);
    }
    if(k==='jing-upper')continue;
    await hit('#intro [data-actor="'+name+'"]');await see('[data-actor-back]');
    assert.equal(key('actor'),name);assert.equal(key('turn'),null);
    assert(!await p.locator('[data-actor-back]').innerText().then(s=>s.includes('江汉之间')||s.includes('赤壁战前')));
  }
  if(width===390)assert(await p.locator('#intro .primary').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
  await hit('#intro .primary');await see(step('jing-rear'));await p.reload();await see(step('jing-rear'));
  await hit('#intro [data-actor=关羽]');await see('.actorHeading');
  await hit('#intro [data-turn=jing-rear]');await see(step('jing-rear'));
  await hit('#intro [data-act=questionBack]');await see('.actorHeading');
  assert.equal(key('world'),'217');assert.equal(key('actor'),'吕蒙');
  await p.goto(src+'#world=228&sample=92.1.123.3&repeat=1&via=211');
  await see('#track [data-repeat-step]');
  await hit('#intro .bookMapNote');
  const ridge=['plan','screen','throat','winter','grain'];
  let original,close=[];
  for(const [i,id] of ridge.entries()){
    const turn='ridge-'+id;
    await see(step(turn));await p.waitForTimeout(offline?70:580);
    const [hash,title,bad]=await p.evaluate(inspect);
    assert.deepEqual(bad,[],width+' '+title+' '+hash+' '+bad);
    assert.equal(key('world'),i===4?'234':'228');
    assert.equal(await p.locator('#courseMap.proposed').count(),i?0:1);
    if(i===0){
      assert.equal(await p.locator('#courseMap .courseSpan[marker-end]').count(),0);
      assert.match(await at('#courseKey').innerText(),/未行/);
      await hit('#intro [data-hero=魏延]');
      await see('#nameSky strong');
      assert.equal(key('within'),'92.1');
      await hit('#track [data-book-land]');
      await hit('#intro .bookMapNote');await see(step(turn));
    }
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    const site=await mark('hanzhong');
    if(i===0)original=site;
    assert(Math.hypot(site[0]-original[0],site[1]-original[1])<1,width+' 汉中锚点 '+i+' '+JSON.stringify([original,site]));
    if(i===0)close=['changan','ziwu'];
    if(i===1)close=['jigu','hanzhong'];
    if(i===4)close=['wuzhangyuan','xiegu'];
    if([0,1,4].includes(i)){
      const [a,b]=await Promise.all(close.map(id=>at('#courseMap [data-city="'+id+'"]').boundingBox()));
      assert(a.y<b.y,width+' '+id+' · 南北顺序');
    }
    await hit('#track [data-act=sources]');await see('#drawer[open]');
    assert.equal(key('open'),'basis');
    if(i===0)assert.match(await at('#body').innerText(),/魏略/);
    await hit('#drawer [data-act=close]');await see(step(turn));
    if(i<4)await hit('#track [data-act=next]');
  }
  await hit('#intro [data-act=questionBack]');await see('#track [data-repeat-step]');
  assert.equal(key('sample'),'92.1.123.3');assert.equal(key('via'),'211');
  await p.goto(src+'#world=228');
  await hit('#intro [data-actor=赵云]');await see('#intro .actorHeading');
  await hit('#intro [data-turn=ridge-screen]');await see(step('ridge-screen'));
  await hit('#track [data-act=next]');await see(step('ridge-throat'));
  await hit('#intro [data-act=questionBack]');await see('#intro .actorHeading');
  assert.equal(key('actor'),'赵云');
  await p.goto(src+'#world=208&find=北伐');
  const lead='#results [data-turn=ridge-plan]';
  await see(lead);
  assert.match(await at('#results').innerText(),/诸葛亮北伐[\s\S]*关羽奉命北伐/);
  assert.equal(await at(lead).evaluate(e=>getComputedStyle(e).display),'block');
  await hit(lead);await see(step('ridge-plan'));await hit('#intro [data-act=questionBack]');
  await see(lead);assert.equal(key('find'),'北伐');
  // An existing bookmark can still start on the 227 map.
  await p.goto(src+'#world=227&open=event-e328');
  const origin='#drawer [data-turn=ridge-plan]';
  await see(origin);
  assert.equal(await p.locator('#drawer [data-ref="92.1"]').count(),1);
  await hit(origin);await see(step('ridge-plan'));assert.equal(key('world'),'228');
  await hit('#intro [data-act=questionBack]');await see(origin);
  assert.equal(key('open'),'event-e328');assert.equal(key('world'),'227');
  await hit('#drawer [data-ref="92.1"]');
  await see('#chapter');assert.equal(key('open'),'event-e328.read-92-1');
  assert.deepEqual(errors,[]);
  console.log(width,offline?'单文件':'网页','五期江汉、四方赤壁、城卡、读图依据、回到原处');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{await Promise.all([[320,655,true],[390,844],[820,1080],[1440,900]].map(s=>run(b,...s)))}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
