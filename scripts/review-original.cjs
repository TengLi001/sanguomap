// A local reading queue. Nothing here is published into the scene graph.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {compile,library,links,events,model,sources,skip,cn}=require('./index-original.cjs');
const {create}=require('../site/novel-references');
const physical=require('../site/stars-journey').physical;
function review({data,ambiguous}){
  const reference=create(data,cn),used=new Set(),evidence=new Map();
  for(const s of model.scenes){
    for(const group of s.groups){
      if(s.recalled||!physical(group))continue;
      used.add(group.ref);
      for(const id of group.ids){
        const name=model.people.get(id).name;
        if(!evidence.has(name))evidence.set(name,new Set());
        evidence.get(name).add(group.ref);
      }
    }
  }
  const missing=Object.keys(data.hits).filter(n=>!reference.count(n));
  const added=data.introductions.filter(a=>!sources.includes(a.name));
  const unselected=reference.names.filter(n=>!evidence.has(n));
  const sample=events.map(e=>{
    const hits=reference.passages(e,links[e.id].chapters);
    const persons=e.figures.filter(n=>hits.some(h=>h.names.includes(n)));
    const active=new Set(model.scenes.filter(s=>s.event===e.id&&!s.recalled).flatMap(s=>
      s.groups.filter(physical).flatMap(g=>g.ids.map(id=>model.people.get(id).name))));
    const absent=persons.filter(n=>!active.has(n));
    // Choose one starting paragraph per event. Prefer an unrepresented
    // character, then more named participants, then an earlier paragraph.
    const value=h=>h.names.filter(n=>absent.includes(n)).length*12+h.names.length;
    const lines=hits.filter(h=>h.names.some(n=>absent.includes(n))).sort((a,b)=>value(b)-value(a)||a.key-b.key);
    return {e,persons,hits:hits.length,absent,first:lines[0],multiple:hits.some(h=>h.names.length>=2)};
  });
  return {added,missing,unselected,sample,excluded:[...skip],ambiguous:[...ambiguous],selected:used.size};
}
function write(result){
  const {added,missing,unselected,sample,excluded,ambiguous,selected}=result;
  const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
  const date=key=>[Math.floor(key/1000),key%1000].join('.');
  const body=[
    '# 《三国图志》原著复核单','',
    '统计《三国演义》现用电子本的字面命中。每条从纪事所涉的回目中找人名，只给一个校读起点。可能涉及前后事、同名者、转述或回忆。不能从命中次数推断人物轻重。','',
    '- '+sample.filter(s=>s.hits).length+' / '+sample.length+' 条纪事在所涉回目找到至少一个列名，'+sample.filter(s=>s.multiple).length+' 条找到多人同段。',
    '- 已选有在场依据的段落共 '+selected+' 个。还有 '+unselected.length+' 个命中姓名没有对应的在场选段。',
    '- 以下 '+missing.length+' 个检索名没有命中。请先核对版本和称谓。'+missing.join('、')+'。',
    '- 暂不自动归入个人的群体、官称或姓氏有 '+excluded.join('、')+'。',
    '- 表字有歧义，跳过 '+ambiguous.join('、')+'。','',
    '## 从姓名介绍发现的补充人名','',
    '新识别 '+added.length+' 人。原段写法保留供复查。','',
    ...added.map(a=>'- 第 '+date(a.ref).replace('.',' 回第 ')+' 段　'+a.literal),'',
    '## 已有原句、尚无在场选段的检索名','',unselected.join('、'),'',
    '## 优先复核的人物与原段','',
    '逐条核对人物在场与否、地点、先后和文体。这里只显示该条纪事中尚未选入的名字。链接打开的是相关回目中的候选段落，年度沿用纪事索引。','',
    '| 演义纪事 | 本条待核对 | 选段起点 | 原中字面 |',
    '| --- | --- | --- | --- |'
  ];
  for(const {e,absent,first:f} of sample){
    if(!f)continue;
    const raw=library.get(f.ch).paragraphs[f.n-1].text;
    const jump=base+'atlas.html#world='+e.year+'&open=event-'+e.id+'.passages-'+e.id+'.read-'+f.ch+'-'+f.n;
    const candidates=absent.filter(n=>f.names.includes(n));
    const terms=candidates.map(n=>f.words[f.names.indexOf(n)]);
    if(!terms.every(w=>raw.includes(w)))throw Error('Invalid source '+e.id);
    body.push('| '+e.year+' · '+e.title+' | '+candidates.join('、')+' | [第 '+f.ch+' 回第 '+f.n+' 段]('+jump+') | '+terms.join('、')+' |');
  }
  const target=path.resolve(__dirname,'../artifacts/novel-review.md');
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,body.join('\n')+'\n');
  return target;
}
if(require.main===module)console.log(write(review(compile())));
module.exports={review,write};
