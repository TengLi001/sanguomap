// The limits of an edited selection and the limits of a name concordance
// answer different questions. Never read a place of mention as an itinerary.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.PersonEnds=api;
})(globalThis,function(){
  'use strict';
  function query(raw,normalize){
    const m=raw.normalize('NFKC').replace(/[\s?？。]/g,'').match(/^(?:原著中|书中)?(\p{Script=Han}{1,10}?)(?:在(?:原著|书|演义)中)?(最早|第一次|首次|初次|末次|最后)(?:一次)?(?:出场|出现|登场|在场|被提到|被提及|露面)?(?:在(?:哪里|哪儿|何处|哪一回|第几回)|在哪里出现|在哪|一幕|一段)?$/u);
    if(!m)return;
    const name=normalize(m[1]);
    if(!name)return;
    return {name,side:['末次','最后'].includes(m[2])?'last':'first'};
  }
  function create({model,thread,references,book}){
    const codes=new Map(),cache=new Map();
    for(const name of book.byName.keys())codes.set(references.token([name]).slice(5),name);
    function data(name){
      if(!book.byName.has(name))return null;
      if(cache.has(name))return cache.get(name);
      const code=references.token([name]).slice(5),who=model.byName.get(name),scenes=[];
      if(who)for(const s of model.scenes){
        const g=s.roles.get(who);
        if(!g)continue;
        const a=thread.anchor(s,g);
        if(!a.physical&&!a.reported)continue;
        const [ch,n]=g.ref.split('.').map(Number);
        scenes.push({...a,who,ch,n,ref:g.ref,key:ch*1000+n});
      }
      scenes.sort((a,b)=>a.key-b.key||a.scene.order-b.scene.order);
      const mentions=references.lookup([name]);
      const sets=references.contexts(name);
      const contexts=(sets.length?sets:[['',null]]).map(([label,chapters],i)=>{
        const includes=a=>!chapters||chapters.includes(a.ch);
        return {id:i,label,mentions:mentions.filter(includes),scenes:scenes.filter(a=>a.physical&&includes(a)),reports:scenes.filter(a=>a.reported&&includes(a))};
      });
      const value={name,code,contexts};
      cache.set(name,value);
      return value;
    }
    function entry(name,side='last',id){
      const list=data(name);
      if(!list||!['last','first'].includes(side))return null;
      const context=list.contexts[id??0];
      if(!context)return null;
      const multiple=list.contexts.length>1;
      const token=side+'-'+list.code;
      if(multiple&&id===undefined)return {...list,side,token};
      const pos=side==='last'?-1:0;
      const scene=context.scenes.at(pos),mention=context.mentions.at(pos);
      if(!scene&&!mention)return null;
      const report=side==='last'?context.reports.at(-1):null;
      return {...list,side,token:token+(multiple?'-'+context.id:''),context,scene,mention,report};
    }
    function decode(token){
      const code=/^(first|last)-([a-z0-9]{3,27})(?:-([0-9]))?$/.exec(token||'');
      if(!code)return null;
      const value=entry(codes.get(code[2]),code[1],code[3]===undefined?undefined:+code[3]);
      return value?.token===token?value:null;
    }
    function quote(state,ref){
      if(!state?.context)return;
      if(state.report?.ref===ref)return state.report.g.quote;
      if(state.scene?.ref===ref){
        const quote=state.scene.g.quote;
        const word=state.mention?.ref===ref&&state.mention.words[0];
        return word&&!quote.includes(word)?[quote,word]:quote;
      }
      if(state.mention?.ref===ref)return state.mention.words[0];
    }
    return {entry,decode,quote};
  }
  return {query,create};
});
