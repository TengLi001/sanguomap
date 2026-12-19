const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=new URL('games/letter/',process.env.ATLAS_BASE||'http://127.0.0.1:8788/').href;
async function play(b,width,height){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<640,reducedMotion:width<640?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sanguomap-letter-game-v1')));
  const click=selector=>p.locator(selector).first().click();
  const choose=async path=>{
    for(const id of path.split(' ')){
      const old=(await saved()).current.path.length;
      await click('[data-choice="'+id+'"]');
      assert.equal((await saved()).current.path.length,old+1);
      await p.waitForTimeout(242); // short guard against accidental double taps
    }
  };
  await p.goto(base+'?night=wind');
  await click('[data-action=start]');
  await choose('wrap town ask credential repair');
  const atRiver=await saved();
  assert.equal(atRiver.current.path.length,5);
  await p.locator('[data-signal=low]').press('Enter');
  assert.match(await p.locator('.lampReading').innerText(),/两盏低灯/);
  await click('[data-signal=high]');
  assert.match(await p.locator('.lampReading').innerText(),/见高灯即进/);
  await click('.riverLook summary');
  const ledger=await p.locator('.signalClues').innerText();
  assert.match(ledger,/军士作证/);
  assert.doesNotMatch(ledger,/值哨小吏|伤兵/);
  assert.deepEqual(await saved(),atRiver);
  await choose('highlamp');
  assert.match(await p.locator('.scene-meta').innerText(),/新渡/);
  await choose('wait');
  assert.match(await p.locator('h1').first().innerText(),/高灯/);
  await click('[data-action=river]');
  assert.deepEqual((await saved()).current,atRiver.current);
  await choose('row pass');
  await click('.reportNotes summary');
  assert.equal(await p.locator('.signalClues').innerText(),ledger);
  await choose('evidence');
  assert.equal((await saved()).collection.length,2);
  assert.match(await p.locator('h1').first().innerText(),/两岸灯明/);
  await click('[data-order="2"]');
  assert.match(await p.locator('.orderResponse').innerText(),/董袭/);
  await click('[data-order="0"]');
  assert.match(await p.locator('.orderResponse').innerText(),/只看烏林火起/);
  await click('[data-action=image]');
  await p.locator('.letterPreview').waitFor();
  assert.equal(await p.locator('.letterPreview').evaluate(el=>el.naturalWidth),1080);
  await p.keyboard.press('Escape');
  await click('.readOrder a');
  await p.waitForURL(/p=c049-p019/);
  await p.getByText('← 返回《一封军报》',{exact:true}).last().click();
  assert.match(await p.locator('h1').first().innerText(),/两岸灯明/);
  await click('.personal-reflection summary');
  assert.equal(await p.locator('.personal-reflection article').count(),2);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log('通过 · 江上辨灯、回到江心、三道军令、结局卡与原文往返',width);
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{await play(b,340,780);await play(b,1320,846)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
