(function(root){
  'use strict';
  const directions=['船头向西','船头向东'];
  const primer='用五通鼓，让两舷的六束草都接到箭。';
  const reading='world=208&hero=诸葛亮&with=鲁肃&part=fog-arrows-on-both-sides';
  function ending(s){
    const won=Oars.won(s);
    const again='<button data-oars-again>再试同一阵</button>';
    const next='<button data-oars-next>换一阵 ↻</button>';
    const story='<button data-oars-open="pair" class="playMain">读孔明与鲁肃 →</button>';
    const study='<button data-oars-open="study">孙权也转过船？ ↗</button>';
    const title=won?'「谢丞相箭！」':'日高雾散，还差 '+(6-Oars.count(s))+' 束';
    const tip=Oars.count(s,0)===0||Oars.count(s,1)===0?'只有靠近北岸的一面能接箭。掉个头，另一面才转到岸边。':
      '让金光落在空草束上。亮起两颗菱形时，一通鼓就能收两束。';
    return '<div class="oarsFinish"><small>'+Oars.course(s)+'　·　擂鼓 '+s.drums.length+' 通</small>'+
      '<h2 tabindex="-1">'+title+'</h2><p>'+(won?'孔明一声令下，二十只船上的军士齐声道谢。等消息传回水寨，船早已顺流而去。':tip)+'</p>'+
      '<div class="oarsWays">'+(won?story+study:'<button data-oars-undo class="playMain">重下最后一令</button>'+again)+'</div>'+
      '<div class="oarsMinor">'+(won?again+next:'<button data-oars-open="pair">看看孔明怎样安排</button>'+next)+'</div></div>';
  }
  function tally(s){
    return s.straw.map((a,j)=>{
      const marks=a.map(full=>'<i'+(full?' class="full"':'')+'></i>').join('');
      return '<span class="'+(s.side===j?'north':'')+'"><b>'+(j?'左':'右')+'舷</b>'+marks+'</span>';
    }).join('');
  }
  function mount({host,frame,s,save,visit}){
    const sound=OarsSound.create(),get=sel=>host.querySelector(sel),pref='atlas-play-quiet';
    const soundKey=get('[data-play-sound]');
    try{if(sessionStorage.getItem(pref)==='1')sound.toggle()}catch{}
    function updateSound(){
      soundKey.textContent=sound.muted?'声音 关':'声音 开';
      soundKey.setAttribute('aria-pressed',!sound.muted);
    }
    soundKey.onclick=()=>{
      sound.toggle();updateSound();
      try{sessionStorage.setItem(pref,sound.muted?'1':'0')}catch{}
    };
    let busy=false;
    frame.innerHTML='<section class="oarsWater">'+
      '<div class="oarsNames"><h1 id="playTitle" tabindex="-1">草船借箭</h1><small>演义　·　208 年　三江口一带</small></div>'+
      '<div class="oarsTime"><small></small><div></div></div>'+
      '<canvas aria-hidden="true"></canvas>'+
      '<div class="oarsHelm" role="slider" aria-label="点江面或左右移动草船" tabindex="0" aria-valuemin="1" aria-valuemax="5"></div></section>'+
      '<section class="oarsDock">'+
      '<div class="oarsRow"><div class="oarsTally" aria-hidden="true"></div>'+
      '<div class="oarsInfo"><strong></strong><p role="status" aria-live="polite"></p></div>'+
      '<div class="oarsKeys"><button data-oars-turn>掉头</button><button data-oars-drum class="playMain">擂鼓</button></div>'+
      '</div><div class="oarsHelp"><span>红旗在船头</span><span>← → 移船　T 掉头　D 擂鼓</span>'+
      '<small>据第四十六回创作 · 一舟代二十舟</small></div></section><section class="oarsEnd" hidden></section>';
    const helm=get('.oarsHelm'),end=get('.oarsEnd'),dock=get('.oarsDock');
    const drum=get('[data-oars-drum]'),turn=get('[data-oars-turn]');
    const stage=OarsStage.create(get('canvas'),helm,x=>play('move',x));
    const message=get('.oarsInfo p'),heading=get('.oarsInfo strong');
    const savePlay=()=>save(s,Oars.done(s)?Oars.won(s)?'两舷满载 · 谢丞相箭':'日高雾散 · 试试重下最后一令':
      Oars.course(s)+' · 已收 '+Oars.count(s)+' 束 · 余鼓 '+Oars.left(s)+' 通');
    function update(action=''){
      const final=!busy&&Oars.done(s);
      end.hidden=!final;dock.hidden=final;helm.hidden=final;
      if(final){
        end.innerHTML=ending(s);
        if(action)get('.oarsFinish h2').focus({preventScroll:true});
      }
      get('.oarsTally').innerHTML=tally(s);
      get('.oarsTime small').textContent=final?'已收 '+Oars.count(s)+' 束':'还可擂鼓 '+Oars.left(s)+' 通';
      get('.oarsTime div').innerHTML=Array.from({length:final?6:5},(_,i)=>'<i'+(i>=(final?Oars.count(s):Oars.left(s))?' class="spent"':'')+'></i>').join('');
      const caption=directions[s.side]+'，'+(s.side?'左':'右')+'舷朝北岸';
      helm.setAttribute('aria-valuenow',s.x);
      helm.setAttribute('aria-valuetext',Oars.place(s)+'，'+caption+'，右舷已收 '+Oars.count(s,0)+' 束，左舷已收 '+Oars.count(s,1)+' 束。'+Oars.forecast(s));
      for(const el of [turn,drum,helm])el.setAttribute('aria-disabled',busy);
      const pivot=Oars.count(s,s.side)===3&&!final;
      drum.classList.toggle('playMain',!pivot);
      turn.classList.toggle('playMain',pivot);
      if(busy){
        heading.textContent=action==='turn'?'船桨入水，两舷换向':'鼓声过江，北岸放箭';
        message.textContent=action==='turn'?caption+'。':'曹操不肯出舟，只令弓弩手向雾中乱射。';
        return;
      }
      heading.textContent=!s.drums?primer:caption+'　·　已收 '+Oars.count(s)+' 束';
      message.textContent=Oars.forecast(s);
    }
    function play(action,n){
      if(busy||Oars.done(s))return;
      const next=Oars[action](s,n);
      if(next===s)return;
      sound.enable();updateSound();
      sound.play(action==='drum'&&!Oars.gain(s)?'drumMiss':action);
      busy=action!=='move';
      s=next;savePlay();update(action);
      stage.set(s,action,busy?()=>{busy=false;update(action)}:null);
    }
    turn.onclick=()=>play('turn');drum.onclick=()=>play('drum');
    end.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const d=b.dataset;
      if(d.oarsOpen==='pair')return visit(reading);
      if(d.oarsOpen==='study')return visit('world=213&actor=孙权&open=study-arrows');
      if('oarsUndo'in d)s=Oars.undo(s);
      else s=Oars.start('oarsNext'in d?(s.seed+1)%Oars.trips.length:s.seed);
      sound.silence();savePlay();update();stage.set(s);helm.focus({preventScroll:true});
    };
    function key(e){
      if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea')||Oars.done(s))return;
      const k=e.key.toLowerCase();
      if(k==='arrowleft'||k==='arrowright')play('move',s.x+(k==='arrowleft'?-1:1));
      else if(k==='home'||k==='end')play('move',k==='home'?1:5);
      else if(/^[1-5]$/.test(k))play('move',+k);
      else if(k==='d'||(k===' '&&!e.target.closest('button'))){if(!e.repeat)play('drum')}
      else if(k==='t'){if(!e.repeat)play('turn')}
      else return;
      e.preventDefault();e.stopPropagation();
    }
    const pause=()=>{if(document.hidden)sound.silence()};
    host.addEventListener('keydown',key);
    document.addEventListener('visibilitychange',pause);
    updateSound();update();stage.set(s);
    get('#playTitle').focus({preventScroll:true});
    return {challenge:()=>Oars.start(s.seed),dispose(){
      host.removeEventListener('keydown',key);
      document.removeEventListener('visibilitychange',pause);
      stage.dispose();sound.dispose();
    }};
  }
  root.OarsView={mount};
})(globalThis);
