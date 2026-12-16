// Original pentatonic score. A short decay means pausing or seeking never queues old notes.
const music=(()=>{
  const key=document.getElementById('sound');
  let audio,bus,bed,on=false,mark=-1;
  function prepare(){
    audio=new AudioContext();bus=audio.createGain();bus.gain.value=0;bus.connect(audio.destination);
    const n=audio.sampleRate*5,noise=audio.createBuffer(1,n,audio.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<n;i++)samples[i]=Math.random()*2-1;
    bed=audio.createBufferSource();bed.buffer=noise;bed.loop=true;
    const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=490;
    const swell=audio.createGain();swell.gain.value=.14;
    bed.connect(filter).connect(swell).connect(bus);bed.start();
  }
  function note(freq,weight,decay){
    for(const harmonic of [1,2,3.01]){
      const o=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime;
      o.frequency.value=freq*harmonic;
      gain.gain.setValueAtTime(.0001,at);
      gain.gain.exponentialRampToValueAtTime(weight/harmonic**2,at+.033);
      gain.gain.exponentialRampToValueAtTime(.0001,at+decay);
      o.connect(gain).connect(bus);o.start(at);o.stop(at+decay+.02);
    }
  }
  function mute(){
    if(bus)bus.gain.setTargetAtTime(0,audio.currentTime,.028);
    mark=-1;
  }
  function sync(t){
    if(!on||!audio)return;
    const step=Math.floor(t/.75);
    if(mark===step)return;
    mark=step;
    bus.gain.setTargetAtTime((1-smooth(87,90,t))*.63,audio.currentTime,.12);
    if(t>72&&t<76)return;
    const fast=t>=40&&t<62;
    if(step%2&&!fast)return;
    const pitches=[0,7,12,14,19,16,12,9,7,4,7,12,9,7,2,0];
    const f=146.83*2**(pitches[(fast?step:step/2)%pitches.length]/12);
    if(step%8===0)note(73.415,.132,4.7);
    note(f*(t>68&&t<73?2:1),fast?.079:.102,fast?1.22:3.4);
  }
  key.onclick=async()=>{
    try{
      if(!audio)prepare();
      await audio.resume();on=!on;
      key.setAttribute('aria-pressed',on);key.textContent=on?'有声':'静音';
      if(!on)mute();else if(playing)sync(t);
    }catch{key.textContent='无音频';key.disabled=true}
  };
  window.addEventListener('pagehide',()=>{if(audio&&audio.state!=='closed')audio.suspend()});
  return {sync,mute,close:()=>audio?.close(),resume:()=>{if(on)audio.resume()}};
})();
