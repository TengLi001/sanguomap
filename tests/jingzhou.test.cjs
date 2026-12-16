const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {scenes,sources,echoes,options} = require('../site/jingzhou-data.js');
const {create} = require('../site/activity.js');
const read = f => fs.readFileSync(path.join(__dirname,'../site',f),'utf8');

test('荆州篇全部短引可在明确标注的原段中逐字定位',()=>{
  for(const [id,quote] of Object.values(sources)){
    const chapter = JSON.parse(read('data/reading/'+id.slice(1,4)+'.json'));
    assert.equal(chapter.edition,'pg23950-v1');
    const text = chapter.paragraphs.find(p=>p.id===id).text;
    assert(text.includes(quote),id);
    assert.equal(text.indexOf(quote),text.lastIndexOf(quote));
  }
  assert.deepEqual(echoes.map(([k])=>sources[k][0]),['c038-p008','c041-p009','c076-p015']);
  assert(read('reader.js').includes(sources.base[1]));
});
test('同段两次反应拆开，帐中看不到寨外与离队结果',()=>{
  const [camp, outside] = scenes.slice(2,4).map(s=>sources[s.source]);
  assert.equal(camp[0],outside[0]);
  assert(camp[1].endsWith('喝退使者。'));
  assert(outside[1].startsWith('使者出寨'));
  assert.doesNotMatch(JSON.stringify(scenes.slice(0,3))+camp[1],/無戰心|无战心|欣喜|逃回荊州/);
  for(const v of Object.values(options))assert.doesNotMatch(v[2],/离开队伍|离队|逃回/);
  assert.doesNotMatch(JSON.stringify(scenes.slice(0,2)),/大怒|喝退|奸贼/);
});
test('五幕均有可用的续读地址、原句和画面',()=>{
  const a=create(null);
  assert.deepEqual(scenes.map(s=>s.id),['city','letter','camp','outside','road']);
  for(const s of scenes){
    assert(sources[s.source]);
    const href='jingzhou.html?resume=1#at='+s.id;
    assert.equal(a.record({key:'journey:jingzhou',kind:'journey',title:s.title,detail:s.resume,href}).href,href);
    assert.equal(a.list().length,1);
    assert.equal(read('images/jingzhou/'+s.id+'.webp').slice(0,4),'RIFF');
  }
});
