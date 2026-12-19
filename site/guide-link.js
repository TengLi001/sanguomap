// Stay with the current guide. A character suggestion is a way to read it,
// never an assertion about where the character stood.
(function(root,factory){
  if(typeof module==='object')module.exports=factory(require('./guide-readings'));
  else root.GuideLink=factory(root.GuideReadings);
})(globalThis,function(readings){
  'use strict';
  function get(g,step,unit,selected){
    const rows=readings[step.unit];
    if(!rows||!unit)return null;
    const point=unit.places.findIndex(p=>p.id===selected);
    const row=rows[point+1]||rows[0];
    const [name,n,witness,year,source]=row;
    const query=new URLSearchParams({world:year});
    const paragraph=name?n:Number(n.split('.')[1]);
    if(!name){
      query.set('sample',n);
    }else{
      query.set('hero',name);
      query.set('part',step.unit);
      query.set('within',g.chapter+'.'+n);
      if(witness)query.set('witness',witness);
      query.set('land','1');
    }
    if(year!==g.year)query.set('via',g.year);
    const date=source+' · '+year+' 年图';
    const label=name?'在图上读'+name:'在图上读原句';
    const title='第 '+g.chapter+' 回第 '+paragraph+' 段 · '+label+' · '+date;
    return {href:'atlas.html#'+query.toString(),name,paragraph,label,title,date,year,source};
  }
  return {get};
});
