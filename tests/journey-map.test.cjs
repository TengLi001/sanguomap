const {test}=require('node:test');
const assert=require('node:assert/strict');
const {project,parse,hash}=require('../site/journey-map');
const {stages}=require('../site/journey-data');
global.window={};
require('../site/data');
const places=new Map(window.SANGUO_DATA.locations.map(p=>[p.id,p]));
test('赤壁九幕 · 标注避开地理点、其他标注和指北字样',()=>{
  stages.forEach((s,i)=>{
    const {pins,lines,xy}=project(s,i,places);
    for(const p of pins){
      const [tx,ty]=p.label;
      assert.ok(tx>=110&&tx<=490&&ty>=68&&ty<=312,p.id);
      assert.deepEqual(p.point,xy([p.loc.lng,p.loc.lat]));
      for(const n of pins){
        const [x,y]=n.point;
        assert.ok(Math.abs(tx-x)>116||Math.abs(ty-y)>56,p.id+' overlaps '+n.id);
        if(n===p)continue;
        assert.ok(Math.abs(tx-n.label[0])>=210||Math.abs(ty-n.label[1])>=90,p.id+' v '+n.id);
      }
    }
    for(const {from,to,curve} of lines){
      assert.deepEqual(curve.slice(0,2),pins.find(n=>n.id===from).point);
      assert.deepEqual(curve.slice(-2),pins.find(n=>n.id===to).point);
    }
  });
});
test('赤壁九幕 · 转折前后与地图落脚位置可恢复，忽略无效进度',()=>{
  for(let step=0;step<9;step++)for(const phase of ['before','after'])for(const map of [true,false]){
    assert.deepEqual(parse(hash(step,phase,map)),{step,phase,map});
  }
  assert.deepEqual(parse('#step=999&phase=unknown&part=banner'),{step:0,phase:'after',map:false});
});
