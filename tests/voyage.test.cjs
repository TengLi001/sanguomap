const test=require('node:test'),assert=require('node:assert/strict');
const {river}=require('../site/atlas-data'),Voyage=require('../site/voyage');
global.window={};require('../site/data');
const places=Object.fromEntries(window.SANGUO_DATA.locations.map(p=>[p.id,p]));
const channel=Voyage.channel(require('../site/data/atlas.json'),places);
const km=(a,b)=>Math.hypot(.85*(a.lng-b.lng),a.lat-b.lat)*111;
test('六座城址的投影停靠点落在干流上，江线接头无重复或折返',()=>{
  assert.equal(channel.river.length,160);
  const docks=river.map(r=>channel.berth(r[1]));
  assert(docks.every((d,i)=>!i||d>docks[i-1]));
  for(const [,id] of river){
    const q=channel.leg(id,id).point(0),p=places[id];
    assert(km(q,p)<8);
    assert(channel.river.every(v=>km(v,p)>=km(q,p)-1e-9));
  }
});
test('按回读与顺江读的十程都有起讫、对读、去向和正确的年代落差',()=>{
  assert.deepEqual(Voyage.order(true).map(n=>Voyage.ref(river[n])),[43,49,76,84,85,120]);
  assert.deepEqual(Voyage.order(false).map(n=>river[n][0]),[223,222,219,208,208,280]);
  for(const order of [true,false]){
    const indices=Voyage.order(order);
    indices.forEach((i,n)=>{
      const {here,next,there,up,delta,index}=Voyage.step(river,i,order);
      assert.equal(index,n);assert.equal(next,indices[n+1]);
      if(!there)return;
      assert(Voyage.passages[''+i+next]&&Voyage.readings[''+i+next].length>=34);
      assert.equal(up,channel.berth(here[1])>channel.berth(there[1]));
      const change=there[0]-here[0];
      assert(delta.includes(change?Math.abs(change)+' 年':'同年'));
      assert(delta.includes(change>0?'往后':change<0?'回到':order?'后':'前'));
      const forward=channel.leg(here[1],there[1]),backward=channel.leg(there[1],here[1]);
      for(let j=0;j<=100;j++)assert(km(forward.point(j/100),backward.point(1-j/100))<1e-8);
    });
  }
});
test('六站主文、六段补读、开篇词和首句的逐字引用均在原段内',()=>{
  const anchors=[...river.map(r=>r.slice(4,6)),...Voyage.voices,['1.2','滾滾長江東逝水'],['1.3','天下大勢，分久必合，合久必分']];
  assert.equal(anchors.length,14);
  for(const [ref,quote] of anchors){
    const [n,i]=ref.split('.');
    assert(require('../site/data/reading/'+n.padStart(3,'0')+'.json').paragraphs[i-1].text.includes(quote),ref);
  }
});
