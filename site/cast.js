(function(root){
'use strict';
root.CastView=function({events,references,load,places,chart,cn,text,picture,snap,book,go,panel,row,close,links}){
  const index=People.create(events,AtlasSearch.aliases,cn),$=id=>document.getElementById(id);
  const stars=StarView({events,picture,load,text,go,references});
  let state,back;
  const aliases=n=>AtlasSearch.aliases[n]||[];
  const short=e=>places[e.locationId].name.split('（')[0];
  function safeBack(value){
    if(!value||value.length>1500)return '';
    const params=new URLSearchParams(value),q=params.get('find');
    if(q!==null){
      if(!params.has('world')||q.length>80||/[<>\u0000-\u001f]/.test(q))return '';
      params.delete('find');
    }
    const actor=params.get('actor');
    if(actor!==null&&(!params.has('world')||!/^[\u3400-\u9fff]{1,8}$/.test(actor)||params.getAll('actor').length!==1))return '';
    const route=params.toString();
    // Keep newer map destinations and their public panels. Only allow
    // a complete round trip through the atlas address schema.
    if(params.has('world')&&route===AtlasAddress.capture(route))return route+(q===null?'':'&find='+encodeURIComponent(q));
    if(route.length>500||!/^(world|quest|stories|life|river)=[a-z0-9]*(?:&(?:(?:vs|layer|at|lens|fromRun|fromChibi|step|port|turn|scene|role)=[a-z0-9]+|actor=(?:%[0-9A-F]{2})+))*(?:&open=[a-zA-Z0-9._-]{1,360})?$/.test(route))return '';
    return route+(q===null?'':'&find='+encodeURIComponent(q));
  }
  function route(s,from){
    const h=new URLSearchParams({people:s.who,item:s.e.id});
    if(s.partner)h.set('peer',s.partner);
    if(from)h.set('back',from);
    return h.toString();
  }
  function parse(a){
    back=safeBack(a.get('back'));
    state=index.select(a.get('people'),a.get('item'),a.get('peer'));
    return state.e.year;
  }
  function open(who,item,peer,y,active=false,replace=false){
    const s=index.select(who,item,peer,y);
    const typed=$('query')?.value;
    const query=typed&&Inquiry.parse(typed,index,cn);
    const origin=safeBack(location.hash.slice(1));
    const from=active?back:query&&!new URLSearchParams(origin).has('find')?
      'world='+y+'&find='+encodeURIComponent([query.year,...query.who].filter(Boolean).join(' ')):origin;
    const h=route(s,from);
    const parent=active&&replace?history.state?.castParent:origin;
    go(h,replace,parent?{castParent:parent}:null);
    root.AtlasActivity?.record({key:'journey:atlas-people',kind:'journey',title:'人物 · '+s.who,
      detail:s.e.year+' 年 · '+s.e.title,href:'atlas.html#'+h});
  }
  function match(q,y){
    const who=index.normalize(q);
    if(!who)return '';
    const s=index.select(who,'',null,y);
    return '<button class="matchName" data-who="'+who+'" data-item="'+s.e.id+'"><span>'+who+' · 人物纪事<small>'+s.all.length+' 件　'+s.years.length+' 个年份</small></span><span>从 '+s.e.year+' 年读起 →</span></button>';
  }
  // The five answers are tied to the same evidence as the person pages. Keep this run in the drawer only.
  function quiz(step=0,score=0,answer=''){
    const q=People.questions[step];
    if(!q)return '<div class="castFinish"><small>五问读完</small><h3>答中 '+score+' / '+People.questions.length+' 题</h3><p>把名字放回原段，有时隔着一段路，有时只差一场雨。</p><button class="tag" data-quiz="0">重读五问</button></div>'+
      People.questions.map(([id,n])=>row('data-who="'+n+'" data-item="'+id+'"',n,index.byId.get(id).title)).join('');
    const [id,who,problem,choices]=q,study=index.notes.get(id+'/'+who);
    const done=!!answer,right=answer===who;
    return '<section class="castQuiz" data-score="'+score+'"><div style="background-image:linear-gradient(0deg,#04191fee,transparent),url('+picture(study.art)+')">第 '+(step+1)+' 问　／　共五问</div>'+
      '<h3>'+problem+'</h3>'+choices.map(n=>'<button '+(done?'disabled':'')+' data-quiz="'+step+'" data-answer="'+n+'">'+n+(done&&n===who?'　✓':n===answer?'　×':'')+'</button>').join('')+
      (done?'<div class="answer" aria-live="polite"><b>'+(right?'答对了':'这次是'+who)+'</b><p>'+study.lead+'</p><button data-proof="'+step+'">「'+text(cn(study.quote))+'」<small>第 '+study.ref.split('.')[0]+' 回 ↗</small></button></div>'+
        '<button class="quizNext" data-quiz="'+(step+1)+'" data-points="'+(score+Number(right))+'">'+(step===People.questions.length-1?'看结果':'下一问')+'　→</button>':'')+'</section>';
  }
  function render(){
    const {who,all,partner,list,e,years,now,grounds,note,index:i}=state;
    const names=aliases(who);
    const other=e.figures.filter(n=>n!==who);
    const title=partner?who+' · '+partner:who;
    const from=new URLSearchParams(back);
    const previous=from.has('find')?'查找结果':from.get('open')?.endsWith('people')?'人物索引':from.has('open')?'回到纪事':from.has('pair')?'两人合读':from.has('hero')?'英雄如星':from.has('vs')?'两图对读':from.has('quest')?'山河寻踪':from.has('river')?'大江东去':
      from.has('life')?'刘备一生':from.has('stories')?'关羽三篇':places[from.get('at')]?.name||'天下大势';
    const art=note?.art||({battle:'mist',pass:'outside',city:'city',capital:'city'}[places[e.locationId].type]||'road');
    const raw=partner?[who,partner]:[who],matched=references.lookup(raw);
    const primary=note?'<button class="castQuote" data-cast="quote">「'+text(cn(note.quote))+'」<small>第 '+note.ref.split('.')[0]+' 回原段 ↗</small></button>':
      matched.length?'<button class="castQuote" data-refs="'+references.token(raw)+'">原著 · '+raw.join('、')+'<small>'+(partner?'同段提及 ':'全书 ')+matched.length+' 段　↗</small></button>':
      '<button class="castQuote" data-ref="'+links[e.id].chapters[0]+'.1">从第 '+links[e.id].chapters[0]+' 回读起 ↗</button>';
    $('cast').innerHTML='<div class="castPortrait" style="background-image:linear-gradient(0deg,#061b21 0%,transparent 55%),linear-gradient(90deg,#02151edb,transparent 80%),url('+picture(art)+')">'+
      '<div class="castReturn"><button data-cast="return">← '+previous+'</button><button data-world="'+e.year+'">'+e.year+' 年图 ↗</button></div>'+
      '<div class="castName"><small>'+(partner?'与'+partner+'合读':'演义纪事')+'　／　'+e.year+' 年</small><h1>'+who+'</h1>'+
      (names.length?'<div>又见　'+names.slice(0,3).join(' · ')+'</div>':'')+'</div></div>'+
      '<div class="castStory"><div class="castTag"><b>'+ (note?note.label:'纪事关联')+'</b>'+stars.entry+'<button data-world="'+e.year+'" data-place="'+e.locationId+'">'+short(e)+'四邻 ↗</button></div>'+
      '<h2><button data-event="'+e.id+'">'+e.title+'<small>↗</small></button></h2><p>'+text(note?note.lead:e.summary)+'</p>'+primary+
      '<div class="castLinks">'+(other.length?'<button data-cast="switch">换人读这件事　⌄</button>':'')+
      (partner?'<button data-cast="clear">与'+partner+'合读中　×</button>':state.peers.size?'<button data-cast="peers">选两人合读　↗</button>':'')+'</div></div>';
    stars.bind(state);
    $('map').hidden=false;$('layers').hidden=$('compare').hidden=true;
    $('chart').setAttribute('aria-label','地点对应纪事，不能单凭标记判断人物在场。');
    $('castMarkers').hidden=false;
    $('castMapTitle').innerHTML='<strong>'+e.year+' 年</strong><button data-cast="year">'+(partner?'二人同见':'同年纪事')+' · '+now.length+' 件　↗</button>';
    $('castMapTitle').hidden=false;
    chart.display({people:grounds,peopleKey:title+e.year,active:e.locationId,year:e.year,snap:snap(e.year),layer:'relief'},null);
    $('track').hidden=false;
    $('track').innerHTML='<div class="castSteps"><button data-cast="prev" '+(i?'':'disabled')+'>‹ 上一件</button><button data-cast="all">'+title+'　'+(i+1)+' / '+list.length+'　☰</button><button data-cast="next" '+(i===list.length-1?'disabled':'')+'>下一件 ›</button></div>'+
      '<div class="castYears" aria-label="有收录的年份">'+years.map(y=>'<button data-cyear="'+y+'" aria-pressed="'+(e.year===y)+'">'+y+'</button>').join('')+'</div>';
    const rail=$('track').querySelector('.castYears'),active=rail.querySelector('[aria-pressed=true]');
    rail.scrollLeft=active.offsetLeft-rail.clientWidth/2+active.offsetWidth/2;
  }
  function entries(label,list){
    const {who,e}=state;
    panel(label+' · '+list.length+' 件','<div id="personEvents"></div><p class="localNote">地点标注指向纪事。人物可能在谈话、书信或回忆中出现。</p>');
    AtlasChoices.mount($('personEvents'),{items:list,active:e,format:cn,placeholder:'查年份、地点或事件',search:list.length>5,
      key:t=>[t.year,t.title,short(t),...t.figures].join(' '),
      row:t=>row('data-citem="'+t.id+'"'+(e===t?' aria-current="true"':''),t.year+' · '+short(t),t.title+(index.notes.has(t.id+'/'+who)?'　「原段」':''))});
  }
  function viewpoints(){
    const {who,e}=state;
    const names=e.figures.filter(n=>n!==who);
    panel(e.title,'<div id="viewpoints"></div><p class="localNote">同一件事，可以从不同的人读起。纪事中的人物未必同场。</p>');
    AtlasChoices.mount($('viewpoints'),{items:names,format:cn,placeholder:'查姓名或别称',search:names.length>5,
      key:n=>[n,...aliases(n)].join(' '),
      row:n=>row('data-who="'+n+'" data-item="'+e.id+'"',n,index.notes.get(e.id+'/'+n)?.label||'读人物纪事')});
  }
  function peers(){
    const {who,peers,e}=state;
    const pairs=[...peers].sort((a,b)=>Number(b[1].includes(e))-Number(a[1].includes(e))||b[1].length-a[1].length);
    panel(who+'与谁合读','<div id="readTogether"></div><p class="localNote">只读两人都被列入的纪事。名字在同一封信里出现，两人也可能相隔千里。</p>');
    AtlasChoices.mount($('readTogether'),{items:pairs,format:cn,placeholder:'查姓名或别称',search:pairs.length>5,
      groups:[{label:'这一件',items:pairs.filter(([,list])=>list.includes(e))},{label:'所有人',items:pairs}],
      key:([n])=>[n,...aliases(n)].join(' '),
      row:([n,list])=>row('data-peer="'+n+'"',n,list.length+' 件　'+(list.includes(e)?'含当前这件':list[0].year+' 年起'))});
  }
  function step(d){
    const {list,index:i,who,partner}=state;
    const n=list[i+d];if(!n)return;
    open(who,n.id,partner,n.year,true,true);
    const b=$('track').querySelector('[data-cast="'+(d<0?'prev':'next')+'"]');
    if(b&&!b.disabled)b.focus({preventScroll:true});
  }
  function click(d,y,active){
    if(d.startQuiz){panel('谁在场？',quiz());return true}
    if(d.quiz!==undefined){
      const score=Number(d.points||$('body').querySelector('[data-score]')?.dataset.score||0);
      $('body').innerHTML=quiz(+d.quiz,score,d.answer);
      $('drawer').scrollTop=0;
      const next=$('body').querySelector('.quizNext')||$('body').querySelector('button');
      next?.focus({preventScroll:true});
      if(next&&d.answer&&next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'end'});
      return true;
    }
    if(d.proof!==undefined){
      const [id,n]=People.questions[+d.proof],r=index.notes.get(id+'/'+n);
      book(r.ref,r.quote);return true;
    }
    if(d.who){
      const keep=active&&d.item===state.e.id&&d.who===state.partner;
      open(d.who,d.item,d.withPerson||(keep?state.who:null),y,active);return true;
    }
    if(!active)return false;
    const {who,partner,e,list,now,note,grounds}=state;
    if(d.cyear){open(who,null,partner,+d.cyear,true,true)}
    else if(d.citem){open(who,d.citem,partner,y,true,true)}
    else if(d.peer){open(who,e.id,d.peer,y,true)}
    else if(d.ground){
      const ids=d.ground.split(','),items=grounds.filter(t=>ids.includes(t.id)).flatMap(t=>t.events);
      if(items.length===1&&items[0]!==e)open(who,items[0].id,partner,y,true,true);
      else entries(ids.length===1?places[ids[0]].name:'相邻 '+ids.length+' 地',now.filter(t=>items.includes(t)));
    }else if(d.cast){
      const actions={
        return:()=>back&&history.state?.castParent===back&&history.length>1?history.back():go(back||'world='+e.year),
        switch:viewpoints,prev:()=>step(-1),next:()=>step(1),quote:()=>book(note.ref,note.quote),peers,
        clear:()=>open(who,e.id,null,y,true),all:()=>entries(partner?who+'与'+partner:who,list),year:()=>entries(y+' 年',now)
      };
      actions[d.cast]?.();
    }else return false;
    return true;
  }
  return {index,parse,render,match,click,step,stars,title:()=>state.who+' · 人物纪事'};
};
})(globalThis);
