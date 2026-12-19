// Compile the year tab offline. Opening a name index on a phone should
// not run the calendar for thousands of parts. No dates are invented here.
'use strict';
const cn=require('../site/vendor/opencc/reader').Converter({from:'t',to:'cn'});
function build(segments,data,locations,model,{annual,events,links}){
  const references=require('../site/novel-references').create(data,cn);
  const places=Object.fromEntries(locations.map(p=>[p.id,p]));
  const thread=require('../site/atlas-thread').create(model,events,locations,annual);
  const calendar=require('../site/book-calendar').create(model);
  const book=require('../site/book-stars').create(segments,{annual,events,links,references,places,stars:()=>model,thread:()=>thread});
  const numbers=new Map(segments.entries.map(([id],i)=>[id,i]));
  const years={},placesByYear={};
  // The place drawer only lists a guide under its checked year if the
  // person's name is also in the guide heading. Preserve distinct branches.
  segments.entries.forEach(([id],partIndex)=>{
    const part=book.byId.get(id);
    if(!part.points.some(p=>['frame','current','character'].includes(p.role)))return;
    for(const name of part.names){
      if(!part.title.includes(name))continue;
      const s=book.choose(name,id,208);
      for(const [year,points] of calendar.yearsFor(book,s)){
        const point=points.find(p=>p.part===part);
        if(!point||calendar.afterword({...s,span:point.span},year))continue;
        (placesByYear[year]??=[]).push(partIndex,segments.people.indexOf(name));
      }
    }
  });
  segments.people.forEach((name,index)=>{
    const who=model.byName.get(name);
    const s=book.choose(name,null,208);
    if(!s||s.groups?.length>1)return;
    for(const [year,rows] of calendar.yearsFor(book,s)){
      if(who&&model.years.get(year)?.some(scene=>scene.roles.has(who)))continue;
      const exact=calendar.suggestion(book,s,year);
      // A year from another record in this chapter is only a search clue.
      // It cannot promote a name into the year's list of actors.
      const selected=exact||rows.reduce((a,b)=>a.ranking>=b.ranking?a:b);
      const kind=exact?.echo?2:exact?1:0;
      (years[year]??=[]).push([index,numbers.get(selected.part.id),kind]);
    }
  });
  const annualShelf=Object.fromEntries(Object.entries(years).map(([year,rows])=>[year,rows.sort((a,b)=>a[1]-b[1]).flat()]));
  return {annualShelf,placesByYear};
}
module.exports={build};
