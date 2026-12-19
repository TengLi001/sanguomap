// The roster is assembled from three independent sources on first request.
// A shared guide can span paragraphs. Repeated names only describe the text.
(function(root){
  'use strict';
  const token=n=>'links-'+Array.from(n,c=>c.codePointAt(0).toString(36).padStart(3,'0')).join('');
  function create({references,book,pairs}){
    const roster=new Set([...book.byName.keys(),...pairs.pairs.keys()].flatMap(k=>k.split('.')));
    const codes=new Map([...roster].map(n=>[token(n),n]));
    const decode=key=>codes.get(key);
    const direct=new Map();
    for(const code of pairs.pairs.keys()){
      const two=code.split('.');
      for(const n of two){
        if(!direct.has(n))direct.set(n,[]);
        direct.get(n).push(two.find(other=>other!==n));
      }
    }
    const byName=new Map();
    function gather(n){
      if(!roster.has(n))return [];
      if(byName.has(n))return byName.get(n);
      const peers=new Map();
      function entry(target){
        if(!peers.has(target))peers.set(target,{name:target,parts:[],refs:[],dated:false});
        return peers.get(target);
      }
      for(const person of direct.get(n)||[])entry(person).dated=true;
      for(const part of book.byName.get(n)||[])for(const person of part.names)if(person!==n)entry(person).parts.push(part);
      for(const r of references.lookup([n]))for(const person of references.around(r.key))if(person!==n)entry(person).refs.push(r.ref);
      const list=[...peers.values()];
      byName.set(n,list);
      return list;
    }
    // Don't silently jump to another era if both people are in this scene.
    function list(name,{year,scene,part}){
      const anchor=references.scope([name],part?.ch);
      // Never mutate the cached all-book entries. An older field partner
      // may share a name with someone in a later chapter.
      const source=anchor?gather(name).map(entry=>({...entry,dated:false,
        parts:entry.parts.filter(p=>anchor.accepts(p.ch)),
        refs:entry.refs.filter(ref=>anchor.accepts(+ref.split('.')[0]))
      })).filter(item=>item.parts.length||item.refs.length):gather(name);
      const items=source.map(entry=>{
        const names=[name,entry.name];
        const pair=entry.dated?pairs.collect(names):null;
        const exact=pair&&pair.items.find(p=>scene?p.scene===scene:
          part&&p.scene&&pair.ids.every(id=>part.proofs[id]?.[p.scene.id]));
        const selection=pair?pairs.choose(names,year,exact?.key):null;
        const current=scene?!!exact:part?entry.parts.includes(part):selection?.point.year===year;
        const same=selection?.meetings.length||0;
        return {...entry,names,current,selection,same};
      });
      const rank=a=>a.same?3:a.dated?2:a.refs.length?1:0;
      items.sort((a,b)=>rank(b)-rank(a)||b.same-a.same||b.refs.length-a.refs.length||b.parts.length-a.parts.length||
        a.name.localeCompare(b.name,'zh-Hans'));
      const priority=items.filter(p=>p.current);
      const met=items.filter(p=>p.same);
      const dates=items.filter(p=>p.dated);
      const scopes=[{label:scene?'此幕':part?'同篇':year+' 年',items:priority},
        met.length?{label:'同场',items:met}:{label:'年图',items:dates},{label:'全部',items}];
      const groups=scopes.filter(({items:v},i)=>v.length&&(i===2||v.length<items.length&&
        !scopes.slice(0,i).some(g=>g.items.length===v.length&&v.every((p,k)=>g.items[k]===p))));
      return {name,items,met,dates,groups,anchor};
    }
    return {roster,decode,gather,list};
  }
  const api={create,token};
  if(typeof module==='object')module.exports=api;else root.ReadingPartners=api;
})(globalThis);
