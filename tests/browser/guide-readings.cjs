'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const site=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const {groups}=require('../../site/story-scenes'),Link=require('../../site/guide-link');
async function inspect(b,width,height){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const at=s=>p.locator(s).first(),see=s=>at(s).waitFor(),click=s=>at(s).click();
  const guide='#story-view [data-guide-atlas]';
  const checked=async(id,where=null)=>{
    const g=groups.find(g=>g.guide.steps.some(s=>s.unit===id));
    const unit=g.units.find(u=>u.id===id),step=g.guide.steps.find(s=>s.unit===id);
    const expected=Link.get(g,step,unit,where);
    await see(guide);
    await p.waitForFunction(id=>document.querySelector('#story-view [data-guide-select]').value===id,id);
    assert.equal(await at(guide).getAttribute('href'),expected.href);
    assert.equal(await at('#atlas-jump').getAttribute('href'),expected.href);
    const box=await at(guide).evaluate(el=>{
      const parent=el.closest('.guide-body'),b=el.getBoundingClientRect(),a=parent.getBoundingClientRect();
      return [parent.scrollWidth-parent.clientWidth,b.height,b.left-a.left,a.right-b.right];
    });
    assert(box[0]<=1&&box[1]>=43&&box[2]>0&&box[3]>0,box.join());
    if(where)assert.equal(await at('[data-guide-place="'+where+'"]').getAttribute('aria-pressed'),'true');
    return expected;
  };
  const start=async id=>{
    const g=groups.find(g=>g.guide.steps.some(s=>s.unit===id));
    await p.goto('about:blank');await p.goto(site+'#s='+g.guide.storyIndex+'&su='+id);
    return checked(id);
  };
  const visit=async(id,where=null,role=null)=>{
    const expected=await checked(id,where),old=p.url();
    await click(guide);await see('[data-hero-back]');
    assert.match(await at('[data-hero-back]').innerText(),/故事导读/);
    assert.equal(new URL(p.url()).searchParams.get('from'),null);
    const q=new URLSearchParams(new URL(p.url()).hash.slice(1));
    assert.equal(q.get('hero'),expected.name);
    assert.equal(q.get('world'),String(expected.year));
    assert(q.has('sample')||q.get('part')===id);
    assert.match(await at('[data-act=bookDates]').innerText(),new RegExp(expected.source));
    if(role){
      await click('[data-plate-role="'+role+'"]');
      await p.reload();await see('[data-hero-back]');
      assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('hero'),'曹操');
    }
    await click('[data-hero-back]');await checked(id,where);
    assert.equal(p.url(),old);
  };
  try{
    const id='jingzhou-council';
    await start(id);
    for(const place of ['xinye','jiangxia','xiangyang']){
      await click('[data-guide-place="'+place+'"]');
      await checked(id,place);
      await visit(id,place);
    }
    for(const name of ['caihe-executed-fireboats-depart','fog-arrows-on-both-sides']){
      await start(name);await visit(name,null,'cao');
    }
    const last='sunxiu-dies-sunhao-replaces-child-heir';
    const entry=await start(last);await visit(last);
    await p.goto('about:blank');await p.goto(site+entry.href);
    await see('[data-hero-back]');
    assert.doesNotMatch(await at('[data-hero-back]').innerText(),/故事导读/);
    assert.deepEqual(errors,[]);
    console.log(width,'三地换读、江面换人、同回背景、回到导读与无历史打开');
  }catch(e){console.error(width,p.url(),errors);throw e}
  finally{await p.close()}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const dims of [[320,630],[390,844],[820,1080],[1440,900]])await inspect(b,...dims)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
