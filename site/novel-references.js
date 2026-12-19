// A paragraph concordance. It indexes strings, never meetings or years.
// Dates below apply to the chapter range of an event, not its paragraphs.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NovelReferences=api;
})(globalThis,function(){
  'use strict';
  const unique=items=>[...new Set(items)];
  const encode=name=>Array.from(name,c=>c.codePointAt(0).toString(36).padStart(3,'0')).join('');
  const token=names=>'refs-'+names.map(encode).join('-');
  function create(data,cn){
    const {hits,words}=data;
    const contexts=name=>Object.hasOwn(data.contexts||{},name)?data.contexts[name]:[];
    const context=(name,ch)=>contexts(name).find(([,chapters])=>chapters.includes(ch))?.[0]||'';
    const names=Object.keys(hits).filter(name=>hits[name].length);
    const byCode=new Map(names.map(n=>[encode(n),n]));
    const byForm=new Map(),terms=new Map(),cache=new Map();
    // Convert distinct written forms once. A common name occurs in hundreds of paragraphs.
    const ambiguous=new Set(data.ambiguous||[]);
    const forms=words.map(word=>word.startsWith('姓')||ambiguous.has(cn(word))?null:cn(word));
    for(const name of names){
      const labels=new Set([name,cn(name)]),v=hits[name];
      for(let j=1;j<v.length;j+=2){
        const form=forms[v[j]];
        if(form)labels.add(form);
      }
      for(const label of labels)byForm.set(label,byForm.has(label)&&byForm.get(label)!==name?null:name);
      terms.set(name,[...labels]);
    }
    const normalize=value=>byForm.get(cn(String(value).trim()));
    // The chapter identifies an editorial context, not a date. Old tokens
    // without a chapter still read all spellings across the novel.
    function scope(names,ch){
      if(!Number.isInteger(ch))return null;
      const entries=[];
      for(const n of names){
        const variants=contexts(n),id=variants.findIndex(([,chapters])=>chapters.includes(ch));
        if(id<0)continue;
        const [label,chapters]=variants[id];
        entries.push({name:n,label,chapters,id});
      }
      return entries.length?{ch,entries,label:entries.map(a=>a.label).join(' · '),
        accepts:chapter=>entries.every(a=>a.chapters.includes(chapter))}:null;
    }
    function address(names,ch){
      return token(names)+(scope(names,ch)?'_'+ch:'');
    }
    function read(value){
      const match=/^refs-([a-z0-9]{3,12}(?:-[a-z0-9]{3,12})?)(?:_([1-9]\d{0,2}))?$/.exec(value);
      if(!match)return null;
      const names=match[1].split('-').map(k=>byCode.get(k));
      if(!names.every(Boolean)||new Set(names).size!==names.length)return null;
      const anchor=scope(names,Number(match[2]));
      return match[2]&&!anchor?null:{names,anchor};
    }
    const decode=value=>read(value)?.names||null;
    function rows(name){
      if(!terms.has(name))return new Map();
      if(!cache.has(name)){
        const v=hits[name],list=new Map();
        for(let i=0;i<v.length;i+=2)list.set(v[i],words[v[i+1]]);
        cache.set(name,list);
      }
      return cache.get(name);
    }
    function lookup(names,chapter){
      if(!names?.length||names.length>2||unique(names).length!==names.length)return [];
      const [first,second]=names.map(rows),result=[],anchor=scope(names,chapter);
      for(const [key,word] of first){
        if(second&&!second.has(key))continue;
        const ch=Math.floor(key/1000),n=key%1000;
        if(anchor&&!anchor.accepts(ch))continue;
        result.push({key,ch,n,ref:ch+'.'+n,words:second?[word,second.get(key)]:[word]});
      }
      return result;
    }
    function parse(value){
      const names=value.trim().split(/[\s、,，和与·/＋+&]+/u).filter(Boolean).map(normalize);
      return names.length&&names.length<=2&&names.every(Boolean)&&unique(names).length===names.length?names:null;
    }
    function passages(event,chapters){
      const result=new Map();
      for(const name of unique(event.figures)){
        for(const [key,word] of rows(name)){
          const ch=Math.floor(key/1000),n=key%1000;
          if(!chapters.includes(ch))continue;
          if(!result.has(key))result.set(key,{key,ch,n,ref:ch+'.'+n,names:[],words:[]});
          const entry=result.get(key);
          entry.names.push(name);entry.words.push(word);
        }
      }
      return [...result.values()].sort((a,b)=>a.key-b.key);
    }
    function count(name,ch){
      if(!terms.has(name))return 0;
      return ch&&contexts(name).length?lookup([name],ch).length:hits[name].length/2;
    }
    function line(value,ref){
      const {names,anchor}=read(value)||{};
      if(!names)return;
      const [ch,n]=ref.split('.').map(Number);
      if(anchor&&!anchor.accepts(ch))return;
      const out=names.map(name=>rows(name).get(ch*1000+n));
      if(out.every(Boolean))return out;
    }
    let index;
    function around(ref){
      if(!index){
        index=new Map();
        for(const name of names)for(const key of rows(name).keys()){
          if(!index.has(key))index.set(key,[]);
          index.get(key).push(name);
        }
      }
      return index.get(ref)||[];
    }
    function entry(names,row){
      if(!names||!names.length)return '';
      const n=names.length===1?count(names[0]):lookup(names).length;
      if(!n)return '';
      return row('data-refs="'+token(names)+'"','原著全文',names.join('、')+(names.length>1?' · 同段提及 ':' · 见于 ')+n+' 段');
    }
    return {names,terms,around,contexts,context,parse,normalize,token:address,scope,read,decode,lookup,passages,count,line,entry};
  }

  function extract(raw,words,limit=48){
    words=words.slice(0,2);
    const tokens=words.map(w=>({word:w,start:raw.indexOf(w)})).filter(t=>t.start>=0).sort((a,b)=>a.start-b.start);
    if(!tokens.length)return [];
    if(tokens.length===2&&tokens[1].start+tokens[1].word.length-tokens[0].start+9>limit){
      const halves=tokens.map(t=>extract(raw,[t.word],Math.floor(limit/2)));
      if(halves[0].at(-1)[0]==='…')halves[0].pop();
      return halves.flat();
    }
    const start=Math.max(0,tokens[0].start-9),end=Math.min(raw.length,start+limit),pieces=[];
    let pos=start;
    if(start)pieces.push(['…']);
    for(const {word,start:i} of tokens){
      if(i<pos||i>=end)continue;
      if(i>pos)pieces.push([raw.slice(pos,i)]);
      pieces.push([word,true]);pos=i+word.length;
    }
    if(end>pos)pieces.push([raw.slice(pos,end)]);
    if(end<raw.length)pieces.push(['…']);
    return pieces;
  }
  return {create,token,extract};
});
