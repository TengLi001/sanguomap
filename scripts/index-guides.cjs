// Join literal names to the precise ranges of the existing reading guides.
// We keep the subject, the textual location and the date of an event distinct.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const guides=require('../site/story-scenes');
const engine=require('../site/story-engine');
function build({data,occurrences},library,locations,model,review,context=require('./index-original.cjs')){
  const guide=engine.createIndex(guides,locations);
  const chapters=new Map([...library].map(([ch,line])=>[ch,guide.compile(line)]));
  const sorted=[...chapters.values()].flatMap(c=>c.units);
  const mentions=new Map(sorted.map(u=>[u.id,new Map()]));
  // Keep the first occurrence as the reader's stable paragraph address.
  // The remaining names let peers switch at the nearest original wording.
  // These extra offsets must not create a new entry in anyone's timeline.
  const people=Object.keys(data.hits),roles=Object.keys(engine.roles);
  const repetitions={};
  const paragraphs=new Map();
  const seen=new Map(sorted.map(u=>[u.id,new Set()]));
  const again=new Map(sorted.map(u=>[u.id,[]]));
  const cues=new Map(sorted.map(u=>[u.id,new Map()]));
  for(const {name,ref,literal,index} of occurrences){
    const ch=Math.floor(ref/1000),p=library.get(ch).paragraphs[ref%1000-1];
    if(p.text.slice(index,index+literal.length)!==literal)throw Error('Edition offset '+ref);
    const story=chapters.get(ch),unit=story.locate(p.id,index);
    if(!unit||unit.kind!=='scene'||story.locate(p.id,index+literal.length-1)!==unit)continue;
    const list=mentions.get(unit.id);
    if(!paragraphs.has(ref))paragraphs.set(ref,[]);
    paragraphs.get(ref).push({name,index,length:literal.length});
    const key=name+'/'+ref;
    if(seen.get(unit.id).has(key)){
      (repetitions[unit.id]??=[]).push(people.indexOf(name),ref%1000,index,literal.length);
      continue;
    }
    seen.get(unit.id).add(key);
    // Rank the readability of the original line, not the person's role.
    // The text after a name is often more helpful than a list of officers.
    // Store only the paragraph number and its weight, never the speech.
    const after=p.text.slice(index+literal.length,index+literal.length+7);
    const before=p.text.slice(Math.max(0,index-1),index);
    const speech=/^(?:進|笑|諫|問|大怒|答|奏|嘆|怒|罵|泣|大笑|對|驚)?曰[：，]/.test(after)&&
      !/[謂對問顧告呼喚向]/.test(before);
    const line=/^(?!之[子弟兄父姪妻女]|等|字|、)[\p{Script=Han}]{2}/u.test(after);
    const phrase=/^，(?:來見|尋思|引|即|乃|便|大|因|遂|欲|前|問|請|拜|聞|領|使|隨|急|又|入|不敢)/.test(after);
    const offset=index+literal.length+(speech?after.indexOf('曰'):phrase||line?1:0);
    const weight=offset<p.text.length&&story.locate(p.id,offset)===unit?(speech?3:line||phrase?1:0):0;
    const pool=cues.get(unit.id);
    if(weight>(pool.get(name)?.weight||0))pool.set(name,{weight,n:ref%1000});
    if(!list.has(name))list.set(name,[ref,index,literal.length]);
    else again.get(unit.id).push([name,ref%1000,index,literal.length]);
  }
  const proofs={},asides=[];
  for(const s of model.scenes){
    for(const g of s.groups){
      const indirect=s.recalled||!['meet','solo','death'].includes(g.kind);
      const [ch,n]=g.ref.split('.').map(Number),p=library.get(ch).paragraphs[n-1];
      const start=p.text.indexOf(g.quote),index=chapters.get(ch);
      if(start<0||p.text.indexOf(g.quote,start+1)>=0)continue;
      const unit=index.locate(p.id,start);
      if(!unit||index.locate(p.id,start+g.quote.length-1)!==unit)continue;
      for(const id of g.ids){
        const name=model.people.get(id).name;
        // An explicitly identified reader, correspondent or remembered
        // person can retain this quote. This is not a name match. Never
        // put these in the text concordance or a physical group.
        if(indirect){
          asides.push([unit.id,name,s.id,n,start,g.quote.length]);
          continue;
        }
        const names=mentions.get(unit.id);
        if(!names)throw Error('Missing guide for '+s.id);
        // The quote identifies this role here even if only a title or a
        // single character occurs. Never propagate that spelling elsewhere.
        if(!people.includes(name))people.push(name);
        if(!names.has(name))names.set(name,[ch*1000+n,start,-g.quote.length]);
        seen.get(unit.id).add(name+'/'+(ch*1000+n));
        const q=proofs[unit.id]??={};
        const end=start+g.quote.length;
        const inside=paragraphs.get(ch*1000+n)?.find(a=>a.name===name&&a.index>=start&&a.index+a.length<=end);
        const proof=[n,start,g.quote.length];
        if(inside)proof.push(inside.index,inside.length);
        (q[id]??={})[s.id]=proof;
      }
    }
  }
  const speakers=require('./guide-speakers.cjs').compile({library,chapters,people,mentions,seen,data,review});
  const toponyms=require('./guide-toponyms.cjs').compile(library,chapters,locations);
  const entries=[];
  for(const u of sorted){
    const names=mentions.get(u.id);
    // Keep passages without roster names as geographic reading anchors too.
    const geo=u.places.map(p=>[p.id,roles.indexOf(p.role),p.label]);
    const matched=[...names].sort((a,b)=>a[1][0]-b[1][0]||a[1][1]-b[1][1]);
    const words=matched.flatMap(([name,span])=>[people.indexOf(name),span[0]%1000,span[1],span[2]]);
    const {paragraph,offset}=u.start,raw=library.get(u.chapter).paragraphs.find(p=>p.id===paragraph);
    if(!raw.text.startsWith(u.anchor.quote,offset))throw Error('Wrong opening for '+u.id);
    const opening=[u.chapter,+paragraph.split('-p')[1],offset,u.anchor.quote.length].join('.');
    const row=[u.id,u.chapter,u.title,u.summary,geo,words,opening,toponyms.get(u.id)||[]];
    const more=again.get(u.id);
    if(more.length)row.push(more.flatMap(([name,n,start,length])=>[people.indexOf(name),n,start,length]));
    entries.push(row);
  }
  const text=fs.readFileSync(path.resolve(__dirname,'../site/data/reading/source.txt'),'utf8').replace(/\s/g,'');
  const spine=[],byId=new Map(entries.map(([id],i)=>[id,i]));
  let cursor=0;
  for(const [ch,line] of library){
    const lengths=[],spaces=[];
    let base;
    for(const [i,p] of line.paragraphs.entries()){
      const raw=p.text.replace(/\s/g,'');
      const start=text.indexOf(raw,cursor);
      if(start<0||i&&start!==cursor)throw Error('Edition line mismatch '+p.id);
      if(!i)base=start;
      lengths.push(raw.length);cursor=start+raw.length;
      for(const m of p.text.matchAll(/\s+/g))spaces.push([i,m.index,m[0]]);
    }
    const units=chapters.get(ch).units.filter(u=>byId.has(u.id)).map(u=>[u.start.absolute,u.end.absolute,byId.get(u.id)]);
    spine.push([base,lengths,spaces,units]);
  }
  const sourceSize=text.length;
  let revision=0;
  for(let i=0;i<text.length;i++)revision=(Math.imul(31,revision)+text.charCodeAt(i))>>>0;
  const readingCues={};
  for(const [id,candidates] of cues){
    if(!candidates.size)continue;
    readingCues[id]=[...candidates].flatMap(([name,{weight,n}])=>[people.indexOf(name),n,weight]);
  }
  const dates=require('./guide-dates.cjs').compile(library,chapters,context.events,context.links);
  const segments={edition:data.edition,people,roles,entries,proofs,asides,speakers,readingCues,repetitions,...dates,spine,sourceSize,revision};
  Object.assign(segments,require('./annual-shelf.cjs').build(segments,data,locations,model,context));
  return segments;
}
const generated=book=>'// Generated by scripts/index-original.cjs. Names in a guide are not a cast list.\n'+
  '(function(root){const data='+JSON.stringify(book).replaceAll('<','\\u003c')+
  ';if(typeof module==="object")module.exports=data;else root.NovelSegments=data})(globalThis);\n';
function write(result,library,locations,model,check,context){
  const book=build(result,library,locations,model,null,context);
  const output=generated(book),file=path.resolve(__dirname,'../site/novel-segments.js');
  if(check){
    if(output!==fs.readFileSync(file,'utf8'))throw Error('Rebuild with node scripts/index-original.cjs');
  }else fs.writeFileSync(file,output);
  require('./guide-readings.cjs').write(book,result.data,library,locations,model,check,context);
  const hits=book.entries.flatMap(u=>u[5].filter((_,i)=>i%4===0));
  const words=book.entries.flatMap(u=>u[5].filter((n,i)=>i%4===3&&n>0));
  console.log('导读',book.entries.length,'幕',words.length,'条提名 +',hits.length-words.length,'条在场补证',new Set(hits).size,'种称谓',book.entries.reduce((n,r)=>n+(r[8]?.length||0)/4,0),'条后续段落提名',Object.values(book.speakers).reduce((n,a)=>n+a.length/3,0),'条导读辨人',Buffer.byteLength(output),'bytes');
}
module.exports={build,generated,write};
