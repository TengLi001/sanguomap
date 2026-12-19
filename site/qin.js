// A literary listening game. All phrases and responses are authored for
// this edition. There is no claim about what was historically played.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.Qin=api;
})(globalThis,function(){
  'use strict';
  // Each of the short pieces has an opening, a variation and a coda.
  const pieces=[
    ['远尘','135','3563','53213'],
    ['松风','354','5465','54213'],
    ['薄暮','653','5323','42543'],
    ['雁回','246','4676','54321'],
    ['溪声','432','3264','23543'],
    ['烟岚','213','1365','65343']
  ];
  const movements=[
    ['一','城门大开','你在城外探路。城门前有人低头洒扫，楼上忽然响起一段琴声。'],
    ['二','尘起山路','前哨不敢再进。司马懿亲自来看，城头的孔明仍在抚琴。'],
    ['三','父子异见','眼前的人一向用兵谨慎。这么安静的城里，会有伏兵吗？']
  ];
  const start=(seed=0)=>({seed:Number.isInteger(seed)&&pieces[seed]?seed:0,round:0,step:0,heard:false,tries:0,choice:0});
  const phrase=s=>pieces[s.seed][1+s.round]||'';
  const letter=s=>+phrase(s)[s.step];
  const listen=s=>s.round===3?s:{...s,heard:true,step:0};
  function play(s,n){
    if(!s.heard||s.round===3||!Number.isInteger(n)||n<1||n>7)return s;
    if(letter(s)!==n)return {...s,tries:Math.min(99,s.tries+1)};
    if(s.step+1<phrase(s).length)return {...s,step:s.step+1};
    return {...s,step:0,round:s.round+1,heard:false};
  }
  function decide(s,v){
    return s.round===3&&(v===1||v===2)?{...s,choice:v}:s;
  }
  function code(s){
    return [s.seed,s.round,s.step,+s.heard,s.choice,s.tries].join('');
  }
  function read(value){
    if(typeof value!=='string'||!/^[0-5][0-3][0-4][01][012](0|[1-9]\d?)$/.test(value||''))return null;
    const [seed,round,step,heard,choice]=value.split('').map(Number);
    const s={seed,round,step,heard:!!heard,choice,tries:+value.slice(5)};
    if((step&&!heard)||(round===3?heard:choice||step>=phrase(s).length))return null;
    return s;
  }
  // The clock controls only the demonstration. Answer at any pace.
  function score(s,slow){
    let at=160;
    return [...phrase(s)].map((n,i)=>{
      const cue={n:+n,i,at};at+=(slow?1090:720)*(i===1&&s.round===2?1.36:1);
      return cue;
    });
  }
  return {pieces,movements,start,listen,play,decide,phrase,letter,code,read,score};
});
