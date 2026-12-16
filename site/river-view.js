// A scrub previews a stretch of river. Only docking changes station or address.
window.RiverView=function({chart,go,book,cn,places,picture,stop,change,panel}){
  const el=id=>document.getElementById(id),wake=el('wake'),intro=el('intro'),stops=Annals.river;
  const name=id=>places[stops[id][1]].name;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const href=(i,byBook)=>'river='+i+(byBook?'&order=book':'');
  let station,byBook=false,leg,t=0,frame=0,range,button;
  const list=()=>Voyage.order(byBook);
  const index=()=>list().indexOf(station);
  const text=n=>name(n)+' · 第 '+Voyage.ref(stops[n])+' 回';
  function set(id,value){station=id;byBook=value;leg=Voyage.step(stops,id,value)}
  function ticks(){
    return list().map((id,i)=>'<button data-time="'+id+'" style="left:'+(20*i)+'%"><span>'+name(id)+'</span><small>'+stops[id][0]+' 年</small></button>').join('');
  }
  function controls(){
    return '<div class="sOrder" role="group" aria-label="六站读法"><button data-seq="water" aria-pressed="'+!byBook+'">顺江读</button><button data-seq="book" aria-pressed="'+byBook+'">按回读</button></div>'+
      '<span class="sKey">长江 · 现代水系示意</span>';
  }
  function render(data){
    el('chart').setAttribute('aria-label','长江现代水系示意。金色江段表示本程，船是读者的位置。可用下方六站选地点。');
    pause();t=0;range=button=null;
    const [y,id,title,lead,ref,q,image]=leg.here,last=!leg.there;
    const art=image==='river'?Mountains.source('river'):picture(image);
    wake.innerHTML=controls()+(last?
      '<button class="sCoda" data-sail="echo">首尾对读　·　从一百二十回回到第一回　↗</button>':
      '<div class="sVoyage"><button data-sail="play" aria-label="行舟至'+name(leg.next)+'">行舟 ▷</button><div class="sMeter">'+
      '<div><span>'+name(station)+'　'+(leg.up?'溯江':'顺流')+' → '+name(leg.next)+'</span><strong>'+leg.delta+'</strong></div>'+
      '<input type="range" id="sail" min="0" max="1000" value="0" step="1" aria-label="拖动行舟，从'+name(station)+'到'+name(leg.next)+'"></div></div>');
    if(!last){
      range=el('sail');button=wake.querySelector('[data-sail=play]');
      range.oninput=()=>{stop();seek(+range.value/1000)};
      range.onpointerdown=()=>stop();
      range.onkeydown=e=>{if(e.key==='Enter'&&t===1){e.preventDefault();dock()}};
      seek(0);
    }
    const sub=last?'江行至此，回到第一回的词里。':Voyage.passages[''+station+leg.next];
    intro.innerHTML='<div class="portrait" style="background-image:url('+art+')"></div>'+
      '<div class="meta"><span>'+(byBook?'按回读':'顺江读')+'　0'+(index()+1)+' / 06</span><b>'+y+'</b> 年</div>'+
      '<h1 tabindex="-1">'+name(station)+'</h1><h2>'+title+'</h2><p>'+(byBook?Voyage.leads[station]:lead)+'</p>'+
      '<button class="quote" data-ref="'+ref+'">「'+cn(q)+'」<small>第 '+ref.split('.')[0]+' 回　↗</small></button>'+
      '<button class="sBridge" data-sail="echo"><span>'+(last?'首尾':'对读')+'</span>'+sub+' <small>↗</small></button>'+
      '<div class="actions"><button class="primary" '+(last?'data-ref="1.2"':'data-act="next"')+'>'+(last?'再读开篇':'去'+name(leg.next))+'　→</button>'+
      '<button data-world="'+y+'" data-place="'+id+'">看这一年 ↗</button></div>'+
      (id==='chibi'?'<button class="hLanding dream-port" aria-haspopup="dialog">▷　山河一梦 · 火照赤壁</button>':'')+
      (station===0||last?'<button class="hLanding" data-household="'+(last?'register':'market')+'">虚构番外　·　'+(last?'归家名簿':'白帝小集')+'　↗</button>':'');
    const port=intro.querySelector('.dream-port');
    if(port)port.onclick=()=>{stop();openDream(port,43)};
    document.querySelectorAll('#track [data-time]').forEach(b=>b.setAttribute('aria-current',+b.dataset.time===station?'step':'false'));
    el('time').setAttribute('aria-valuetext','第 '+(index()+1)+' 站，'+text(station)+'，'+y+' 年');
    el('arrival').textContent=(byBook?'按回读':'顺江读')+'，'+text(station)+'，'+y+' 年';
    try{localStorage.setItem('sanguomap-river-v1',href(station,byBook))}catch{}
    Object.assign(data,{active:id,layer:'relief',station,river:stops.map(r=>r[1]),toPort:leg.there?.[1]});
    chart.display(data,id);
  }
  function seek(value){
    t=value;
    if(!range)return;
    const v=Math.round(t*1000);
    range.value=v;range.style.setProperty('--at',v/10+'%');
    range.setAttribute('aria-valuetext',name(station)+'到'+name(leg.next)+'，已行 '+Math.round(t*100)+'%');
    const label=frame?'停舟':t===1?'靠岸':reduced.matches?'直达':t?'续行':'行舟';
    const word=label+(frame?' Ⅱ':t===1?' →':' ▷');
    if(button.textContent!==word){
      button.textContent=word;button.setAttribute('aria-label',label+' · '+name(leg.next));
    }
    chart.sail(t);
  }
  function pause(){
    if(frame){cancelAnimationFrame(frame);frame=0;seek(t)}
  }
  function dock(){
    if(!leg?.there)return;
    const dest=leg.next;
    stop();change(dest);
    intro.querySelector('h1').focus({preventScroll:true});
  }
  function play(auto=false){
    const running=!!frame;
    if(!auto)stop();
    if((running&&!auto)||!range)return;
    if(t>=1||reduced.matches)return auto?undefined:dock();
    const then=performance.now(),origin=t;
    function move(now){
      if(!frame)return;
      const f=Math.max(0,Math.min(1,(now-then)/6200));
      seek(Math.min(1,origin+f));
      if(t===1){frame=0;if(!auto)dock();else seek(t);return}
      frame=requestAnimationFrame(move);
    }
    frame=requestAnimationFrame(move);seek(t);
  }
  function ports(){
    panel('大江东去 · 沿江六站','<p>'+(byBook?'从第四十三回读到第一百二十回，先向上游读，再顺江回到建业。':'沿长江向下游走。地名按江流排，年代与回次随故事跳转。')+'</p>'+
      '<div class="sList">'+list().map((i,k)=>'<button data-river="'+i+'" data-path="'+(byBook?'book':'water')+'" '+(i===station?'aria-current="step"':'')+'><i>0'+(k+1)+'</i><b>'+name(i)+'</b><span>'+stops[i][2]+'<small>'+stops[i][0]+' 年　·　第 '+Voyage.ref(stops[i])+' 回</small></span> ↗</button>').join('')+'</div>'+
      '<p>拖动江面上的进度条可以试航，到末端点「靠岸」换站。船代表读者，借现代长江水系串读，停靠处取图中最近的江段。切换读法会留在当前地点。</p>');
  }
  function echo(){
    const line=(id,title,ref,q)=>'<button class="sExcerpt" data-river-quote="'+ref+'"><small>'+title+'　·　第 '+ref.split('.')[0]+' 回　↗</small><span>「'+cn(q)+'」</span></button>';
    const verse=i=>line(i,name(i)+'　'+stops[i][0]+' 年　'+Voyage.voices[i][2],...Voyage.voices[i]);
    const last=!leg.there;
    const copy=last?'开头把「分久必合」放在前面，结尾却先说「合久必分」。一统之后，哪半句还在等着人往下读？':Voyage.readings[''+station+leg.next];
    panel(last?'首尾对读':name(station)+'与'+name(leg.next),
      '<div class="sPair">'+(last?line(5,'建业　终卷',...stops[5].slice(4,6)):verse(station))+'<p>'+copy+'</p>'+
      (last?line(null,'开篇', '1.3','天下大勢，分久必合，合久必分'):verse(leg.next))+'</div>'+
      (last?'<button class="related" data-river-quote="1.2">开篇词　·　滚滚长江东逝水 ↗</button><button class="primary" data-river="'+(byBook?0:4)+'" data-path="'+(byBook?'water':'book')+'">'+(byBook?'从白帝城顺江读':'从柴桑按回读')+'　→</button>':
      '<button class="primary" data-river="'+leg.next+'" data-path="'+(byBook?'book':'water')+'">去'+name(leg.next)+'　→</button>'));
  }
  function click(d){
    if(d.seq){if((d.seq==='book')!==byBook)go(href(station,!byBook));return true}
    if(d.sail){if(d.sail==='echo')echo();else play();return true}
    if(d.riverQuote){
      const anchor=Voyage.voices.find(r=>r[0]===d.riverQuote);
      book(d.riverQuote,anchor?.[1]||stops.find(r=>r[4]===d.riverQuote)?.[5]||(d.riverQuote==='1.3'?'天下大勢，分久必合，合久必分':'滾滾長江東逝水'));return true;
    }
    if(d.river!==undefined&&d.path){go(href(+d.river,d.path==='book'));return true}
    return false;
  }
  function shelf(row){
    let value;
    try{value=localStorage.getItem('sanguomap-river-v1')}catch{}
    const m=/^river=([0-5])(&order=book)?$/.exec(value);
    return row('data-river="'+(m?.[1]||0)+'" data-path="'+(m?.[2]?'book':'water')+'"','大江东去',m?'续读'+name(+m[1])+' · '+(m[2]?'按回读':'顺江读'):'从白帝城顺江读');
  }
  reduced.addEventListener('change',()=>{pause();if(range?.isConnected)seek(t)});
  return {render,set,click,ports,ticks,index,list,pause,shelf,href,play};
};
