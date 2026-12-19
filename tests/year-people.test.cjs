const test=require('node:test'),assert=require('node:assert/strict');
global.window={};require('../site/data');require('../site/editorial').correct(window.SANGUO_DATA);
const {locations}=window.SANGUO_DATA;
const book=require('../site/year-people').create(require('../site/data/annual.json'),locations);
const map=require('../site/year-map');
test('97 年都能从议题找到人和行动，交趾不借无关城点，同年同地只作一组',()=>{
  assert.equal(book.years.size,97);
  for(let year=184;year<=280;year++){
    const {actors,sites}=book.get(year);
    if(year===208){
      assert.deepEqual(actors.map(a=>a.name),['刘琮','刘备','曹操','周瑜','孙权']);
      assert.equal(sites.length,4);
      assert.equal(book.find(year,'孙权').id,'chaisang');
    }else assert(actors.length&&actors.length<=4);
    assert(sites.length<=4);
    assert.equal(actors.length,new Set(actors.map(a=>a.name)).size);
    assert.equal(sites.length,new Set(sites.map(a=>a.id)).size);
    for(const a of actors){
      assert.equal(a.entry[0],year);
      assert(a.name&&a.note&&a.action&&!/[<>"&]/.test(a.name+a.action+a.note));
      assert(book.people.get(a.name).includes(a));
      assert.equal(book.find(year,a.name),a);
      if(year===271)assert.equal(a.id,null);
      else assert(sites.find(s=>s.id===a.id).actors.includes(a));
    }
  }
  assert.equal(book.find(224,'曹丕').id,'shouchun');
  assert.equal(book.find(224,'徐盛').id,'jianye');
  assert.equal(book.find(224,'张辽'),null);
  assert.equal(book.find(263,'邓艾').id,'yinping');
  assert.equal(book.find(208,'__proto__'),null);
});
test('紧邻星点保留底图坐标，每个名字都有不相叠的文本空间',()=>{
  const places=Object.fromEntries(locations.map(p=>[p.id,p]));
  for(const [w,h] of [[320,260],[390,354],[820,460],[1024,620],[1366,650],[1700,860]]){
    const mobile=w<=830,left=mobile?0:w*.35,s=Math.min((w-left)/(mobile?18:21),h/(mobile?13:15.8));
    const view={w,h,left,mobile,s,ox:(w+left)*.5,oy:h*.465};
    for(const [year,{sites}] of book.years){
      const f=map.frame(sites.map(t=>places[t.id]),view);
      const pts=sites.map(site=>{const {lng,lat}=places[site.id];return {...site,x:(lng-111)*.85*f.s+f.ox,y:(33-lat)*f.s+f.oy}});
      const reserved=mobile?[[5,7,211,58],[w-49,8,w,139]]:[[left,16,left+218,80],[w-90,15,w,115],[w-94,h-200,w,h]];
      const labels=map.layout(pts,{...view,reserved});
      assert.equal(labels.length,sites.length,year+' @ '+w);
      for(const [i,m] of labels.entries()){
        assert.equal(m.ax,pts[i].x);assert.equal(m.ay,pts[i].y);
        assert(m.area[0]>=left&&m.area[1]>0&&m.area[2]<w&&m.area[3]<h);
        for(const r of [...reserved,...labels.slice(0,i).map(t=>t.area)])
          assert(m.area[2]<r[0]||m.area[0]>r[2]||m.area[1]>r[3]||m.area[3]<r[1],year+' @ '+w);
      }
    }
  }
});
test('每一个年图人物都能直接由摘要读到，地图之外仍可访问',()=>{
  const history=new Map(Array.from(book.years,([y,{actors:[a]}])=>[y,{title:a.entry[2],summary:a.entry[3]}]));
  const reader=require('../site/year-reading').create(book,{nearest:year=>({year})},[],history);
  for(const [y,{actors}] of book.years){
    const html=reader.overview(y,0);
    for(const a of actors)assert(html.includes('data-actor="'+a.name+'"'),y+' '+a.name);
    assert.equal(html.match(/data-actor=/g).length,actors.length);
  }
});
test('年图第一步不离开本年，前后事只取同一人的编年原句',()=>{
  const history=new Map(Array.from(book.years,([y,{actors:[a]}])=>[y,{title:a.entry[2],summary:a.entry[3],id:a.id}]));
  const course=require('../site/chronicle').create(locations);
  const reader=require('../site/year-reading').create(book,course,null,history);
  let active=0,linked=0;
  for(const [y,{actors}] of book.years){
    const page=reader.overview(y,0),next=page.match(/data-turn="(.+?)"/)?.[1];
    if(next)assert.equal(course.find(next).year,y);
    else{
      const name=page.match(/data-year-lead="(.+?)"/)?.[1];
      assert(actors.some(a=>a.name===name),y+' '+name);active++;
    }
    for(const a of actors){
      const link=reader.compare(a);
      if(!link)continue;
      const p=link.actor;assert.equal(p.name,a.name);assert.notEqual(p.year,a.year);
      assert(p.entry[3].includes(reader.excerpt(p)));linked++;
    }
  }
  assert(active>45&&linked>=100);
  const taken=reader.compare(book.find(198,'吕布')),loss=reader.compare(book.find(198,'曹操'));
  assert.equal(taken.actor.year,196);assert.match(reader.excerpt(taken.actor),/下邳/);
  assert.equal(loss.actor.year,197);assert.match(reader.excerpt(loss.actor),/宛城/);
  assert.equal(reader.compare(book.find(186,'赵慈')),null);
});

test('在粮屯、目标、防区等图签说明地点用途，年图、合读和年表不能修改地名',()=>{
  const {context}=require('../site/year-people');
  for(const [year,list] of Object.entries(context))for(const [where,role] of Object.entries(list)){
    const site=book.get(+year).sites.find(p=>p.where===where);
    assert(site,[year,where]);
    assert.equal(role.length,2);
    assert(site.actors.every(a=>a.siteRole===role&&a.placeLabel===where+' · '+role));
    assert.equal(locations.find(p=>p.id===site.id).name,where);
  }
  for(const [year,person,label] of [[200,'袁绍','乌巢 · 粮屯'],[217,'刘备','汉中 · 目标'],[217,'法正','汉中 · 目标'],
    [219,'曹操','汉中'],[245,'陆逊','建业 · 吴廷'],[274,'陆抗','西陵 · 防区'],[272,'陆抗','西陵'],[271,'陶璜','交趾']])
    assert.equal(book.find(year,person).placeLabel,label);
  const site=book.get(200).sites.find(p=>p.where==='乌巢');
  const test=actors=>map.layout([{...site,actors,x:150,y:130}],{w:320,h:275,left:0,mobile:true,reserved:[]})[0];
  assert.equal(test(site.actors).siteRole,'粮屯');
  assert.equal(test([...site.actors,{name:'曹操'}]).siteRole,'');
});
