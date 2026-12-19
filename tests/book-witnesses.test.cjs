'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {library,links,events,model,annual,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const thread=require('../site/atlas-thread').create(model,events,locations);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{
  events,links,places,references,annual,stars:()=>model,thread:()=>thread
});
const cal=require('../site/book-calendar').create(model);
function evidence(s){
  s.period=cal.resolve(s);
  return book.witnesses(s);
}
test('在场人物必须有同组、当年、有确切落点的本篇引文。分开同段、同场和同篇',()=>{
  let n=0,pairs=0;
  const ids=new Set();
  for(const part of book.byId.values())for(const [role,proofs] of Object.entries(part.proofs)){
    const name=model.people.get(role).name;
    for(const [k] of Object.values(proofs)){
      const s=book.choose(name,part.id,198,true,part.ch+'.'+k);
      const w=evidence(s);
      if(!w)continue;
      const {scene,people,ref,city}=w;
      n++;ids.add(scene.id);
      assert(!scene.recalled);
      assert.equal(scene.year,s.period.year);
      const group=scene.roles.get(role);
      assert.equal(group.ref,ref);
      assert.equal(ref,part.ch+'.'+w.n);
      const a=thread.anchor(scene,group);
      assert(a.physical&&!a.approx&&!a.reported);
      assert.equal(a.city.id,city.id);
      assert(people.some(p=>p.name===name));
      const raw=library.get(part.ch).paragraphs[w.n-1].text;
      for(const p of people){
        assert.equal(scene.roles.get(p.role),group);
        const [line,from,len]=part.proofs[p.role][scene.id];
        assert.equal(line,w.n);
        assert.equal(raw.slice(from,from+len),group.quote);
        if(p.name!==name){
          const both=book.both(name,p.name,part.id,198,ref);
          if(!both)continue;
          const joint=evidence(both);
          if(!joint)continue;
          assert.equal(joint.scene.roles.get(role),joint.scene.roles.get(p.role));
          assert(both.names.every(n=>joint.people.some(a=>a.name===n)));
          pairs++;
        }
      }
      assert.equal(book.witnesses({...s,period:{year:s.period.year+1}}),null);
      assert.equal(book.witnesses({...s,within:part.ch+'.'+(w.n+1)}),null);
    }
  }
  assert(n>=500&&pairs>=550&&ids.size>=268,[n,pairs,ids.size].join('/'));
});
test('陆口第十三段辞别不等于第十四段同场。两人分读保留叙述背景',()=>{
  const id='beacons-block-lumeng-feigns-ill-luxun-sees';
  const s=book.choose('吕蒙',id,217,true);
  const w=evidence(s);
  assert.equal(s.span.ref,'75.13');
  assert.equal(w.ref,'75.14');
  assert.equal(w.city.name,'陆口');
  assert.deepEqual(w.people.map(p=>p.name),['陆逊','吕蒙']);
  assert.equal(evidence(book.choose('孙权',id,217,true)),null);
  assert.equal(evidence(book.both('孙权','吕蒙',id,217)),null);
  assert.equal(evidence(book.both('陆逊','吕蒙',id,217)).ref,'75.14');
});
test('选幕地图保留在场同伴的顺序，每个人只标一处，追叙不定位',()=>{
  let count=0,meet=0;
  for(const scene of model.scenes)for(const [who,g] of scene.roles){
    const a=thread.moment(scene.id,who);
    if(scene.recalled){assert.equal(a,null);continue}
    count++;
    const labels=a.sites.flatMap(p=>p.actors.map(q=>q.name));
    assert.equal(new Set(labels).size,labels.length,scene.id);
    const marker=a.sites[0].actors;
    if(marker.length===1)continue;
    meet++;
    assert.equal(a.certainty,'scene');assert.equal(g.kind,'meet');
    assert.equal(marker[0].story,who);
    for(const p of marker){
      const id=p.speaker||p.story;
      assert.equal(scene.roles.get(id),g);
      assert.equal(p.slot,g.ids.indexOf(id));
    }
  }
  assert(count>=891&&meet>=405);
});

