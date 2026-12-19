'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const root=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
const offlinePath='file://'+path.resolve(__dirname,'../../artifacts/sanguomap.html');
const W=require('../../site/water-run');
async function inspect(b,width,height,offline=false){
  const src=offline?offlinePath:root+'atlas.html';
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900,offline,reducedMotion:offline?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',r=>{if(offline&&/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(7800);
  const goto=s=>p.goto(src+'#world='+s);
  const at=s=>p.locator(s).filter({visible:true}).first();
  const hit=s=>at(s).click(),see=s=>at(s).waitFor();
  const key=k=>new URLSearchParams(new URL(p.url()).hash.slice(1)).get(k);
  const status=()=>W.read(key('take'));
  const name=id=>'[data-run-action="'+id+'"]';
  const board='.runStage:not(.delivering)';
  const game='228&at=jieting&play=water';
  const act=id=>hit(name(id));
  const layout=async()=>{
    await see(board);
    const bad=await p.evaluate(()=>{
      const host=document.querySelector('#interlude');
      const rect=host.querySelector('.runStage').getBoundingClientRect();
      const errors=[];
      if(host.scrollWidth>innerWidth+1||rect.right>innerWidth+1||rect.left<0||rect.width<267||rect.bottom>innerHeight+2)errors.push([host.scrollWidth,rect.toJSON()]);
      for(const b of host.querySelectorAll('.runDots .free')){
        const box=b.getBoundingClientRect(),node=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
        if(!b.contains(node)||box.width<43||box.height<43)errors.push([b.dataset.waterAt,box.toJSON()]);
      }
      return errors;
    });
    assert.deepEqual(bad,[],'layout '+width+' '+JSON.stringify(bad));
  };
  const step=async id=>{
    const el=at('.runDots [data-water-at="'+id+'"].free');
    if(width<900)await el.tap();else await el.click();
  };
  await goto('228&turn=ridge-throat');
  await hit('#intro [data-play-story=water]');
  await layout();assert.equal(key('take'),'0s');
  await hit('[data-play-sound]');assert.equal(await at('[data-play-sound]').getAttribute('aria-pressed'),'false');
  await step('a');assert.equal(key('take'),'0sa');
  await act('undo');assert.equal(key('take'),'0s');
  await step('a');await step('d');
  await p.reload();await see(board);assert.equal(key('take'),'0sad');
  await p.keyboard.press('1');await p.keyboard.press('1');
  await see(board);assert.equal(key('take'),'0sadhl');
  await p.keyboard.press('Backspace');assert.equal(key('take'),'0sadh');
  await act('hint');await hit('[data-water-at].aided');
  await see(board);assert.equal(key('take'),'0sadhl');
  await hit('[data-play-return]');await see('#intro [data-play-story=water]');
  assert.equal(key('turn'),'ridge-throat');
  await goto('228&turn=ridge-throat&open=outings');await hit('.outingLead[data-play-story=water]');
  await see(board);await hit('[data-play-return]');await see('.outingLead[data-play-story=water]');
  await goto(game+'&take=0sadhlbfjncgk');
  await see(name('switch'));await layout();assert.equal(W.inspect(status()).phase,'cut');
  await act('hint');await see('.free.aided');
  const after=status();assert.equal(W.hint(after).from.path,after.path);
  assert(after.path.startsWith('adhl'));
  while(W.inspect(status()).phase==='walk'){
    await see(board);
    await step(W.hint(status()).id);
  }
  await see(name('next'));const high=key('take');
  assert.equal(W.inspect(status()).phase,'full');
  await act('pair');await see('#intro [data-pair-back]');assert.equal(key('when'),'twoviews');
  await hit('[data-pair-back]');await see(name('next'));assert.equal(key('take'),high);
  await act('read');await see('#chapter #c095-p006');
  await hit('.roomHead [data-act=close]');await see(name('next'));assert.equal(key('take'),high);
  await act('switch');await layout();assert.equal(key('take'),'0d');
  for(const road of ['ad','be','cf']){
    const start=await at(board).boundingBox();
    await p.mouse.move(start.x+start.width*.49,start.y+start.height*.92);await p.mouse.down();
    for(const id of road){
      const rc=await p.locator('[data-water-at='+id+']').boundingBox();
      await p.mouse.move(rc.x+rc.width/2,rc.y+rc.height/2,{steps:5});
    }
    await p.mouse.up();await see(board);
  }
  assert.equal(key('take'),'0dadbecf');await see(name('next'));
  await act('next');assert.equal(key('take'),'1s');
  await hit('[data-play-return]');await see('#intro [data-play-story=water]');
  for(const start of ['228&actor=马谡','228&scene=twoviews&role=pingwang','228&hero=王平&part=masu-high-ground-wangping-water-warning']){
    await goto(start+'&open=outings');await hit('.outingLead[data-play-story=water]');
    await see(board);await hit('[data-play-return]');await see('.outingLead');
    assert.equal(key('open'),'outings');
  }
  await goto('228&open=event-e341');await hit('#drawer [data-play-story=water]');await see(board);
  await p.keyboard.press('Escape');await see('#drawer [data-ref="95.6"]');
  await goto('228&find=街亭');await hit('#results [data-play-story=water]');await see(board);
  await hit('[data-play-return]');await see('#query');assert.equal(key('find'),'街亭');
  assert.deepEqual(errors,[]);
  console.log(width,offline?'单文件':'网页','两种营位、断水、悔步、触摸、划线、同场、原段与入口');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{await Promise.all([[320,630,true],[390,844],[820,1080],[1440,900],[812,375]].map(v=>inspect(b,...v)))}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
