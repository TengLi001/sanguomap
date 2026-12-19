const {test}=require('node:test');
const assert=require('node:assert/strict');
const {leaves,find,bibliography,source}=require('../site/collation');
const annual=require('../site/data/annual.json');
const links=require('../site/data/reading/event-links.json');
global.window={};require('../site/data');
const {locations,events}=require('../site/editorial').correct(window.SANGUO_DATA);

test('史传对读 · 小说引文逐字校验，人物纪事与年份分开',()=>{
  assert.equal(new Set(leaves.map(l=>l.id)).size,leaves.length);
  for(const leaf of leaves){
    const [ch,p]=leaf.ref.split('.').map(Number);
    const book=require('../site/data/reading/'+String(ch).padStart(3,'0')+'.json');
    assert.ok(book.paragraphs[p-1].text.includes(leaf.quote),leaf.id);
    assert.ok(locations.some(x=>x.id===leaf.place));
    assert.equal(find(leaf.year,leaf.place),leaf);
    const event=events.find(e=>e.id===leaf.event);
    assert.equal(event.year,leaf.novelYear||leaf.year);
    if(leaf.novelPlace){
      assert.equal(leaf.novelPlace,event.locationId);
      assert.equal(find(event.year,event.locationId),leaf);
    }
    // e258 supplies the preceding entry into the city. The letter is in the following chapter.
    assert.ok(links[event.id].chapters.includes(leaf.id==='mail'?ch-1:ch));
    for(const [vol,title,quote] of leaf.sources){
      assert.match(vol,/^\d\d$/);
      assert.ok(quote.length>5&&title.length>1);
      assert.ok(source('三國志/卷'+vol,title,quote).includes(encodeURIComponent(quote)));
    }
  }
  assert.equal(find(210,'nanjun').id,'loan');
  assert.equal(find(215,'xiaoyaojin').id,'bridge');
  assert.equal(find(215,'jingzhou'),undefined);
});
test('97 年史料入口取自同一编年索引，并可在离线版看卷次',()=>{
  for(const row of annual){
    const html=bibliography(row);
    assert.ok(html.includes('資治通鑑/卷0'+row[4])&&html.includes(row[5]));
    assert.equal((html.match(/rel="noopener noreferrer"/g)||[]).length,2);
    assert.ok(!html.includes('undefined'));
  }
});
