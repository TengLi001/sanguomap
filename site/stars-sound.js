// Shared by the Web Audio player and the offline film encoder. No remote samples.
(function(root){
 const rate=24000,tau=2*Math.PI;
 function render(cue,index,seconds){
  const pcm=new Float32Array(Math.round(seconds*rate));
  let seed=39047+index*717,low=0,high=0;
  const rng=()=>((seed=seed*16807%2147483647)/1073741824-1);
  const winter=cue.season==='winter',rain=cue.weather==='rain',drums=cue.drum;
  const dark=cue.fall!=null;
  // A low wind and a brighter, slower wash with different noise histories.
  for(let i=0;i<pcm.length;i++){
   const t=i/rate;
   low+=.036*(rng()-low);high+=.28*(rng()-high);
   pcm[i]=low*(.18+.074*Math.sin(t*1.84+index))*(winter?1.42:1)+high*(rain?.085:.026)*(.72+.26*Math.cos(t*3.6));
  }
  function note(at,f,level,decay,drum=false){
   const start=Math.round(at*rate),n=pcm.length-start;
   let gain=level,step=Math.exp(-1/(rate*decay));
   for(let j=0;j<n&&gain>.0001;j++){
    const t=j/rate,x=tau*f*t;
    const sound=drum?Math.sin(x+2.4*(1-Math.exp(-42*t)))+.2*rng()*Math.exp(-28*t):
     Math.sin(x)+.37*Math.sin(x*2.004+.4)+.16*Math.sin(x*3.01)*Math.exp(-3*t);
    pcm[j+start]+=gain*Math.min(1,t*(drum?150:56))*sound;gain*=step;
   }
  }
  const pentatonic=[146.83,164.81,196,220,246.94,293.66,329.63,392,440,493.88,587.33];
  const phrase=cue.notes||[0,4,5,7,4];
  phrase.forEach((p,i)=>{if(p>=0)note(.24+i*1.33,pentatonic[p],i?.108:.148,1.14)});
  if(drums)for(const beat of [.15,1.46,1.87,3.04,4.37,5.71])note(beat,65,.19,.39,true);
  if(dark)note(cue.fall*seconds-.12,587.33,.134,.5);
  for(let i=0;i<pcm.length;i++){
   const t=i/rate;
   const hush=dark?Math.min(1,Math.max(0,(cue.fall*seconds+.65-t)*1.7)):1;
   pcm[i]=Math.tanh(pcm[i]*1.14)*Math.min(1,t*6,(seconds-t)*2.2)*hush;
  }
  return pcm;
 }
 function player(){
  let ctx,node,volume,cache,which=-1,enabled=false;
  function stop(){
   if(!node)return;
   const t=ctx.currentTime;
   volume.gain.setTargetAtTime(0,t,.012);node.stop(t+.055);node=null;
  }
  function play(cue,index,seconds,offset=0){
   stop();if(!enabled||offset>=seconds)return;
   if(which!==index){
    const pcm=render(cue,index,seconds);
    cache=ctx.createBuffer(1,pcm.length,rate);cache.copyToChannel(pcm,0);which=index;
   }
   node=ctx.createBufferSource();volume=ctx.createGain();node.buffer=cache;
   node.connect(volume).connect(ctx.destination);
   volume.gain.value=0;volume.gain.linearRampToValueAtTime(.85,ctx.currentTime+.07);
   node.start(0,offset);
  }
  function toggle(){
   if(!ctx)ctx=new AudioContext();
   enabled=!enabled;
   if(enabled)ctx.resume();else stop();
   return enabled;
  }
  function close(){stop();if(ctx)ctx.close();ctx=cache=null;which=-1;enabled=false}
  return {toggle,play,stop,close,get enabled(){return enabled}};
 }
 const api={rate,render,player};
 if(typeof module==='object')module.exports=api;else root.StarSound=api;
})(globalThis);
