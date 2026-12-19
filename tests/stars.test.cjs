const test=require('node:test'),assert=require('node:assert/strict');
const data=require('../site/stars-data'),Stars=require('../site/stars-model');
global.window={};require('../site/data');
const {events}=window.SANGUO_DATA;
const build=library=>Stars.create(library,events);
const model=build(data);
test('星河 · 每一组原句、段号与关联纪事均可核对，每人独立索引',()=>{
  for(const s of model.scenes)for(const g of s.groups){
    const [c,p]=g.ref.split('.');
    const line=require('../site/data/reading/'+c.padStart(3,'0')+'.json').paragraphs[p-1];
    assert.equal(line.id,'c'+c.padStart(3,'0')+'-p'+p.padStart(3,'0'));
    assert(line.text.includes(g.quote),g.ref);
    for(const id of g.ids)assert(model.list(id).includes(s));
  }
  for(const p of model.people.values()){
    assert.deepEqual(model.list(p.id),model.scenes.filter(s=>s.roles.has(p.id)));
    if(p.bookRef){
      assert(!events.some(e=>e.figures.includes(p.name)));
      assert(model.list(p.id).some(s=>s.roles.get(p.id).ref===p.bookRef));
    }else assert(events.some(e=>e.figures.includes(p.name)));
  }
});
test('星河 · 同一纪事容纳多幕、异地、提名和来信都不生成相会线',()=>{
  const pairs=id=>{const s=model.byId.get(id);return model.edges(s,[...s.roles.keys()]).map(e=>e.a+'-'+e.b)};
  assert.deepEqual(pairs('wine'),['liu-cao']);
  assert.equal(pairs('rain').length,4);
  assert.deepEqual(pairs('letter'),['guan-liang']);
  assert.deepEqual(pairs('edict'),[]);
  assert.deepEqual(pairs('echo'),[]);
  const edict=model.byId.get('edict');
  assert.match(edict.roles.get('liu').place,/沔阳/);
  assert.match(edict.roles.get('guan').place,/荆州/);
  assert.equal(edict.roles.get('zhang').kind,'named');
  assert.equal(model.nearest('zhang','e075',200).id,'rain');
  assert.equal(model.nearest('zhao','e098',200).id,'return');
  assert.equal(model.deaths.get('zhang').year,221);
  assert.equal(model.deaths.get('guan').year,219);
  assert.equal(model.deaths.get('liu').year,223);
  assert.equal(model.deaths.has('zhao'),false);
});
test('星河 · 只添数据即可扩入孙乾、简雍，小屏五个星位可换中心',()=>{
  const extra=structuredClone(data);
  const group=extra.scenes.find(s=>s.id==='return').groups[0];
  for(const [id,name,style] of [['sun','孙乾','公祐'],['jian','简雍','宪和']]){
    extra.people.push({id,name,style,color:'#aaccff'});group.ids.push(id);
  }
  group.quote='時玄德，關，張，趙雲，孫乾，簡雍';
  assert(require('../site/data/reading/028.json').paragraphs[31].text.includes(group.quote));
  const m=build(extra),s=m.byId.get('return');
  for(const id of group.ids){
    const visible=m.visible(s,id);
    assert.equal(visible.length,5);assert(visible.includes(id));
    assert(m.edges(s,visible).every(line=>visible.includes(line.a)&&visible.includes(line.b)));
    assert(m.list(id).includes(s));
  }
  assert.equal(m.list('jian').length,1);
});
test('星河 · 拒绝未知人物、重复角色、空证据和生前身后次序错误',()=>{
  for(const change of [
    d=>d.people.push(d.people[0]),
    d=>d.scenes[0].groups[0].ids.push('unknown'),
    d=>d.scenes[0].groups[0].ids.push('liu'),
    d=>d.scenes[0].groups[0].ref='',
    d=>d.scenes[0].groups[0].kind='echo',
    d=>d.scenes.at(-1).groups[0].ids=['guan','hao']
  ]){
    const copy=structuredClone(data);change(copy);assert.throws(()=>build(copy),/Star record/);
  }
});
test('江东卷 · 只连在场者，绝不把隔岸、身后荐书或不同镜头合成一次相会',()=>{
  const volume=model.volumes.get('east').items;
  assert.equal(volume.length,21);
  assert.deepEqual([volume[0].id,volume.at(-1).id],['inherit','last']);
  for(const id of ['quan','yu','su','gai','hao'])assert(volume.some(s=>s.roles.has(id)));
  for(const id of ['away','sails','wake','legacy']){
    const s=model.byId.get(id);
    assert.equal(model.edges(s,[...s.roles.keys()]).length,0);
  }
  const fog=model.byId.get('fog');
  assert.deepEqual(model.edges(fog,[...fog.roles.keys()]).map(e=>[e.a,e.b]),[['su','liang']]);
  assert.equal(model.deaths.get('yu').groups[0].ref,'57.3');
  assert.equal(model.byId.get('legacy').roles.get('yu').kind,'letter');
  assert.equal(model.byId.get('legacy').roles.get('quan').kind,'reader');
  assert.equal(model.deaths.has('gai'),false);
});
test('纵览 · 所有年份和场景双向一致，年内依选读先后，空年不制造会面',()=>{
  for(let year=184;year<=280;year++){
    const view=model.overview(year),items=model.scenes.filter(s=>s.year===year);
    assert.deepEqual(view.items,items);
    if(!items.length){
      assert(!view.scene&&view.prev.year<year&&view.next.year>year);
      assert(![...view.states.values()].some(s=>['death','present','indirect'].includes(s)));
    }
  }
  for(const s of model.scenes){
    const view=model.overview(s.year,s.id);
    assert.equal(view.scene,s);
    assert.equal(view.prev,model.scenes[s.order-1]);
    assert.equal(view.next,model.scenes[s.order+1]);
    for(const id of model.people.keys()){
      assert.equal(['present','indirect','death'].includes(view.states.get(id)),s.roles.has(id));
    }
  }
  assert.equal(model.overview(208,'sails').states.get('yu'),'off');
  assert.equal(model.overview(208,'wake').states.get('yu'),'present');
  assert.equal(model.overview(210,'legacy').states.get('yu'),'indirect');
  assert.equal(model.overview(218).states.get('yu'),'fallen');
  assert.equal(model.overview(280).states.get('gai'),'off');
  assert.equal(model.overview(205,'sails').scene,undefined);
  assert.equal(model.overview(208,'bad').scene.id,'uncle');
  assert.equal(model.overview(280).scene.id,'springwater');
});
test('跨卷对读 · 每一栏都复用原幕人物所引段落，标亮的字句与原书逐字一致',()=>{
  assert(model.pairs.length>=10);
  for(const {title,panes} of model.pairs)for(const {scene,id,ref,quote} of panes){
    assert.equal(scene.roles.get(id).ref,ref);
    const [c,n]=ref.split('.');
    assert(require('../site/data/reading/'+c.padStart(3,'0')+'.json').paragraphs[n-1].text.includes(quote),title);
  }
});

