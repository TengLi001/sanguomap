const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../site/gazetteer');
const R=require('../site/place-readings');
const {leaves}=require('../site/collation');
global.window={};
require('../site/data');
require('../site/dream/world-data');
const raw=window.SANGUO_DATA.locations;
const places=structuredClone(raw);
G.apply(places);
const by=id=>places.find(p=>p.id===id);

test('地名修订不改地点身份，武昌由武汉移至鄂州，长镜头与地图同点',()=>{
  assert.equal(places.length,173);
  assert.deepEqual(places.map(p=>[p.id,p.name]),raw.map(p=>[p.id,p.name]));
  const original=structuredClone(places);
  G.apply(places);
  assert.deepEqual(places,original);
  assert.match(by('jiangling').modern,/荆州区/);
  assert.equal(by('jiangxia').type,'region');
  assert.ok(by('wuchang').alias.includes('鄂县'));
  const {lng,lat,name}=by('wuchang');
  assert.ok(lng>114.65&&lng<115.09&&lat>30.20&&lat<30.44);
  assert.deepEqual(G.film(window.World.places).wuchang,[lng,lat,name]);
  assert.notEqual(window.World.places.wuchang[0],lng);
  assert.match(G.brief('wuchang',208),/尚称鄂/);
  assert.doesNotMatch(G.brief('wuchang',221),/尚称鄂/);
});
test('地名小考逐句核六处原文、地图所指与回目反查',()=>{
  const refs=[];
  for(const topic of R.topics){
    for(const place of topic.places){
      assert.ok(by(place),place);
      assert.equal(R.at(place),topic);
    }
    for(const e of topic.entries){
      const [ch,p]=e.ref.split('.');
      const book=require('../site/data/reading/'+ch.padStart(3,'0')+'.json');
      const para=book.paragraphs[p-1].text;
      assert.ok(para.includes(e.quote),e.ref);
      if(e.ref==='20.2')assert.match(para,/許都.*許昌/);
      if(e.place)assert.ok(topic.places.includes(e.place));
      if(e.study)assert.ok(leaves.some(l=>l.id===e.study&&l.ref===e.ref));
      assert.equal(R.inChapter(+ch),topic);
      assert.equal(R.line(topic.id,e.ref),e);
      refs.push(e.ref);
    }
  }
  assert.equal(new Set(refs).size,6);
  assert.equal(R.search('地名小考').length,3);
  assert.equal(R.search('夏口')[0].id,'xia');
  assert.equal(R.search('221')[0].id,'chang');
  assert.equal(R.line('chang','42.16'),undefined);
});
