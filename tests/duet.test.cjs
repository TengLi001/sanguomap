const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readings,create}=require('../site/duet');
const {snapshots}=require('../site/data/territory_gis.json');
global.window={};require('../site/data.js');
const {locations,events}=require('../site/editorial').correct(window.SANGUO_DATA);
const local=require('../site/localities').create(locations,events);
const simulated=create(snapshots,local,t=>({name:'图 '+t.year,group:t.year}));
test('六处对读的段落、原文、纪事和年份与项目底本吻合',()=>{
  assert.equal(readings.length,6);
  for(const r of readings){
    const [n,k]=r.ref.split('.').map(Number);
    const ch=require('../site/data/reading/'+String(n).padStart(3,'0')+'.json');
    const p=ch.paragraphs[k-1];
    assert(p.text.includes(r.quote),r.ref);
    assert.equal(ch.paragraphs.filter(q=>q.text.includes(r.quote)).length,1);
    const a=simulated.read(r.id,r.a,r.b);
    assert.equal(a.story,r);assert(a.events.find(e=>e.id===r.event&&e.locationId===r.id));
    assert.equal(simulated.read(r.id,r.b,r.a).story,r);
  }
});
test('97 × 97 组年份双向查阅。取之前最近一幅底图，纪事包含两端',()=>{
  const list=local.read('jingzhou').list;
  for(let y=184;y<=280;y++)for(let b=184;b<=280;b++){
    const left=snapshots.filter(t=>t.year<=y).at(-1),right=snapshots.filter(t=>t.year<=b).at(-1);
    const a=simulated.read('jingzhou',y,b);
    assert.equal(a.left.sample,left.year);assert.equal(a.right.sample,right.year);
    assert.equal(a.same,left===right);
    assert.deepEqual(a.events,list.filter(e=>Math.min(y,b)<=e.year&&e.year<=Math.max(y,b)));
    assert.equal(a.path.length,Math.abs(snapshots.indexOf(left)-snapshots.indexOf(right))+1);
    assert(a.path.every((x,i,all)=>!i||all[i-1].sample<x.sample));
  }
});
test('两端同色仍保留中途变色、缺测与更名。没有色块时不给出归属判断',()=>{
  const samples=[{year:218},{year:219},{year:221},{year:222},{year:223},{year:224}];
  const names={218:'刘备',219:'曹氏',221:'魏',222:'未标注',223:'刘备',224:'刘备'};
  const api=create(samples,local,t=>({name:names[t.year],group:t.year===222?null:[219,221].includes(t.year)?'wei':'shu'}));
  const r=api.read('chengdu',224,218);
  assert.deepEqual(r.path.map(p=>p.name),['刘备','曹氏','魏','未标注','刘备']);
  assert.match(api.read('jianye',222,223).lead,/缺少/);
});
test('177 地从始至终没有丢失纪事，始末两个年份都能单独查看',()=>{
  for(const p of locations){
    const list=local.read(p.id).list;
    assert.deepEqual(simulated.read(p.id,280,184).events,list);
    for(const y of [184,280])assert.deepEqual(simulated.read(p.id,y,y).events,list.filter(e=>e.year===y));
  }
});
