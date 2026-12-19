// An opt-in player for a completed walk. Re-render only the map while scrubbing,
// leaving focus, the range control and the rest of the document in place.
window.AlleyPlayer = function({host,state,board,branch,share}){
  const R=AlleyReplay,E=AlleyGame;
  const frames=R.frames(state);
  const fork=state.ending.success?null:R.turningPoint(frames);
  let index=state.turn,timer;
  host.innerHTML='<div class="nightMap"></div><div class="nightCaption">'+
    '<div class="nightTop"><b>回看巷道</b><output for="laneStep"></output></div>'+
    '<div class="nightControls"><button data-night="back" aria-label="退一步">‹</button>'+
    '<input id="laneStep" type="range" min="0" max="'+state.turn+'" value="'+state.turn+'" aria-label="查看第几步">'+
    '<button data-night="next" aria-label="进一步">›</button></div>'+
    '<div class="nightStory" aria-live="polite"></div>'+
    '<div class="nightFoot"><button data-night="play">从头看</button><button data-night="branch">从这里重走</button></div>'+
    (fork?'<button class="nightFork" data-night="fork"><strong>回到还能出城的那一刻 ↺</strong>'+fork.text+'</button>':'')+
    '<button class="text-button" data-night="share">分享这条路线 ↗</button></div>';
  const q=s=>host.querySelector(s);
  const slider=q('input'),play=q('[data-night=play]');
  function trail(s){
    const point=n=>(n%5*100+75)+','+(Math.floor(n/5)*100+73);
    const route=s.trail.map(point).join(' ');
    const last=s.trail.slice(-2).map(point).join(' ');
    return '<svg viewBox="0 0 500 500" aria-hidden="true"><polyline class="past" points="'+route+'"/>'+
      '<polyline class="recent" points="'+last+'"/>'+
      s.trail.map(n=>'<circle cx="'+(n%5*100+75)+'" cy="'+(Math.floor(n/5)*100+73)+'" r="5"/>').join('')+'</svg>';
  }
  function render(){
    const s=frames[index],l=R.line(s);
    const who=E.PEOPLE.filter(p=>s.rescued&p.id).map(p=>p.name).join('、');
    const smoke=E.WAVES.find(w=>w.turn===index);
    const caption=(smoke&&index?'这一回合有 '+smoke.cells.length+' 处封路。':'')+
      (s.ending&&!s.ending.success?'还没有到达城门。':'');
    q('.nightMap').innerHTML=board(s,true)+trail(s);
    q('output').textContent=index+' / '+state.turn+' 步';
    slider.value=index;
    slider.setAttribute('aria-valuetext',(index?'第 '+index+' 步':'出发前')+' · '+l.title);
    q('.nightStory').innerHTML='<h3>'+l.title+'</h3><p>'+l.text+caption+'</p>'+
      '<small>'+(who?'同行　'+who:'独自')+'　·　'+(s.book?'带着旧账':'未取旧账')+'</small>';
    q('[data-night=back]').disabled=!index;
    q('[data-night=next]').disabled=index===state.turn;
    q('[data-night=branch]').disabled=!!s.ending;
    q('[data-night=branch]').textContent=s.ending?'已到结局':index?'从这里重走':'从头重走';
    play.textContent=timer?'暂停':s.ending?'从头看':'播放';
  }
  function pause(){
    clearInterval(timer);timer=null;
    play.textContent=index===state.turn?'从头看':'播放';
    q('.nightStory').setAttribute('aria-live','polite');
  }
  function seek(i){
    pause();index=Math.max(0,Math.min(i,state.turn));render();
  }
  function start(){
    if(index===state.turn)index=0;
    q('.nightStory').setAttribute('aria-live','off');
    timer=setInterval(()=>{
      index++;
      if(index>=state.turn)pause();
      render();
    },1150);
    render();
  }
  host.addEventListener('click',e=>{
    const b=e.target.closest('[data-night]');
    if(!b||b.disabled)return;
    switch(b.dataset.night){
      case 'play':timer?pause():start();break;
      case 'back':seek(index-1);break;
      case 'next':seek(index+1);break;
      case 'fork':seek(fork.chance);q('[data-night=branch]').focus({preventScroll:true});break;
      case 'branch':pause();branch(index);break;
      case 'share':pause();share();break;
    }
  });
  slider.oninput=()=>seek(Number(slider.value));
  render();
  return pause;
};
