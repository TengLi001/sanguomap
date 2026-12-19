// Rebuild panels from local identifiers. A search is a single parent, independent of typing.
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
    const eligible=p=>context().world&&!['desk','read','stars'].some(k=>p.has(k));
    const depth=(p,list=tokens(p))=>list.length+Number(p.has('find'));
    const details=()=>Array.from(drawer.querySelectorAll('#body details'));
    const controls=()=>Array.from(drawer.querySelectorAll('#body input,#body button,#body a,#body select'));
    const lists=()=>Array.from(drawer.querySelectorAll('#body .choiceList'));
    function position(){
      const expanded=details().flatMap((d,i)=>d.open?[i]:[]);
      return {top:drawer.scrollTop,index:controls().indexOf(document.activeElement),expanded,lists:lists().map(list=>list.choiceState?.save())};
    }
    function savePosition(){
      const p=read();
      if(replay||!drawer.open||!eligible(p)||!depth(p))return;
      history.replaceState({...history.state,atlasPoint:position()},'');
    }
    function startFind(q){
      const p=read();
      if(replay||!eligible(p)||drawer.open||p.has('find')||p.has('open'))return;
      p.set('find',q);
      history.pushState({...history.state,atlasSteps:1,atlasPoint:null},'','#'+p);
    }
    function enter(token){
      if(replay)return;
      const p=read(),list=tokens(p);
      if(!eligible(p)||list.length>=limit||depth(p,list)!==context().depth)return;
      savePosition();
      p.set('open',[...list,token].join('.'));
      const steps=(history.state?.atlasSteps||0)+1;
      history.pushState({...history.state,atlasSteps:steps,atlasPoint:null},'','#'+p);
    }
    function restore(p,show){
      if(!eligible(p))return;
      const list=tokens(p);
      if(!depth(p,list))return;
      replay=true;
      try{
        for(const [i,token] of list.entries()){
          if(!show(token,i===list.length-1,list[i-1]))break;
        }
        const at=history.state?.atlasPoint;
        if(at&&drawer.open){
          if(Array.isArray(at.lists))lists().forEach((list,i)=>list.choiceState?.restore(at.lists[i]));
          if(Array.isArray(at.expanded))details().forEach((d,i)=>{d.open=at.expanded.includes(i)});
          controls()[at.index]?.focus({preventScroll:true});
          drawer.scrollTop=at.top;
        }
      }finally{replay=false}
    }
    function leave(all=false){
      const p=read(),list=tokens(p);
      const count=depth(p,list);
      if(!count||!eligible(p)||(!all&&(!list.length||count!==context().depth)))return false;
      const steps=history.state?.atlasSteps;
      if(steps>0&&steps<=count&&steps<history.length&&(!all||steps===count)){
        history.go(all?-steps:-1);
        return true;
      }
      if(all)p.delete('find');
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
      if(!eligible(p)||depth(p,list)!==context().depth||list.at(-1)!==before)return;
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
    return {startFind,enter,restore,leave,trackReader,savePosition,replaceStep};
  }
  // A desktop column may be longer than its map. Carry its scroll offset in
  // the current entry only. A new subject starts at the top, even if it fits
  // the same column. Restoring a shared URL never depends on scroll state.
  function column(element){
    let key='',pending=0,scrolled=false;
    function store(){
      if(!key||pending||!scrolled)return;
      const top=element.scrollTop,prior=history.state?.atlasColumn;
      scrolled=false;
      if(!top&&!prior||prior?.key===key&&prior.top===top)return;
      history.replaceState({...history.state,atlasColumn:top?{key,top}:null},'');
    }
    element.addEventListener('scroll',()=>{scrolled=true},{passive:true});
    element.addEventListener('scrollend',store);
    document.addEventListener('click',store,true);
    document.addEventListener('keydown',store,true);
    return next=>{
      if(next===key)return;
      if(pending)cancelAnimationFrame(pending);
      key=next;scrolled=false;
      const point=history.state?.atlasColumn;
      const top=point?.key===key&&Number.isFinite(point.top)?point.top:0;
      pending=requestAnimationFrame(()=>{
        pending=0;
        if(top||element.scrollTop)element.scrollTop=top;
      });
    };
  }
  return {create,tokens,column};
});
