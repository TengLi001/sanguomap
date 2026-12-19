const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const file=pathToFileURL(path.resolve(__dirname,'../../artifacts/sanguomap.html')).href;
const errors=[];
async function run(b,width,height,offline=false){
  const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',offline});
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Offline request '+r.url())});
  await p.goto(offline?file:site);
  const input=p.locator('.coverFind input');
  await input.fill('劉備');
  await input.press('Enter');
  const query=p.locator('#query');
  const answer=p.locator('#results');
  await p.locator('#results > .matchName:first-child').waitFor();
  assert.match(await answer.innerText(),/^刘备 · 人物纪事/);
  await query.fill('赤壁');
  await p.locator('#results > [data-visit=chibi]:first-child').waitFor();
  await query.fill('公元２１９年荊州归谁？');
  assert.match(await answer.innerText(),/219 年冬[\s\S]*孙氏[\s\S]*江陵城/);
  assert.ok(await p.locator('#drawer').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await answer.locator('[data-evidence]').click();
  await p.locator('.rulingHead').waitFor();
  assert.equal(await p.locator('#drawerTitle').innerText(),'荆州 · 219 年');
  await p.locator('#drawer [data-act=pop]').click();
  await query.fill('200 许都');
  assert.match(await answer.innerText(),/底色推测/);
  await query.fill('江陵 219 209');
  assert.match(await answer.innerText(),/210 年却标作/);
  await answer.locator('[data-compare-place]').click();
  await p.locator('#duetCity').waitFor();
  assert.ok(p.url().endsWith('#world=209&vs=219&lens=jiangling'),p.url());
  await p.goBack();
  await query.waitFor();
  assert.equal(await query.inputValue(),'江陵 219 209');
  await query.fill('');
  assert.equal(await answer.locator('button.row').count(),1);
  await query.fill('公元２１５年');
  await answer.locator('[data-world="215"]').first().waitFor();
  await query.fill('181 江陵');
  assert.match(await answer.innerText(),/没有找到/);
  await p.close();
  console.log('通过 · 组合检索与结果顺序',width,offline?'单文件':'站点');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.ATLAS_BROWSER||'chrome'});
  try{
    await run(b,1280,800);
    await run(b,320,720,true);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
