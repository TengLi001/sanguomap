// Keep each borrowed AudioContext tied to the open game, with no automatic
// playback on a shared link or restoration from the reading history.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.InterludeSound=api;
})(globalThis,function(){
  'use strict';
  function create(waveform){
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
          // A quiet pair of reflections locates each sound in the scene.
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
    function play(n){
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
    return {enable,play,toggle,silence,dispose,get muted(){return muted}};
  }
  return {create};
});
