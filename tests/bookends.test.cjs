const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('../site/bookends');
const opening=require('../site/data/reading/001.json');
const ending=require('../site/data/reading/120.json');

test('卷首卷尾的两句原文都在，第三方电子底本结束标记保留旧地址',()=>{
  assert.equal(ending.paragraphs.at(-1).id,B.credit);
  assert.match(ending.paragraphs.at(-1).text,/^End of Project Gutenberg/);
  assert.equal(B.total(ending),47);
  assert.equal(B.total(opening),opening.paragraphs.length);
  assert.equal(B.label(ending,B.credit),'卷末 · 版本说明');
  for(const e of B.edges){
    const paragraph=(e.chapter===1?opening:ending).paragraphs[e.p-1];
    assert.equal(paragraph.id,e.id);
    assert.ok(paragraph.text.includes(e.quote));
  }
});
test('首词与末诗按字面标点换行，末诗 26 联且不更动其他段落',()=>{
  const poem=ending.paragraphs.at(-2),first=opening.paragraphs[1];
  assert.equal(poem.id,B.verse);
  assert.equal(first.id,B.lyric);
  const lines=B.lineBreaks(B.verse,poem.text);
  assert.equal(lines.filter(b=>!b.half).length,25);
  assert.equal(lines.filter(b=>b.half).length,26);
  assert.equal(B.lineBreaks(B.lyric,first.text).filter(b=>!b.half).length,5);
  assert.deepEqual(B.lineBreaks(B.credit,'，。！'),[]);
});
