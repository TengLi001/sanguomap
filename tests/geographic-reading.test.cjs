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
test('同读赤壁战前，人物可入年表，现代干流上的箭头在战场两侧相向',()=>{
  const chibi=questions.search('赤壁之战之前，各方分别面临什么局势？');
  for(const q of ['208年赤壁战前','赤壁之战的背景','赤壁战前各方的处境','赤壁战前形势','赤壁前夜'])
    assert.equal(questions.search(q),chibi,q);
  assert(!questions.search('赤壁'));
  assert.equal(questions.related(208),chibi);
  assert.equal(questions.related(217).id,'jing');
  assert.deepEqual(chibi.steps.map(t=>t.tick),['曹操','刘备','孙权','周瑜']);
  for(const t of chibi.steps){
    assert.equal(t.year,208);
    assert(annual.find(t.year,t.tick));
    assert(t.names.includes(t.tick));
  }
  const s=chibi.steps[3],river=require('../site/voyage').channel(require('../site/data/atlas.json'),places);
  for(const [w,h] of [[320,240],[390,301],[820,550],[1440,761]]){
    const view=map.frame(s.topic.frame,w,h,w<=830);
    const project=p=>[(p.lng-111)*.85*view.s+view.ox,(33-p.lat)*view.s+view.oy];
    const end=project(places.chibi);
    for(const arrow of s.arrows){
      assert(arrow.water&&arrow.directed);
      const point=map.current(river.leg(s.pins[arrow.from].id,s.pins[arrow.to].id),project);
      assert(Math.cos(point.angle/180*Math.PI)*(end[0]-point.x)>13);
    }
  }
  assert.equal(chibi.after,'fire');
  for(const key of ['flight','allies','fire','jiangling','public','home']){
    const text=geo.phrase(key,course.find(key).body);
    const target=questions.find(text.match(/data-turn="([^"]+)"/)?.[1]);
    assert.equal(target.year,course.find(key).year);
  }
});

test('从一条史事读图只提供一处就地入口，年份和读者身份与读图相符',()=>{
  const reader=require('../site/year-reading').create(annual,course,null,null);
  const found=[];
  for(const [year,{actors}] of annual.years)for(const actor of actors){
    const line=actor.note!==actor.entry[3]?actor.note:reader.excerpt(actor);
    const html=geo.forActor(actor,line);
    const matches=Array.from(html.matchAll(/data-turn="([^"]+)"/g));
    assert.equal(html.replace(/<[^>]+>/g,''),line);
    if(!matches.length)continue;
    assert.equal(matches.length,1);
    const page=questions.find(matches[0][1]);
    assert.equal(page.year,year);assert(page.names.includes(actor.name));
    assert(html.includes(page.heading));found.push([year,actor.name,page.key]);
  }
  assert.equal(found.length,19);
  assert.deepEqual(found.filter(([y])=>y===217),[[217,'吕蒙','jing-upper']]);
  assert.equal(found.filter(([,,k])=>k.startsWith('banks-')).length,5);
  assert.equal(geo.forActor({year:224,name:'曹操'},'长江'),'长江');
});
test('秦岭五图保留同一副底图，提议、疑军、主力、撤兵、陈仓和屯田有各自依据',()=>{
  const ridge=questions.search('为什么北伐不走子午谷？');
  assert.equal(ridge.id,'ridge');
  for(const q of ['北伐路线','魏延的子午谷奇谋','诸葛亮为什么不用魏延的子午谷之计','孔明为何不走子午谷','北伐为什么不走子午谷？'])
    assert.equal(questions.search(q),ridge,q);
  assert.equal(questions.search('子午谷'),undefined);
  const [plan,screen,throat,winter,grain]=ridge.steps;
  assert.equal(questions.here('ziwu',211),plan);
  assert.equal(questions.here('jigu',228),screen);
  assert.equal(questions.here('jieting',228),throat);
  assert.equal(questions.here('chencang',228),winter);
  assert.equal(questions.here('wuzhangyuan',234),grain);
  assert(plan.proposal&&!plan.arrows.some(a=>a.directed));
  assert.match(plan.keyNote,/未行/);
  assert(plan.references.some(([,n])=>n.includes('魏略')));
  assert.equal(plan.reading[0],'魏延');
  assert.deepEqual(ridge.steps.map(t=>t.year),[228,228,228,228,234]);
  assert.equal(annual.find(228,'赵云').id,'jigu');
  assert.equal(annual.find(228,'赵云').source,'三國志/卷36');
  assert.equal(annual.find(234,'司马懿').placeLabel,'五丈原 · 战区');
  assert.match(annual.find(234,'司马懿').note,/渡过渭水/);
  assert(grain.references.some(([,n])=>n.includes('司馬宣王屯渭南')));
});
test('从通俗说法读地形，同时保留全书和其他年份的北伐',()=>{
  for(const [input,key] of [['北伐','ridge-plan'],['诸葛亮北伐','ridge-plan'],['秦岭','ridge-plan'],['蜀道','ridge-plan'],['孔明第一次北伐','ridge-plan'],['赤壁之战','banks-cao'],['争夺荆州','jing-chase']]){
    const text=questions.suggest(input);
    assert(text.includes('data-turn="'+key+'"'));
    assert.equal((text.match(/<button /g)||[]).length,1);
    assert(questions.find(key));
    assert(!questions.search(input));
  }
  for(const input of ['关羽北伐','姜维北伐','街亭','子午谷','北伐路线'])assert.equal(questions.suggest(input),'');
  assert(geo.forEvent('e328','转出子午谷').includes('data-turn="ridge-plan"'));
});
