// Five fictional calls condense the two broadsides in chapter 46. The bow
// starts in the west. The starboard side then faces the north bank. Turning
// changes the exposed side AND reverses the order of the straw bundles.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.Oars=api;
})(globalThis,function(){
  'use strict';
  const trips=[
    ['江雾初起',[1,2],[5],[3,5],[2],[2,3,4]],
    ['远火',[4,5],[1,3],[2],[4,5],[3]],
    ['寒潮',[3],[0,2],[4,6],[2],[3]],
    ['横波',[1,3],[0],[4,5],[2,3],[4]],
    ['更鼓',[3],[1,2],[5],[0,2],[4]],
    ['江心',[0,2],[3,4],[6],[2],[1,3]]
  ];
  const start=(seed=0)=>({
    seed:Number.isInteger(seed)&&trips[seed]?seed:0,
    x:3,side:0,drums:'',straw:[[false,false,false],[false,false,false]]
  });
  const count=(s,side)=>side===undefined?count(s,0)+count(s,1):s.straw[side].filter(Boolean).length;
  const won=s=>count(s)===6;
  const left=s=>trips[s.seed].length-1-s.drums.length;
  const done=s=>won(s)||!left(s);
  const course=s=>trips[s.seed][0];
  const opposite=s=>s.side?'右':'左';
  const move=(s,x)=>done(s)||!Number.isInteger(x)||x<1||x>5||x===s.x?s:{...s,x};
  const turn=s=>done(s)?s:{...s,side:1-s.side};
  // The boat covers three of seven lanes. Slot zero stays at the bow.
  const lane=(s,slot)=>s.x+(slot-1)*(s.side?-1:1);
  function preview(s){
    if(done(s))return [];
    return trips[s.seed][s.drums.length+1].map(x=>{
      const slot=(x-s.x)*(s.side?-1:1)+1;
      return {x,slot,hit:slot<0||slot>2?'water':s.straw[s.side][slot]?'full':'new'};
    });
  }
  const gain=s=>preview(s).filter(a=>a.hit==='new').length;
  // Tapping a beam asks the crew to receive that volley. Tapping the
  // five markers below the boat or dragging always positions its centre.
  function aim(s,lane){
    if(!preview(s).some(a=>a.x===lane))return s.x;
    const choices=[1,2,3,4,5].map(n=>move(s,n)).filter(t=>
      preview(t).some(a=>a.x===lane&&a.hit==='new'));
    choices.sort((a,b)=>gain(b)-gain(a)||Math.abs(a.x-s.x)-Math.abs(b.x-s.x));
    return choices[0]?.x||s.x;
  }
  const mark=s=>String(s.side*5+s.x-1);
  function drum(s){
    if(done(s))return s;
    const next={...s,straw:s.straw.map(a=>a.slice()),drums:s.drums+mark(s)};
    for(const a of preview(s))if(a.hit==='new')next.straw[s.side][a.slot]=true;
    return next;
  }
  // Only replay valid decisions. A link cannot independently set score,
  // occupation of the six slots, a second result or a different encounter.
  function code(s){return s.seed+s.drums+mark(s)}
  function read(v){
    if(typeof v!=='string'||!/^\d{2,7}$/.test(v)||!trips[+v[0]])return null;
    let s=start(+v[0]);
    for(let i=1;i<v.length;i++){
      if(done(s))return i===v.length-1&&mark(s)===v[i]?s:null;
      const n=+v[i];
      s=move(s,n%5+1);
      if(s.side!==(n>=5?1:0))s=turn(s);
      if(i<v.length-1)s=drum(s);
    }
    return s;
  }
  const undo=s=>s.drums?read(code(s).slice(0,-1)):s;
  const place=s=>s.x===3?'江心':(s.x<3?'西':'东')+'移'+Math.abs(s.x-3)+'格';
  function forecast(s){
    const total=count(s),n=gain(s);
    if(done(s))return won(s)?'两舷收齐，趁雾回船。':'雾已散，还差 '+(6-total)+' 束。';
    if(count(s,s.side)===3)return '朝北的一舷已满。掉头，让'+opposite(s)+'舷接箭。';
    if(!s.drums&&n<2)return '点金光，或拖船让空草束对准金光。';
    if(!n)return preview(s).some(a=>a.hit==='full')?'箭会落在满束上。移船或掉头换一束。':'箭会落水。把船移到金光下。';
    if(!s.drums)return '两束都对准了。擂鼓，引北岸放箭。';
    if(total+n===6)return '对准了！再擂一通鼓就能收船。';
    return '这一通能收 '+n+' 束。'+(count(s,s.side)+n===3?'擂鼓后就可以掉头。':left(s)===1?'雾快散了，再看看另一舷。':'也可以换个位置。');
  }
  return {trips,start,course,count,left,done,won,move,turn,lane,preview,gain,aim,drum,undo,code,read,place,forecast};
});
