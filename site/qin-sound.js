// Synthesised, not sampled. A short noisy attack gives way to a plucked
// string. Each partial decays differently and bends down a little on release.
(function(root,factory){
  const api=factory(typeof module==='object'?require('./interlude-sound'):root.InterludeSound);
  if(typeof module==='object')module.exports=api;else root.QinSound=api;
})(globalThis,function(player){
  'use strict';
  const pitches=[98,110,130.815,146.83,164.81,196,220];
  const tau=2*Math.PI;
  function waveform(n,sampleRate){
    const f=pitches[n-1],length=Math.ceil(sampleRate*3.2),out=new Float32Array(length);
    let seed=n;
    // A two-point recurrence avoids an inner loop over sin() and exp()
    // while playing. A tiny sharp initial mode models the pick transient.
    function mode(hz,amount,decay,detune=0){
      const step=tau*hz/sampleRate,loss=Math.exp(-decay/sampleRate);
      const delta=2*Math.cos(step)*loss,square=loss*loss;
      let a=0,b=Math.sin(step)*amount;
      const count=Math.min(length,Math.ceil(8*sampleRate/decay));
      for(let i=0;i<count;i++){
        out[i]+=a;
        const next=delta*b-square*a;
        a=b;b=next;
      }
      if(detune)mode(hz*1.0065,detune,decay+13);
    }
    for(let i=1;i<29;i++){
      const gain=.36*Math.sin(Math.PI*i*.183)/(i**.89);
      mode(f*i*Math.sqrt(1+.000025*i*i),gain,1.36+i*.44,gain*.22);
    }
    mode(f*1.003,.083,1.55);
    mode(f*2.004,.091,2.22);
    mode(f*3.011,.060,2.65);
    mode(f*5.996,.042,3.68);
    mode(f*7.013,.046,6.3);
    mode(f*9.07,.04,9.2);
    mode(196,.011,1.5);mode(392,.008,1.8);
    mode(197,.051,23);mode(385,.068,15);mode(668,.038,16);
    let last=0;
    for(let i=0;i<length;i++){
      if(i<sampleRate*.048){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        last=last*.73+.27*(seed/4294967296-.5);
        out[i]+=.30*last*(1-i/(sampleRate*.048));
      }
      out[i]*=Math.min(1,i/(sampleRate*.003),(length-i)/(sampleRate*.04))*.72;
    }
    return out;
  }
  function create(){
    const sound=player.create(waveform);
    sound.pluck=sound.play;
    return sound;
  }
  return {pitches,waveform,create};
});
