'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const address=require('../site/atlas-address');
const {capture,read,append,base,paper,cite,spans}=address;

test('地图交接只携带公开位置，星图父级、独立链接与个人输入分离',()=>{
  const hash='#world=224&actor=徐盛&find=私下问题&open=refs-ivknh7.read-86-23&note=秘密&fromMap=world%3D201';
  const dest=read(capture(hash));
  assert.equal(dest.label,'徐盛 · 224 年');
  assert.equal(decodeURIComponent(dest.href),'atlas.html#world=224&actor=徐盛&open=refs-ivknh7.read-86-23');
  assert.equal(append(dest.value),append(hash));
  assert.equal(base('#world=208&turn=fire&stars=sails&voices=fire-1'),'#world=208&turn=fire');
  const journey=read(capture('world=219&at=jingzhou&stars=homemail&journey=homemail&frame=412&flow=1&viewpoint=map'));
  assert.equal(journey.p.get('frame'),'412');
  assert.equal(journey.p.get('flow'),'0');
  for(const bad of ['https://example.org/','world=220&fromMap=world%3D202','world=190&world=202','world=208&open=../../','world=287','stars=trust','world=208&find=test','world=208&actor=xxx','world=208&at=__proto__&evil=1','world=208&read=0.1'])assert.equal(read(bad),null);
});
test('纸本看同年同城才回到原先的行动者，改年换城照新位置落图',()=>{
  const source=new URLSearchParams('y=224&l=jianye'+append('world=224&actor=徐盛'));
  const from=paper(source);
  assert.equal(from(224,'jianye').p.get('actor'),'徐盛');
  assert.equal(from(225,'jianye'),null);
  assert.equal(from(224,'luoyang'),null);
  source.set('j','world');
  assert.equal(paper(source),null);
});
test('纸本引文只传段内位置，校验底本长度、段号、次序与边界',()=>{
  const line=require('../site/data/reading/086.json').paragraphs[22];
  const value=cite(line,['徐盛','曹丕']).slice(6);
  assert.ok(!/[徐盛曹丕]/.test(value));
  assert.deepEqual(spans(value,line).map(([i,n])=>line.text.slice(i,i+n)),['曹丕','徐盛']);
  assert.equal(cite(line,'徐盛',13),'');
  for(const bad of ['c086-p023.-2.3','c086-p023.10.0','c086-p023.20000.9','c086-p025.1.2','c086-p023.9.6.9.4','a.b','c086-p023.2.301'])assert.deepEqual(spans(bad,line),[]);
});
test('送回故事目录的入口只认本站相邻纸本页面，拒绝粘贴、独立页和外站',()=>{
  const root='https://example.org/map/',atlas=root+'atlas.html#world=228&at=jieting&play=water&shelf=1';
  for(const url of [root+'#view=library',root+'#y=198&l=xiapi&library=1',root+'index.html#view=home']){
    assert(address.fromLibrary(url,atlas));
    assert(!address.fromLibrary(url,atlas.replace('&shelf=1','')));
    assert(!address.fromLibrary(url,atlas+'&stars=offer'));
  }
  for(const url of ['',null,atlas,root+'games/',root+'../',root.replace('https','http'),'https://other.net/map/'])assert(!address.fromLibrary(url,atlas));
});
