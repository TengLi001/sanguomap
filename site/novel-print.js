// Exact-language fallback for names, titles or phrases outside the edited roster.
// Source ordinals and ranges only. A search term never becomes a new person.
(function(root){
  'use strict';
  function create(data,cn){
    const {spine,entries}=data;
    const normalize=value=>cn(String(value||'').normalize('NFKC').trim());
    function word(q){
      const w=normalize(q);
      return /^\p{Script=Han}{1,16}$/u.test(w)?w:'';
    }
    function unpack(source){
      const text=source.replace(/\s/g,'');
      // Guard against mixing a stale download with a newer printed layout.
      let revision=0;
      for(let i=0;i<text.length;i++)revision=(Math.imul(31,revision)+text.charCodeAt(i))>>>0;
      if(text.length!==data.sourceSize||revision!==data.revision)throw Error('Different edition');
      return spine.map(([start,lengths,spaces])=>{
        const lines=lengths.map(n=>{
          const str=text.slice(start,start+n);start+=n;
          if(str.length!==n)throw Error('Incomplete original');
          return str;
        });
        for(const [i,at,gap] of spaces)lines[i]=lines[i].slice(0,at)+gap+lines[i].slice(at);
        return lines;
      });
    }
    const portable=off=>spine.map((_,i)=>off['reading/'+String(i+1).padStart(3,'0')].paragraphs.map(p=>p.text));
    function offsets(ch){
      const [,lengths,spaces]=spine[ch-1];
      const counts=lengths.slice();
      for(const [i,,gap] of spaces)counts[i]+=gap.length;
      return counts;
    }
    function describe(ch,n,index,length){
      if(!spine[ch-1]||n<1||index<0||length<1||length>48)return null;
      const sizes=offsets(ch);
      if(!sizes[n-1]||index+length>sizes[n-1])return null;
      const abs=sizes.slice(0,n-1).reduce((sum,len)=>sum+len+1,index);
      const part=spine[ch-1][3].find(([start,end])=>start<=abs&&abs+length<=end);
      return {ref:ch+'.'+n,ch,n,index,length,part:part?entries[part[2]][0]:'',key:[ch,n,index,length].join('.')};
    }
    function parse(key){
      if(!/^[1-9]\d{0,2}\.[1-9]\d{0,2}\.\d{1,5}\.[1-9]\d?$/.test(key))return null;
      return describe(...key.split('.').map(Number));
    }
    function match(raw,q,normalized=cn(raw)){
      const wanted=word(q);
      if(!wanted)return;
      const k=normalized.indexOf(wanted);
      if(k<0)return;
      // OpenCC occasionally replaces a non-BMP character with a BMP one.
      // Character counts are invariant in this edition. JS offsets are not.
      let index=k,length=wanted.length;
      if(raw.length!==normalized.length){
        const count=Array.from(normalized.slice(0,k)).length,chars=Array.from(raw);
        index=chars.slice(0,count).join('').length;
        length=chars.slice(count,count+Array.from(wanted).length).join('').length;
      }
      const term=raw.slice(index,index+length);
      return {index,length,term};
    }
    async function index(lines,progress,pause){
      const all=[];
      for(const [i,chapter] of lines.entries()){
        chapter.forEach((raw,k)=>all.push({ch:i+1,n:k+1,raw,simple:cn(raw)}));
        if(i%6===5){progress?.(i+1);if(pause)await pause()}
      }
      const find=q=>{
        const term=word(q),results=[];
        if(!term)return results;
        for(const {ch,n,raw,simple} of all){
          if(!simple.includes(term))continue;
          const hit=match(raw,term,simple);
          const span=describe(ch,n,hit.index,hit.length);
          if(span)results.push({...span,raw,simple,term:hit.term});
        }
        return results;
      };
      // Reopen a run of identical spellings from an edition offset only.
      // Always verify it is the very hit returned for that paragraph.
      let cached;
      find.series=span=>{
        if(!span?.part)return null;
        const raw=lines[span.ch-1]?.[span.n-1];
        if(!raw)return null;
        const term=word(raw.slice(span.index,span.index+span.length));
        if(Array.from(term).length<2)return null;
        if(cached?.term!==term){
          const rows=find(term).filter(p=>p.part);
          cached={term,rows,positions:new Map(rows.map((r,i)=>[r.key,i]))};
        }
        return cached.rows.length>1&&cached.positions.has(span.key)?cached:null;
      };
      return find;
    }
    return {word,unpack,portable,describe,parse,index,match};
  }
  const api={create};
  if(typeof module==='object')module.exports=api;else root.NovelPrint=api;
})(globalThis);
