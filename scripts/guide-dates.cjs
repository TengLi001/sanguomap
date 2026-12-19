// Index the edition's dated words inside a single guide unit. A change of
// reign can occur halfway through a paragraph. Do not date the whole chapter.
'use strict';
const cn=require('../site/vendor/opencc/reader').Converter({from:'t',to:'cn'});
const {groups}=require('../site/story-scenes');
// A date is not a direct narrative cue in a forecast or in the final verse.
// Adjacent-chapter dates here have been read in context against this edition.
const omit=new Set(['71.16','120.46']);
const checked=new Set(['17.21','31.29','85.1','108.2','109.29','115.23']);
// Cutoffs within a unit that explicitly moves from one year to the next should
// remain available when opening a name earlier in the same paragraph.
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
  return {anchors,shelves};
}
module.exports={compile};
