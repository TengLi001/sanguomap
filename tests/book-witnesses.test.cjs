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