test('纵览 · 辞世后的留白年仍有星痕，未录辞世者不推定生卒',()=>{
  for(const [id,death] of model.deaths)for(let year=death.year+1;year<=model.last;year++){
    if(!model.years.has(year))assert.equal(model.overview(year).states.get(id),'fallen',id+' '+year);
  }
  assert.equal(model.overview(253).states.get('gai'),'off');
});
test('主题卷 · 共享场景只存一次，人物均有主题归属，生前与身后状态可逆',()=>{
  for(const [id,count] of Object.entries({lords:22,legacy:24,east:21,dusk:26}))assert.equal(model.volumes.get(id).items.length,count);
  assert(model.pairs.length>=16);
  assert.equal(model.people.size,data.people.length);
  assert.equal(model.scenes.length,data.scenes.length);
  assert.equal(model.byId.get('seats').roles.size,6);
  for(const id of model.people.keys())assert([...model.camps.values()].some(c=>c.ids.has(id)),id);
  for(const id of ['strings','part','wood','edictwest','fall','point']){
    const scene=model.byId.get(id);assert.equal(model.edges(scene,[...scene.roles.keys()]).length,0);
  }
  assert.equal(model.overview(234,'wood').states.get('liang'),'indirect');
  assert.equal(model.overview(249,'palace','north').states.get('liang'),'fallen');
  assert.equal(model.overview(280,'chair').scene.id,'chair');
});
test('按阵营看选段 · 年份、前后幕、留白、跨阵营会面和小屏标记均可达',()=>{
  for(const camp of model.camps.values()){
    for(const [i,scene] of camp.items.entries()){
      const view=model.overview(scene.year,scene.id,camp.id);
      assert.equal(view.prev,camp.items[i-1]);assert.equal(view.next,camp.items[i+1]);
      assert([...scene.roles.keys()].some(id=>camp.ids.has(id)));
      const shown=model.constellation(view,'chan',12);
      assert(shown.length<=12&&shown.includes('chan'));
      for(const id of scene.roles.keys())assert(shown.includes(id));
    }
    for(let y=model.first;y<=model.last;y++){
      const v=model.overview(y,null,camp.id);
      if(!v.scene){
        assert(!v.next||v.next.year>y);assert(!v.prev||v.prev.year<y);
      }
    }
  }
});
test('三卷新增 · 宴前、回信、追忆不制造会面，景初三年与上一年征辽东分开',()=>{
  for(const [id,n] of Object.entries({friends:27,west:30,after:43}))assert.equal(model.volumes.get(id).items.length,n);
  assert.equal(model.people.size,180);assert.equal(model.scenes.length,470);assert.equal(model.pairs.length,40);
  const year=id=>model.byId.get(id).year;
  assert.equal(year('autumnrain'),238);
  assert.equal(year('child'),239);
  assert.equal(year('remember'),year('trust')+16);
  assert.match(require('../site/data/reading/106.json').paragraphs[16].text,/景初三年/);
  for(const id of ['ifonly','weststar','answer','wheat','teacher'])assert(!model.edges(model.byId.get(id),[...model.people.keys()]).length);
});
test('交游图 · 每次同场可反查同一原段，来信、回忆和两地不能计入',()=>{
  for(const id of model.people.keys())for(const {peer,items} of model.circle(id)){
    assert.notEqual(id,peer);
    assert.deepEqual(model.circle(peer).find(p=>p.peer===id).items,items);
    for(const {scene,group} of items){
      assert.equal(group.kind,'meet');assert.equal(scene.roles.get(peer),group);assert.equal(scene.roles.get(id),group);
    }
  }
  assert.deepEqual(model.circle('liao').find(p=>p.peer==='guan').items.map(x=>x.scene.id),['vouch','mount','lastreins']);
  assert(!model.circle('liang').some(p=>p.peer==='yi'));
  assert.deepEqual(model.circle('ke').find(r=>r.peer==='sunliang').items.map(x=>x.scene.id),['regent','sick','invitation']);
});
test('漫游 · 各条线索按原书选读顺序前进，同年数幕可回退，不改变原有状态',()=>{
  assert.equal(model.trails.size,17);
  for(const trail of model.trails.values())for(const [i,s] of trail.items.entries()){
    const v=model.overview(s.year,s.id,trail.id);
    assert.equal(v.scene,s);assert.equal(v.prev,trail.items[i-1]);assert.equal(v.next,trail.items[i+1]);
    assert.deepEqual(v.states,model.overview(s.year,s.id).states);
  }
});
test('星移 · 初次在场与先前提名分开，推移和回溯都按全书场次',()=>{
  const {era}=require('../site/stars-age');
  assert.equal(era(218)[0],207);assert.equal(era(219)[0],219);
  assert.equal(model.debuts.get('liang').id,'detour');
  assert.equal(model.overview(207,'riddle').states.get('liang'),'indirect');
  for(const [id,s] of model.debuts){
    assert.equal(model.overview(s.year,s.id).order,s.order);
    assert.equal(model.overview(s.year,s.id).states.get(id),'present');
  }
});
test('两渡长江、少主与旧臣 · 同船、追叙、编年与交游小传',()=>{
  assert.equal(model.bonds.size,30);
  for(const b of model.bonds.values()){
    assert(model.circle(b.a).some(p=>p.peer===b.b));
    assert(b.chain.some(s=>s.roles.has(b.a))&&b.chain.some(s=>s.roles.has(b.b)));
  }
  for(const [id,year] of [['firstson',241],['oldmarshal',245],['flies',248],['elder',258]])assert.equal(model.byId.get(id).year,year);
  assert.equal(model.overview(248).states.get('xun'),'fallen');
  assert.equal(model.overview(208,'wall').states.get('shan'),'present');
  assert.equal(model.overview(209,'recognise').states.get('shan'),'indirect');
  assert.equal(model.overview(212,'boats').states.get('shan'),'present');
});
test('五卷 · 追叙、屏风与隔江往还都不增加同场记录',()=>{
  for(const [id,n] of Object.entries({sons:17,courtroad:24,jing:25,south:22,banks:23}))assert.equal(model.volumes.get(id).items.length,n);
  assert.equal(model.years.get(225).length,15);
  assert.equal(model.debuts.size,model.people.size);
  assert.equal(model.deaths.get('ping'),model.deaths.get('guan'));
  assert.deepEqual(model.circle('kang'),[]);
  const past=model.scenes.filter(s=>s.recalled);
  assert.equal(past.length,7);
  for(const s of past){
    assert.equal(s.year,278);assert.match(s.note,/年份未详/);
    assert.equal(model.edges(s,[...s.roles.keys()]).length,0);
  }
  for(const id of ['screen','closed'])assert(!model.edges(model.byId.get(id),[...model.people.keys()]).some(e=>[e.a,e.b].includes('cai')));
  assert.equal(model.byId.get('ferrycry').roles.size,1);
  assert.equal(model.byId.get('eldest').roles.get('huo').kind,'named');
});
test('同代 · 用全书前后五年的在场段选星，年代未详与仅提名不推定在场',()=>{
  for(const s of model.scenes){
    const view=model.overview(s.year,s.id);
    const keys=model.constellation(view,'ping',12,true);
    assert(keys.length<=12&&keys.includes('ping'));
    for(const id of s.roles.keys())assert(keys.includes(id));
    for(const id of keys)if(!s.roles.has(id)&&id!=='ping')
      assert(model.list(id).some(other=>other.roles.get(id).place&&!other.recalled&&Math.abs(other.year-s.year)<=5));
  }
  assert(!model.constellation(model.overview(278,'retire'),null,24,true).includes('kang'));
  assert(model.constellation(model.overview(278,'sendwine'),null,24,true).includes('kang'));
});
test('双星记 · 只合并同组同场，每个人的引句都回到对应原段',()=>{
  const books=require('../site/stars-duets')(model);
  assert.equal(books.size,5);
  assert.equal([...books.values()].flatMap(b=>b.beats).length,23);
  for(const book of books.values()){
    let year=0;
    for(const beat of book.beats){
      assert(beat.year>=year);year=beat.year;
      const [a,b]=beat.sides;
      assert(a.reading&&b.reading&&a.reading!==b.reading);
      assert.equal(beat.meet,model.circle(a.person.id).some(pair=>pair.peer===b.person.id&&pair.items.some(item=>item.scene===a.scene&&item.scene===b.scene)));
      for(const {group,scene,person,quote} of beat.sides){
        assert.equal(scene.roles.get(person.id),group);
        const [c,n]=group.ref.split('.');
        const line=require('../site/data/reading/'+c.padStart(3,'0')+'.json').paragraphs[n-1];
        assert(quote&&line.text.includes(quote),beat.heading+' '+group.ref);
      }
    }
  }
  assert.equal(books.get('chibi').beats.filter(b=>b.meet).length,1);
  assert(books.get('river').beats.every(b=>!b.meet&&b.date.includes('追叙')));
  assert(!books.get('strings').beats.some(b=>b.meet));
  assert.equal(books.get('chibi').beats.at(-1).label,'追忆');
});
const stories=require('../site/stars-resonance')(model);
test('星河回响 · 每个引句都在所标原段内，附读不改同场关系',()=>{
  assert.equal(stories.size,5);
  for(const mode of stories.values())for(const path of mode.paths.values())for(const r of path.rows){
    const {ref,quote,ids}=r.group,[c,p]=ref.split('.');
    assert(ids.every(id=>model.people.has(id)));assert(model.people.has(r.focus));
    const paragraph=require('../site/data/reading/'+c.padStart(3,'0')+'.json').paragraphs[p-1];
    assert(quote&&paragraph.text.includes(quote),ref+' '+r.title);
    assert.equal(model.byId.get(r.scene.id),r.scene);
  }
  const knots=stories.get('threads').paths.get('su').rows;
  assert.deepEqual(knots[2].lit,['su','liu']);assert.deepEqual(knots[6].lit,[]);
  assert(!model.circle('su').some(p=>p.peer==='liu'));
  const nights=stories.get('night').paths;
  assert.deepEqual([...nights.values()].map(n=>n.rows.length),[5,4,3]);
  assert.equal(nights.get('fog').rows[1].time,nights.get('fog').rows[3].time);
});
test('首尾对读 · 选本有两次以上同场的每一对都可逐次追读',()=>{
  const pairs=stories.get('meet').paths;
  assert.equal(pairs.size,90);
  for(const [a] of model.people)for(const {peer,items} of model.circle(a)){
    const path=pairs.get([a,peer].sort().join('-'));
    if(items.length===1){assert(!path);continue}
    assert.deepEqual(path.rows.map(r=>r.scene.id),items.map(i=>i.scene.id));
    assert(path.rows.every(r=>r.group.kind==='meet'&&r.group.ids.includes(a)&&r.group.ids.includes(peer)));
  }
});
test('故人和落幕 · 只使用正文身后追念，五颗旧星按辞世次序坠落',()=>{
  const past=stories.get('memory').paths;
  const rows=[...past.values()].flatMap(p=>p.rows);
  assert.equal(past.size,8);assert.equal(rows.length,15);
  for(const r of rows){
    assert.equal(r.group.kind,'memory');
    assert(r.scene.order>model.deaths.get(r.focus).order);
    assert(r.scene.roles.get(r.witness).place);
  }
  const path=stories.get('fall').paths.get('years');
  assert(path.rows.every((r,i)=>!i||path.rows[i-1].scene.order<r.scene.order));
  assert.deepEqual(path.old.map(id=>model.deaths.get(id).year),[219,220,221,223,234]);
  assert.deepEqual(path.rows.filter(r=>r.group.kind==='death').map(r=>r.focus),path.old);
  path.next.forEach((id,i)=>assert(path.rows[path.entrance[i]].scene.roles.has(id)));
});
const tide=require('../site/stars-tide').create(model);
test('十七卷 · 新增人物每人至少两幕，原段、分卷和分组选读相通',()=>{
  const volumes=require('../site/stars-expanse');
  assert.equal(volumes.length,17);
  assert.equal(volumes.flatMap(v=>v.cast).length,91);
  for(const v of volumes)for(const [id] of v.cast){
    const scenes=model.volumes.get(v.id).items.filter(s=>s.roles.has(id));
    assert(scenes.length>=2,id);
    assert(scenes.some(s=>s.roles.get(id).place));
    assert([...model.camps.values()].some(c=>c.ids.has(id)));
  }
  assert(model.circle('shou').find(p=>p.peer==='shao'));
  assert(!model.circle('shou').find(p=>p.peer==='feng'));
  assert.deepEqual(model.list('herder').map(s=>s.id),['shortflute','showway']);
  assert.deepEqual(model.list('shangshu').map(s=>s.id),['nineteen','above']);
});
test('时代星空 · 逐年正放、倒拖一致，辞世、追念与消隐互不冒充',()=>{
  for(let year=184;year<=280;year++){
    const sample=tide.sample(year+.45);
    const ids=sample.visible.map(s=>s.id);
    assert.equal(new Set(ids).size,ids.length);
    assert.deepEqual(sample.visible.filter(s=>s.fall).map(s=>s.id).sort(),
      [...model.deaths].filter(([,s])=>s.year===year).map(([id])=>id).sort());
    for(const s of sample.visible){
      assert(Number.isFinite(s.x)&&Number.isFinite(s.y));
      assert(s.first.year<=year);
      assert(s.light>=0&&s.light<=1);
      assert.equal(s.echo,model.list(s.id).some(x=>x.year===year&&x.roles.get(s.id).kind==='memory'));
      if(s.dead)assert(!s.present);
    }
  }
  const frame=tide.sample(208.45);
  assert.equal(frame.gather,1);
  assert.equal(tide.sample(280.45).visible.length,180);
  assert.deepEqual(tide.sample(208.45),frame);
  assert.equal(tide.sample(184).visible.filter(s=>s.birth).length,10);
  const find=(y,id)=>tide.sample(y).visible.find(s=>s.id===id);
  assert(!find(207,'shan'));assert(find(208,'shan').birth);
  assert(find(219,'guan').fall);assert(find(220,'guan').dead);
  assert(find(234,'liang').fall);assert(find(280,'zhao').fading);
  assert(!find(280,'zhao').dead);
  assert(!find(278,'kang').birth);assert(!find(278,'kang').present);
  assert(!find(278,'hao'));assert(find(280,'hao').birth);
});
const poem=require('../site/stars-poem');
test('六幕长歌 · 时间切点、桃园三谢、北斗双视角与开篇词',()=>{
  assert.equal(poem.chapters.length,6);
  const at=t=>poem.sample(model,t);
  assert.deepEqual(poem.chapters.map(c=>at(c.start).year),[184,190,208,219,234,280]);
  assert.deepEqual([28,33,38].map(t=>at(t).year),['guan','zhang','liu'].map(id=>model.deaths.get(id).year));
  assert.deepEqual([43,48,49].map(t=>at(t).scene.id),['dipper','wind','redstar']);
  assert.equal(at(64).scene.id,'oath');assert.equal(at(64).year,280);
  assert(!at(66).closing);assert(at(poem.total).closing);
  assert(require('../site/data/reading/001.json').paragraphs[1].text.includes(poem.opening.quote));
  for(let t=0;t<=poem.total;t+=.25)assert(at(t).scene.groups.length);
});
test('新六卷 · 同处街亭、托书与隔地报信各有依据',()=>{
  assert.equal(model.volumes.size,31);
  assert.equal(model.deaths.size,58);
  assert.equal(model.scenes.flatMap(s=>s.groups).length,542);
  assert.equal(model.byId.get('lastdispatch').roles.get('liaohua').kind,'named');
  assert.equal(model.circle('yiwing').find(x=>x.peer==='liaohua').items.length,1);
  assert.deepEqual(model.circle('yuanxia').find(x=>x.peer==='hebeihe').items.map(i=>i.scene.id),['losthill','dontunderestimate']);
  assert.equal(model.byId.get('whylearn').roles.get('wifeofwu').ref,'78.10');
  assert(!model.circle('wifeofwu').some(p=>p.peer==='tuo'));
});

