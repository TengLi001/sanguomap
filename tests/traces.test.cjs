const test=require('node:test'),assert=require('node:assert/strict');
const volumes=require('../site/quest-data.js');
global.window={};require('../site/data.js');
const ids=new Set(window.SANGUO_DATA.locations.map(p=>p.id));
test('三卷独立印谱，十二站逐句核原段、地图地名、选项和反馈',()=>{
  assert.equal(volumes.length,3);
  assert.equal(new Set(volumes.map(v=>v.seal)).size,3);
  const destinations=new Set();
  for(const v of volumes){
    assert.equal(v.stops.length,4);
    for(const [year,title,question,ref,quote,answer,hint,explain,choices] of v.stops){
      assert(year>=184&&year<=280&&title&&question&&hint&&explain);
      const [n,p]=ref.split('.');
      const paragraph=require('../site/data/reading/'+n.padStart(3,'0')+'.json').paragraphs[p-1];
      assert(paragraph.text.includes(quote),ref+' '+quote);
      assert.equal(Object.keys(choices).length,3);
      assert.equal(choices[answer],'');
      for(const [id,feedback] of Object.entries(choices)){
        assert(ids.has(id),id);
        if(id!==answer)assert(feedback.length>8);
      }
      destinations.add(answer);
    }
  }
  assert.equal(destinations.size,12);
});
