const test=require('node:test');
const assert=require('node:assert/strict');
const {select}=require('../site/atlas-choices');
const items=Array.from({length:180},(_,i)=>({i,title:i===65?'曹操 华佗 220':'甲 '+i}));
const props={items,groups:[{items:items.slice(0,2)},{items}],key:p=>p.title};
test('只展开当前场景，查询跨过范围和页码，分词与全角年份都可使用',()=>{
  assert.equal(select(props).count,2);
  assert.deepEqual(select({...props,query:'２２０　曹操'}).visible,[items[65]]);
  assert.deepEqual(select({...props,query:'　华佗　曹操'}).visible,[items[65]]);
  assert.equal(select({...props,query:'华佗 刘备'}).count,0);
  assert.equal(select({...props,active:items[65],group:1}).current,13);
});
test('大目录分页遍历不重不漏，末页不足一页和前后边界可达',()=>{
  for(const size of [4,5,7]){
    const config={...props,size,group:1},all=[];
    assert.equal(select({...config,page:-1}).current,0);
    for(let page=0;page<select(config).pages;page++){
      const leaf=select({...config,page});
      assert(leaf.visible.length<=size);
      all.push(...leaf.visible);
    }
    assert.deepEqual(all,items);
    assert.equal(select({...config,page:Infinity}).visible.at(-1),items.at(-1));
  }
});
