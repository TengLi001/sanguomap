'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {library,links,events,model,annual,cn}=require('../scripts/index-original.cjs');
const markers=require('../site/novel-segments');
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const source=require('../site/book-stars');
const book=source.create(markers,{events,links,places,references,annual,stars:()=>model,thread:()=>thread});
const address=require('../site/atlas-address');
const selection=require('../site/book-selection').create({book,model,thread,annual,references});
const calendar=require('../site/book-calendar').create(model);
test('长目录逐人选读，短目录不截断，逐段重开和校验具体地名',()=>{
  let branches=0,large=0,count=0,scene=0,placed=0,links=0;
  for(const [name,corpus] of book.byName){
    const root=book.choose(name,null,198);
    const variants=root.groups.length?root.groups:[{items:corpus}];
    for(const {items,label} of variants){
      branches++;
      const initial=book.choose(name,items[0].id,198,true);
      const list=selection.stops(initial);
      assert.equal(list.length>0,items.length>5,name);
      if(!list.length)continue;
      large++;
      assert(list.length>=2&&list.length<=5);
      assert.equal(new Set(list.map(a=>a.part.id)).size,list.length);
      for(const [index,a] of list.entries()){
        count++;
        const {part,ref,at,city}=a;
        assert.equal(part,items[a.i]);
        if(index)assert(a.i>list[index-1].i);
        const v=selection.read(initial,part.id);
        assert.equal(v.name,name);
        assert.equal(v.part,part);
        assert.equal(v.branch?.label,label);
        assert.equal(v.items[v.index],part);
        assert(v.items.every(p=>items.includes(p)));
        assert.equal(v.index,index);
        assert.equal(v.span.ref,ref);
        assert.equal(v.within,ref);
        v.period=calendar.resolve(v);
        v.staging=book.staging(v);
        const raw=library.get(part.ch).paragraphs[v.span.n-1].text;
        const q=source.excerpt(raw,v.span);
        assert(q?.word);
        const p=address.read(address.capture(book.address(v))).p;
        assert.equal(p.get('brief'),'1');
        const next=selection.read(book.choose(p.get('hero'),p.get('part'),+p.get('world'),true,p.get('within'),null,null,p.get('witness')),p.get('part'));
        assert.equal(address.capture(book.address(next)),address.capture(book.address(v)));
        if(at){
          scene++;
          assert(at.physical&&!at.reported);
          assert.equal(v.scene,at.scene);
          assert.equal(v.staging.scene,at.scene);
          assert.equal(at.scene.roles.get(v.who).ref,ref);
          assert.equal(v.period.year,at.scene.year);
          assert(raw.includes(at.g.quote));
          if(a.annual){links++;assert.equal(a.annual.scene,at.scene)}
          if(city){
            placed++;
            assert(!at.approx);
            assert.equal(book.witnesses(v,v.staging).city,city);
          }
        }else{
          assert.equal(city,null);
          assert(!v.witness);
          assert.equal(book.atLine(part,name,ref).index,v.span.index);
        }
      }
      const outside=corpus.find(p=>!items.includes(p));
      if(outside)assert.equal(selection.read(initial,outside.id),null);
    }
  }
  for(const [k,steps] of Object.entries(markers.readingCues)){
    const part=book.byId.get(k);
    for(let i=0;i<steps.length;i+=3){
      const hint=book.readable(part,markers.people[steps[i]]);
      assert.equal(hint.span.n,steps[i+1]);assert.equal(hint.weight,steps[i+2]);
      assert(!hint.span.speaker&&!hint.span.verified);
    }
  }
  assert.deepEqual([branches,large,count,scene,placed,links],[724,294,1445,420,283,54]);
});
test('白门楼以后引述吕布的段落保留在全部篇目。临终原句可先于本篇首次姓名',()=>{
  const picks=name=>selection.stops(book.choose(name,null,198));
  const bu=picks('吕布');
  assert.deepEqual(bu.map(a=>a.city.name),['洛阳','虎牢关','长安','徐州','下邳']);
  assert.equal(bu.at(-1).ref,'19.44');
  assert.equal(bu.at(-1).at.scene.id,'plead');
  const other=book.choose('吕布',null,198,true,'19.44',null,null,'tower');
  assert.equal(selection.read(other,other.part.id,true).witness,'tower');
  assert(book.byName.get('吕布').some(p=>p.ch>40));
  for(const [n,ref] of [['孙策','29.22'],['审配','32.29']]){
    const end=picks(n).at(-1);
    assert.equal(end.ref,ref);
    assert(end.part.spans.get(n).n>+ref.split('.')[1]);
  }
  assert(picks('曹操').some(a=>a.at?.scene.id==='sails'&&a.annual));
  assert(picks('曹操').some(a=>a.at?.scene.id==='barefoot'&&a.annual));
  assert(picks('樊建').some(a=>a.ref==='111.3'&&!a.at));
  assert(picks('樊建').some(a=>a.ref==='102.25'&&!a.at));
  assert.deepEqual(picks('王粲'),[]);
  const pair=book.both('曹操','刘备',null,198);
  assert.deepEqual(selection.stops(pair),[]);
  assert.equal(selection.read(pair,pair.part.id),null);
});
