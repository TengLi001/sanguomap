// A single given name only belongs to this particular speech and guide.
// Never add it to a person's aliases, event figures or scene proofs.
'use strict';
const cn=require('../site/vendor/opencc/reader').Converter({from:'t',to:'cn'});
const surname=/^(?:司马|诸葛|夏侯|皇甫|公孙|太史|令狐|毌丘|钟离|淳于|羊舌|单于)/;
const direct=/(?:^|[。？！；「」：，、])(\p{Script=Han})曰[：:]「/gu;
function compile({library,chapters,people,mentions,seen,data,review}){
  const roster=new Map(),speakers={};
  for(const [i,name] of people.entries()){
    if(name.length!==(surname.test(name)?3:2)||!data.hits[name])continue;
    const key=name.at(-1);
    if(!roster.has(key))roster.set(key,[]);
    roster.get(key).push({i,name});
  }
  const used=new Map();
  for(const [ch,chapter] of library){
    const compiled=chapters.get(ch);
    for(const [offset,p] of chapter.paragraphs.entries()){
      const n=offset+1;
      for(const match of p.text.matchAll(direct)){
        const index=match.index+match[0].length-3-match[1].length;
        const u=compiled.locate(p.id,index);
        if(!u||u.kind!=='scene'||compiled.locate(p.id,index+match[1].length+2)!==u)continue;
        const word=cn(match[1]),pool=roster.get(word)||[];
        const selected=pool.filter(({name})=>u.title.includes(name)||u.summary.includes(name));
        const inText=pool.filter(({name})=>mentions.get(u.id).has(name));
        const target=selected.length===1?selected[0]:null;
        const name=target?.name,key=name+'/'+(ch*1000+n);
        const report=reason=>review?.({reason,ch,n,id:u.id,index,title:u.title,word,
          name,selected:selected.map(p=>p.name),inText:inText.map(p=>p.name)});
        if(!selected.length||match[1].length!==1){report('unresolved');continue}
        if(!target||inText.some(p=>p!==target)){report('conflict');continue}
        if(data.contexts?.[name]){report('homonym');continue}
        if(seen.get(u.id).has(key)){report('covered');continue}
        if(!used.has(u.id))used.set(u.id,new Set());
        if(used.get(u.id).has(key)){report('repeat');continue}
        used.get(u.id).add(key);
        (speakers[u.id]??=[]).push(target.i,n,index);
        report('speaker');
      }
    }
  }
  return speakers;
}
module.exports={compile};
