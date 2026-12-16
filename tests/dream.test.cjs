const test=require('node:test'),assert=require('node:assert/strict');
const Voyage=require('../site/voyage'),{river}=require('../site/atlas-data');
global.window={};
require('../site/data');require('../site/dream/scene');require('../site/dream/world-data');
const {DreamData:d,World:w,SANGUO_DATA:data}=window;
test('九幕引句逐字存在于对应回次、段落与地点',()=>{
  assert.equal(w.stories.length,9);
  for(const act of w.stories){
    const book=require('../site/data/reading/'+String(act.chapter).padStart(3,'0')+'.json');
    const line=book.paragraphs[act.para-1];
    assert.equal(line.id,act.source);
    assert(line.text.includes(act.quote),act.source);
    assert(w.places[act.place]);
  }
});
test('入梦与行舟共用江线、停靠点和镜头取样',()=>{
  const coast=Voyage.channel(require('../site/data/atlas.json'),Object.fromEntries(data.locations.map(p=>[p.id,p])));
  const film=Voyage.course(d.course,Object.fromEntries(Object.entries(w.places).map(([k,[lng,lat]])=>[k,{lng,lat}])));
  assert.deepEqual(river[d.station].slice(0,2),[208,'chibi']);
  assert.deepEqual(coast.river,film.river);
  for(const city of ['chibi','jingzhou','yiling']){
    for(const offset of [-1,0,.15,.33,1.2]){
      assert.deepEqual(film.at(film.berth(city)+offset),coast.at(coast.berth(city)+offset));
    }
  }
});
