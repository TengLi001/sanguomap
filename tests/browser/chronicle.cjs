const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const portable='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const out=process.env.ATLAS_GALLERY;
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
async function visit(b,width,height,offline=false){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<970,reducedMotion:'reduce'});
  if(offline)await p.context().setOffline(true);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  const click=sel=>p.locator(sel).first().click();
  const url=(offline?portable:base+'atlas.html');
  await p.goto(url+'#world=208');
  await click('#intro .primary[data-turn]');
  await p.waitForURL(/turn=flight/);
  await click('#intro [data-act=sources]');
  assert.match(await p.locator('#body').innerText(),/长坂至夏口/);
  await p.reload();
  await p.locator('#drawer[open] #body').waitFor();
  assert.match(await p.locator('#body').innerText(),/长坂至夏口/);
  await click('#drawer [data-act=close]');
  await click('#intro [data-act=chapters]');
  assert.equal(await p.locator('.courseChapter').count(),12);
  await click('.courseChapter summary');
  await click('#drawer [data-turn=yellow]');
  const count=await p.evaluate(()=>Chronicle.create(SANGUO_DATA.locations).steps.length);
  const all=[];
  if(out)fs.mkdirSync(out,{recursive:true});
  for(let i=0;i<count;i++){
    await p.waitForFunction(i=>document.querySelector('#time')?.value===String(i)&&document.querySelector('#courseMap button')?.style.left,i);
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const [hash,title,issues]=await p.evaluate(inspect);
    if(issues.length)all.push([width,hash,title,...issues]);
    if(out)await p.screenshot({path:path.join(out,width+'-'+String(i+1).padStart(2,'0')+'.jpg'),quality:82});
    if(i<count-1)await click('#track [data-act=next]');
  }
  assert.match(p.url(),/turn=end/);
  await click('#courseMap [data-city=jianye]');
  await p.waitForURL(/open=city-jianye/);
  await p.goBack();
  await p.locator('#drawer[open]').waitFor({state:'hidden'});
  await p.keyboard.press('ArrowLeft');
  await p.waitForURL(/turn=river/);
  await click('[data-act=freeMap]');
  assert.equal(new URL(p.url()).hash,'#world=280');
  await p.goBack();
  await p.waitForURL(/turn=river/);
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(width,'已读',count,'页，异常',all.length,offline?'本地离线文件':'站点');
  return all;
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    const problems=[];
    for(const view of [[390,844],[1366,820],[820,1060],[320,660,true]])problems.push(...await visit(b,...view));
    if(problems.length){console.error(JSON.stringify(problems));process.exitCode=1}
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
