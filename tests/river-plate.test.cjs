'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {library,links,events,model,annual,cn}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA,places=Object.fromEntries(locations.map(p=>[p.id,p]));
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const thread=require('../site/atlas-thread').create(model,events,locations);
const book=require('../site/book-stars').create(require('../site/novel-segments'),{
  events,links,places,references,annual,stars:()=>model,thread:()=>thread
});
const cal=require('../site/book-calendar').create(model);
const River=require('../site/river-plate');
const voices=require('../site/chronicle-voices');
function reading(item,role,ref=role.ref){
  const s=book.choose(role.name,item.part,198,true,ref,null,null,item.id);
  s.period=cal.resolve(s);
  s.staging=book.staging(s);
  return s;
}
test('上下分图，上图只标注现有地名，下图各自引原文，两种入口读到同一个人',()=>{
  for(const item of Object.values(River.plates)){
    for(const role of item.roles){
      const m=thread.moment(item.id,role.id);
      const s=reading(item,role);
      const view=River.select(s,null,voices,model.pairs);
      assert.equal(view.active,role);
      assert.deepEqual(view,River.select(null,m,voices,model.pairs));
      assert.equal(model.people.get(role.id).name,role.name);
      assert.equal(s.period.year,item.year);
      const [ch,n]=role.ref.split('.').map(Number);
      assert(library.get(ch).paragraphs[n-1].text.includes(view.line));
      const frame=River.map(view,places);
      assert(frame.plate&&frame.regional);
      assert.deepEqual(frame.sites.map(p=>p.id),item.places.map(([id])=>id));
      for(const p of frame.sites){
        assert.equal(p.where,places[p.id].name);
        assert(p.actors.every(a=>a.bookPlace===p.id&&!a.actorName&&!a.role&&!a.story));
      }
      assert.equal(events.find(e=>e.id===m.scene.event).locationId,item.places[0][0]);
      assert(s.part.points.find(p=>p.id===item.places[1][0]));
      if(item.game){
        const game=require('../site/interludes').select({year:item.year,scene:item.id});
        const leaf=require('../site/collation').leaves.find(l=>l.id===item.study);
        assert.equal(leaf.event,game.event);
        assert.equal(game.event,m.scene.event);
        assert.equal(leaf.novelYear,item.year);
        assert.equal(game.id,item.game);
        assert(game.figures.includes(role.name));
        assert(game.paragraphs.includes(n));
      }
      if(item.voice)assert.equal(view.note,voices.byPage.get(item.voice).sides.find(([id,name])=>id===item.id&&name===role.name)[3]);
      assert.equal(River.select({...s,period:{year:item.year+1}}),null);
      assert.equal(River.select({...s,land:false}),null);
      assert.equal(River.select({...s,partner:'他人'}),null);
      assert.equal(River.select({...s,geography:{page:1}}),null);
      assert.equal(River.select({...s,staging:{...s.staging,groups:[]}}),null);
      assert.equal(River.select(null,{...m,who:'other'}),null);
      assert.equal(River.select(null,{...m,scene:{...m.scene,roles:new Map()}}),null);
    }
  }
});
test('同一篇的下一段写到黄盖，不能把下一段附到火船上的原句',()=>{
  const item=River.plates.sails;
  const s=reading(item,item.roles.find(r=>r.id==='gai'),'49.33');
  assert.equal(s.span.ref,'49.33');
  assert.equal(River.select(s),null);
});
