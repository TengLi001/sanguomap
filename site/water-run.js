// An invented water-carrier puzzle, not the historical layout of Jieting.
// A trip uses one rest stop per contour. Once a load reaches camp those
// stops are occupied. A shorter camp changes only the last contour.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.WaterRun=api;
})(globalThis,function(){
  'use strict';
  const gradients=['abc','defg','hijk','lmn'];
  const ways=[
    'de ef fg h hi ij jk l lm mn n',
    'de ef fg hi j j jk l lm m n',
    'de ef fg hi i ij jk l l lm mn',
    'de e fg hi ij j jk l lm m mn',
    'de ef fg h hi ij jk lm m m mn',
    'de f fg hi ij jk k lm m mn n'
  ].map(line=>Object.fromEntries(line.split(' ').map((targets,i)=>[String.fromCharCode(97+i),targets])));
  const names=['松坡','西岔','石坳','东麓','烟岚','窄脊'];
  const start=(seed=0,low=false)=>({seed,low,path:''});
  function inspect({seed,low,path}){
    const depth=low?2:4;
    const loads=Math.floor(path.length/depth);
    const sealed=path.slice(0,loads*depth);
    const trail=path.slice(sealed.length);
    const links=ways[seed];
    const next=loads===3?'':[...(trail?links[trail.at(-1)]:gradients[0])].filter(id=>!sealed.includes(id)).join('');
    const phase=loads===3?'full':next?'walk':'cut';
    return {depth,loads,sealed,trail,links,next,phase};
  }
  function move(s,id){
    if(typeof id!=='string'||id.length!==1||!inspect(s).next.includes(id))return s;
    return {...s,path:s.path+id};
  }
  const undo=s=>s.path?{...s,path:s.path.slice(0,-1)}:s;
  const code=s=>s.seed+(s.low?'d':'s')+s.path;
  // Replay each move, so a truncated or impossible link cannot unlock an ending.
  function read(raw){
    if(typeof raw!=='string'||!/^\d[ds][a-n]{0,12}$/.test(raw)||+raw[0]>=ways.length)return null;
    let s=start(+raw[0],raw[1]==='d');
    for(const id of raw.slice(2)){
      const after=move(s,id);
      if(after===s)return null;
      s=after;
    }
    return s;
  }
  function solve(s){
    const {next,phase}=inspect(s);
    if(phase==='full')return s.path;
    for(const id of next){
      const result=solve(move(s,id));
      if(result)return result;
    }
    return null;
  }
  // Preserve the longest usable prefix: a hint can identify the exact fork
  // where a runner took the only route another load needed.
  function hint(s){
    if(inspect(s).phase==='full')return null;
    let from=s;
    while(from){
      const win=solve(from);
      if(win)return {from,id:win[from.path.length]};
      if(!from.path)return null;
      from=undo(from);
    }
  }
  return {start,inspect,move,undo,code,read,hint,gradients,names};
});
