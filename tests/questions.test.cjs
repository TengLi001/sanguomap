'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {events,annual,model,library,links,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{annual,events,links,references,places,thread:()=>thread,stars:()=>model});
const Ends=require('../site/person-ends'),end=Ends.create({model,thread,references,book});
const tracks=require('../site/person-track').create(annual,model,thread);
const normalize=n=>annual.people.has(n)||model.byName.has(n)||book.byName.has(n)?n:null;
const groups=require('../site/year-group').create(tracks,normalize);
const duet=require('../site/duet'),I=require('../site/inquiry');
const ask=(year,priority,place)=>I.examples({year,priority,place,annual,model,groups,ends:end,duet,locations,normalize,cn});
test('三个问题逐年能查，首尾、多人和地图年份都可核对',()=>{
  for(let year=184;year<=280;year++){
    for(const person of [null,...annual.get(year).actors]){
      const [[kind,q],[,n],[,p]]=ask(year,person?[person.name]:[],person?.id);
      assert.ok(q.startsWith(String(year)));
      if(kind==='编年')assert.equal(q,year+' 年');
      else{
        const {who,year:y}=I.parse(q,{normalize},cn);
        assert.equal(y,year);
        for(const name of who)assert(groups.index(name).get(year).some(r=>r.id),q);
        if(kind==='同图')assert(groups.choose(who,y).sites.length);
      }
      const answer=Ends.query(n,normalize);
      assert.equal(answer.side,'last');
      assert(end.entry(answer.name));
      if(person&&end.entry(person.name))assert.equal(answer.name,person.name);
      const city=I.locate(p,locations,cn);
      assert(city?.dates[0]<city?.dates[1],p);
      const [a,b]=city.dates.map(y=>duet.evidence(city.id,y).current);
      assert(duet.readings.some(r=>r.id===city.id&&r.a===city.dates[0]&&r.b===city.dates[1])||
        (a&&b&&a.group!==b.group));
    }
  }
});
test('从当前年和人物继续查，保留需要的三人、四人顺序',()=>{
  assert.deepEqual(ask(198).map(r=>r[1]),['198 年吕布、曹操分别在哪里？','吕布最后一次出现在哪里？','下邳从 198 年到 199 年归谁？']);
  assert.equal(ask(208)[0][1],'208 年刘备、曹操、孙权分别在哪里？');
  assert.equal(ask(208,['周瑜','曹操','刘备','孙权'])[0][1],'208 年周瑜、曹操、刘备、孙权分别在哪里？');
  assert.equal(ask(239,['刘备'])[1][1],'刘备最后一次出现在哪里？');
  assert.equal(ask(271)[0][0],'编年');
});
