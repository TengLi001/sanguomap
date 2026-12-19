// Progress is independent for each volume. A replay never removes an earned seal.
window.TraceGame=function({riddle,places,cn,picture,go,book,chart,snap}){
  const $=id=>document.getElementById(id);
  const storageKey='sanguomap-traces-v1';
  let saved={},volume=-1,persistent=true;
  try{saved=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{persistent=false}
  const fresh=()=>({review:false,solved:0,missed:[],help:[],best:-1});
  const runs=Traces.map((v,i)=>{
    const x=saved[i];
    if(!x||![x.solved,x.best].every(Number.isInteger)||x.solved<0||x.solved>4||x.best< -1||x.best>4||
      !Array.isArray(x.help)||!Array.isArray(x.missed))return fresh();
    return {...x,review:x.solved>0&&x.review===true,missed:x.missed.filter(id=>Object.hasOwn(v.stops[x.solved]?.[8]||{},id)),help:x.help.filter(j=>Number.isInteger(j)&&j>=0&&j<4)};
  });
  const mark=(s,n)=>'<span class="chop '+(runs[n].best>=0?'earned':'')+'">'+s+'</span>';
  const sealCount=()=>runs.filter(r=>r.best>=0).length;
  const warn=()=>persistent?'':'浏览器未允许存储，进度仅在当前页面有效。';
  const qname=i=>'卷'+['一','二','三'][i]+'　'+Traces[i].title;
  const label=(i,r=runs[i])=>r.review?'继续读第 '+r.solved+' 站':r.solved===4?'回望全卷':r.solved?'继续第 '+(r.solved+1)+' 站':'开始寻踪';
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify(runs));localStorage.setItem(storageKey+'-last',volume);persistent=true}catch{persistent=false}
    const run=runs[volume];
    window.AtlasActivity?.record({key:'journey:traces',kind:'journey',title:'寻踪 · '+Traces[volume].title,detail:label(volume,run),href:'atlas.html#quest='+volume});
  }
  function catalog(){
    $('film').innerHTML='<div class="shelf traceShelf"><div class="meta">山河寻踪　／　已集 '+sealCount()+' 枚印</div>'+
      '<div class="rInvitation"><h1>一句原文，三处山河</h1><p>读线索，点地图上的城。走完四站，收一枚印。迷路了就看方位提示。</p>'+riddle.entry()+'</div>'+
      '<div class="covers">'+Traces.map((v,i)=>'<button data-run="'+i+'" style="background-image:linear-gradient(0deg,#03161d 1%,#071921aa 32%,transparent 80%),url('+picture(v.art)+')">'+
      mark(v.seal,i)+'<small>卷'+['一','二','三'][i]+'　·　'+v.stops[0][0]+' 年起</small><strong>'+v.title+'</strong><em>'+v.lead+'</em><span>'+label(i)+'　→</span></button>').join('')+
      '</div><div class="traceNote">'+warn()+' 首次选对且未看提示或原段，记为独立找到。地理与系年随图志。</div></div>';
  }
  function summary(){
    const v=Traces[volume],r=runs[volume];
    $('film').innerHTML='<div class="traceEnd" style="--art:url('+picture(v.art)+')"><div>'+
      '<div class="meta">'+mark(v.seal,volume)+'收印　·　'+sealCount()+' / 3</div><h1>'+v.title+'</h1><p>'+v.after+'</p>'+
      '<div class="traceRows">'+v.stops.map(([y,title,,,q,id],i)=>'<button data-reread="'+i+'"><small>'+y+' 年</small><b>'+places[id].name+'</b><span>'+title+'</span><small>原文 ↗</small></button>').join('')+'</div>'+
      '<div class="traceNote">本次独立找到 '+(4-r.help.length)+' 处　·　最佳 '+r.best+' 处　'+warn()+'</div>'+
      (volume===1||volume===2?'<button class="related traceProof" data-case="'+(volume===1?'fire':'mail')+'">两句相证 · '+(volume===1?'程昱凭何起疑？':'营中谁喜谁怒？')+'　↗</button>':'')+
      '<div class="actions"><button class="primary" data-run="'+(runs.findIndex(x=>x.solved<4))+'">'+(runs.every(x=>x.solved===4)?'三卷集齐 · 看印谱':'下一卷')+'　→</button><button data-replay>重走本卷</button><button data-mode="quest">选卷</button></div>'+riddle.entry()+'</div></div>';
  }
  let active=null;
  function draw(index){
    volume=index;
    const v=Traces[volume],r=runs[volume];
    const playing=!!v&&(r.solved<4||r.review);
    $('map').hidden=$('intro').hidden=!playing;$('film').hidden=playing;
    $('track').hidden=$('layers').hidden=$('compare').hidden=true;
    $('targets').hidden=!playing;
    active=null;
    if(!v)return catalog();
    persist();
    if(!playing)return summary();
    active=r.solved-(r.review?1:0);
    $('film').replaceChildren();round();
  }
  function round(){
    const v=Traces[volume],r=runs[volume],n=active;
    const [year,title,question,ref,quote,answer,hint,explain,choices]=v.stops[n];
    const done=r.solved>n,miss=r.missed.at(-1),hinted=r.help.includes(n);
    const pins=Object.keys(choices);
    $('targets').innerHTML=pins.map(id=>{
      const right=done&&id===answer,wrong=r.missed.includes(id);
      return '<button class="target '+(right?'found':wrong?'tried':'')+'" data-pick="'+id+'" '+(done||wrong?'disabled':'')+'>'+
        '<img alt="" src="'+Mountains.source(Mountains.mini[id]??1)+'"><span>'+places[id].name+'</span></button>';
    }).join('');
    chart.display({year,snap:snap(year),layer:'relief',candidates:pins,answer:done?answer:null,activity:{}},null);
    $('intro').innerHTML='<button class="meta" data-mode="quest">←　'+qname(volume)+'</button>'+
      '<div class="march" aria-label="第 '+(n+1)+' 站，共四站">'+v.stops.map((s,i)=>'<span class="'+(i<=n?'lit':'')+'">'+(i<n?places[s[5]].name:'第'+['一','二','三','四'][i]+'站')+'</span>').join('')+'</div>'+
      '<div class="meta">'+year+' 年　·　第 '+ref.split('.')[0]+' 回</div>'+
      '<h1 tabindex="-1">'+(done?places[answer].name:title)+'</h1>'+
      '<p>'+(done?explain:question)+'</p>'+
      '<button class="quote" data-reread="'+n+'">「'+cn(quote)+'」<small>读原段 ↗</small></button>'+
      (done?'<div class="actions"><button class="primary" data-onward>'+(n===3?'收印 · '+v.seal:'下一站')+'　→</button><button data-from-run="'+volume+'" data-world="'+year+'" data-place="'+answer+'">看这一年 ↗</button></div>'+(answer==='baidicheng'?'<button class="related" data-river="0">大江东去 · 从白帝城登舟 ↗</button>':''):
      '<div class="trailTip" aria-live="polite">'+(miss?'<strong>'+places[miss].name+'</strong>　'+choices[miss]:hinted?hint:matchMedia('(max-width:600px)').matches?'轻点地图上的一处地名。':'点图中地名作答，也可按数字键 1 至 3。')+'</div>'+
      '<button class="related" data-hint>'+(hinted?'再看方位':'给我方位提示')+'　◇</button>')+
      '<small class="traceNote">'+warn()+'</small>';
  }
  function pick(id){
    if(active===null)return;
    const v=Traces[volume],r=runs[volume],s=v.stops[active];
    if(r.solved!==active||!Object.hasOwn(s[8],id)||r.missed.includes(id))return;
    if(id===s[5]){
      r.solved++;r.review=true;r.missed=[];
      if(r.solved===4)r.best=Math.max(r.best,4-r.help.length);
    }else{
      r.missed.push(id);
      if(!r.help.includes(active))r.help.push(active);
    }
    persist();round();
    if(r.solved>active)$('intro').querySelector('h1').focus({preventScroll:true});
    else $('targets').querySelector('button:enabled')?.focus({preventScroll:true});
    const feedback=$('intro').querySelector('[data-onward],.trailTip');
    if(feedback&&feedback.getBoundingClientRect().bottom>innerHeight)feedback.scrollIntoView({block:'end'});
  }
  function click(button){
    const d=button.dataset;
    if(d.run!==undefined)return go(+d.run<0?'desk=':'quest='+d.run);
    if(d.replay!==undefined){
      runs[volume]={...fresh(),best:runs[volume].best};
      draw(volume);window.scrollTo(0,0);return;
    }
    if(d.pick)return pick(d.pick);
    if(d.reread!==undefined){
      const run=runs[volume];
      if(active!==null&&active===run.solved&&!run.help.includes(active)){run.help.push(active);persist()}
      const s=Traces[volume].stops[+d.reread];
      return book(s[3],s[4]);
    }
    if(d.hint!==undefined){
      const r=runs[volume];
      if(!r.help.includes(active))r.help.push(active);
      persist();$('intro').querySelector('.trailTip').textContent=Traces[volume].stops[active][6];
      button.textContent='已显示方位';button.disabled=true;
    }
    if(d.onward!==undefined){
      runs[volume].review=false;
      draw(volume);window.scrollTo(0,0);
      $('intro').querySelector('h1')?.focus({preventScroll:true});
    }
  }
  function indexKey(n){
    if(active!==null)pick(Object.keys(Traces[volume].stops[active][8])[n]);
  }
  function seals(){
    return '<h3>寻踪印谱　'+sealCount()+' / 3</h3>'+Traces.map((v,i)=>'<button class="sealRow" data-run="'+i+'">'+mark(v.seal,i)+'<span>'+v.title+'</span><small>'+label(i)+' ›</small></button>').join('');
  }
  function resume(host){
    let last;
    try{last=localStorage.getItem(storageKey+'-last')}catch{}
    if(!/^[012]$/.test(last))return;
    host.innerHTML='<a class="welcome-resume" href="#quest='+last+'">寻踪 · '+Traces[last].title+'　'+label(+last)+' →</a>';
  }
  return {draw,click,indexKey,seals,resume};
};
