const {test}=require('node:test'),assert=require('node:assert/strict'),V=require('../site/visits-data');
const fs=require('node:fs');
test('隆中两回的 26 处引文逐字核对，四项纪事可直达相应段落',()=>{
  assert.equal(Object.keys(V.passages).length,26);
  for(const [id,[ref,q]] of Object.entries(V.passages)){
    const [n,p]=ref.split('.').map(Number);
    assert([37,38].includes(n));
    const source=require('../site/data/reading/0'+n+'.json').paragraphs[p-1];
    assert(source.text.includes(q),id+' '+ref);
  }
  assert.deepEqual(Object.values(V.eventRefs).map(id=>V.passages[id][0]),['37.12','37.24','38.3','38.8']);
  for(const {art,spots,ref} of V.scenes){
    assert(V.passages[ref]);assert(fs.existsSync('site/images/atlas/'+art+'.webp'));
    assert.equal(spots.length,3);
    for(const [name,x,y,,,proof] of spots)assert(name&&x>0&&x<100&&y>0&&y<100&&V.passages[proof]);
  }
});
test('可按不同顺序读九处，每次拜访都有推进条件，未醒不能茶叙，回看不丢进度',()=>{
  const s=V.fresh(),save=()=>assert.deepEqual(V.decode(V.encode(s)),s);
  save();
  for(let i=0;i<3;i++){
    assert(!V.page(s,i+1));
    assert(V.choose(s,1));save();assert(V.choose(s,2));save();
    if(i===0){s.cut=5;save();assert(!V.page(s,1));s.cut=7}
    if(i===1)s.letter=1;
    if(i===2){s.wait=1;save();assert(!V.choose(s,3));s.wait=2}
    assert(V.choose(s,3));assert(V.choose(s,3));save();
    assert.equal(V.count(s),(i+1)*3);assert(V.page(s,i+1));save();
  }
  s.map=1;save();assert(!V.page(s,4));s.map=2;assert(V.page(s,4));save();
  assert(V.page(s,0));assert(V.page(s,4));save();assert.equal(V.count(s),9);
});
test('损坏的访记、越界地图进度与不合顺序的茶叙会被拒绝',()=>{
  for(const x of [undefined,null,{},[],0,'','null','4.0.511.7.1.2.0','0.0.512.0.0.0.0','0.3.1.0.0.0.0','0.0.511.0.0.0.0','2.3.511.7.1.1.0','1.0.2.7.1.2.2','<img>','0.0.0.0.0.0.0&evil'])assert.equal(V.decode(x),null);
});
