const {test}=require('node:test');
const assert=require('node:assert/strict');
const {life,stories,eras}=require('../site/atlas-data');
const {snapshots,regions}=require('../site/data/territory_gis.json');
const links=require('../site/data/reading/event-links.json');
const {chapters}=require('../site/data/reading/index.json');
global.window={};require('../site/data.js');
const {events,locations}=require('../site/editorial').correct(window.SANGUO_DATA);
const placeIds=new Set(locations.map(p=>p.id));
const section=(n)=>require('../site/data/reading/'+String(n).padStart(3,'0')+'.json');
function verbatim(ref,s){
  const [n,p]=ref.split('.').map(Number);
  const ch=section(n);
  const a=ch.paragraphs[p-1];
  assert.equal(a.id,'c'+String(n).padStart(3,'0')+'-p'+String(p).padStart(3,'0'));
  assert(a.text.includes(s),ref+' '+s);
}
test('图志所有时点有底图，图形及地点引用完整',()=>{
  assert.equal(snapshots.length,38);
  assert.equal(snapshots[0].year,184);
  assert.equal(snapshots.at(-1).year,280);
  const ids=new Set(regions.map(r=>r.id));
  for(const [i,s] of snapshots.entries()){
    assert(!i||s.year>snapshots[i-1].year);
    assert(s.regions.length&&s.regions.every(id=>ids.has(id)));
  }
  for(const [year,,id] of eras){
    assert(year>=184&&year<=280);
    assert(placeIds.has(id));
  }
  for(let year=184;year<=280;year++){
    const snap=snapshots.filter(s=>s.year<=year).at(-1);
    assert(snap.year<=year);
    assert(eras.some(a=>a[0]<=year));
  }
});
test('一百二十回、四百二十四件纪事和一百七十四处地点均可查',()=>{
  assert.equal(chapters.length,120);
  assert.equal(events.length,424);
  assert.equal(placeIds.size,174);
  for(const a of chapters){
    const ch=section(a.number);
    assert.equal(a.title,ch.title);
    assert.equal(ch.paragraphs.length,a.paragraphCount);
  }
  for(const e of events){
    assert(placeIds.has(e.locationId));
    assert(e.year>=184&&e.year<=280);
    assert(links[e.id].chapters.length>0);
    for(const n of links[e.id].chapters)assert.equal(section(n).number,n);
  }
});
test('刘备的十七站按叙事顺序逐字校验，五处转折保留同年先后',()=>{
  assert.equal(life.length,17);assert.equal(life[0][0],184);assert.equal(life.at(-1)[0],223);
  assert.deepEqual(life.filter(s=>s[0]===208).map(s=>s[1]),['xinye','fancheng','xiangyang','dangyang','hanjin']);
  life.forEach(([y,id,,,ref,q],i)=>{
    assert(!i||life[i-1][0]<=y);
    assert(placeIds.has(id));verbatim(ref,q);
  });
});
test('首卷新篇的八个场景对应原句，故人须在曹操经过后出现',()=>{
  assert.equal(stories.length,2);
  for(const story of stories){
    assert(placeIds.has(story.place));assert.equal(story.steps.length,4);
    for(const [,,,ref,q,a,b] of story.steps){
      verbatim(ref,q);
      assert(a.includes('|')&&b.includes('|'));
    }
  }
  assert.doesNotMatch(JSON.stringify(stories[1].steps.slice(0,2)),/张辽|張遼/);
  assert.match(stories[1].steps[1][4],/已與眾將過去/);
  assert.match(stories[1].steps[2][4],/張遼/);
  assert.equal(stories[1].steps[3][3],'28.4');
});

test('长江选读六站依次向东，引文均可在对应原段找到',()=>{
  const {river}=require('../site/atlas-data');
  assert.equal(river.length,6);
  let lng=-Infinity;
  for(const [y,id,,,ref,q] of river){
    assert(y>=184&&y<=280);
    const p=locations.find(x=>x.id===id);
    assert(p.lng>lng);
    lng=p.lng;
    verbatim(ref,q);
  }
});
