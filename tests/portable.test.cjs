const test=require('node:test');
const assert=require('node:assert/strict');
const activity=require('../site/activity');
const start='file:///Any/Folder/edited%20atlas.html';
const event={kind:'journey',key:'journey:stars',title:'长卷',detail:'第二幕'};
function create(storage,page=start){
  return activity.create(storage,new URL('./',page),undefined,page);
}
test('离线最近记录始终指回当前单文件，可改名，不读取兄弟文件',()=>{
  const map=new Map();
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  const a=create(storage);
  a.record({...event,href:'atlas.html#world=184&stars=oath&journey=oath&flow=0&viewpoint=map'});
  assert.equal(map.has(activity.KEY),false);
  const renamed=start.replace('edited','my');
  const b=create(storage,renamed+'#cover=');
  assert.equal(b.url(b.list()[0].href),renamed+'#world=184&stars=oath&journey=oath&flow=0&viewpoint=map');
  for(const href of ['file://remote/Any/Folder/atlas.html#x','../atlas.html#x','games/cart/','atlas.html?q=1#x','#x','index.html','https://example.org/atlas.html#x']){
    assert.equal(b.record({...event,href}),undefined);
    assert.equal(b.url(href),renamed+'#cover=');
  }
});
test('单文件与同站完整版分别记录续读，禁用存储时本页仍可续看',()=>{
  const map=new Map();
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  const a=activity.create(storage,'https://atlas.test/');
  const b=create(storage,'https://atlas.test/offline.html#cover=');
  a.game('cart',{ending:null},1,'推车');
  b.record({...event,href:'atlas.html#read=76.15'});
  assert.equal(b.list()[0].href,'atlas.html#read=76.15');
  assert.equal(a.list().length,1);
  assert.equal(a.list()[0].key,'game:cart');
  const c=create({getItem(){throw Error()},setItem(){throw Error()}});
  c.record({...event,href:'atlas.html#read=76.15'});
  assert.equal(c.url(c.list()[0].href),start+'#read=76.15');
});
