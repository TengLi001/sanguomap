// Synthesised, not sampled. A short noisy attack gives way to a plucked
// string. Each partial decays differently and bends down a little on release.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.QinSound=api;
})(globalThis,function(){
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
    let context,output,muted=false;
    const buffers=new Map(),links=new Set();
    function enable(){
      if(muted)return;
      try{
        if(!context){
          context=new (window.AudioContext||window.webkitAudioContext)();
          const dry=context.createGain();dry.gain.value=.65;
          const peak=context.createDynamicsCompressor();
          peak.threshold.value=-11;peak.knee.value=10;peak.ratio.value=5;peak.attack.value=.004;
          dry.connect(peak);peak.connect(context.destination);
          // A quiet pair of reflections locates the instrument inside the gate.
          for(const seconds of [.096,.172]){
            const delay=context.createDelay(),tail=context.createGain();
            delay.delayTime.value=seconds;tail.gain.value=.068;
            dry.connect(delay);delay.connect(tail);tail.connect(peak);
          }
          output=dry;
        }
        if(context.state==='suspended')context.resume().catch(()=>{muted=true});
      }catch{muted=true}
    }
    function pluck(n){
      if(muted||!context||!output||context.state==='closed')return;
      if(!buffers.has(n)){
        const raw=waveform(n,context.sampleRate);
        const buf=context.createBuffer(1,raw.length,context.sampleRate);
        buf.getChannelData(0).set(raw);buffers.set(n,buf);
      }
      if(links.size>9){const old=links.values().next().value;old.stop();links.delete(old)}
      const src=context.createBufferSource();
      src.buffer=buffers.get(n);
      src.connect(output);links.add(src);
      src.onended=()=>{src.disconnect();links.delete(src)};
      src.start();
    }
    function silence(){
      for(const link of links)link.stop();
      links.clear();
    }
    function toggle(){muted=!muted;if(muted)silence();else enable();return muted}
    function dispose(){silence();buffers.clear();context?.close().catch(()=>{});output=null}
    return {enable,pluck,toggle,silence,dispose,get muted(){return muted}};
  }
  return {pitches,waveform,create};
});