test('山河长卷 · 关系来自一个在场组，地点有坐标，追忆和遗书不替人出行',()=>{
  const {create,physical}=require('../site/stars-journey');
  const j=create(model,events,window.SANGUO_DATA.locations);
  assert.equal(j.main.length,44);
  assert.deepEqual([j.main.at(0).scene.id,j.main.at(-1).city.name],['oath','洛阳']);
  for(const [i,f] of j.main.entries()){
    assert(f.scene.year>=(j.main[i-1]?.scene.year||0));assert(physical(f.g));
    assert(f.ids.every(k=>f.g.ids.includes(k)));assert(!f.meet||f.g.kind==='meet');
    if(f.more)assert(model.byId.has(f.more));
  }
  for(const [id] of model.people){
    const path=j.track(id);assert(path.length,id);
    const scenes=model.list(id).filter(s=>physical(s.roles.get(id)));
    assert.deepEqual(path.map(s=>s.scene.id),scenes.map(s=>s.id));
    for(const f of path){
      assert.equal(f.ids[0],id);assert(j.cities.get(f.city.id).some(c=>c.g===f.g));
      assert(Number.isFinite(f.city.lat)&&Number.isFinite(f.city.lng));
    }
  }
  assert.equal(j.cities.size,111);
  assert.deepEqual(j.main.filter(f=>['autumn','night','echo'].includes(f.scene.id)).map(f=>f.city.name),['临沮','阆中','白帝城']);
  assert.deepEqual(j.main.find(f=>f.scene.id==='echo').ids,['liu']);
  assert(!j.track('su').some(f=>f.scene.id==='legacy'));
  assert.equal(j.main.find(f=>f.scene.id==='phoenix').city.name,'冀城');
});
test('落星后留白 · 声音离线生成，结尾静默，重播一致',()=>{
  const sound=require('../site/stars-sound');
  const cue={season:'autumn',fall:.58};
  const a=sound.render(cue,8,10);
  assert.equal(a.length,sound.rate*10);
  assert(a.some(t=>Math.abs(t)>.01));assert(a.every(t=>Math.abs(t)<=1));
  assert(a.slice(-sound.rate).every(t=>!t));
  assert.deepEqual(a,sound.render(cue,8,10));
});

