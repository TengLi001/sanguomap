// Rebuild the concordance from the checked-in edition. Neither a scene nor a
// year is inferred here. Only literal strings in a numbered paragraph survive.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const at=file=>path.join(root,file);
const cn=require('../site/vendor/opencc/reader').Converter({from:'t',to:'cn'});
const edition=require('../site/data/reading/index.json');
const links=require('../site/data/reading/event-links.json');
const {witnesses,limited,contexts}=require('./original-spellings.cjs');
const {aliases}=require('../site/search-engine');
const {readings:extra,introductions:spelling}=require('./original-terms.cjs');
global.window={};require('../site/data');require('../site/editorial').correct(window.SANGUO_DATA);
const {locations,events}=window.SANGUO_DATA;
const annual=require('../site/year-people').create(require('../site/data/annual.json'),locations);
const model=require('../site/stars-model').create(require('../site/stars-data'),events);
const unique=x=>[...new Set(x)];
const sources=unique([...events.flatMap(e=>e.figures),...model.byName.keys(),...annual.people.keys()]);
const vocabulary=unique([...sources,...Object.keys(extra),...witnesses.map(w=>w.name)]);
// Collective actors, titles and shared family names require context. Keep
// ambiguous personal names as text searches only; never assign these to a life.
const skip=new Set(['汉军','汉廷','蜀军','吴军','洛阳百姓','徐州百姓','洛阳人','牧童','督邮','李氏','押狱妻','吴押狱']);
const library=new Map(edition.chapters.map(c=>[c.number,require(at('site/data/reading/'+String(c.number).padStart(3,'0')+'.json'))]));
function discover(){
  const lines=[];
  const form=/姓([\p{Script=Han}]{1,2})，?名([\p{Script=Han}]{1,2})，?字([\p{Script=Han}]{1,2})(?=[，。；：])/gu;
  for(const [chapter,data] of library)for(const [i,{text}] of data.paragraphs.entries()){
    for(const [literal,surname,given,style] of text.matchAll(form)){
      const normalized=cn(surname+given);
      const name=spelling[normalized]||vocabulary.find(n=>cn(n)===normalized)||normalized;
      lines.push({name,style:cn(style),ref:chapter*1000+i+1,literal});
    }
  }
  return lines;
}
function compile(){
  const introductions=discover();
  for(const {name,ref} of witnesses){
    const p=library.get(Math.floor(ref/1000))?.paragraphs[ref%1000-1];
    if(!p||!cn(p.text).includes(name))throw Error('Unknown spelling '+name+' at '+ref);
  }
  const names=unique([...vocabulary,...introductions.map(a=>a.name)]).filter(n=>!skip.has(n));
  const candidates=new Map(),ambiguous=new Set();
  function add(term,name){
    const simple=cn(term);
    if(simple.length<2||!names.includes(name))return;
    if(candidates.has(simple)&&candidates.get(simple)!==name)ambiguous.add(simple);
    else candidates.set(simple,name);
  }
  // Block ambiguous courtesy names even if only one side has a curated alias.
  const styles=new Map();
  for(const p of model.people.values())if(p.style){
    if(styles.has(p.style))ambiguous.add(cn(p.style));
    styles.set(p.style,p.name);
  }
  for(const p of introductions){
    if(styles.has(p.style)&&styles.get(p.style)!==p.name)ambiguous.add(p.style);
    styles.set(p.style,p.name);
  }
  for(const name of names){
    for(const word of [name,...aliases[name]||[],...extra[name]||[]])add(word,name);
  }
  for(const word of ambiguous)candidates.delete(word);
  const checked=new Map();
  for(const [term,contexts] of Object.entries(limited)){
    candidates.delete(term);
    const selected=new Map();
    for(const [loc,name] of Object.entries(contexts)){
      const [ch,n]=loc.split('.').map(Number);
      const raw=library.get(ch)?.paragraphs[n-1]?.text;
      if(!names.includes(name)||!raw||!cn(raw).includes(term))throw Error('Bad local alias '+term+' '+loc);
      selected.set(ch*1000+n,name);
    }
    checked.set(term,selected);
    if(new Set(selected.values()).size>1)ambiguous.add(term);
  }
  const dictionary=[...candidates.keys(),...checked.keys()].sort((a,b)=>b.length-a.length);
  if(dictionary.some(w=>!/^\p{Script=Han}+$/u.test(w)))throw Error('Unreviewed term');
  const regex=new RegExp(dictionary.join('|'),'gu');
  const hits=Object.fromEntries(names.map(n=>[n,[]]));
  const forms=Object.fromEntries(names.map(n=>[n,[]]));
  const words=[],ids=new Map(),paragraphs=new Map(),occurrences=[];
  let total=0;
  for(const [chapter,data] of library){
    if(data.edition!==edition.edition)throw Error('Edition mismatch');
    for(const [i,{text}] of data.paragraphs.entries()){
      total++;
      const ref=chapter*1000+i+1,simple=cn(text);
      const found=new Map();
      for(const match of simple.matchAll(regex)){
        const word=match[0],name=candidates.get(word)||checked.get(word)?.get(ref);
        if(!name)continue;
        let index=match.index,literal=text.slice(index,index+word.length);
        if(cn(literal)!==word){
          const start=Array.from(simple.slice(0,match.index)).length;
          index=Array.from(text).slice(0,start).join('').length;
          literal=Array.from(text).slice(start,start+Array.from(word).length).join('');
        }
        if(cn(literal)!==word)throw Error('Normalization changed offset '+ref+' '+word);
        occurrences.push({ref,index,literal,name});
        // A longer surname must win over a contained personal name.
        // Prefer the actual name when a byname and a name occur together.
        if(!found.has(name)||word===cn(name))found.set(name,literal);
      }
      for(const a of introductions)if(a.ref===ref){
        if(!found.has(a.name))found.set(a.name,a.literal);
        occurrences.push({ref,index:text.indexOf(a.literal),literal:a.literal,name:a.name});
      }
      if(!found.size)continue;
      paragraphs.set(ref,[...found.keys()]);
      for(const [name,literal] of found){
        if(!ids.has(literal)){ids.set(literal,words.length);words.push(literal)}
        const k=ids.get(literal);
        if(!forms[name].includes(k))forms[name].push(k);
        hits[name].push(ref,k);
      }
    }
  }
  for(const {name,ref} of witnesses){
    if(!paragraphs.get(ref)?.includes(name))throw Error('Suppressed introduction '+name+' at '+ref);
  }
  for(const [name,sets] of Object.entries(contexts)){
    const assigned=sets.flatMap(([,chapters])=>chapters);
    const actual=new Set(hits[name].filter((_,i)=>i%2===0).map(n=>Math.floor(n/1000)));
    if(assigned.length!==actual.size||new Set(assigned).size!==actual.size||!assigned.every(ch=>actual.has(ch))){
      throw Error('Review matching chapters for '+name+' '+[...actual]);
    }
  }
  const data={edition:edition.edition,total,words,hits,introductions,contexts,ambiguous:[...ambiguous]};
  return {data,forms,ambiguous,paragraphs,occurrences};
}
const generated=result=>'// Generated by scripts/index-original.cjs. Literal references only.\n'+
  '(function(root){const data='+JSON.stringify(result.data).replaceAll('<','\\u003c')+
  ';if(typeof module==="object")module.exports=data;else root.NovelPostings=data})(globalThis);\n';
if(require.main===module){
  const result=compile(),output=generated(result),file=at('site/novel-postings.js');
  if(process.argv.includes('--check')){
    if(output!==fs.readFileSync(file,'utf8'))throw Error('Run node scripts/index-original.cjs to rebuild the paragraph index');
  }else fs.writeFileSync(file,output);
  require('./index-guides.cjs').write(result,library,locations,model,process.argv.includes('--check'),{events,annual,links});
  const rows=Object.entries(result.data.hits);
  const missing=rows.filter(([,v])=>!v.length).map(([name])=>name);
  console.log('全书',library.size,'回',result.data.total,'段 · 检得',result.paragraphs.size,'段',rows.length-missing.length,'种姓名 ·',Buffer.byteLength(output),'bytes');
  console.log('未命中',missing.join(' '));
  console.log('排除同字',Array.from(result.ambiguous).join(' '));
}
module.exports={compile,discover,generated,library,events,model,annual,links,skip,cn,sources};
