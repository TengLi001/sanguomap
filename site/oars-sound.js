// Synthesised membrane, air and water. The score is independent of sound
// and animation. It is always possible to read the result on the boat.
(function(root,factory){
  const api=factory(typeof module==='object'?require('./interlude-sound'):root.InterludeSound);
  if(typeof module==='object')module.exports=api;else root.OarsSound=api;
})(globalThis,function(player){
  'use strict';
  const tau=2*Math.PI;
  function waveform(cue,hz){
    const drum=cue.startsWith('drum'),turn=cue==='turn',length=drum?1.55:turn?1.05:.28;
    const wave=new Float32Array(Math.ceil(hz*length));
    let seed=649,water=0,last=0;
    for(let i=0;i<wave.length;i++){
      const t=i/hz;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;
      const soft=.11*white+.89*last;
      water=water*.965+soft*.035;
      const air=soft-last;
      last=soft;
      let value=0;
      if(drum){
        const phase=68*t+1.3*(1-Math.exp(-29*t));
        value=.48*Math.sin(phase*tau)*Math.exp(-6.3*t)+.28*Math.sin(phase*tau*1.589)*Math.exp(-8*t)+
          .19*Math.sin(phase*tau*2.137)*Math.exp(-12*t)+soft*.59*Math.exp(-34*t);
        value+=air*Math.exp(-40*(t-.53)**2)*.98;
        for(let j=0;j<5;j++){
          const a=t-(.69+j*.047);
          if(a>0)value+=(Math.sin(a*tau*(cue==='drum'?468+j*65:231+j*25))*.06+soft*.46)*Math.exp(-38*a);
        }
        value+=water*.65*Math.exp(-23*(t-.82)**2);
      }else{
        value=(.68*water+.23*soft)*Math.sin(Math.PI*t/length)*(turn?.8+.16*Math.sin(11*t):.41);
      }
      wave[i]=value*Math.min(1,t*300,(length-t)*40);
    }
    return wave;
  }
  return {waveform,create:()=>player.create(waveform)};
});
