'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {annual}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const geo=require('../site/geographic-reading'),questions=geo.create(places);
const address=require('../site/atlas-address'),course=require('../site/chronicle').create(locations);
const map=require('../site/chronicle-map');
test('地理问题沿用年图地点、人物和史料，五图共享同一投影',()=>{
  for(const t of questions.topics){
    assert.equal(questions.search(t.question),t);
    assert(t.frame.length>1&&t.frame.every(Boolean));
    assert(t.rivers.every(r=>r==='汉水'||r==='长江'));
    const box=map.frame(t.frame,345,245,true);
    for(const [n,s] of t.steps.entries()){
      assert.equal(s.topic,t);
      assert.equal(s.page,n);assert.equal(questions.find(s.key),s);
      assert(!course.find(s.key));
      assert.equal(new Set(s.pins.map(p=>p.id)).size,s.pins.length);
      for(const p of s.pins){
        assert(p.note&&p.lng===places[p.id].lng&&p.lat===places[p.id].lat);
        const x=box.ox+(p.lng-111)*.85*box.s,y=box.oy+(33-p.lat)*box.s;
        assert(x>=0&&x<=345&&y>=0&&y<=245,s.key+' '+p.name);
      }
      assert(s.arrows.every(a=>a.from!==a.to&&s.pins[a.from]&&s.pins[a.to]));
      assert(s.names.length);
      for(const name of s.names){
        assert(s.body.includes(name),name);
        assert.ok(annual.find(s.year,name),s.year+' '+name);
      }
      assert(s.references.length);
      for(const [slug,label,quote] of s.references){
        assert.match(slug,/^(三國志|資治通鑑)\/卷\d+$/);
        assert(quote&&label.includes(quote));
      }
      if(s.course)assert.equal(course.find(s.course).year,s.year);
      const hash='world='+s.year+'&turn='+s.key;
      assert.equal(address.capture(hash),hash);
    }
  }
});
test('荆州、南郡与江陵分读，陆口的小说回目不当作鲁肃传会面地点',()=>{
  const topic=questions.search(' 荆州 为什么如此重要？ ');
  assert.equal(topic.id,'jing');
  assert.deepEqual(topic.steps.map(s=>s.year),[208,209,210,217,219]);
  assert.equal(questions.here('jingzhou',209),topic.steps[0]);
  assert.equal(questions.here('gongan',209),topic.steps[1]);
  assert.equal(questions.here('lukou',217),topic.steps[3]);
  assert.equal(questions.here('fancheng',219),topic.steps[4]);
  assert.equal(questions.search('为什么要争荆州'),topic);
  assert(!questions.search('荆州'));
  assert(!questions.here('xudu',209));
  assert.match(topic.scope,/州域.*一郡.*郡治/);
  assert.match(places.lukou.note,/第六十六回.*陆口.*鲁肃传.*益阳/);
});