test('整幕与全书星图互换时锁定同一条引文，段内两幕不可互相代替',()=>{
  const address=require('../site/atlas-address');
  let total=0;
  for(const part of book.byId.values())for(const [who,entries] of Object.entries(part.proofs)){
    const name=model.people.get(who).name;
    for(const [id,[n,index,length]] of Object.entries(entries)){
      const ref=part.ch+'.'+n,scene=model.byId.get(id);
      const point=book.choose(name,null,scene.year,false,ref,null,null,id);
      assert.equal(point.scene,scene);assert.equal(point.part,part);
      assert.equal(point.witness,id);assert.equal(point.within,ref);
      assert.equal(point.span.ref,ref);
      assert(point.span.index>=index&&point.span.index+point.span.length<=index+length);
      const p=address.read(address.capture(book.address(point))).p;
      const again=book.choose(name,p.get('part'),+p.get('world'),false,p.get('within'),null,null,p.get('witness'));
      assert.deepEqual(again.span,point.span);assert.equal(again.scene,scene);
      total++;
    }
  }
  assert(total>=825);
  const take=(ref,id)=>book.choose('吕布','baimenlou-decisions',198,false,ref,null,null,id);
  assert.notEqual(take('19.44','plead').span.index,take('19.44','tower').span.index);
  assert.equal(take('19.44','__proto__').witness,undefined);
  assert.equal(take('19.44','ill').witness,undefined);
  assert.equal(take('19.43','tower').witness,undefined);
  assert(!address.capture('world=198&hero=吕布&witness=tower').includes('witness'));
  assert(!address.capture('world=198&hero=吕布&with=刘备&within=19.44&witness=tower').includes('witness'));
});
test('每个原著入口都按同场、同幕不同组、同段和同篇分读，组内换人不跨幕',()=>{
  let count=0,reads=0,located=0;
  const parallel=new Set();
  for(const part of book.byId.values())for(const name of part.names){
    const s=book.choose(name,part.id,198);s.period=cal.resolve(s);
    const {main,items}=book.sky(s);count++;
    const original=book.peers(s);
    assert.equal(items.length,original.length);
    for(const p of items){
      assert.equal(p.same,original.find(q=>p.name===q.name).same);
      if(!p.group){
        assert.equal(p.relation,p.same?'line':'part');
        continue;
      }
      const g=p.group.g;
      assert.equal(s.scene.roles.get(model.byName.get(p.name)),g);
      if(p.relation==='meet'){
        assert.equal(g,main.g);assert.equal(g.kind,'meet');
      }else{
        assert.equal(p.relation,'parallel');assert.notEqual(g,main.g);
        parallel.add(s.scene.id);
      }
      const other=book.choose(p.name,part.id,198,false,g.ref,null,null,s.scene.id);
      other.period=cal.resolve(other);
      assert.equal(s.scene,other.scene);
      assert.equal(book.staging(other).main.g,g);
      if(book.witnesses(other))located++;
      reads++;
    }
  }
  assert(count>=9511&&reads>=812&&located>300&&parallel.size>=11);
});
test('两人合读区分正在读的段落和同篇选幕，并核对两个人各自的引句',()=>{
  let meet=0,apart=0,nearby=0,exact=0;
  for(const part of book.byId.values()){
    const names=Object.keys(part.proofs).map(id=>model.people.get(id).name);
    for(const [i,a] of names.entries())for(const b of names.slice(i+1)){
      const s=book.both(a,b,part.id,208,null);
      if(!s)continue;
      s.period=cal.resolve(s);
      const pair=book.pairStage(s);
      if(!pair)continue;
      const {groups}=pair;
      assert.equal(s.scene.year,s.period.year);
      assert.equal(pair.exact,groups.every((g,i)=>g.ref===s.spans[i].ref));
      for(const [j,g] of groups.entries()){
        const role=model.byName.get(s.names[j]),q=s.scene.roles.get(role);
        assert.equal(g.g,q);
        assert(g.at.physical&&!g.at.reported);
        const [n,start,len]=part.proofs[role][s.scene.id];
        assert.equal(g.ref,part.ch+'.'+n);
        assert.equal(q.quote,library.get(part.ch).paragraphs[n-1].text.slice(start,start+len));
      }
      if(pair.meet){assert.equal(groups[0],groups[1]);assert.equal(groups[0].g.kind,'meet');meet++}
      else{assert.notEqual(groups[0],groups[1]);apart++}
      if(pair.exact)exact++;else nearby++;
      assert.equal(book.pairStage({...s,period:{year:s.period.year+1}}),null);
    }
  }
  assert(meet>=410&&apart>=16&&nearby>=180&&exact>=240,[meet,apart,nearby,exact].join(' / '));
});
