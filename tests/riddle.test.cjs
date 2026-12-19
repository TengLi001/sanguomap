const test=require('node:test'),assert=require('node:assert/strict');
const decks=require('../site/riddle-data'),{plot,margin}=require('../site/riddle-math');
const stops=require('../site/quest-data').flatMap(v=>v.stops);
global.window={};require('../site/data');
require('../site/editorial').correct(window.SANGUO_DATA);
const places=Object.fromEntries(window.SANGUO_DATA.locations.map(p=>[p.id,p]));
test('无名图 · 四十八题的两条线索分别留下两个地点，交集唯一',()=>{
  assert.equal(decks.length,12);
  for(const [n,ids,rules] of decks.flat()){
    const p=plot(ids,places);
    assert.equal(new Set(ids).size,6);
    const matches=p.slice(2).map(a=>rules.map(r=>margin(r,a,p)));
    for(const pair of matches)for(const value of pair)assert(Math.abs(value)>=42);
    assert.equal(new Set(matches.map(pair=>pair.map(m=>m>0).join())).size,4);
    const only=matches.findIndex(pair=>pair.every(v=>v>0));
    assert.equal(ids[only+2],stops[n][5]);
  }
});
test('无名图 · 每局四处、四级，每处变换四组参照地，甲乙丙丁各十二次',()=>{
  const counts=[0,0,0,0];
  for(const d of decks){
    assert.equal(new Set(d.map(([n])=>n)).size,4);
    assert.deepEqual(d.map(([,ids,r])=>r.filter(a=>a[0]==='circle').length),[0,1,2,1]);
    assert.equal(d[3][2][0][0],'near');
    const keys=d.map(([n,ids])=>ids.indexOf(stops[n][5])-2);
    assert(new Set(keys).size>=3);
    keys.forEach(k=>counts[k]++);
  }
  assert.deepEqual(counts,[12,12,12,12]);
  for(let n=0;n<12;n++){
    const boards=decks.flat().filter(x=>x[0]===n);
    assert.equal(new Set(boards.map(([,ids])=>ids.slice(0,2).sort().join())).size,4);
    for(let i=0;i<4;i++)assert.equal(decks.filter(d=>d[i][0]===n).length,1);
  }
});
test('无名图 · 与独立球面距离复核，所有线索在两种算法下选中同一组地点',()=>{
  function km(p,q){
    const r=Math.PI/180;
    return 12742*Math.asin(Math.sqrt(Math.sin((p.lat-q.lat)*r/2)**2+Math.cos(p.lat*r)*Math.cos(q.lat*r)*Math.sin((p.lng-q.lng)*r/2)**2));
  }
  for(const [,ids,rules] of decks.flat()){
    const points=plot(ids,places);
    for(const p of points.slice(2))for(const r of rules){
      const [kind,a,b]=r,q=points[a];
      const ok=kind==='circle'?(km(p,q)<Math.abs(b))===(b>0):kind==='near'?km(p,q)<km(p,points[b]):kind==='x'?(p.lng-q.lng)*b>0:(p.lat-q.lat)*b<0;
      assert.equal(margin(r,p,points)>0,ok);
    }
  }
});
