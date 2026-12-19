'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {model,events,annual,cn,library}=require('../scripts/index-original.cjs');
const {locations}=window.SANGUO_DATA;
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const thread=require('../site/atlas-thread').create(model,events,locations);
const references=require('../site/novel-references').create(require('../site/novel-postings'),cn);
const Pair=require('../site/pair-reading'),pairs=Pair.create({annual,model,thread,references,places});
const Address=require('../site/atlas-address');

test('双人合读按原幕取证，年表只并列，图上只出现能指到本地的主体',()=>{
  let total=0,same=0,scene=0,annualEntries=0,shared=0;
  for(const code of pairs.pairs.keys()){
    const s=pairs.read(code,208);
    assert.ok(s,code);
    const reverse=pairs.choose([...s.names].reverse(),208);
    assert.deepEqual(reverse.items.map(p=>p.key),s.items.map(p=>p.key));
    for(const [i,p] of s.items.entries()){
      total++;
      const copy=Address.read(p.hash);
      assert.equal(copy.p.get('pair'),code);assert.equal(copy.p.get('when'),p.key);
      assert.equal(copy.p.get('world'),String(p.year));
      assert.equal(pairs.read(code,280,p.key).index,i);
      assert.ok(!i||p.year>=s.items[i-1].year);
      assert.ok(p.sites.length>=1&&p.sites.length<=2);
      for(const site of p.sites){
        assert.ok(places[site.id]);
        for(const a of site.actors){
          if(a.story){
            const exact=thread.moment(p.key,a.story);
            assert.equal(exact.certainty,'scene');
            assert.equal(exact.city.id,site.id);
            assert.ok(s.names.includes(exact.name));
          }else if(a.event)assert.equal(a.name,'纪事');
          else assert.equal(annual.find(p.year,a.name).id,site.id);
        }
      }
      if(p.actors){
        assert.equal(p.kind,'annual');assert.equal(p.proofs.length,0);
        annualEntries++;continue;
      }
      scene++;
      assert.ok(!p.scene.recalled);
      const meeting=p.scene.groups.some(g=>g.kind==='meet'&&s.ids.every(k=>g.ids.includes(k)));
      assert.equal(p.kind==='meet',meeting);
      if(meeting)same++;
      const proof=p.proofs;
      if(proof.length>1&&proof[0].ref===proof[1].ref)shared++;
      for(const g of proof){
        const [ch,n]=g.ref.split('.').map(Number);
        const original=library.get(ch).paragraphs[n-1].text;
        const quotes=Pair.quotes(p,g.ref);
        assert.ok(quotes.some(q=>q.includes(g.quote)));
        for(const q of quotes)assert.ok(original.includes(q));
        assert.ok(Address.cite({id:library.get(ch).paragraphs[n-1].id,text:original},quotes));
      }
    }
  }
  assert.ok(total>=675&&same>=430&&scene>=564&&annualEntries>=111&&shared>=117);
});

test('遗书、追忆、隔岸、不同史事，不能升级为同场',()=>{
  const read=(code,key)=>pairs.read(code,208,key).point;
  assert.equal(read('鲁肃.周瑜','debate').kind,'meet');
  const letter=read('周瑜.鲁肃','legacy');
  assert.equal(letter.kind,'letter');assert.equal(Pair.quotes(letter,'57.4').length,2);
  assert.deepEqual(letter.sites[0].actors.map(a=>a.name),['纪事']);
  assert.equal(read('周瑜.鲁肃','watch').kind,'memory');
  const banks=read('黄盖.曹操','sails');
  assert.equal(banks.kind,'apart');assert.equal(banks.fallback,true);
  assert.equal(read('关羽.曹操','y219').kind,'annual');
  assert.equal(pairs.read('徐盛.曹丕',224).point.actors[0],annual.find(224,'徐盛'));
  const cluster=pairs.read('关羽.曹操',208);
  assert.equal(cluster.meetings.length,8);assert.equal(cluster.point.key,'pass');
  assert.equal(cluster.count,97);
  assert.equal(Pair.quotes(null,'57.4'),null);
  for(const code of ['李丰.李丰','__proto__.关羽','马忠.刘备','刘备','汉.军.蜀'])assert.equal(pairs.read(code,200),null);
  assert.equal(pairs.read('关羽.曹操',200,'debate'),null);
});
