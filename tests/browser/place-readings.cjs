const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {topics}=require('../../site/place-readings');
const site=new URL('atlas.html',process.env.ATLAS_BASE||'http://127.0.0.1:8788/').href;
const file=pathToFileURL(resolve(__dirname,'../../artifacts/sanguomap.html')).href;
async function tour(browser,width,offline){
  const p=await browser.newPage({viewport:{width,height:820},offline,reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const goto=hash=>p.goto((offline?file:site)+'#'+hash);
  const click=s=>p.locator(s).first().click();
  const see=s=>p.locator(s).first().waitFor({state:'visible'});
  for(const topic of topics){
    await goto('world='+topic.year+'&open=names-'+topic.id);
    await see('[data-place-line]');
    assert.equal(await p.locator('#drawer').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    for(const e of topic.entries){
      const selector='[data-line-ref="'+e.ref+'"]';
      await click(selector);
      await see('#chapter mark');
      assert.equal(await p.locator('#chapter mark').first().innerText(),e.quote);
      await p.reload();
      await see('#chapter mark');
      assert.equal(await p.locator('#chapter mark').first().innerText(),e.quote);
      if(await p.locator('[data-act=names]').isVisible())await click('[data-act=names]');
      await click('[data-chapter-names="'+topic.id+'"]');
      await see(selector);
    }
  }
  for(const [ref,id] of [['71.19','hanshui'],['74.16','hanmiddle']]){
    await goto('world=219&read='+ref);
    await see('#chapter');
    if(!await p.locator('[data-map][aria-label*=汉水]').isVisible())await click('[data-act=names]');
    await click('[data-map][aria-label*=汉水]');
    await see('#intro [data-continue]');
    assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('at'),id);
  }
  for(const [ref,y,word,id] of [['81.16',221,'青城山','qingcheng'],['94.8',228,'新城','xincheng'],['108.13',253,'新城','hefei']]){
    await goto('world='+y+'&read='+ref);await see('#chapter');
    const marker='[data-map][aria-label*='+word+']';
    if(!await p.locator(marker).isVisible())await click('[data-act=names]');
    await click(marker);await see('#intro [data-continue]');
    const args=new URLSearchParams(new URL(p.url()).hash.slice(1));
    assert.equal(args.get('at'),id);assert.equal(args.get('world'),String(y));
  }
  if(!offline){
    const home=new URL('./',site);
    for(const [r,pid,id,place] of [[81,'c081-p016','qingcheng',/都江堰市/],[94,'c094-p008','xincheng',/房县/],[108,'c108-p013','hefei',/合肥市/]]){
      await p.goto(home+'#r='+r+'&p='+pid+'&rf=1');
      await click('#reader [data-reader-map-location="'+id+'"]');await see('#reader-map-details');
      assert.match(await p.locator('#reader-map-details').innerText(),place);
      await p.goto('about:blank');
    }
    for(const [s,su,id,name] of [[23,'sun-ce-grief','hanmiddle','孙策'],[54,'han-river-counsel','hanmiddle','刘备'],[92,'zhaoyun-keeps-noon-promise-rescues-two','hanshui','赵云']]){
      await p.goto(home+'#s='+s+'&su='+su);
      const selector='[data-guide-place="'+id+'"]';
      await see(selector);
      assert((await p.locator(selector).first().textContent()).includes(name));
      await p.goto('about:blank');
    }
    for(const [r,pid,id] of [[7,'c007-p027','hanmiddle'],[31,'c031-p023','hanmiddle'],[71,'c071-p019','hanshui'],[74,'c074-p016','hanmiddle']]){
      await p.goto(home+'#r='+r+'&p='+pid+'&rf=1');
      await click('#reader [data-reader-map-location="'+id+'"]');
      await see('#reader-map-details');
      assert.match(await p.locator('#reader-map-details').innerText(),id==='hanshui'?/汉中市/:/襄阳市/);
      await p.goto('about:blank');
    }
  }
  await goto('world=208&find=208%20鄂县');
  await see('.queryPlace');
  assert.match(await p.locator('.queryPlace').innerText(),/尚称鄂/);
  await click('[data-place-study=chang]');
  await click('.placeReading [data-place=wuchang]');
  await p.waitForURL(/world=221&at=wuchang/);
  assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{await tour(b,1360,false);await tour(b,320,true);console.log('地名小考 · 十处引用，站点与断网文件，回目与四邻往返通过')}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
