// A local reading queue. Nothing here is published into the scene graph.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {compile,library,links,events,model,sources,skip,cn,annual}=require('./index-original.cjs');
const {create}=require('../site/novel-references');
const {witnesses,contexts}=require('./original-spellings.cjs');
const physical=require('../site/stars-journey').physical;
function guideReview(source,reference){
  const {locations}=window.SANGUO_DATA;
  const places=Object.fromEntries(locations.map(p=>[p.id,p]));
  const segments=require('./index-guides.cjs').build(source,library,locations,model);
  const thread=require('../site/atlas-thread').create(model,events,locations);
  const index=require('../site/book-stars').create(segments,{links,events,places,references:reference,annual,stars:()=>model,thread:()=>thread});
  const matches=[],wrong=[],ambiguous=[],spans=[];
  for(let y=184;y<=280;y++)for(const a of annual.get(y).actors){
    const src=thread.fromActor(a),h=index.choose(a.name,null,y);
    if(!src?.scene)continue;
    if(h?.scene?.id===src.scene.id&&h.span.ref===src.ref)matches.push(a);
    else wrong.push([y,a.name,src.ref,h?.span.ref||'缺']);
  }
  for(const part of index.byId.values())for(const name of part.names){
    const h=index.choose(name,part.id,208);
    spans.push(h);
    if(h.matches.length>1)ambiguous.push(h);
  }
  const titles=[...index.byName.keys()].filter(name=>!reference.count(name));
  const frame=spans.filter(h=>h.part.points.every(p=>p.role==='frame')).length;
  return {spans,frame,titles,ambiguous,matches,wrong,index};
}
function review(source){
  const {data,ambiguous}=source;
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
  return {guides:guideReview(source,reference),added,missing,unselected,sample,excluded:[...skip],ambiguous:[...ambiguous],selected:used.size};
}
function write(result){
  const {added,missing,unselected,sample,excluded,ambiguous,selected,guides:g}=result;
  const base=process.env.ATLAS_BASE||'http://127.0.0.1:8788/';
  const date=key=>[Math.floor(key/1000),key%1000].join('.');
  const body=[
    '# 《三国图志》原著复核单','',
    '统计《三国演义》现用电子本的字面命中。每条从纪事所涉的回目中找人名，只给一个校读起点。可能涉及前后事、同名者、转述或回忆。不能从命中次数推断人物轻重。','',
    '- '+sample.filter(s=>s.hits).length+' / '+sample.length+' 条纪事在所涉回目找到至少一个列名，'+sample.filter(s=>s.multiple).length+' 条找到多人同段。',
    '- 已选有在场依据的段落共 '+selected+' 个。还有 '+unselected.length+' 个命中姓名没有对应的在场选段。',
    '- 以下 '+missing.length+' 个检索名没有命中。请先核对版本和称谓。'+missing.join('、')+'。',
    '- 暂不自动归入个人的群体、官称或姓氏有 '+excluded.join('、')+'。',
    '- 表字有歧义，停用全书别名，已核对的原段可单独保留。涉及 '+ambiguous.join('、')+'。','',
    '## 同名分读与首条见证','',
    '- 核过 '+witnesses.length+' 个补充写法的见证。回次、段号和局部限定见 scripts/original-spellings.cjs。',
    ...Object.entries(contexts).map(([name,groups])=>'- '+name+'　'+groups.map(([title,chapters])=>title+'（第 '+chapters.join('、')+' 回）').join('、')),'',
    '## 片段、地点与年图的复核','',
    '- '+g.index.byId.size+' 个导读片段，'+g.index.byName.size+' 种姓名或角色，共 '+g.spans.length+' 条对应。'+g.spans.filter(h=>h.part.spans.get(h.name).verified).length+' 条只靠选段中的在场证据补入。',
    '- 只在选段中按角色读取的称呼有 '+g.titles.join('、')+'。全书不能使用这些称呼泛指同一人。',
    '- '+g.frame+' 条只标背景。'+g.spans.filter(h=>h.dates.length>1).length+' 条涉及跨年回目。地点与年度不得批量写成人物履历。',
    '- 年图有明确在场证据的 '+(g.matches.length+g.wrong.length)+' 条中，'+g.matches.length+' 条回到对应选段及原段。',...g.wrong.map(item=>'- 需核对 '+item.join(' · ')),'',
    '### 同一人物在一个导读片段内有多个选段','',
    '下列情形需确认打开的是否为当时读到的那一幕。以年图点入时优先匹配已核对的选段。','',
    ...g.ambiguous.map(h=>'- [第 '+h.part.ch+' 回 · '+h.name+']('+base+'atlas.html#'+g.index.address({...h,year:h.matches[0].year})+')　'+h.matches.map(s=>s.title).join('、')),'',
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
