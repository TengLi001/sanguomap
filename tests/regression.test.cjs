const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../site');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const context = { window: {} };
vm.runInNewContext(read('data.js'), context);
const data = context.window.SANGUO_DATA;
const scenes = require('../site/story-scenes.js');
const engine = require('../site/story-engine.js');
const simple = require('../site/vendor/opencc/reader.js').Converter({from:'t',to:'cn'});
const search = require('../site/search-engine.js').create(data, simple);

for (const [query, name] of [['諸葛亮','诸葛亮'],['孔明','诸葛亮'],['臥龍','诸葛亮'],['雲長','关羽'],['子龍','赵云'],['孟德','曹操'],['玄德','刘备']]) {
  test(`搜索 ${query} → ${name}`, () => assert.equal(search.find(query).figures[0][0], name));
}
test('简繁地名、空白、无结果与别名相关事件', () => {
  assert.equal(search.find('長坂坡').locations[0].id, search.find('长坂坡').locations[0].id);
  assert.equal(search.find(' 諸 葛 亮 ').figures[0][0], '诸葛亮');
  assert.equal(search.find('zz-no-result').events.length, 0);
  assert.equal(search.find('   ').figures.length, 0);
  assert.ok(search.find('孔明').events.length > 0);
  assert.ok(search.matchesFigure('关羽', '關公'));
});
test('120 回原文与全部场景锚点、地点、导读引文保持一致', () => {
  const index = engine.createIndex(scenes, data.locations);
  let units = 0, steps = 0;
  for (let n = 1; n <= 120; n++) {
    const chapter = JSON.parse(read(`data/reading/${String(n).padStart(3,'0')}.json`));
    const compiled = index.compile(chapter);
    units += compiled.units.length;
    for (const group of scenes.groups.filter(g => g.chapter === n)) {
      for (const step of group.guide?.steps || []) {
        assert.ok(index.get(step.unit), step.unit);
        const paragraph = chapter.paragraphs.find(p => p.id === step.quote.paragraph);
        assert.ok(paragraph?.text.includes(step.quote.text), step.unit + ': guide quote');
        steps++;
      }
    }
  }
  assert.ok(units > 1000);
  console.log(`Verified ${units} scene anchors, ${steps} guide quotations, 120 chapters.`);
});
test('正文、导读数据、底图与七个游戏的原始数据未被改写', () => {
  for (const name of ['data.js','story-scenes.js','data/atlas.json',...Array.from({length:120},(_,i)=>`data/reading/${String(i+1).padStart(3,'0')}.json`), ...['cart','ferry','alleys','letter','market','planks','register'].map(id=>`games/${id}/engine.js`)]) {
    assert.equal(require('node:crypto').createHash('sha256').update(read(name)).digest('hex'), require('./sources.json')[name], name);
  }
});

function sideHarness() {
  const items = new Map();
  const ctx = { URLSearchParams, Date, Math, Number, Map, Set, JSON, sessionStorage: {
    getItem: k => items.get(k) || null, setItem: (k,v) => items.set(k,v), removeItem: k=>items.delete(k),
    key: i => [...items.keys()][i], get length(){ return items.size; },
  }};
  vm.runInNewContext(read('side-stories-data.js'), ctx);
  return {side:ctx.AtlasSideData,items};
}
test('番外往返保留故事场景、原文段落、阅读模式、地图视角', () => {
  const {side} = sideHarness();
  const source = {hash:'#m=window&s=70&su=huanggai-prepares-oil-ships&r=49&p=c049-p009&ru=huanggai-prepares-oil-ships&j=chibi&js=8',entry:'reader',reader:{chapter:49,paragraph:'c049-p009',unit:'huanggai-prepares-oil-ships',fromGuide:true,anchor:{id:'c049-p009',offset:12}},map:{center:[29.8,113.7],zoom:7}};
  const saved = side.context(side.remember('letter',source),'letter');
  assert.equal(saved.hash,source.hash);
  assert.equal(saved.reader.fromGuide,true);
  assert.equal(saved.reader.unit,source.reader.unit);
  assert.equal(saved.map.zoom,7);
  assert.equal(side.safeHash('#view=home'),'#view=home');
});
test('畸形、过期与跨番外上下文被拒绝', () => {
  const {side,items} = sideHarness();
  for(const hash of ['javascript:alert(1)','#evil=1','#s=%3Cscript%3E','#r='+ 'x'.repeat(200)]) assert.equal(side.safeHash(hash),null);
  const token = side.remember('letter',{hash:'#s=70',map:{center:[200,0],zoom:7}});
  assert.equal(side.context(token,'letter'),null);
  assert.equal(side.context(token,'cart'),null);
  items.set(side.KEY+token,JSON.stringify({version:1,id:'letter',created:Date.now()-90000000,hash:'#s=70'}));
  assert.equal(side.context(token,'letter'),null);
});
test('同一次导航只生成一个历史记录，场景切换替换、原文返回可后退', async () => {
  const handlers = {}, entries = [{url:'http://atlas.test/#view=home',state:null}];
  let at = 0;
  const location = {get href(){return entries[at].url;},get hash(){return new URL(entries[at].url).hash;},origin:'http://atlas.test',pathname:'/',reload(){}};
  const history = {
    get state(){return entries[at].state;},
    replaceState(state,_,url){entries[at]={state,url:url?new URL(url,location.href).href:location.href};},
    pushState(state,_,url){entries.splice(at+1); entries.push({state,url:new URL(url,location.href).href});at++;},
    back(){at--;},
  };
  const ctx={window:{},URL,URLSearchParams,location,history,queueMicrotask,document:{addEventListener:(name,fn)=>handlers[name]=fn},addEventListener(){}};
  vm.runInNewContext(read('navigation.js'),ctx);
  await handlers.DOMContentLoaded();
  const nav=ctx.window.AtlasNavigation;
  assert.equal(nav.initialHash, '#view=home');
  nav.write('#t=figure&f=诸葛亮'); nav.write('#s=70&su=one');
  assert.equal(entries.length,2);
  assert.equal(nav.initialHash, '#view=home', 'boot URL must survive initialization writes');
  await Promise.resolve();
  nav.write('#s=70&su=two');
  assert.equal(entries.length,2);
  nav.write('#s=70&su=two&r=49&p=c049-p009');
  assert.equal(entries.length,3);
  await Promise.resolve();
  nav.returnTo('#s=70&su=two');
  assert.equal(at,1);
  assert.equal(new URL(location.href).hash,'#s=70&su=two');
  nav.write('https://other.test/'); assert.equal(at,1);
});
