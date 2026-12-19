// Nine hand-drawn tokens, all decorative. Their names, counts and actions are
// always printed separately so the illustrations can never hide game state.
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./engine'):root.MarketGame);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MarketGoods=api;
})(globalThis,function(E){
  const silk='#d8b47a',linen='#fff3d4',hemp='#ba874d',red='#a7462d',pine='#38604c',brown='#765034';
  const path=(fill,d,stroke='#4a3828',width=1.6)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const ink=(d,stroke='#684a31',width=1.2)=>path('none',d,stroke,width);
  const repeat=(count,f)=>Array.from({length:count},(_,i)=>f(i)).join('');
  const drawings={
    salt:path('#eedabd','M34 22L28 9Q35 14 43 6L50 10L58 8L53 23Q75 49 63 62Q46 70 21 62Q9 48 34 22Z')+
      path('#caa577','M20 56Q61 65 54 26Q74 51 62 61Q31 70 20 56Z','none')+
      ink('M28 36L38 22L34 13M49 24L54 33M48 21L49 14M26 54Q36 61 52 54')+
      path(red,'M31 20L53 18L54 24L32 25Z')+ink('M43 23Q19 14 23 25Q26 30 43 22Q64 13 64 22Q61 27 44 22L58 35',red,2)+
      path(linen,'M30 42L41 30L54 41L42 53Z','#b78f58')+ink('M38 39H46M37 43H47M42 36V46',red,1.5),
    needle:'<g transform="rotate(22 42 36)">'+path('#ede3b9','M29 13L55 8L62 55L31 60Z')+
      repeat(5,i=>{const x=29+i*6;return path('#afbdb3',`M${x} 12q0 -7 3 -6q3 1 0 7l1 48Z`,'#344847',1.1)+ink(`M${x+2} 9v2`,'#fff')})+
      path('#a4402b','M25 27L62 25L62 34L26 36Z')+ink('M25 29L61 33M25 34L62 28','#e6b874')+
      ink('M45 31Q65 20 64 13Q59 9 55 19Q51 33 45 31Q22 19 13 28Q10 39 34 34Q22 41 14 55',red,2)+'</g>',
    basket:path('none','M23 37C19-6 65-6 62 37',brown,5)+ink('M23 37C19-6 65-6 62 37',silk,2)+
      path('#895f3b','M9 29Q42 17 75 29L70 40H17Z')+
      path('#ca9455','M10 30Q44 40 74 30L64 59Q42 69 20 59Z')+
      repeat(9,i=>ink(`M${14+i*7} ${i<2||i>6?32:35}L${22+i*5} ${i<2||i>6?58:62}`,'#775232',1.5))+
      repeat(4,i=>ink(`M${14+i*2} ${36+i*6}q${28-i*2} 12 ${56-i*4} 0`,i%2?'#8e572e':'#ebc580',2.5))+
      ink('M9 30Q43 42 75 30','#593e28',5)+ink('M9 29Q43 41 75 29','#f2c98a',2),
    herb:repeat(6,i=>`<g transform="rotate(${i*21-53} 43 37)">${path(i%2?pine:'#859353','M43 40Q25 19 43 3Q55 17 43 40Z','#35482a')}${ink('M43 40V10M43 25L38 18M43 20L47 16','#d6c986')}</g>`)+
      path('#c9985c','M15 33L43 26L69 34L65 56L42 65L18 58Z')+path('#f1d291','M15 33L43 26L69 34L41 44Z')+
      ink('M41 44L42 65M29 29L55 39L54 60M56 30L28 39L30 61',brown,2)+ink('M29 35Q15 21 34 28L49 40L65 46',red,2),
    cloth:path('#c6b392','M10 47L31 20L72 24L60 58L37 66L10 59Z')+
      path('#fff5d6','M9 41L27 19L72 26L55 49L37 57L10 52Z')+
      path('#e3d2b4','M15 30L42 9L72 19L51 42L14 36Z')+ink('M10 48L36 54L54 47M25 31L44 14L63 19M15 55L36 61L56 53','#aa9c7d')+
      path('#b76448','M31 8L51 14L40 26L20 34L37 37L49 28L56 15L38 11Z')+
      path('#f0e3bf','M35 7Q28 7 28 16Q29 22 63 31Q76 36 76 25Q78 18 67 16Z')+
      path('#d3bb91','M68 17C75 16 78 28 69 30C60 31 60 17 68 17Z')+ink('M68 21Q73 21 69 26Q65 26 68 21'),
    thread:path('#a06837','M23 13Q42 6 62 13L59 18L25 19ZM22 53L61 53L64 59Q42 66 19 59Z')+
      path('#d6a766','M29 17H55L58 56H26Z')+
      repeat(13,i=>ink(`M${24+i%4} ${20+i*2.7}q17 ${i%2?-5:6} ${31+i%4} ${i%2?-1:2}`,i%2?'#8f592d':'#f1d08c',2))+
      ink('M26 21Q62 32 65 45T74 63Q79 56 70 49M26 48L54 22','#8b542f',2),
    shoes:repeat(2,i=>`<g transform="translate(${i*32+26} ${i*4+34}) rotate(${i?-3:15})">
      ${path('#d4ad6a','M-11 17Q-20-8-12-22Q1-35 11-23Q17-14 10 17Q9 30-2 28Q-11 27-11 17Z')}
      ${repeat(10,k=>ink(`M${-10+(k>7?3:0)} ${-21+k*4.5}l${k>7?13:20} 2`,'#98713e',2.2))}
      ${ink('M-12-15L10 10M12-15L-10 11M-12-2L12-2',brown,4)}
      ${ink('M-12-15L10 10M12-15L-10 11M-12-2L12-2','#f6d48a',1.7)}
    </g>`),
    toy:ink('M35 44L34 60M46 44L49 60M25 60H58',brown,3)+
      path('#cc8144','M60 28L76 23L63 34L73 39L54 41Q44 54 29 48Q19 44 19 32L9 27L19 24Q18 11 29 10Q39 8 41 22Q51 33 60 28Z')+
      path('#eab568','M20 27Q33 22 35 38L46 46Q29 56 22 41Z','none')+
      path('#a84428','M9 27L20 23L20 31Z')+
      path(pine,'M37 29Q43 23 65 10L57 30L43 42Q28 41 37 29Z')+
      ink('M39 33L59 17M45 35L56 26','#d5b67a',1.5)+
      '<circle cx="28" cy="20" r="3" fill="#291e1a"/><circle cx="41" cy="33" r="3.6" fill="#edc179" stroke="#614425"/>',
    fish:repeat(2,i=>`<g transform="translate(${i*27+29} ${i*3+36}) rotate(${i?-11:11})">
      ${path('#b99a64','M0-23L-10-31L-4-18Q-23 5 0 27Q17 13 5-17L11-30Z')}
      ${path('#e8c991','M1-18Q11-5 1 23Q15 9 1-18Z','none')}
      ${repeat(5,k=>ink(`M-7 ${k*4-11}q6 6 13 0`,'#836044'))}
      ${ink('M-8 11Q0 18 7 11')}<circle cx="-2" cy="18" r="2.2" fill="#332919"/>
    </g>`)+ink('M24 14Q39 1 59 14L62 19M21 17L29 12M55 12L65 18',red,1.7)
  };
  function image(id){
    return `<svg class="goodsArt" viewBox="0 0 84 72" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="42" cy="63" rx="32" ry="5" fill="#663f22" opacity=".1"/>${drawings[id]||''}</svg>`;
  }
  function swap(s){
    if(!s.ending||!s.traded.includes('wood'))return null;
    const choice=s.actions.includes('trade:wood:toy')?'shoes':'toy';
    let state=E.create();
    // A pair of shoes made later in the day may still fund an earlier fish
    // exchange. Keep deferred errands, and retry when their inputs appear.
    let waiting=s.actions.filter(id=>id!=='finish').map(id=>id.startsWith('trade:wood:')?'trade:wood:'+choice:id);
    let reordered=false;
    while(waiting.length){
      const allowed=new Set(E.options(state).map(o=>o.id));
      const i=waiting.findIndex(id=>allowed.has(id));
      if(i<0)break;
      reordered ||= i>0;
      state=E.act(state,waiting.splice(i,1)[0]);
    }
    return {state,choice,skipped:waiting,reordered:reordered&&waiting.length===0};
  }
  function stalls(s,id){
    return E.STALLS.filter(t=>!s.traded.includes(t.id)&&t.want===id);
  }
  function nextSelection(s,pref){
    const available=Object.keys(s.bag).filter(k=>s.bag[k]>0);
    const useful=id=>s.bag[id]>0&&(stalls(s,id).length>0||E.NEEDS.some(n=>!s.helped.includes(n.id)&&n.want===id));
    if(useful(pref))return pref;
    return available.find(useful)||available[0]||null;
  }
  function farewell(s){
    if(!s.ending)return null;
    const helped=id=>s.helped.includes(id);
    const last=E.NEEDS.find(n=>n.id===s.helped.at(-1));
    const goods=Object.keys(s.bag).filter(k=>s.bag[k]>0).map(k=>E.GOODS[k]);
    const title=s.helped.length===0?'一担货，原路回去':
      s.helped.length===2?helped('child')?(helped('elder')?'木鸟与一碗粥':'木鸟和药包'):'药包与一碗粥':s.ending.title;
    const later=s.helped.length===3?'小集快散了。走到街口时，你听见身后三声招呼。':
      !helped('child')&&s.actions.includes('trade:wood:shoes')?
      '木作叔开始收摊，孩子还在摊前，拿手指描着那只木鸟的翅膀。':
      '肩上还有'+goods.join('、')+'。你把没走完的路留到下回赶集。';
    return {...s.ending,title,text:(last?.after||'摊主们正把货收进筐里。')+later};
  }
  return {image,stalls,swap,nextSelection,farewell};
});
