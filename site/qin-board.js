// Fixed bridges with an elastic displacement curve. The seven native controls
// cover the entire playing surface, including the space between two strings.
(function(root){
  'use strict';
  const silk=['一','二','三','四','五','六','七'];
  const marks=[1/8,1/6,1/5,1/4,1/3,2/5,.5,3/5,2/3,3/4,4/5,5/6,7/8];
  function create(board,stroke){
    const pearl=marks.map((v,i)=>'<i style="left:'+v*100+'%" class="'+(i===6?'center':'')+'"></i>').join('');
    board.innerHTML='<div class="qinLacquer" aria-hidden="true"></div><div class="qinPearls" aria-hidden="true">'+pearl+'</div>'+
      '<div class="qinStrings">'+silk.map((n,i)=>'<button type="button" class="qinString" data-string="'+(i+1)+'" aria-keyshortcuts="'+(i+1)+'" aria-label="第'+n+'弦，键盘 '+(i+1)+'">'+
        '<span aria-hidden="true">'+(i+1)+'</span><svg aria-hidden="true" viewBox="0 -20 800 40" preserveAspectRatio="none"><path d="M0 0H800" style="stroke-width:'+(1.8-i*.125)+'"/></svg><i aria-hidden="true"></i>'+
      '</button>').join('')+'</div>';
    const buttons=[...board.querySelectorAll('[data-string]')];
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    const vibrating=new Map();
    let ticket;
    function frame(now){
      for(const [key,string] of vibrating){
        const {t0,at,b,path}=string;
        const t=Math.max(0,now-t0)/1000;
        if(t>.56){
          path.setAttribute('d','M0 0H800');b.classList.remove('plucked','offNote');
          vibrating.delete(key);continue;
        }
        if(reduced.matches)continue;
        const k=10*Math.exp(-t*6.8);
        let line='M0 0';
        for(let i=1;i<=28;i++){
          const x=i/28;
          const deflection=Math.sin(Math.PI*x)*Math.sin(at*Math.PI)*Math.cos(t*87)+
            Math.sin(Math.PI*x*2)*Math.sin(at*Math.PI*2)*Math.cos(t*174)*.38+
            Math.sin(Math.PI*x*3)*Math.sin(at*Math.PI*3)*Math.cos(t*261)*.16;
          line+='L'+(x*800).toFixed(1)+' '+(k*deflection).toFixed(2);
        }
        path.setAttribute('d',line);
      }
      ticket=vibrating.size?requestAnimationFrame(frame):0;
    }
    function strike(n,pos=.68,bad=false){
      const b=buttons[n-1],path=b.querySelector('path');
      b.style.setProperty('--pluck',pos*100+'%');
      b.classList.add('plucked');
      b.classList.toggle('offNote',bad);
      vibrating.set(n,{b,path,at:pos,t0:performance.now()});
      if(!ticket)ticket=requestAnimationFrame(frame);
    }
    function clear(){
      cancelAnimationFrame(ticket);ticket=0;
      for(const {b,path} of vibrating.values()){
        path.setAttribute('d','M0 0H800');b.classList.remove('plucked','offNote');
      }
      vibrating.clear();
    }
    function hint(n){
      buttons.forEach((b,i)=>b.classList.toggle('nextNote',i===n-1));
    }
    function key(e){
      if(!/^[1-7]$/.test(e.key)||e.target.matches('input,textarea')||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
      e.preventDefault();stroke(+e.key);
    }
    buttons.forEach((b,i)=>{
      b.onclick=e=>{
        const {left,width}=b.querySelector('svg').getBoundingClientRect();
        stroke(i+1,e.detail===0?.68:Math.max(.04,Math.min(.96,(e.clientX-left)/width)));
      };
    });
    return {strike,hint,key,clear};
  }
  root.QinBoard={create,silk};
})(globalThis);
