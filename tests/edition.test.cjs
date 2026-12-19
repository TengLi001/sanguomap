'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const site=path.resolve(__dirname,'../site');
const pictures=require('../scripts/story-pictures.cjs'),opening=require('../scripts/atlas-opening.cjs');
const edition=require('../scripts/atomic-build.cjs');
test('纸本导读只引用存在的插画，修订过的文件名优先，纯文本不请求空图',()=>{
  const files=new Set(fs.readdirSync(path.join(site,'images/story'))),catalog=pictures.catalog(files);
  const source=fs.readFileSync(path.join(site,'story-guide.js'),'utf8');
  assert.equal(pictures.render(source,files)===source,true,'node scripts/asset-versions.cjs');
  assert.deepEqual(Object.values(catalog).map(id=>id+'-v1.webp').sort(),[...files].filter(s=>s.endsWith('-v1.webp')).sort());
  assert.equal(catalog['jingzhou-council'],'jingzhou-council');
  assert(!catalog['sunquan-cuts-the-table']||files.has(catalog['sunquan-cuts-the-table']+'-v1.webp'));
  const step='waiting-beside-sleeping-scholar';
  assert.equal(pictures.catalog(new Set([step+'-reviewed-v1.webp']))[step],step+'-reviewed');
  assert.equal(pictures.catalog(new Set([step+'-v1.webp']))[step],undefined);
  assert.deepEqual(pictures.catalog(new Set()),{});
});
test('开场地名与年题沿用年图文件，离线版和浏览器共用',()=>{
  const src=fs.readFileSync(path.join(site,'atlas.html'),'utf8');
  assert(opening.render(src)===src);
  const labels=JSON.parse(src.match(/const firstYears=(.+);/)[1]);
  assert.equal(labels.length,97);
  assert.deepEqual(labels[198-184],['下邳','下邳城破']);
  assert(src.includes('id="firstRivers" d="M'));
});
test('覆盖离线副本时短暂写入错误不影响上一个完整版本',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sanguo-edition-'));
  try{
    const out=path.join(dir,'demo.html');
    edition(out,'一');assert.throws(()=>edition(out,{}));
    assert.equal(fs.readFileSync(out,'utf8'),'一');
    edition(out,'二');assert.equal(fs.readFileSync(out,'utf8'),'二');
    assert.deepEqual(fs.readdirSync(dir),['demo.html']);
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
