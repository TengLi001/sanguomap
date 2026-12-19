const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const render=require('../site/chronicle-map');
const annual=require('../site/data/annual.json');
const geo=require('../site/data/atlas.json');
const ctx={window:{}};
for(const id of ['data','editorial'])vm.runInNewContext(fs.readFileSync(require.resolve('../site/'+id+'.js'),'utf8'),ctx);
const locations=ctx.window.SANGUO_DATA.locations;
const byId=Object.fromEntries(locations.map(p=>[p.id,p]));
const course=require('../site/chronicle').create(locations);
const channel=require('../site/voyage').channel(geo,byId);
test('十二章覆盖九十七年，局势、出处与前后章节能往返',()=>{
  const {steps,parts}=course;
  assert.equal(parts.length,12);
  assert.equal(new Set(steps.map(s=>s.key)).size,steps.length);
  for(const [year] of annual){
    assert.equal(parts.filter(a=>a.start<=year&&a.stop>=year).length,1);
    const active=course.nearest(year);
    assert.equal(course.at(year).number,active.number);
    assert.equal(course.find(active.key),active);
  }
  assert.equal(course.find('__proto__'),undefined);
  for(const [index,t] of steps.entries()){
    assert.equal(t.page,index);
    assert.equal(t.page,parts[t.i].first+t.index);
    assert.equal(course.at(t.year).number,t.number);
    assert.ok(!index||steps[index-1].year<=t.year);
    for(const y of t.years)assert.ok(annual.some(a=>a[0]===y&&a[5]));
    for(const [source,label] of t.references){assert.match(source,/^(三國志|晉書)\/卷\d+$/);assert.ok(label)}
    assert.ok(t.pins.length>0);
    for(const pin of t.pins)assert.equal(byId[pin.id].name,pin.name);
  }
});
test('地名按地图投影定锚，长江取同一条水系，年尺不重写地点',()=>{
  let water=0;
  for(const t of course.steps){
    const all=[...t.pins];
    for(const a of t.arrows){
      assert.ok(a.from!==a.to&&t.pins[a.from]&&t.pins[a.to]);
      if(!a.water)continue;
      const leg=channel.leg(t.pins[a.from].id,t.pins[a.to].id);
      assert.ok(leg.section().length>=2);
      assert.notEqual(leg.start,leg.end);
      all.push(...leg.section());
      water++;
    }
    for(const [w,h] of [[320,260],[390,320],[820,440],[1366,676]]){
      const {s,ox,oy,left}=render.frame(all,w,h,w<830);
      for(const p of all){
        const x=ox+(p.lng-111)*s*.85,y=oy+(33-p.lat)*s;
        assert.ok(x>left&&x<w&&y>0&&y<h,t.key);
      }
    }
  }
  assert.ok(water>=9);
});
