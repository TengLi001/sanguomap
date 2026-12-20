(function(root){
  'use strict';
  const question='站在司马懿身旁，你会怎样看这座城？';
  function ending(s){
    const choice=s.choice;
    const reply=choice===1?'司马懿也这样想。':'司马昭也有这个疑问。';
    const first='<button data-qin-finish="1"><b>城中有伏</b><span>孔明素来谨慎，不会冒险。</span></button>';
    const last='<button data-qin-finish="2"><b>城中兵少</b><span>也许正因兵少，才故意这么镇静。</span></button>';
    return '<div class="qinEnd"><div class="qinSmall">演义　·　第九十五回</div><h2>'+(choice?reply:question)+'</h2>'+
      (choice?'<p>城中还剩二千五百人。司马昭猜城里无兵，司马懿却认定，孔明平生谨慎，开门迎敌必有埋伏。魏军一走，孔明就笑了。他赌的，恰是司马懿对他的这份了解。</p>'+
        '<div class="qinEndingLinks"><button class="playMain" data-qin-open="pair">隔城看两人　→</button><button data-qin-open="read">读父子原话 ↗</button></div>':
        '<div class="qinChoices">'+first+last+'</div>')+
      '<div class="qinPost"><button data-qin-all>再听整曲</button><button data-qin-another>换一曲 ↻</button></div></div>';
  }
  function mount({host,frame,s,save,visit}){
    const sound=QinSound.create(),get=sel=>host.querySelector(sel);
    const soundKey=get('[data-play-sound]');
    const pref='atlas-play-quiet';
    try{if(sessionStorage.getItem(pref)==='1')sound.toggle()}catch{}
    let playing=false,whole=false,show=false,disposed=false,wrong=false,assist=false;
    const timers=new Set();
    frame.innerHTML='<section class="qinScene"><div class="qinPoem">'+
      '<div class="qinSmall">演义　·　228 年　西城</div><h1 id="playTitle">空城听琴</h1>'+
      '<p class="qinLine"></p></div></section>'+
      '<section class="qinDesk"><div class="qinScore">'+
        '<div class="qinPiece"><strong></strong><small></small></div><div class="qinNotes" aria-hidden="true"></div>'+
        '<button class="playMain" data-qin-listen>听第一句</button></div>'+
        '<div class="qinBoard" role="group" aria-label="七弦琴，点弦或按数字 1 至 7"></div>'+
        '<div class="qinGuide"><div class="qinCaption" role="status" aria-live="polite"></div>'+
        '<button data-qin-guide aria-pressed="false">跟着光弹</button></div>'+
        '<div class="qinLegend">据《三国演义》第九十五回创作　·　曲调与玩法均为虚构</div></section>'+
      '<div class="qinFinal" hidden></div>';
    const listen=get('[data-qin-listen]'),guide=get('[data-qin-guide]'),caption=get('.qinCaption'),final=get('.qinFinal');
    const board=QinBoard.create(get('.qinBoard'),stroke);
    const stop=()=>{
      for(const timer of timers)clearTimeout(timer);
      timers.clear();
      sound.silence();board.clear();playing=whole=false;
    };
    const later=(ms,f)=>{
      const timer=setTimeout(()=>{timers.delete(timer);if(!disposed)f()},ms);
      timers.add(timer);
    };
    const store=()=>save(s,s.round===3?s.choice?'已听完 · 对读父子之见':'城中有伏兵吗？':'第 '+(s.round+1)+' 句 · '+Qin.movements[s.round][2].slice(0,14)+'…');
    function updateSound(){
      soundKey.textContent=sound.muted?'声音 关':'声音 开';
      soundKey.setAttribute('aria-pressed',!sound.muted);
    }
    function enable(){sound.enable();updateSound()}
    function prompt(msg){
      caption.textContent=msg;
      caption.classList.toggle('warn',wrong);
    }
    function notes(round,now=-1){
      const text=Qin.phrase({...s,round});
      const score=get('.qinNotes');
      score.innerHTML=[...text].map((n,i)=>{
        const hit=!playing&&s.heard&&i<s.step;
        return '<i class="'+(hit?'sounded':now===i?'ringing':'')+'">'+(hit||now===i?n:'')+'</i>';
      }).join('');
    }
    function refresh(message){
      const round=Math.min(2,s.round);
      const [num,name,line]=Qin.movements[round];
      const done=s.round===3;
      final.hidden=!done||whole;
      get('.qinDesk').hidden=!final.hidden;
      if(!final.hidden)final.innerHTML=ending(s);
      get('.qinLine').textContent=done?'三段琴声已过。城上人在等，城下人也在等。':line;
      get('.qinPiece strong').textContent=whole?'全曲 · '+Qin.pieces[s.seed][0]:num+'　'+name;
      get('.qinPiece small').textContent=whole?'三句连奏':'第 '+(round+1)+' / 3 句';
      listen.setAttribute('aria-disabled',playing&&!whole);
      listen.textContent=whole?'收琴':playing?'正在弹奏':s.heard?'重听本句':'听第'+num+'句';
      guide.hidden=whole;guide.disabled=playing;guide.setAttribute('aria-pressed',assist);
      guide.textContent=assist?'关掉提示':'跟着光弹';
      board.hint(s.heard&&!playing&&(assist||show)?Qin.letter(s):0);
      notes(round);
      if(message)prompt(message);
      else if(whole)prompt('再听一遍，三句连成一曲。');
      else if(playing)prompt('先看亮起的弦，听完再拨。');
      else if(s.heard)prompt(assist?'跟着弦上的金光，拨第 '+(s.step+1)+' 音。':s.step?'第 '+s.step+' 音弹对了。接着拨下一根弦。':'轮到你了。按刚才的顺序拨弦。');
      else prompt(s.round?'这一句弹完了，点听下一句。':'先听，再依次拨动亮过的弦。也可按 1 至 7。');
    }
    function demo(all=false){
      if(playing)return;
      enable();stop();wrong=show=false;
      playing=true;whole=all;refresh();
      const rounds=all?[0,1,2]:[s.round];
      let duration=0;
      for(const round of rounds){
        const cues=Qin.score({...s,round},assist&&!all);
        for(const {at,n,i} of cues){
          later(duration+at,()=>{
            notes(round,i);sound.pluck(n);board.strike(n);
            prompt('第 '+(round+1)+' 句　·　第 '+(i+1)+' 音　·　'+QinBoard.silk[n-1]+'弦');
          });
        }
        duration+=cues.at(-1).at+(assist&&!all?1050:760);
      }
      later(duration,()=>{
        playing=whole=false;
        if(!all){s=Qin.listen(s);store()}
        refresh();
        if(all)get('[data-qin-all]')?.focus({preventScroll:true});
      });
    }
    function stroke(n,x){
      if(playing||s.round===3)return;
      enable();sound.pluck(n);
      wrong=s.heard&&Qin.letter(s)!==n;
      board.strike(n,x,wrong);
      if(!s.heard){prompt('试弦　·　'+QinBoard.silk[n-1]+'弦。点「'+listen.textContent+'」开始。');return}
      const next=Qin.play(s,n),prior=s.round;
      s=next;show=wrong;
      store();refresh(wrong?'第 '+(s.step+1)+' 音应拨'+QinBoard.silk[Qin.letter(s)-1]+'弦。再试一次。':'');
      if(s.round===3)get('[data-qin-finish]')?.focus({preventScroll:true});
      else if(prior!==s.round)listen.focus({preventScroll:true});
    }
    soundKey.onclick=()=>{
      sound.toggle();updateSound();
      try{sessionStorage.setItem(pref,sound.muted?'1':'0')}catch{}
      if(!sound.muted&&!playing)sound.pluck(3);
    };
    guide.onclick=()=>{assist=!assist;wrong=show=false;refresh()};
    listen.onclick=()=>{
      if(whole){stop();refresh();return}
      demo();
    };
    final.onclick=e=>{
      const button=e.target.closest('button');
      if(!button)return;
      const d=button.dataset;
      if(d.qinFinish){
        s=Qin.decide(s,+d.qinFinish);store();refresh();
        get('[data-qin-open]')?.focus({preventScroll:true});
      }else if(d.qinOpen==='pair')visit('world=228&pair=诸葛亮.司马懿&when=strings');
      else if(d.qinOpen==='read')visit('world=228&at=xicheng&open=read-95-12');
      else if('qinAnother'in d){
        stop();wrong=show=false;
        s=Qin.start((s.seed+1)%Qin.pieces.length);store();refresh();
        listen.focus({preventScroll:true});
      }else if('qinAll'in d)demo(true);
    };
    const pause=()=>{
      if(!document.hidden)return;
      const interrupted=playing;stop();
      if(interrupted)refresh('已暂停。点听本句，从第一音再来。');
    };
    document.addEventListener('keydown',board.key);
    document.addEventListener('visibilitychange',pause);
    refresh();updateSound();
    const title=get('#playTitle');title.tabIndex=-1;title.focus({preventScroll:true});
    return {challenge:()=>Qin.start(s.seed),dispose(){
      disposed=true;stop();sound.dispose();
      document.removeEventListener('keydown',board.key);
      document.removeEventListener('visibilitychange',pause);
    }};
  }
  root.QinView={mount};
})(globalThis);
