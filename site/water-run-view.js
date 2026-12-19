(function(root){
  'use strict';
  // Short synthesised footfalls, water and a wooden yoke. No ambient loop.
  function wave(key,hz){
    const home=key==='water',tone=home?420:150+key*24;
    const a=new Float32Array(Math.ceil(hz*(home?.7:.24)));
    for(let i=0;i<a.length;i++){
      const t=i/hz,j=2*Math.PI*t*tone;
      const splash=home?Math.sin(j*(1+.44*t))*.24*Math.exp(-7*t):0;
      a[i]=(1-Math.exp(-460*t))*(splash+(.23*Math.sin(.5*j)+.12*Math.sin(j*1.016))*Math.exp(-17*t));
    }
    return a;
  }
  function mount({host,frame,s,save,visit}){
    const W=WaterRun;
    const sound=InterludeSound.create(wave);
    const get=q=>host.querySelector(q);
    const soundKey=get('[data-play-sound]');
    const soundUI=()=>{
      soundKey.setAttribute('aria-pressed',!sound.muted);
      soundKey.textContent=sound.muted?'声音 关':'声音 开';
    };
    soundKey.onclick=()=>{sound.toggle();soundUI();if(!sound.muted)sound.play('water')};
    frame.innerHTML='<div class="runWrap"><div class="runHeading">'+
      '<div><small>建兴六年　·　演义推演</small><h1 id="playTitle">街亭汲水</h1></div>'+
      '<div class="runCount"><div aria-hidden="true"><i></i><i></i><i></i></div><b></b></div></div>'+
      '<div class="runStage" role="group" aria-label="从溪边向上点选或滑过发光的歇脚处。也可按数字选路，按退格键悔步。"></div>'+
      '<section class="runSide"><div class="runTask" role="status" aria-live="polite" aria-atomic="true"><h2></h2><p></p></div>'+
      '<div class="runActions"><button data-run-action="undo">↶ 退一步</button>'+
      '<button data-run-action="hint">指路</button><button data-run-action="switch"></button>'+
      '<button data-run-action="next">换一局</button></div>'+
      '<div class="runReading" hidden><p></p><button data-run-action="pair">马谡与王平 · 同看一座山　→</button>'+
      '<button data-run-action="read">魏军断水 · 第 95 回　↗</button></div>'+
      '<small class="runSeal">山势与封路规则为游戏设想</small></section></div>';
    const stage=get('.runStage'),actions=get('.runActions'),reading=get('.runReading');
    const board=WaterStage.draw({stage,tap,current:()=>s});
    const undo=actions.children[0],hint=actions.children[1],swap=actions.children[2],next=actions.children[3];
    let help,delivery;
    const saveTrip=()=>{
      const {loads,phase}=W.inspect(s);
      save(s,W.names[s.seed]+' · '+(s.low?'道口':'山营')+' · '+
        (phase==='cut'?'汲路受阻':phase==='full'?'送回三担':'第'+['一','二','三'][loads]+'担'));
    };
    function update(arrived=false){
      clearTimeout(delivery);
      saveTrip();
      if(arrived&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        board.travel(s);
        delivery=setTimeout(()=>{sound.play('water');paint()},590);
        return;
      }
      if(arrived)sound.play('water');
      paint();
    }
    function paint(){
      const {loads,depth,trail,phase,next:choices}=W.inspect(s);
      const cut=phase==='cut',full=phase==='full',low=s.low;
      const camp=low?'道口':'山营',n=['一','二','三'][loads];
      const name=W.names[s.seed];
      board.render(s,help?.id);
      get('.runCount b').textContent=camp+' · 已送 '+loads+' / 3 担';
      Array.from(get('.runCount div').children).forEach((el,i)=>el.classList.toggle('filled',loads>i));
      let title=name+' · 第'+n+'担',body='';
      if(full){
        title='三担水都到了'+camp;
        body=low?'守在道口，每担只需经过两处。山上的营门看得远，却隔了两段山路。':
          '三担走了十二处歇脚地。若把营扎在道口，同样三担水，能少走多少路？';
      }else if(cut){
        title='汲水路断了';
        body=trail?'眼前这条路已被封。退一步另找岔口，或让同伴指路。':'山下已没有能上去的路。回头换一条试试。';
      }else if(help){
        body=(help.back?'已回到还能改道的岔口。':'')+ '走双圈的 '+(choices.indexOf(help.id)+1)+' 号，给后面留条通路。';
      }else if(!s.path){
        body='从溪边沿亮点送水到'+camp+'。每送一担，走过的歇脚处就会被封。';
      }else if(!trail){
        body='第'+['','一','二'][loads]+'担已到。红叉处已封，从溪边换一条路。';
      }else{
        body='还要走 '+(depth-trail.length)+' 处。'+(loads<2?'为下一担留条上坡路。':'避开红叉，就快到了。');
      }
      get('.runTask h2').textContent=title;
      get('.runTask p').textContent=body;
      undo.disabled=!s.path;undo.hidden=full;
      hint.hidden=full;hint.textContent=cut?'回岔口':'指路';
      swap.hidden=!cut&&!full;swap.textContent=low?'再守山营':'改守道口';
      swap.className=full?'playMain':'';
      next.hidden=!full;
      reading.hidden=!cut&&!full;
      if(!reading.hidden)get('.runReading p').textContent='王平担心断水会乱了军心，马谡却想借绝境激起死战之心。';
    }
    function tap(id){
      const after=W.move(s,id);
      if(after===s)return;
      const keyboard=stage.contains(document.activeElement);
      const prev=W.inspect(s);
      s=after;help=null;
      const arrived=W.inspect(s).loads>prev.loads;
      sound.enable();soundUI();sound.play(prev.trail.length);
      update(arrived);
      if(keyboard&&!arrived)(stage.querySelector('button:enabled')||actions.querySelector('button:not([hidden]):enabled'))?.focus({preventScroll:true});
    }
    function act(key){
      if(key==='pair')return visit('world=228&pair=马谡.王平&when=twoviews');
      if(key==='read')return visit('world=228&at=jieting&open=read-95-6');
      help=null;
      if(key==='undo')s=W.undo(s);
      else if(key==='hint'){
        const tip=W.hint(s);
        if(!tip)return;
        help={id:tip.id,back:tip.from.path.length<s.path.length};
        s=tip.from;
      }else if(key==='switch')s=W.start(s.seed,!s.low);
      else if(key==='next')s=W.start((s.seed+1)%W.names.length);
      else return;
      update();
      if(key==='switch'||key==='next')host.scrollTop=0;
    }
    actions.onclick=reading.onclick=e=>act(e.target.closest('button')?.dataset.runAction);
    function keydown(e){
      if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.matches('input,textarea'))return;
      if(e.key==='Backspace'){
        e.preventDefault();
        if(!undo.hidden)act('undo');
      }else if(/^[123]$/.test(e.key)){
        e.preventDefault();
        tap(W.inspect(s).next[+e.key-1]);
      }
    }
    document.addEventListener('keydown',keydown);
    update();
    return {challenge:()=>W.start(s.seed,s.low),dispose(){
      clearTimeout(delivery);sound.dispose();document.removeEventListener('keydown',keydown);
    }};
  }
  root.WaterRunView={mount};
})(globalThis);
