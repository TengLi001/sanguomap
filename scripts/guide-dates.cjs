// Index the edition's dated words inside a single guide unit. A change of
// reign can occur halfway through a paragraph. Do not date the whole chapter.
'use strict';
const cn=require('../site/vendor/opencc/reader').Converter({from:'t',to:'cn'});
const {groups}=require('../site/story-scenes');
// A date is not a direct narrative cue in a forecast or in the final verse.
// Adjacent-chapter dates here have been read in context against this edition.
const omit=new Set(['71.16','120.46']);
const checked=new Set(['17.21','31.29','38.18','38.19','85.1','108.2','109.29','115.23']);
// A small number of chapters restart the chronology in another place. The
// year here belongs to the named passage or atlas entry, never the entire cast.
// Only the selected range of guide units may borrow its map.
const changes=[
  [38,'third-visit-on-foot','e129','草庐问策','访庐和问策沿用隆中对的读图年份。地图上的荆州、益州还是两人谈论的去处。'],
  [38,'jiangdong-refuses-hostage','38.18','江东回叙','叙事从新野转到孙权，先回到建安七年，再讲次年攻黄祖。这里换回早年的江东。'],
  [38,'sunyi-murder-and-threat','38.19','江东回叙','丹阳这一段没有单独标年。沿用前文建安八年的图看江东，不为孙翊遇害定年。'],
  [38,'ganning-arrives-after-mourning','e131','江夏战前','第 26 段写建安十二年冬，第 27 段转到来年春。甘宁来投后，孙权再议江夏。'],
  [66,'zhugejin-family-plan-and-chengdu','e224','陆口赴会','荆州三郡起争，鲁肃邀关羽赴会。这一段借陆口会面的纪事读图。'],
  [66,'xunyou-opposes-kingship-dies','e226','转叙许都','镜头转到许都。伏皇后遇害在建安十九年，早于前文这场江上会面的读图年份。'],
  [66,'xuchu-blocks-caoren-hanzhong-chosen','66.31','许都议兵','第 31 段由册立曹氏转入建安二十年，随后曹操议西征。']
];
function compile(library,chapters,events,links){
  const records=new Map(),readings=new Map(),anchors={},shelves=[];
  for(const e of events){
    if(!records.has(e.yearLabel))records.set(e.yearLabel,[]);
    records.get(e.yearLabel).push(e);
  }
  for(const g of groups){
    for(const u of g.units)readings.set(u.id,g);
    shelves.push([g.units[0].id,g.guide.storyIndex,g.year,g.guide.yearLabel||'',g.guide.title]);
  }
  const add=(id,item)=>(anchors[id]??=[]).push(item);
  for(const [ch,chapter] of library){
    const index=chapters.get(ch);
    for(const [i,p] of chapter.paragraphs.entries()){
      const n=i+1,ref=ch+'.'+n;
      if(omit.has(ref))continue;
      const line=cn(p.text);
      for(const [label,entries] of records){
        const offset=line.indexOf(label);
        if(offset<0||offset!==line.lastIndexOf(label))continue;
        const at=Array.from(p.text).slice(0,Array.from(line.slice(0,offset)).length).join('').length;
        const literal=Array.from(p.text.slice(at)).slice(0,Array.from(label).length).join('');
        if(cn(literal)!==label)throw Error('Year text moved '+ref);
        const unit=index.locate(p.id,at);
        if(!unit||index.locate(p.id,at+literal.length-1)!==unit)continue;
        const g=readings.get(unit.id);
        // Two states can use the same era name in very different years.
        // Keep the matching chapter first. Ignore old stories told in passing.
        const here=entries.filter(e=>links[e.id].chapters.includes(ch));
        const pool=here.length?here:checked.has(ref)?entries:entries.filter(e=>e.year===g.year);
        const years=[...new Set(pool.map(e=>e.year))];
        if(years.length!==1)continue;
        add(unit.id,[years[0],n,at,literal]);
      }
    }
  }
  // The edited guide occasionally supplies a year where the novel only names
  // an era. Never parse the free-form commentary or turn a negative into a date.
  for(const group of groups)for(const step of group.guide.steps){
    const label=step.placeLabel||'';
    const matches=[...label.matchAll(/(?<![0-9])(18[4-9]|19\d|2[0-7]\d|280)年/g)];
    if(matches.length!==1)continue;
    const y=Number(matches[0][1]);
    if(!anchors[step.unit]?.some(a=>a[0]===y))add(step.unit,[y,0,0,label]);
  }
  const shifts={};
  for(const [ch,id,key,label,note] of changes){
    const g=readings.get(id);
    if(!g||g.chapter!==ch)throw Error('Missing chapter turn '+id);
    const event=events.find(e=>e.id===key);
    if(event&&!links[key].chapters.includes(ch))throw Error('Check event '+key);
    const stamp=event?null:g.units.flatMap(u=>anchors[u.id]||[]).find(a=>ch+'.'+a[1]===key);
    if(!stamp&&!event)throw Error('Check date '+key);
    shifts[id]=[event?.year??stamp[0],key,label,note,stamp];
  }
  return {anchors,shelves,shifts};
}
module.exports={compile};
