// A game is four boards. Even steps are live, odd steps reveal the answer.
window.RiddleGame=function({places,go,book,geo,cn,picture}){
  const root=document.getElementById('riddle'),key='sanguomap-riddle-v1',names='甲乙丙丁',stops=Traces.flatMap(v=>v.stops);
  const {plot,margin,dist}=Survey,levels=['辨方位','量远近','叠两圆','比远近'];
  let s,remembered,ephemeral=false,last=-1;
  const initial=(deck=1)=>({deck,step:0,help:0,miss:0,lines:0});
  const code=()=>[s.deck,s.step,s.help,s.miss,s.lines].join('.');
  const board=(state,i=state.step>>1)=>RiddleDecks[state.deck-1][i];
  function parse(str){
    if(!/^\d{1,2}\.[0-8]\.\d{1,2}\.\d{1,2}\.[0-3]$/.test(str))return;
    const [deck,step,help,miss,lines]=str.split('.').map(Number),state={deck,step,help,miss,lines};
    if(!deck||deck>12||help>15||miss>15||help>=(2<< (step>>1)))return;
    if(step===8)return !miss&&!lines?state:null;
    const [n,ids]=board(state),right=ids.indexOf(stops[n][5])-2;
    if((miss&(1<<right))||((miss||lines)&&!(help&(1<<(step>>1)))))return;
    return state;
  }
  try{remembered=parse(localStorage.getItem(key))}catch{ephemeral=true}
  function label(){
    if(!remembered)return '遮住地名，凭两条线索找一处';
    return '第 '+remembered.deck+' 局　·　'+(remembered.step===8?'看四图 / 开新局':'续第 '+((remembered.step>>1)+1)+' 图');
  }
  const entry=()=>'<button class="rEntry" data-rid="start"><b>无名图</b><span>'+label()+'</span> →</button>';
  function start(value){
    s=parse(value)||remembered||initial();last=-1;render();
  }
  function persist(){
    remembered={...s};
    history.replaceState(null,'','#riddle='+code());
    try{localStorage.setItem(key,code());ephemeral=false}catch{ephemeral=true}
    window.AtlasActivity?.record({key:'journey:riddle',kind:'journey',title:'寻踪 · 无名图',detail:label(),href:'atlas.html#riddle='+code()});
  }
  function clue([kind,a,b],p){
    const name=p[a].name;
    if(kind==='near')return '比起'+p[b].name+'，离'+name+'更近';
    if(kind==='circle')return '距'+name+(b>0?'不到 ':'超过 ')+Math.abs(b)+' 公里';
    return '在'+name+'以'+(kind==='x'?(b>0?'东':'西'):(b>0?'南':'北'));
  }
  const km=(p,q,list)=>Math.round(dist(p,q)*list.unit);
  function fact([kind,a,b],p,list){
    const q=list[a];
    if(kind==='near')return '离'+(dist(p,q)<dist(p,list[b])?q:list[b]).name+'更近';
    if(kind==='circle')return '距'+q.name+'约 '+km(p,q,list)+' 公里';
    return clue([kind,a,Math.sign(p[kind]-q[kind])],list);
  }
  // Shade exactly the same region used by the signed-distance test.
  function guide(rule,p,i){
    const [kind,a,b]=rule,q=p[a];
    let d;
    if(kind==='circle'){
      const r=Math.abs(b)/p.unit;
      d=(b<0?'M-100 -100H1100V1000H-100Z':'')+'M'+(q.x-r)+' '+q.y+'a'+r+' '+r+' 0 1 0 '+r*2+' 0a'+r+' '+r+' 0 1 0 '+(-r*2)+' 0Z';
    }else{
      const near=kind==='near',other=p[b];
      const x=near?(q.x+other.x)/2:q.x,y=near?(q.y+other.y)/2:q.y;
      const u=near?(q.x-other.x)/dist(q,other):kind==='x'?b:0,v=near?(q.y-other.y)/dist(q,other):kind==='y'?b:0;
      d='M'+[[0,1600],[0,-1600],[1600,-1600],[1600,1600]].map(([m,n])=>[x+m*u-n*v,y+m*v+n*u].join(',')).join('L')+'Z';
    }
    return '<path class="rInk'+i+'" fill-rule="evenodd" d="'+d+'"/>';
  }
  const pos=p=>'style="left:'+p.x/10+'%;top:'+p.y/9+'%"';
  function landscape(p,rules,right,done){
    const {x,y,unit}=p,{north,south,east,west}=Mountains.bounds;
    const rivers=geo.rivers.flatMap(g=>g.geometry.coordinates).map(path=>path.map(([a,b])=>[x(a),y(b)]))
      .filter(path=>path.some(([u,v])=>u>=0&&u<=1000&&v>=0&&v<=900))
      .map(path=>'M'+path.map(([u,v])=>u.toFixed(1)+','+v.toFixed(1)).join(' ')).join('');
    const scale=unit<.6?100:200;
    // Put the ruler in the largest clear stretch of the lower margin.
    const bottom=p.filter(q=>q.y>695);
    const clearance=x=>Math.min(...bottom.map(q=>Math.abs(q.x-x)));
    const at=[500,210,790,355,645].sort((a,b)=>clearance(b)-clearance(a))[0];
    return '<div class="rField"><div class="rBoard"><div class="rGround" style="left:'+x(west)/10+'%;top:'+y(north)/9+'%;width:'+(x(east)-x(west))/10+'%;height:'+(y(south)-y(north))/9+'%"></div>'+
      '<svg viewBox="0 0 1000 900" aria-hidden="true"><path class="rWater" d="'+rivers+'"/>'+
      rules.map((r,i)=>done||s.lines&(1<<i)?guide(r,p,i):'').join('')+'</svg>'+
      (done?'<svg class="rThread" viewBox="0 0 1000 900" aria-hidden="true"><polyline points="'+[p[0],p[2+right],p[1]].map(q=>q.x+','+q.y).join(' ')+'"/></svg>':'')+
      '<span class="rArrow">北</span><small class="rScale" style="left:'+at/10+'%;width:'+scale/unit/10+'%">'+scale+' 公里</small>'+
      p.slice(0,2).map(q=>'<div class="rTown '+(p.some(a=>a.y>q.y&&a.y-q.y<182&&Math.abs(a.x-q.x)<154)?(q.x<500?'rAbove rEast':'rAbove'):'')+'" '+pos(q)+'><b>'+q.name+'</b></div>').join('')+
      p.slice(2).map((q,i)=>{
        const wrong=s.miss&(1<<i),show=done||wrong;
        const desc=p.slice(0,2).map(a=>a.name+'以'+(q.x>a.x?'东':'西')+'、以'+(q.y>a.y?'南':'北')+'约 '+km(q,a,p)+' 公里').join('，');
        return '<button class="rPoint '+(done&&i===right?'rRight':wrong?'rWrong':'')+'" data-rid="pick'+i+'" '+pos(q)+' aria-label="'+names[i]+'，'+(show?q.name:desc)+'" '+(show?'disabled':'')+'><b>'+names[i]+'</b>'+(show?'<span>'+q.name+'</span>':'')+'</button>';
      }).join('')+'</div></div>';
  }
  function play(){
    const i=s.step>>1,[n,ids,rules]=board(s),[year,title,,ref,quote,id,,why]=stops[n],p=plot(ids,places),right=ids.indexOf(id)-2;
    const done=s.step%2,answer=p[2+right],missed=p[2+last];
    let tip='点图上同时符合两条线索的一处。';
    if(s.miss&&last>=0){
      const bad=rules.filter(r=>margin(r,missed,p)<0);
      tip=names[last]+'是'+missed.name+'。'+(bad.length===1?'符合第'+(bad[0]===rules[0]?'二':'一')+'条，但':'')+bad.map(r=>fact(r,missed,p)).join('，')+'。';
    }else if(s.miss)tip='图上已标出排除的地点。再看两条线索。';
    else if(s.lines)tip=s.lines===3?'找两片颜色重叠的地方。':'看着色的范围，里面只有两处候选。';
    const buttons=rules.map((r,k)=>{
      const on=done||!!(s.lines&(1<<k));
      return '<button class="rRule" data-rid="guide'+k+'" aria-pressed="'+!!on+'" '+(done?'disabled':'')+'><i>'+['壹','贰'][k]+'</i><span>'+(done?fact(r,answer,p):clue(r,p))+'</span>'+(done?'':'<small>'+(on?'收线':'画线')+'</small>')+'</button>';
    }).join('');
    return '<div class="rPlay"><div class="rTop"><button data-mode="quest">← 寻踪</button><span>无名图　·　第 '+s.deck+' 局</span><span>'+['一','二','三','四'].map((t,k)=>'<b class="'+(i===k?'here':k<i?'past':'')+'">'+t+'</b>').join('')+'</span></div>'+
      landscape(p,rules,right,done)+'<article class="rText"><div class="meta">'+(done?year+' 年　／　第 '+ref.split('.')[0]+' 回':'第 '+(i+1)+' 图　／　'+levels[i])+'</div>'+
      '<h1 tabindex="-1">'+(done?names[right]+' · '+answer.name:'寻找'+answer.name)+'</h1>'+
      '<div class="rRules">'+buttons+'</div>'+
      (done?'<p>'+why+'</p><button class="rQuote" data-rid="read'+i+'">「'+cn(quote)+'」 <small>读原段 ↗</small></button>'+
      '<button class="primary" data-rid="next">'+(i===3?'收起四图':'下一图')+'　→</button>':
      '<p role="status">'+tip+'</p><small class="rHint">画线可看范围。首次答对且没画线，记为独立找到。</small>')+
      '<small class="rLegend">上北下南　·　现代地形与图上直线约距<span>　·　按 1–4 选甲至丁</span></small></article></div>';
  }
  function end(){
    const deck=RiddleDecks[s.deck-1],count=deck.filter((_,i)=>!(s.help&(1<<i))).length;
    return '<div class="rEnd" style="--scene:url('+picture(Traces[Math.floor(deck[3][0]/4)].art)+')"><article><div class="meta">无名图　／　第 '+s.deck+' 局</div><h1 tabindex="-1">四地归图</h1><p>独立找到 '+count+' 处　·　点地名重读原段</p>'+
      deck.map(([n],i)=>{
        const [year,title,,,,id]=stops[n];
        return '<button data-rid="read'+i+'"><small>'+year+' 年</small><b>'+places[id].name+'</b><span>'+title+'</span><small>'+(s.help&(1<<i)?'推得':'独得')+' ↗</small></button>';
      }).join('')+'<div class="actions"><button class="primary" data-rid="new">换四图　→</button><button data-rid="again">重试本局</button><button data-mode="quest">选卷</button></div></article></div>';
  }
  function render(focus){
    persist();
    root.innerHTML=(s.step===8?end():play())+(ephemeral?'<p class="rAlert">浏览器未允许存储，可保留当前网址续玩。</p>':'');
    const ground=root.querySelector('.rGround');
    if(ground)ground.style.backgroundImage='url("'+Mountains.source('relief')+'")';
    if(innerHeight<=540&&innerWidth>=600&&s.step<8){
      requestAnimationFrame(()=>{if(!root.hidden)root.scrollIntoView({block:'start'})});
    }
    if(focus){
      const target=focus==='heading'?root.querySelector('h1'):root.querySelector(focus);
      target?.focus({preventScroll:true});
      if(focus==='heading'){
        if(innerWidth<=880&&s.step<8)root.scrollIntoView({block:'start'});
        else window.scrollTo(0,0);
      }
      else if(innerWidth<=880){
        const bottom=root.querySelector('[role=status]').getBoundingClientRect().bottom;
        if(bottom>innerHeight)window.scrollBy(0,Math.min(bottom-innerHeight+8,root.querySelector('.rBoard').getBoundingClientRect().top-6));
      }
    }
  }
  function act(value){
    if(value==='start')return go('riddle=');
    if(!s||root.hidden)return;
    const i=s.step>>1;
    if(value.startsWith('read')){
      const stop=stops[board(s,+value[4])[0]];
      return book(stop[3],stop[4]);
    }
    if(s.step===8){
      if(!['new','again'].includes(value))return;
      s=initial(value==='new'?s.deck%12+1:s.deck);
    }else if(s.step%2){
      if(value!=='next')return;
      s.step++;s.miss=s.lines=0;
    }else if(value.startsWith('guide')){
      s.lines^=1<<+value[5];s.help|=1<<i;
      return render('[data-rid='+value+']');
    }else if(value.startsWith('pick')){
      const k=+value[4],[n,ids]=board(s);
      if(s.miss&(1<<k))return;
      if(ids[2+k]!==stops[n][5]){
        last=k;s.help|=1<<i;s.miss|=1<<k;
        return render('.rPoint:enabled');
      }
      s.step++;
    }else return;
    last=-1;render('heading');
  }
  return {start,act,code,label,entry};
};
