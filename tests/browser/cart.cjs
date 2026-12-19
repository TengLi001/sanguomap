const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const cart=base+'games/cart/';
const load='000010202200622033207030';
async function test(b){
  const errors=[];
  const p=await b.newPage({viewport:{width:1312,height:870}});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5300);
  const click=selector=>p.locator(selector).first().click();
  const act=name=>click('[data-action="'+name+'"]');
  const choose=async id=>{await click('[data-choice="'+id+'"]');await p.waitForTimeout(250)};
  await p.goto(cart);
  await act('start');
  for(const [id,rc] of [['grain','0,0'],['water','0,2'],['quilt','2,0'],['token','2,2'],['shoes','3,2'],['salt','0,3']]){
    await click('[data-item='+id+']');
    await click('[data-cell="'+rc+'"]');
  }
  await act('depart');
  for(const id of ['detour','help','family'])await choose(id);
  assert.match(await p.locator('.result-story').innerText(),/姨母.+老妇/);
  // Replace both OS sinks. Never send a message or touch the system clipboard.
  await p.evaluate(()=>{
    Object.defineProperty(navigator,'share',{value:undefined});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}});
  });
  await act('share');
  const url=await p.evaluate(()=>window.copied.split('\n').at(-1));
  assert.equal(url,cart+'?weather=rain&wagon='+load);
  await click('[data-rewind="1"]');
  await p.reload();
  assert.match(await p.locator('.previousChoice').innerText(),/把她接/);
  for(const id of ['share','family'])await choose(id);
  assert.match(await p.locator('.splitRoad').innerText(),/同一盏檐灯[\s\S]+5 点[\s\S]+木牌认得归路[\s\S]+8 点/);
  assert.match(await p.locator('.result-story').innerText(),/姨母.+修篱笆/);
  const q=await b.newPage({viewport:{width:340,height:740},isMobile:true,hasTouch:true});
  q.on('pageerror',e=>errors.push(e.message));
  q.setDefaultTimeout(5300);
  await q.goto(url);
  const press=sel=>q.locator(sel).first().tap();
  const saved=()=>q.evaluate(()=>localStorage.getItem('sanguomap-cart-v1'));
  assert.equal(await saved(),null);
  await press('[data-action=accept]');
  assert.equal(await q.locator('[data-item].loaded').count(),6);
  await press('[data-action=depart]');
  await press('[data-choice=detour]');
  const unfinished=await saved();
  await q.goto(cart+'?weather=clear&wagon=empty');
  await press('[data-action=accept]');
  await press('[data-panel=cancel]');
  assert.equal(await saved(),unfinished);
  await press('[data-action=accept]');
  await press('[data-panel=start]');
  const newSlot=JSON.parse(await saved()).current;
  assert.equal(newSlot.weather,'clear');
  assert.equal(newSlot.placements.length,0);
  await q.goto(cart+'?weather=rain&wagon=00000220');
  assert.equal(await q.locator('[data-action=accept]').count(),0);
  assert.equal(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(errors,[]);
  console.log('通过 · 实装十六格、重选、重载、对照、零存档接车、保护未完成进度与坏链接');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{await test(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
