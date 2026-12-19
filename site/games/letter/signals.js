// Only this journey's testimony can be shown. Observing the river doesn't
// advance the clock, establish a fact, or write to the player's saved game.
(function(root, factory){
  const api=factory(typeof module==='object'&&module.exports ? require('./engine') : root.LetterGame);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.LetterSignals=api;
})(globalThis, function(E){
  'use strict';
  const routeClues={
    reed:['芦苇滩 · 伤兵','伤兵说有人往哨棚塞改令，跟他昨日听到的不同。'],
    town:['荒集 · 门板','荒集的纸上写“见高灯即进”，下面没有落款。'],
    ridge:['旧哨棚 · 夹条','换防簿里夹着一张纸条，说接应改往新渡。']
  };
  function evidence(s){
    const facts=[['出发营 · 原信','旧柳渡，两盏低灯。信里没有换渡口的命令。']];
    if(s.path.length<3)return facts;
    facts.push(routeClues[s.route]);
    const third=s.path[2];
    if(third==='ask')facts.push(['荒集 · 军士作证','送纸人没有军印，也不肯报营名。']);
    if(third==='ledger')facts.push(['哨棚 · 对过两份字迹','改令比换防簿早一天，两处笔迹不同。']);
    if(third==='guide')facts.push(['船工指路','他嘱咐你到江心后别追高灯。']);
    if(third==='rest'&&s.route==='town')facts.push(['卖粥老妇','她只认得旧渡的低灯，从没见过高灯。']);
    if(s.path[3]==='question')facts.push(['值哨小吏','他没有收到正式改令。']);
    if(s.flags.wrongbank)facts.push(['亲眼所见 · 新渡','高灯下是空哨，旗色也与出发营不同。']);
    return facts;
  }
  function beforeRiver(s){
    if(!s?.ending||!s.path[5])return null;
    const saved=E.save(s);
    const earlier=E.restore({...saved,path:saved.path.slice(0,5)});
    return earlier.node==='river'&&!earlier.ending?earlier:null;
  }
  // Reproduced fragments of the novel, chapter 49, paragraph 19.
  const orders=[
    {who:'凌统',question:'凌统要等什么，才出兵呼应？',answer:'乌林火起',quote:'只看烏林火起，以兵應之',detail:'周瑜让甘宁深入军中举火。凌统见乌林起火才出兵。'},
    {who:'太史慈',question:'太史慈凭什么认出吴侯派来的接应兵？',answer:'红旗',quote:'只看紅旗，便是吳侯接應兵到',detail:'太史慈去黄州阻截援军。红旗是他等的接应信号。'},
    {who:'董袭',question:'董袭从汉川往汉阳去，等的是什么信号？',answer:'白旗',quote:'從漢川殺奔曹操寨中，看白旗接應',detail:'随后受命的潘璋要打着白旗去汉阳接应董袭。'}
  ];
  function order(s){
    const i=['row','bail','highlamp'].indexOf(s.path[5]);
    return i<0?null:orders[i];
  }
  function observe(s,where){
    const trail=evidence(s);
    if(where==='low')return '近水两盏，随浪明灭。'+trail[0][1];
    if(where==='high')return '岸上一盏，挂得很高。'+trail[1][1];
    return '点江上的灯，拿沿途消息比一比。辨灯不耗时。';
  }
  function picture(night){
    const fog=night==='mist',cold=night==='cold';
    const sky=fog?'#49606a':cold?'#17243c':'#122c36',glow=fog?'#adbaac':cold?'#7890a1':'#967f6c';
    let seed=6128;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
    const ridge=(y,amp,color,alpha)=>{
      let d='M-20 170';
      for(let x=-20;x<=826;x+=9){
        const z=Math.sin(x/77)+.6*Math.sin(x/29)+.5*Math.cos(x/19)+.44*random();
        d+='L'+x+' '+Math.round(y+amp*z);
      }
      return `<path d="${d}V164H0Z" fill="${color}" opacity="${alpha}"/>`;
    };
    const lights=(x,y,kind)=>{
      const big=kind==='high';
      const glow=big?75:55;
      let marks='';
      for(let j=0;j<27;j++){
        const dx=Math.round((random()-.5)*(4+j*1.1));
        marks+='M'+(x+dx)+' '+(165+Math.round(j*2.6))+'h'+Math.round(2+random()*(4+j*.48));
      }
      return `<g class="glimmer ${kind}"><circle cx="${x}" cy="${y}" r="${glow}" fill="url(#lanternLight)"/>
        <g transform="translate(${x} ${y}) scale(${big?1.15:.89})">
          <path d="M-8-10H8L4-14H-4ZM-6 9H6V11H-6Z" fill="#422028"/>
          <rect x="-7" y="-9" width="14" height="17" rx="5" fill="#ffad46"/>
          <ellipse rx="4.5" ry="8" fill="#fff8c9"/>
        </g><path d="${marks}" fill="none" stroke="#ffc675" stroke-width="1.6" opacity=".76"/></g>`;
    };
    const ripples=repeat(178,i=>{
      const y=163+Math.floor(random()*88),x=Math.floor(random()*800);
      return 'M'+x+' '+y+'l'+Math.round((y-160)*random()*.55+4)+' -1';
    });
    const pine=repeat(31,i=>{
      const x=Math.round(random()*145)+(i%2?675:-3),y=i%2?137:144;
      return `<path transform="translate(${x} ${y}) scale(${(.21+random()*.57).toFixed(2)})" d="M-15 6L-5-12H-12L-4-30H-9L0-53L9-30H4L14-12H8L18 6Z"/>`;
    });
    return `<svg class="signalArt" viewBox="0 0 800 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="eveningSky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${glow}"/></linearGradient>
        <linearGradient id="blackWater" x2="0" y2="1"><stop stop-color="${fog?'#607977':'#435663'}"/><stop offset="1" stop-color="#0b1a24"/></linearGradient>
        <radialGradient id="lanternLight"><stop stop-color="#fffad5"/><stop offset=".16" stop-color="#ffbd52" stop-opacity=".9"/>
          <stop offset=".4" stop-color="#f1813a" stop-opacity=".35"/><stop offset="1" stop-color="#fc7b26" stop-opacity="0"/></radialGradient>
        <radialGradient id="riverMist"><stop stop-color="#e2e2c7" stop-opacity=".55"/><stop offset="1" stop-color="#d5e1dd" stop-opacity="0"/></radialGradient>
      </defs>
      <path fill="url(#eveningSky)" d="M0 0H800V170H0Z"/>
      <g opacity="${fog?.12:.62}" fill="#d0decd">${repeat(47,()=>`<circle cx="${Math.round(random()*800)}" cy="${Math.round(random()*77)}" r="${random()>.9?1.4:.65}"/>`)}</g>
      ${ridge(85,21,'#132f3e',.45)}${ridge(109,13,'#1e3943',.8)}
      <g fill="url(#riverMist)"><ellipse cx="245" cy="114" rx="454" ry="35"/><ellipse cx="691" cy="86" rx="317" ry="17"/></g>
      ${ridge(135,9,'#152e36',.82)}
      <g fill="#0f252b">${pine}
        <path d="M0 128Q101 120 148 141T330 158H800V165H0Z M644 153L705 132L800 114V165H579Z"/>
        <path d="M95 145V122L112 118L137 119V152ZM82 119Q100 122 117 100Q131 119 151 118L140 125H93ZM658 143V120H690V145ZM644 119Q667 117 673 102Q689 118 703 117L694 123H653Z"/>
      </g>
      <path d="M0 161H800V250H0Z" fill="url(#blackWater)"/>
      <path d="${ripples}" stroke="#a2b5b1" stroke-width="1.3" opacity=".36"/>
      <path d="M160 162H334V157H160ZM207 145V175H211V145ZM305 146V171H309V146ZM220 157V119H242V126H240V121H224V157ZM273 157V120H295V127H293V122H277V157ZM575 158V56H564V68H562V53H584V56H579V158ZM609 151V67H612V151Z" fill="#0b161e"/>
      <path d="M612 71Q637 85 673 69Q661 91 674 99Q647 95 612 89Z" fill="#2e2930"/>
      ${lights(241,136,'low')}${lights(294,137,'low')}${lights(563,78,'high')}
      <g class="drift" opacity="${fog?.95:.42}" fill="url(#riverMist)"><ellipse cx="275" cy="145" rx="401" ry="24"/><ellipse cx="602" cy="180" rx="386" ry="17"/></g>
      <g class="bow"><path d="M276 253L401 201L522 253Z" fill="#0b171e"/>
        <path d="M326 251L401 212L468 251M357 240H439M383 228H417" stroke="#54463c" stroke-width="4" fill="none"/>
        <path d="M375 219Q400 212 427 221L398 198Z" fill="#10171a" stroke="#887053" stroke-width="2"/>
        <path d="M351 233L400 211L455 234" fill="none" stroke="#886e4c" stroke-width="2"/>
      </g>
    </svg>`;
  }
  return {picture,observe,beforeRiver,evidence,order,orders};
});
