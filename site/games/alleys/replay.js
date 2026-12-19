// Replay the same 5 x 5 puzzle rules. Only a finished path can be shared.
// A replay is read-only. An explicit new start is required to save a branch.
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./engine'):root.AlleyGame);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AlleyReplay=api;
})(globalThis,function(E){
  const moves={u:'up',d:'down',l:'left',r:'right'};
  function code(s){
    return s.ending?s.path.map(dir=>dir[0]).join(''):'';
  }
  function decode(path){
    if(typeof path!=='string'||!/^[udlr]{1,14}$/.test(path))return null;
    try{
      const state=E.restore({version:E.VERSION,path:[...path].map(c=>moves[c])});
      return state.ending?state:null;
    }catch{return null}
  }
  const square=cell=>(Math.floor(cell/E.SIZE)+1)+' 行 '+(cell%E.SIZE+1)+' 列';
  function frames(s){
    const all=[E.create()];
    for(const d of s.path)all.push(E.step(all.at(-1),d));
    return all;
  }
  const identity=s=>[s.turn,s.pos,s.box,+s.door,s.rescued,+s.book].join(',');
  const lowerBound=pos=>Math.floor(pos/E.SIZE)+E.SIZE-1-pos%E.SIZE;
  const ranked=['up','right','down','left'];
  function canFinish(s,cache=new Map()){
    if(s.ending)return s.ending.success;
    if(s.turn+lowerBound(s.pos)>E.LIMIT)return false;
    const key=identity(s);
    if(cache.has(key))return cache.get(key);
    const possible=ranked.some(d=>!E.option(s,d).disabled&&canFinish(E.step(s,d),cache));
    cache.set(key,possible);
    return possible;
  }
  function lastChance(all){
    const cache=new Map();
    for(let i=all.length-1;i>=0;i--)if(canFinish(all[i],cache))return i;
    return null;
  }
  function line(s){
    const row=s.log.at(-1);
    if(!row)return {title:'布坊门前',text:'夜里还有十四个回合。秦婶和小满，隔了几条巷子。'};
    const firstVisit=!s.log.slice(0,-1).some(x=>x.to===row.to);
    const person=firstVisit&&E.PEOPLE.find(p=>p.cell===row.to);
    const title=row.kind==='door'?'在原地开锁':row.kind==='push'?'推开木箱':
      row.to===E.EXIT?'出了城门':row.to===E.BOOK&&firstVisit?'取到账簿':
      person?'接到'+person.name:'走到 '+square(s.pos);
    return {title,text:row.after};
  }
  function turningPoint(all){
    const chance=lastChance(all);
    if(chance==null||chance===all.length-1)return null;
    const next=all[chance+1],left=E.LIMIT-next.turn,need=lowerBound(next.pos);
    const here=chance?'第 '+chance+' 步后':'刚出发时';
    return {chance,text:here+'仍有路。下一步后，'+(need>left?
      '剩 '+left+' 步，去掉墙和封路也得走 '+need+' 步。':
      '算上封路、墙和门，剩下的回合已不够出城。')};
  }
  return {turningPoint,frames,code,decode,canFinish,lastChance,square,line};
});
