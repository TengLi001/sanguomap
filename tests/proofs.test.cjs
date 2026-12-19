const {test}=require('node:test');
const assert=require('node:assert/strict');
const {cases,state,code,move,passed}=require('../site/proofs');
const {leaves}=require('../site/collation');

test('两句相证 · 所有候选原句逐字核对，错项也有底本',()=>{
  for(const item of cases){
    const leaf=leaves.find(l=>l.id===item.id);
    assert.equal(leaf.year,item.year);
    for(const [ref,quote,note] of item.clues){
      const [n,p]=ref.split('.');
      const book=require('../site/data/reading/'+n.padStart(3,'0')+'.json');
      assert.ok(book.paragraphs[+p-1].text.includes(quote),ref+' '+quote);
      assert.ok(note&&quote);
    }
  }
});
test('四案八问，穷举全部选择与反序；换问后清空选择并保留可恢复状态',()=>{
  for(const item of cases){
    const first=state(item.id),reverse=move(first,'again');
    assert.notDeepEqual(reverse.item.key,first.item.key);
    for(const s of [first,reverse]){
      const select=(s,n)=>move(s,String(n));
      assert.deepEqual(select(select(s,1),1),s);
      assert.deepEqual(select(select(select(s,0),1),2).picks,[1,2]);
      assert.equal(move(select(s,1),'check').checked,false);
      let wins=0;
      for(let i=0;i<5;i++)for(let j=0;j<5;j++){
        const end=move(select(select(s,i),j),'check');
        if(passed(end))wins++;
        assert.deepEqual(state(item.id,code(end)),end);
        assert.equal(move(end,'again').picks.length,0);
      }
      assert.equal(wins,2);
    }
  }
  assert.equal(state('unknown'),null);
  for(const value of ['99r','011r','0r','invalid'])assert.equal(state('fire',value).checked,false);
});
