const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const annual=require('../site/data/annual.json');
const territory=require('../site/data/territory_gis.json');
const {annualFrames,create,rulings}=require('../site/duet');
const frames=annualFrames(territory.snapshots,annual);
global.window={};require('../site/data');
const {events,locations}=require('../site/editorial').correct(window.SANGUO_DATA);
const local=require('../site/localities').create(locations,events);
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
test('97 年逐年可查，史事和演义分开，史料索引与 38 条底图说明一致',()=>{
  assert.deepEqual(annual.map(r=>r[0]),Array.from({length:97},(_,i)=>184+i));
  assert.equal(new Set(events.map(e=>e.year)).size,61);
  for(const [y,p,t,n,v,b] of annual){
    assert.ok(t&&n&&v>=58&&v<=81&&/^(後漢書|三國志|晉書)\/卷\d+$/.test(b));
    if(y===271)assert.equal(p,null);else assert.equal(locations.filter(l=>l.name===p).length,1,p);
    assert.equal(frames[y-184].base,territory.snapshots.findLast(s=>s.year<=y).year);
  }
  for(const s of territory.snapshots)assert.equal(s.note,annual[s.year-184][3]);
  assert.equal(read('research/chronology.md'),require('../research/index.cjs')());
});
test('地点裁定必须有依据、有效坐标和无重叠的区间',()=>{
  const seen=new Set(),ids=new Set();
  for(const [names,a,b,group,source] of rulings){
    assert.ok(source&&group&&184<=a&&a<=b&&b<=280);
    for(const id of names.split(' ')){
      ids.add(id);
      assert.ok(locations.some(p=>p.id===id&&Number.isFinite(p.lng)&&Number.isFinite(p.lat)));
      for(let y=a;y<=b;y++){
        const key=id+y;assert.ok(!seen.has(key),key);seen.add(key);
        assert.equal(frames[y-184].cities[id],group);
      }
    }
  }
  assert.equal(ids.size,18);
});
// Exercise the real map's fill lookup and naming without a graphical runtime.
class Shape{
  rings=[];
  moveTo(x,y){this.rings.push([[x,y]])}
  lineTo(x,y){this.rings.at(-1).push([x,y])}
}
function isPointInPath(path,x,y){
  let inside=false;
  for(const points of path.rings){
    let [u,v]=points.at(-1);
    for(const [a,b] of points){
      if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)inside=!inside;
      u=a;v=b;
    }
  }
  return inside;
}
function chart(){
  const element=()=>({getContext:()=>({isPointInPath}),style:{},setAttribute(){},addEventListener(){}});
  const env={window:{},Path2D:Shape,Image:class{},Mountains:{},Voyage:{channel(){}},ResizeObserver:class{observe(){}},
    requestAnimationFrame(){},devicePixelRatio:1,document:{querySelector:element,createElement:element,getElementById:element,fonts:{ready:Promise.resolve()}}};
  vm.runInNewContext(read('site/atlas-map.js'),env);
  return env.window.PaintedMap.create({land:[],rivers:[],mountains:[],lakes:[]},territory,locations,()=>{});
}
test('城点与区域分开，江陵、合肥、零陵、秭归的转折可逆向对读',()=>{
  const map=chart(),duet=create(frames,local,map.ownership);
  const owners=(id,...ys)=>ys.map(y=>duet.read(id,y,y).left.name);
  for(const id of ['jingzhou','nanjun','jiangling']){
    assert.deepEqual(owners(id,208,209,210,218,219,229,280),['曹氏','孙氏','刘备','刘备','孙氏','吴','晋']);
    assert.match(duet.read(id,219,208).lead,/冬季/);
  }
  assert.deepEqual(owners('gongan',209,219),['刘备','孙氏']);
  assert.deepEqual(owners('lingling',215,217,219),['刘备','刘备','孙氏']);
  assert.deepEqual(owners('hefei',215,220,265),['曹氏','魏','晋']);
  assert.deepEqual(owners('xiangyang',207,219,263,265),['刘表','曹氏','魏','晋']);
  assert.deepEqual(owners('zigui',219,221,222),['孙氏','蜀','孙氏']);
  assert.deepEqual(owners('yiling',221,222),['孙氏','孙氏']);
  assert.deepEqual(duet.read('xiapi',200,198).path.map(p=>p.name),['曹氏','刘备','曹氏']);
  assert.deepEqual(owners('chengdu',214,263,265),['刘备','魏','晋']);
  assert.deepEqual(owners('jianye',279,280),['吴','晋']);
  const r=duet.read('shangyong',219,220);
  assert.ok(r.same);assert.deepEqual([r.left.name,r.right.name],['刘备','魏']);
  map.display({snap:duet.snap(220),other:duet.snap(219),layer:'realm'});
  const change=map.changes().find(p=>p.id==='shangyong');
  assert.equal(change.left,r.left.name);assert.equal(change.right,r.right.name);
  assert.ok(!map.changes().some(p=>p.id==='hefei'));
});
test('裸底图本身也保留荆州局部修订，不靠点位遮盖',()=>{
  const map=chart();
  for(const [y,id,f] of [[215,'lingling','shu'],[217,'lingling','shu'],[219,'jiangling','wu'],[219,'gongan','wu'],[219,'yidu','wu'],[221,'yiling','wu'],[221,'zigui','shu']]){
    assert.equal(map.ownership(territory.snapshots.find(s=>s.year===y),id).group,f);
  }
});

test('地点卡与底图逐年共用裁定，城池与演义节点合并且不外推',()=>{
  const {evidence,landmarks}=require('../site/duet');
  for(const frame of frames)for(const {id} of locations){
    assert.equal(evidence(id,frame.year).current?.group,frame.cities[id],id+frame.year);
  }
  assert.deepEqual(landmarks('jiangling',[{year:280},{year:209}]),[208,209,210,219,280]);
  assert.equal(evidence('jingzhou',209).shared,true);
  assert.equal(evidence('xiangyang',209).shared,false);
  assert.equal(evidence('jiangling',280).current,undefined);
  assert.equal(evidence('xinye',201).current.group,'guest');
});

test('两端同色也能找到中途变化，连续区间不跨越依据或称谓变化',()=>{
  const api=create(frames,local,chart().ownership);
  assert.equal(api.detour('jiangling',219,209).at.sample,210);
  assert.equal(api.detour('xiapi',198,200).at.sample,199);
  assert.equal(api.detour('hefei',215,220),null);
  assert.deepEqual(api.spans('jiangling',209,219).map(x=>[x.name,x.start,x.end]),
    [['孙氏',209,209],['刘备',210,218],['孙氏',219,219]]);
  for(const {id} of locations){
    const parts=api.spans(id,280,184);
    let y=184;
    for(const s of parts){
      assert.equal(s.start,y);
      for(;y<=s.end;y++){
        const at=api.read(id,y,y).left;
        for(const field of ['name','group','city'])assert.equal(s[field],at[field],id+y);
      }
    }
    assert.equal(y,281);
  }
});
