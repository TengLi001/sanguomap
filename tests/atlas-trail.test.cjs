const {test}=require('node:test');
const assert=require('node:assert/strict');
const {tokens}=require('../site/atlas-trail');
test('分享仅接受受限的面板编号，过深或带有脚本片段的路径忽略',()=>{
  const parse=path=>tokens(new URLSearchParams({open:path}));
  assert.deepEqual(parse('year.study-gate.read-51-31'),['year','study-gate','read-51-31']);
  for(const path of ['','a.'.repeat(11)+'b','<img>','a..city','study-#','read-51-1&x=y','__proto__','a'.repeat(361)])
    assert.deepEqual(parse(path),[]);
});
