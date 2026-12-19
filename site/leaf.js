// A single long-reading position shared by the paper and atlas readers.
// Original chapter positions, story units and game saves remain independent.
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;
  else {
    let storage;try{storage=root.localStorage}catch{}
    root.Leaf=factory(storage);
  }
})(globalThis,function(storage){
  const key='sanguo-leaf-v1';
  let memory={},temporary=!storage;
  function read(){
    if(!temporary)try{const s=JSON.parse(storage.getItem(key));memory=s&&typeof s==='object'&&!Array.isArray(s)?s:{}}catch{temporary=true}
    return memory;
  }
  function save(update){
    memory={...read(),...update};
    if(!temporary)try{storage.setItem(key,JSON.stringify(memory))}catch{temporary=true}
  }
  function check(ref,chapters){
    if(typeof ref!=='string'||!/^[1-9]\d{0,2}\.[1-9]\d{0,2}$/.test(ref))return false;
    const [n,p]=ref.split('.').map(Number);
    return n<=120&&(!chapters||p<=chapters[n-1]?.paragraphCount);
  }
  function last(chapters){
    const {ref,depth}=read();
    return check(ref,chapters)?{ref,depth:Number.isFinite(depth)?Math.max(0,Math.min(.999,depth)):0}:null;
  }
  function set(ref,depth=0){
    if(check(ref))save({ref,depth});
  }
  // The events are indexed at chapter level. A year is a map reference,
  // never an editorial assertion about the date of a paragraph.
  function mapDates(events,links,number,preferred){
    const years=[...new Set(events.filter(e=>links?.[e.id]?.chapters.includes(number)).map(e=>e.year))].sort((a,b)=>a-b);
    return {years,year:years.includes(preferred)?preferred:years[0]};
  }
  function settings(){
    const {night,size,simple}=read();
    return {night:night===true,size:Number.isInteger(size)&&size>=16&&size<=28?size:20,simple:simple===true};
  }
  function ordinal(n){
    const digit='零一二三四五六七八九';
    const tens=n%100;
    return (n>=100?'一百'+(tens&&tens<10?'零':''):'')+
      (tens>=10?((tens>=20||n>=100)?digit[Math.floor(tens/10)]:'')+'十':'')+(n%10?digit[n%10]:'');
  }
  return {ordinal,last,set,settings,check,save,mapDates,temporary:()=>temporary};
});
