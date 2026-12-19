// Only identifiers travel in a link. Rebuild each panel from local data on reload.
// Scroll/focus live in the current browser history entry, never in shared URLs.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.AtlasTrail=api;
})(globalThis,function(){
  const limit=10;
  function tokens(params){
    const path=params.get('open')||'';
    if(!path||path.length>360)return [];
    const list=path.split('.');
    return list.length<=limit&&list.every(t=>/^[a-z][a-zA-Z0-9_-]{0,34}$/.test(t))?list:[];
  }
  function create(drawer,context){
    let replay=false;
    const read=()=>new URLSearchParams(location.hash.slice(1));
    const eligible=p=>context().world&&!['find','desk','read','stars'].some(k=>p.has(k));
    const controls=()=>Array.from(drawer.querySelectorAll('#body input,#body button,#body a,#body select'));
    function position(){
      return {top:drawer.scrollTop,index:controls().indexOf(document.activeElement)};
    }
    function savePosition(){
      const p=read();
      if(replay||!drawer.open||!eligible(p)||!tokens(p).length)return;
      history.replaceState({...history.state,atlasPoint:position()},'');
    }
    function enter(token){
      if(replay)return;
      const p=read(),list=tokens(p);
      if(!eligible(p)||list.length>=limit||list.length!==context().depth)return;
      savePosition();
      p.set('open',[...list,token].join('.'));
      const depth=(history.state?.atlasSteps||0)+1;
      history.pushState({...history.state,atlasSteps:depth,atlasPoint:null},'','#'+p);
    }
    function restore(p,show){
      if(!eligible(p))return;
      const list=tokens(p);
      if(!list.length)return;
      replay=true;
      try{
        for(const [i,token] of list.entries()){
          if(!show(token,i===list.length-1,list[i-1]))break;
        }
        const at=history.state?.atlasPoint;
        if(at&&drawer.open){
          controls()[at.index]?.focus({preventScroll:true});
          drawer.scrollTop=at.top;
        }
      }finally{replay=false}
    }
    function leave(all=false){
      const p=read(),list=tokens(p);
      if(!list.length||!eligible(p)||(!all&&list.length!==context().depth))return false;
      const steps=history.state?.atlasSteps;
      if(steps>0&&steps<=list.length&&steps<history.length&&(!all||steps===list.length)){
        history.go(all?-steps:-1);
        return true;
      }
      if(all||list.length===1)p.delete('open');
      else p.set('open',list.slice(0,-1).join('.'));
      history.replaceState({...history.state,atlasSteps:0,atlasPoint:null},'','#'+(p.toString()||'world=208'));
      return false;
    }
    function follow(ref){
      // A deep link to a full chapter has no parent trail.
      const initial=read();
      if(!initial.has('open')&&initial.has('read')&&context().world&&
          !initial.has('stars')&&!initial.has('desk')&&initial.get('read')!==ref){
        initial.set('read',ref);
        history.replaceState(history.state,'','#'+initial);
        return;
      }
      const p=read(),list=tokens(p);
      if(!eligible(p)||!list.at(-1)?.startsWith('read-')||!drawer.open)return;
      const next='read-'+ref.replace('.','-');
      if(next===list.at(-1))return;
      list[list.length-1]=next;p.set('open',list.join('.'));
      history.replaceState(history.state,'','#'+p);
    }
    function replaceStep(before,next){
      const p=read(),list=tokens(p);
      if(!eligible(p)||list.length!==context().depth||list.at(-1)!==before)return;
      list[list.length-1]=next;
      p.set('open',list.join('.'));
      history.replaceState({...history.state,atlasPoint:null},'','#'+p);
    }
    function trackReader(){
      let origin=location.hash;
      return ref=>{
        // The outgoing room may still finish a scroll after history traversal.
        if(location.hash!==origin)return;
        follow(ref);
        origin=location.hash;
      };
    }
    return {enter,restore,leave,trackReader,savePosition,replaceStep};
  }
  return {create,tokens};
});
