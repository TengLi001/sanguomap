// The star finder and the map share a reader. A hand-checked scene takes
// priority in its own year. Other names can start on an original passage.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.StarReadings=api;
})(globalThis,function(){
  'use strict';
  function create({segments,book,calendar}){
    const shelves=new Map();
    function at(year){
      if(shelves.has(year))return shelves.get(year);
      const rows=segments.annualShelf[year]||[],list=new Map();
      for(let i=0;i<rows.length;i+=3){
        const name=segments.people[rows[i]],part=segments.entries[rows[i+1]],kind=rows[i+2];
        list.set(name,{id:part[0],ch:part[1],kind});
      }
      shelves.set(year,list);
      return list;
    }
    function describe(name,year){
      const hint=at(year).get(name);
      if(hint){
        const label=hint.kind===2?'身后提及':hint.kind===1?year+' 年图':year+' 年同回纪事';
        return {hint,label:label+' · 第 '+hint.ch+' 回'};
      }
      const s=book().choose(name,null,year);
      if(!s)return null;
      if(s.groups?.length>1)return {split:true,label:'同名分读 · '+s.groups.length+' 人'};
      const period=calendar().resolve(s);
      const label=period.current?'转 '+period.year+' 年图':'原著';
      return {label:(period.year===year?'原著':label)+' · 第 '+s.part.ch+' 回'};
    }
    function opening(name,year,land=false){
      return book().choose(name,at(year).get(name)?.id,year,land);
    }
    function read(name,year,land=false){
      const id=at(year).get(name)?.id;
      const s=opening(name,year,land);
      if(!s)return null;
      if(!id)return s;
      return calendar().withinYear(book(),s,year)||s;
    }
    return {at,describe,opening,read};
  }
  return {create};
});
