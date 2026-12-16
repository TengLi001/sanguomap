const test=require('node:test'),assert=require('node:assert/strict');
const create=require('../site/notebook');
global.window={};require('../site/data');const locations=window.SANGUO_DATA.locations;
const load=n=>require('../site/data/reading/'+String(n).padStart(3,'0')+'.json');
const quote='勿以惡小而為之，勿以善小而不為。',a={ref:'85.17',quote,start:load(85).paragraphs[16].text.indexOf(quote),place:'baidicheng',year:223,note:'木鸟'};
const b={ref:'',quote:'',start:0,place:'jingzhou',year:219,note:''};
function store(){
  const d=new Map();return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)};
}
test('手记按底本范围定位，同段两次勉之各自可回读，按图书签区分年份',()=>{
  const n=create(store(),locations);
  const start=load(85).paragraphs[16].text.indexOf('勉之！');
  for(const x of [a,{...a,quote:'勉之！',start},{...a,quote:'勉之！',start:start+3},b,{...b,year:208}]){
    assert(n.verify(x,load(85)));assert(n.change(null,x));
  }
  assert.equal(n.list().length,5);assert(!n.change(null,b));
  assert(n.change(b,null));assert.equal(n.list().length,4);
});
test('逐回核对 3575 段整段及 173 地的导入，单回只读一次，不自动合并',async()=>{
  const n=create(store(),locations),entries=[];
  for(let i=1;i<=120;i++)for(const [j,p] of load(i).paragraphs.entries())entries.push({...a,ref:i+'.'+(j+1),start:0,quote:p.text});
  assert.equal(entries.length,3575);
  for(const {id} of locations)entries.push({...b,place:id});
  const data=JSON.parse(n.backup());let count=0;
  const verified=await n.inspect(JSON.stringify({...data,entries}),i=>{count++;return load(i)});
  assert.equal(count,120);assert.equal(n.list().length,0);
  assert.deepEqual(n.merge(verified,true),{added:3748,skipped:0});
  assert.deepEqual(n.merge(verified,true),{added:0,skipped:3748});
});
test('导入先核对原句，拒绝替换、伪造地点、未知格式、重复键、越界年份和超长随记',async()=>{
  const n=create(store(),locations);n.change(null,a);const saved=n.backup();
  for(const x of [null,{}, {...a,ref:'85.31'},{...a,place:'__proto__'},{...a,quote:'小善'}, {...a,year:281},{...a,note:'字'.repeat(801)},{...a,start:a.start-1}])
    await assert.rejects(()=>n.inspect(JSON.stringify({...JSON.parse(saved),entries:[b,x]}),load));
  await assert.rejects(()=>n.inspect(JSON.stringify({...JSON.parse(saved),entries:[b,b]}),load));
  await assert.rejects(()=>n.inspect(saved.replace('"version":1','"version":2'),load));
  assert.equal(n.backup(),saved);
});
test('跨页保留独立修改，同一则冲突时拒绝覆盖，合并优先本机',async()=>{
  const storage=store(),left=create(storage,locations),right=create(storage,locations);
  left.change(null,a);const original=right.list()[0];
  left.change(a,{...a,note:'别处修改'});assert(!right.change(original,null));
  assert(right.change(null,b));assert.equal(left.list().length,2);
  const incoming=create(store(),locations);incoming.change(null,a);
  assert.deepEqual(right.merge(await right.inspect(incoming.backup(),load),true),{added:0,skipped:1});
  assert.equal(left.list()[1].note,'别处修改');
});
test('存储禁用、损坏或写满时仍可备份，不重写坏档，足迹按地点与回目保留八项',()=>{
  const storage=store();storage.setItem('sanguomap-notebook-v1','bad');
  for(const st of [storage,null,{getItem:()=>null,setItem:()=>{throw Error()}}]){
    const n=create(st,locations);assert(n.change(null,a));assert(n.temporary());
    assert.match(n.markdown(),/木鸟/);assert.match(n.backup(),/勿以惡小/);
    for(let i=1;i<10;i++)n.remember({ref:i+'.2'});
    n.remember({ref:'9.3'});n.remember({place:b.place,year:219});n.remember({place:b.place,year:208});
    assert.equal(n.recent().length,8);assert.equal(n.recent()[1].ref,'9.3');assert.equal(n.recent()[0].year,208);
  }
  assert.equal(storage.getItem('sanguomap-notebook-v1'),'bad');
});
