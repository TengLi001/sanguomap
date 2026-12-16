// Both chapters replay the unmodified stage engines. Only validated actions
// are saved. Names, successes and the fiction owed to a choice are derived.
(function(root,factory){
  if(typeof module==='object')module.exports=factory(require('./games/market/engine'),require('./games/register/engine'));
  else root.Homes=factory(root.MarketGame,root.RegisterGame);
})(globalThis,function(M,R){
  'use strict';
  const create=(skip=false)=>({m:skip?null:[],r:skip?[]:null});
  const pack=actions=>({version:1,actions});
  // Reuse the engine for validation, avoiding copies of the entire history per step.
  function replay(actions,visit){
    if(!Array.isArray(actions)||actions.length>10000)throw Error('invalid steps');
    let r=R.create();
    for(const [i,id] of actions.entries()){
      r.actions=[];
      const next=R.act(r,id);
      if(next===r)throw Error('illegal step');
      visit?.(r,id,i);
      r=next;
    }
    r.actions=actions;
    return r;
  }
  function read(raw){
    if(!raw||(!raw.m&&!raw.r))throw Error('invalid chapter');
    const m=raw.m===null?null:M.restore(pack(raw.m));
    const r=raw.r===null?null:replay(raw.r);
    if(m&&!m.ending&&r)throw Error('unclosed market');
    return {m,r,phase:r?r.ending?'end':'register':m.ending?'bridge':'market'};
  }
  function safe(raw){
    try{const {m,r}=read(raw);return {m:m?.actions||null,r:r?.actions||null}}catch{return null}
  }
  function next(raw,action){
    const {m,r,phase}=read(raw);
    if(action==='cross')return phase==='bridge'?{m:m.actions,r:[]}:raw;
    if(action==='undo'){
      if(r?.actions.length)return {m:raw.m,r:raw.r.slice(0,-1)};
      if(r&&m)return {m:raw.m,r:null};
      if(m?.actions.length)return {m:raw.m.slice(0,-1),r:null};
      return raw;
    }
    if(phase!=='market'&&phase!=='register')return raw;
    if(r){
      const s=R.act(r,action);
      if(s===r)return raw;
      if(s.actions.length>10000)return raw;
      return {m:raw.m,r:s.actions};
    }
    const n=M.act(m,action);
    return n===m?raw:{m:n.actions,r:null};
  }
  const clues=[
    ['85.17','勿以惡小而為之，勿以善小而不為。','刘备遗诏'],
    ['85.1','何必罪其家屬？','黄权的家人'],
    ['120.42','大事已定，出榜安民，盡封府庫倉廩。','榜文贴出'],
    ['120.42','開倉賑濟吳民，於是吳民安堵。','吴民安堵']
  ];
  const houses=[
    ['陶伯','柳门','青绳','陶伯把青绳系回门闩。绳尾还是旧时的结，往左轻轻一带，门便开了。'],
    ['阿砚','石井','木梳','阿砚洗净木梳齿间的泥。井沿上，妹妹把头发往后一拢，还是要他来梳。'],
    ['兰娘','染巷','鱼形坠','兰娘把鱼形坠挂在染架上。风过时，木鱼在一排蓝布之间游。'],
    ['小禾','东埠','陶印','小禾在湿泥上按下陶印。这回，东埠寄来的东西有地方收了。']
  ];
  function artifact(m){
    if(!m)return ['一名老客','老人站在巷口，把湿透的包袱搁下。','这一页从建业写起。老人小时候的事，簿上没有记。'];
    if(m.helped.includes('child'))return ['木鸟的翅膀','孩子用拇指拨了一下木鸟。翅膀轻轻一颤，他终于肯开口问路了。','老人从怀里取出一只木鸟，翅膀底下刻满了短线。「我小时候，白帝城有个货郎送的。往后每过一道渡口，我就刻一道痕。」'];
    if(m.bag.toy)return ['留在担里的木鸟','孩子看着你把木鸟包好，跟着扁担走到街口。那天你们没说上话。','老人记得一个货郎挑走的木鸟。「我跟着走了半条街，一直没敢问价。后来自己学着刻，第一只就刻坏了。」'];
    if(m.traded.includes('wood'))return ['草鞋的脚印','木作叔把草鞋递给你。柜上的木鸟还在，孩子伸手，在尘土里画了两只翅膀。','老人用手指在案上画了一只鸟。「小时候在白帝，见过有人拿一束针换了双鞋。那摊上还有只木鸟，我画了五十七年。」'];
    return ['柜上的木鸟','你收担时，木作叔还在等一束针。孩子站在柜前，学着木鸟展开双臂。','老人比了个展翅的手势。「白帝城的木作摊上，木鸟一只翅膀高，一只低。我还记得它在风里晃的样子。」'];
  }
  function responses(m){
    if(!m)return [];
    const heard=[
      m.helped.includes('mother')?'小姑娘把草药包捂在衣襟里，转身往家跑。':m.bag.herb?'草药包还在担里。小姑娘隔着街又问了一遍。':'来找草药的小姑娘决定再去下一条街问问。',
      m.helped.includes('child')?'当晚，街坊在门槛边给木鸟搭了个草窝。':m.bag.toy?'木鸟还裹在你的包袱里。':'木鸟仍在木作叔的柜上。',
      m.helped.includes('elder')?'老伯掰下半块鱼干。「下回过白帝，来喝碗粥。」':m.bag.fish?'鱼干还在担里，老伯把一碗白粥端上了桌。':'老伯把粥盛好，留了一双多余的筷子。'
    ];
    return M.NEEDS.map((n,i)=>[n.name,m.helped.includes(n.id),heard[i]]);
  }
  function ending({m,r}){
    const confirmed=r.confirmed,tao=confirmed.includes(0);
    const first=artifact(m)[2];
    let close='巷口的老人把手缩回袖中。书吏把笔搁下，留他坐在灯边。柳门那一行，还少一份凭据。';
    if(tao){
      close='门里有人喊了一声「陶伯」。巷口的老人回过头。';
      if(m)close+=m.helped.includes('child')?'他把木鸟递给门旁的孩子，教他用拇指轻轻一拨。':'他捡了根小树枝，在自家门槛前的泥地上，画出一双翅膀。';
    }
    const others=m?[m.helped.includes('mother')?'他还记得，一个小姑娘抱着纸包，跑掉了一只鞋。':'',m.helped.includes('elder')?'还有个老伯总在门前喊，过路的来喝粥。':''].filter(Boolean).join(''):'';
    return {title:tao?(m?.helped.includes('child')?'木鸟又响了一声':'柳门有人应'):(confirmed.length?'巷里亮起了灯':'灯还没熄'),first,others,close,
      doors:houses.map(([person,house,object,voice],i)=>confirmed.includes(i)?[house,person+' · '+object,voice]:[house,'待核','证词和旧物还没全部对上。这一户留白。'])};
  }
  function log(raw){
    const {m,r}=read(raw);
    const rows=[];
    if(m)m.actions.forEach((id,i)=>{
      const [op,who,gift]=id.split(':');
      const person=M.NEEDS.find(n=>n.id===who),stall=M.STALLS.find(n=>n.id===who);
      rows.push(['白帝',op==='trade'?stall.name+' · '+M.GOODS[stall.want]+' 换 '+M.GOODS[gift]:
        op==='give'?'把'+M.GOODS[person.want]+'交给'+person.name:'收摊',{m:raw.m.slice(0,i),r:null}]);
    });
    if(r)replay(r.actions,(before,id,i)=>{
      const [op,card,h]=id.split(':');
      const removing=op==='assign'&&before.houses[+h][R.card(card).type]===card;
      rows.push(['建业',op==='assign'?R.HOUSES[+h]+' · '+(removing?'取回':'试配')+R.card(card).name:op==='check'?'核对证词':'收笔暂记',{m:raw.m,get r(){return raw.r.slice(0,i)}}]);
    });
    return rows;
  }
  function remember(recent,raw){
    const {phase}=read(raw);
    if(!['end','bridge'].includes(phase))return recent;
    const key=JSON.stringify(raw);
    return [raw,...recent.filter(a=>JSON.stringify(a)!==key)].slice(0,12);
  }
  function legacy(id,storage){
    if(!['register','market'].includes(id))return [];
    try{
      const d=JSON.parse(storage.getItem('sanguomap-'+id+'-v1'));
      if(d?.version!==1||!Array.isArray(d.trophies))return [];
      const list=[d.current,...d.trophies.slice(0,4)].filter(t=>t?.version===1).map(t=>safe(id==='register'?{m:null,r:t.actions}:{m:t.actions,r:null})).filter(Boolean);
      return [...new Map(list.map(x=>[JSON.stringify(x),x])).values()];
    }catch{return []}
  }
  return {create,read,safe,next,clues,artifact,responses,ending,log,remember,legacy};
});
