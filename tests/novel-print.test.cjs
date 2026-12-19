'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
const {library,events,links,cn}=require('../scripts/index-original.cjs');
const data=require('../site/novel-segments');
const print=require('../site/novel-print').create(data,cn);
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const book=require('../site/book-stars').create(data,{events,links,places});
const address=require('../site/atlas-address');
const source=fs.readFileSync(require.resolve('../site/data/reading/source.txt'),'utf8');
const lines=print.unpack(source);
test('按需读取的底本、随书离线版和逐回阅读器，三者每一个字的位置都相同',()=>{
  const off=Object.fromEntries([...library].map(([n,ch])=>['reading/'+String(n).padStart(3,'0'),ch]));
  assert.deepEqual(lines,print.portable(off));
  assert.equal(lines.flat().length,3575);
  assert.equal(lines.length,120);
  assert.throws(()=>print.unpack(source.replace('天下','田下')),/edition/);
  assert.throws(()=>print.unpack('<html>Something went wrong</html>'),/edition/);
  const guides=require('../site/story-engine').createIndex(require('../site/story-scenes'),locations);
  let different=0;
  for(const [num,ch] of library){
    const active=guides.compile(ch);
    for(const [k,{id,text}] of ch.paragraphs.entries()){
      assert.equal(lines[num-1][k],text);
      for(const i of [0,Math.floor(text.length/2),text.length-1]){
        const span=print.describe(num,k+1,i,1);
        assert.equal(span.part,active.locate(id,i).id);
        assert.deepEqual(print.parse(span.key),span);
      }
      const normalized=cn(text);
      if(normalized.length!==text.length){
        const tail=normalized.match(/\p{Script=Han}{2,5}(?=\P{Script=Han}*$)/u)?.[0];
        if(!tail)continue;
        const result=print.match(text,tail,normalized);
        assert.equal(result.term,text.slice(result.index,result.index+result.length));
        assert.equal(Array.from(text.slice(0,result.index)).length,Array.from(normalized.slice(0,normalized.indexOf(tail))).length);
        different++;
      }
    }
  }
  assert(different>15);
});
test('查原字能读未入名录的称谓。定位只传书中坐标，地图不会自动添加相关人物或年表',async()=>{
  const find=await print.index(lines);
  for(const [q,count] of [['带来洞主',6],['士孙瑞',1],['士孫瑞',1],['九百',0],['木鹿大王',5],['之',2701]]){
    const rows=find(q);
    assert.equal(rows.length,count);
    assert.equal(new Set(rows.map(r=>r.ref)).size,count);
    for(const r of rows){
      const sample=book.sample(print.parse(r.key),198);
      assert(sample&&sample.part.ch===r.ch&&sample.part.points.length);
      assert(sample.dates.length);
      assert.equal(sample.year,198);
      assert.equal(sample.items.length,1);
      assert.equal(sample.scene,undefined);
      assert.equal(r.term,r.raw.slice(r.index,r.index+r.length));
      const hash=book.address(sample);
      assert.equal(hash,'world=198&sample='+r.key);
      assert.equal(address.read(address.capture(hash)).p.get('sample'),r.key);
    }
  }
  const sample=book.sample(print.parse('90.3.85.4'),198);
  assert.equal(sample.part.points[0].name,'银坑洞');
  assert.deepEqual(sample.dates,[225]);
  assert.equal(address.capture('world=198&find=带来洞主&open=fullText.read-90-3'),'world=198&open=read-90-3');
  for(const value of ['','1.1.0.0','121.3.0.2','90.3.8888.1','9.-1.2.3','40.1.1.200','9.9.0.1<script>']){
    assert.equal(print.parse(value),null);
    assert.equal(book.sample(print.parse(value),219),null);
  }
  for(const value of ['','<script>','中文"','甲 乙','甲'.repeat(17),'***','士孙瑞 198']){
    assert.equal(print.word(value),'');assert.deepEqual(find(value),[]);
  }
});
test('循同字读图只存字位。按段前后读，不给文本命中创建人物或在场记录',async()=>{
  const find=await print.index(lines);
  for(const [term,n] of [['牛金',6],['木牛',19],['赤兔马',18],['子午谷',6],['带来洞主',6]]){
    const rows=find(term),series=find.series(print.parse(rows[0].key));
    assert.equal(series.rows.length,n);
    const first=book.sample(rows[0],211);
    for(const [i,r] of rows.entries()){
      const hit=book.consecutive(first,series,i),hash=book.address(hit);
      assert.equal(hit.part.id,r.part);assert.equal(hit.index,i);
      assert.equal(hit.items.length,n);assert.equal(hit.span.ref,r.ref);
      assert.equal(hit.scene,undefined);
      assert.equal(hash,'world=211&sample='+r.key+'&repeat=1');
      assert.equal(address.capture(hash),hash);
      const span=print.parse(new URLSearchParams(hash).get('sample'));
      const restored=book.consecutive(book.sample(span,211),find.series(span));
      assert.equal(restored.index,i);
    }
  }
  assert.equal(find.series(print.parse('1.1.0.1')),null);
  assert.equal(find.series(find('士孙瑞')[0]),null);
  assert.equal(find.series(null),null);
});