test('荆州 · 同地几代与两封信，视角和引文均能回到在场的人',()=>{
  const b=require('../site/stars-journey').create(model,events,window.SANGUO_DATA.locations);
  for(const [key,route] of b.cityPaths){
    for(const [i,f] of route.items.entries()){
      assert.equal(f.city.id,key);assert(f.g.place);
      if(i)assert(f.scene.order>route.items[i-1].scene.order);
    }
  }
  assert.deepEqual(b.cityPaths.get('jingzhou').items.map(f=>f.scene.year),[207,208,210,214,219]);
  assert.deepEqual(b.panels.get('writeletter').map(f=>f.city.name),['襄阳','宛城','新野']);
  assert.deepEqual(b.panels.get('homemail').map(f=>f.scene.id),['courtesy','homemail','lettersback']);
  assert(!b.byId.get('waiting').meet);
  assert.deepEqual(b.byId.get('escort').g.ids,['ping','guan','liaohua']);
  assert.deepEqual(b.inherit.get('young').items.map(x=>x.label),['周瑜','鲁肃','吕蒙','陆逊']);
  assert.deepEqual(b.byId.get('relay').ids,['quan','meng']);
  assert.deepEqual(b.byId.get('young').ids,['quan','xun']);
  assert(b.byId.get('sealjing').g.quote.includes('北拒曹操，東和孫權'));
  assert.equal(b.encounters(b.byId.get('sealjing'),'guan')[0].before.id,'letter');
  assert.deepEqual(b.encounters(b.byId.get('relay'),'yu'),[]);
  assert.equal(b.main.filter(f=>!b.chapters.has(f.scene.id)&&!f.title).length,0);
  for(const f of b.main)if(f.more)assert(model.byId.has(f.more));
});
test('漫游 · 每一次转场均可解释，个人足迹不会把追叙或纪事关联当作精确位置',()=>{
  const b=require('../site/stars-journey').create(model,events,window.SANGUO_DATA.locations);
  assert.equal(b.walk('sealjing','guan').items[1].scene.id,'pavilion');
  assert.equal(b.walk('sealjing','liang').items[1].scene.id,'intheinn');
  assert(!b.walk('waiting','cao'));
  assert(!b.pathFor('walk-wrong-bad'));
  let paths=0;
  for(const [id] of model.people){
    const list=b.track(id);
    for(const [i,f] of list.entries()){
      const route=b.itinerary(list,i);assert(route.includes(f));assert(route.length<=3);
      if(route.length>1)assert(route.every(x=>!x.approx&&!x.scene.recalled&&x.g.ids.includes(id)));
      const path=b.walk(f.scene.id,id);if(!path)continue;
      paths++;assert.equal(path,b.pathFor(path.code));assert(path.items.length<=5);
      assert(path.items[0].ids.includes(id));
      path.items.forEach((s,j)=>{
        assert(!s.scene.recalled&&s.g.place&&s.reason);
        if(!j)return;
        const prev=path.items[j-1];
        assert(prev.scene.order<s.scene.order);
        assert(prev.ids.some(k=>s.ids.includes(k))||(!prev.approx&&!s.approx&&prev.city===s.city)||
         (prev.scene.id==='homemail'&&s.scene.id==='lettersback'));
      });
    }
  }
  assert(paths>200);
});
