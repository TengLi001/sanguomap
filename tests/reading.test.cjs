const {test}=require('node:test'),assert=require('node:assert/strict');
const create=require('../site/leaf'),{index,picks}=require('../site/margins');
const {chapters}=require('../site/data/reading/index.json'),links=require('../site/data/reading/event-links.json');
const cn=require('../site/vendor/opencc/reader.js').Converter({from:'t',to:'cn'});
global.window={};require('../site/data.js');
const {events,locations}=require('../site/editorial').correct(window.SANGUO_DATA);
test('逐回核对卷中地名、提及段落及参考年，段号对应原始 ID',()=>{
  let names=0,hits=0,count=0;
  assert.equal(picks.length,120);
  for(const c of chapters){
    const ch=require('../site/data/reading/'+String(c.number).padStart(3,'0')+'.json');
    assert.equal(ch.paragraphs.length,c.paragraphCount);
    const lines=ch.paragraphs.map((a,i)=>{
      assert.equal(a.id,'c'+String(ch.number).padStart(3,'0')+'-p'+String(i+1).padStart(3,'0'));
      count++;return cn(a.text);
    });
    const seen=new Set();
    const y=events.find(e=>links[e.id]?.chapters.includes(c.number)).year;
    assert(y>=184&&y<=280);
    for(const m of index(ch,locations,cn)){
      assert(m.place&&m.hits.length>0);
      assert(!seen.has(m.place.id));seen.add(m.place.id);
      const found=lines.flatMap((t,i)=>t.includes(m.place.name)?[i+1]:[]);
      assert.deepEqual(m.hits,found);names++;hits+=found.length;
      if(ch.number===76&&m.place.name==='荆州')assert([14,15,16,17].every(p=>m.hits.includes(p)));
    }
  }
  assert.deepEqual([names,hits,count],[414,1771,3575]);
});
test('非法回段、坏偏好和书签越界均不进入正文',()=>{
  const leaf=create();
  for(const ref of ['1.0','0.1','121.1','01.1','76.27','3.1x','1.1&world=9',null,{},9])assert(!leaf.check(ref,chapters));
  leaf.save({ref:'76.27',depth:1.2,size:200,night:'dark',simple:1});
  assert.equal(leaf.last(chapters),null);
  assert.deepEqual(leaf.settings(),{night:false,size:20,simple:false});
  leaf.set('76.16',.324);assert.deepEqual(leaf.last(chapters),{ref:'76.16',depth:.324});
});
test('跨页面共用续读签，保留旧纸本记录和其他存档，拒绝存储时仍可在页内续读',()=>{
  const db=new Map([['sanguo-reading-positions','older'],['atlas-life','15']]);
  const s={getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)};
  const room=create(s),paper=create(s);
  room.set('76.16',.25);assert.equal(paper.last().ref,'76.16');
  paper.set('77.1');room.save({night:true});assert.equal(room.last().ref,'77.1');
  assert.equal(paper.settings().night,true);
  assert.equal(db.get('sanguo-reading-positions'),'older');assert.equal(db.get('atlas-life'),'15');
  const temp=create({getItem(){throw Error()},setItem(){throw Error()}});
  temp.set('92.4',.5);assert.equal(temp.temporary(),true);assert.equal(temp.last().depth,.5);
});

test('24 个跨年回目可任选本回纪事年份，优先保留地图来时年份',()=>{
  const {mapDates}=create();
  let multi=0;
  for(let n=1;n<=120;n++){
    const result=mapDates(events,links,n);
    assert.ok(result.year>=184&&result.year<=280);
    assert.deepEqual(result.years,[...new Set(result.years)].sort((a,b)=>a-b));
    if(result.years.length>1)multi++;
    for(const year of result.years)
      assert.equal(mapDates(events,links,n,year).year,year);
  }
  assert.equal(multi,24);
  assert.deepEqual(mapDates(events,links,66,214),{year:214,years:[214,215]});
  assert.deepEqual(mapDates(events,links,21,200),{year:199,years:[199]});
  assert.deepEqual(mapDates(events,links,120,280),{year:280,years:[279,280]});
  assert.equal(mapDates(events,links,120,208).year,279);
});
