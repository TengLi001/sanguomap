// A personal excerpt is keyed by its exact range in the traditional text.
// A place-only bookmark is keyed by site location and map year.
(function(root,make){
  if(typeof module==='object')module.exports=make;
  else{
    let storage;try{storage=root.localStorage}catch{}
    root.Notebook=make(storage,root.SANGUO_DATA.locations);
  }
})(globalThis,function(storage,locations){
  'use strict';
  const key='sanguomap-notebook-v1',trailKey='sanguomap-recent-leaves-v1';
  const places=new Map(locations.map(p=>[p.id,p]));
  let memory=[],temporary=!storage,trail=[],localTrail=!storage;
  const id=x=>x.ref?x.ref+'_'+x.start+'_'+x.quote.length:x.place+'_'+x.year;
  const validRef=v=>typeof v==='string'&&/^[1-9]\d{0,2}\.[1-9]\d{0,2}$/.test(v)&&parseInt(v)<=120;
  function clean(x){
    if(!x||typeof x.note!=='string'||x.note.length>800||!Number.isInteger(x.year)||x.year<184||x.year>280||
        !(x.place===''||places.has(x.place)))throw Error('手记格式有误');
    const {ref,quote,start,place,year,note}=x;
    if(ref===''){
      if(!place||quote!==''||start!==0)throw Error('地点记录有误');
    }else if(!validRef(ref)||typeof quote!=='string'||!quote.trim()||!Number.isInteger(start)||start<0||start+quote.length>2000)throw Error('摘句格式有误');
    return {ref,quote,start,place,year,note};
  }
  function decode(raw){
    const d=JSON.parse(raw);
    if(d?.version!==1||d?.book!=='sanguomap'||!Array.isArray(d.entries))throw Error('请选用山河手记备份');
    const entries=d.entries.map(clean);
    if(new Set(entries.map(id)).size!==entries.length)throw Error('备份含重复条目');
    return entries;
  }
  const encode=entries=>JSON.stringify({book:'sanguomap',version:1,entries});
  function list(){
    if(!temporary)try{
      const raw=storage.getItem(key);
      memory=raw===null?[]:decode(raw);
    }catch{temporary=true}
    return memory.slice();
  }
  function write(arr){
    if(!temporary)try{storage.setItem(key,encode(arr))}catch{temporary=true}
    memory=arr;
  }
  function change(original,next){
    const item=next&&clean(next),items=list();
    const old=original||item,k=id(old),live=items.find(x=>id(x)===k);
    if(original?!live||JSON.stringify(clean(original))!==JSON.stringify(live):!!live)return false;
    if(item&&id(item)!==k&&items.some(x=>id(x)===id(item)))return false;
    const rest=items.filter(x=>id(x)!==k);
    write(item?[item,...rest]:rest);return true;
  }
  const verify=(x,ch)=>{
    if(!x.ref)return true;
    const [n,p]=x.ref.split('.').map(Number),s=ch?.paragraphs[p-1]?.text;
    return ch?.number===n&&!!s&&s.slice(x.start,x.start+x.quote.length)===x.quote;
  };
  async function inspect(raw,load){
    const incoming=decode(raw),byChapter=new Map();
    for(const x of incoming)if(x.ref){
      const n=parseInt(x.ref);
      if(!byChapter.has(n))byChapter.set(n,await load(n));
      if(!verify(x,byChapter.get(n)))throw Error('第 '+n+' 回摘句与当前底本不符，未导入');
    }
    return incoming;
  }
  function merge(incoming,commit=false){
    const items=list(),known=new Set(items.map(id)),add=incoming.filter(x=>!known.has(id(x)));
    if(commit&&add.length)write([...add,...items]);
    return {added:add.length,skipped:incoming.length-add.length};
  }
  function markdown(){
    return '# 我的山河手记\n\n'+list().map(x=>{
      const title=[x.ref?'第 '+x.ref.split('.')[0]+' 回 · 第 '+x.ref.split('.')[1]+' 段':'',x.place?places.get(x.place).name+' · '+x.year+' 年':''].filter(Boolean).join('　');
      const escape=s=>s.replace(/[&<>*_~\x60#\\[\]]/g,c=>'&#'+c.charCodeAt(0)+';').replaceAll('\n','\n> ');
      return '## '+title+'\n\n'+(x.quote?'> '+escape(x.quote)+'\n\n':'')+(x.note?'随记　'+escape(x.note)+'\n\n':'');
    }).join('')+'摘自《三国演义》，地点为个人关联，年代为图志参照。\n';
  }
  function recent(){
    if(!localTrail)try{
      const rows=JSON.parse(storage.getItem(trailKey));
      trail=Array.isArray(rows)?rows.filter(x=>x&&((x.ref&&validRef(x.ref)&&!x.place)||(!x.ref&&places.has(x.place)&&Number.isInteger(x.year)&&x.year>=184&&x.year<=280))).slice(0,8):[];
    }catch{localTrail=true}
    return trail.slice();
  }
  function remember(x){
    const rows=recent(),k=a=>a.ref?'c'+parseInt(a.ref):a.place;
    if(rows[0]&&JSON.stringify(rows[0])===JSON.stringify(x))return;
    trail=[x,...rows.filter(a=>k(a)!==k(x))].slice(0,8);
    if(!localTrail)try{storage.setItem(trailKey,JSON.stringify(trail))}catch{localTrail=true}
  }
  return {key,id,list,change,verify,inspect,merge,markdown,remember,recent,backup:()=>encode(list()),temporary:()=>temporary};
});
