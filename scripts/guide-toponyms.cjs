// Compile names inside guide boundaries, not a free-form geocoder. A chapter
// has a small geographic vocabulary established by its map and marginalia.
// Store only verified UTF-16 offsets into the local edition.
'use strict';
const {picks}=require('../site/margins');
const cn=require('../site/vendor/opencc/reader').Converter({from:'t',to:'cn'});
const wide=new Set(('成都 洛阳 长安 襄阳 赤壁 当阳 下邳 许昌 许都 荆州 江夏 江陵 樊城 徐州 冀州 幽州 青州 长沙 '+
  '巴郡 新野 汉中 零陵 白帝城 建业 西凉 寿春 濮阳 官渡 合肥 汉津 汉津口 乌林 夏口 柴桑 江东 祁山').split(' '));
const limited={
  白马:new Set(['25.24','25.27','26.5','49.27','50.18']),
  土山:new Set(['25.3','25.11']),
  阳城:new Set(['2.3','2.4']),
  青城:new Set(['81.17'])
};
function eligible(word,ch,n,line,index){
  if(limited[word])return limited[word].has(ch+'.'+n);
  if(word==='许昌'&&ch===2)return false;
  if(word==='武功'&&line.startsWith('武功山',index))return false;
  if(word==='当阳'&&line.startsWith('当阳平关',index))return false;
  if(word==='汉中'&&line.startsWith('汉中王',index))return false;
  if(word==='西城'&&ch!==95)return false;
  if(word==='新城'&&![79,94,95,102,103,108].includes(ch))return false;
  if(word==='安定'&&ch===15)return false;
  if(word==='南中'&&ch!==118)return false;
  return true;
}
function compile(library,chapters,locations){
  const byName=new Map(locations.map(p=>[p.name,p]));
  const rows=new Map();
  for(const [ch,content] of library){
    const scope=new Set(picks[ch-1].split(' ')),vocabulary=new Map();
    const guide=chapters.get(ch);
    const unitIds=new Set(guide.units.flatMap(u=>u.places.map(p=>p.id)));
    function register(term,location){
      if(!location)return;
      const corrected=locations.find(p=>p.readingId===location.id&&p.readingChapters.includes(ch));
      vocabulary.set(term,corrected||location);
    }
    for(const p of locations){
      if(scope.has(p.name)||wide.has(p.name)||unitIds.has(p.id))register(p.name,p);
    }
    if([7,31].includes(ch))register('汉江',byName.get('汉水'));
    if([70,71,72,74].includes(ch))register('汉水',byName.get('汉水'));
    if([79,94,95,102,103,108].includes(ch))register('新城',byName.get('新城'));
    if(ch===81)register('青城',byName.get('青城山'));
    if([25,26,49,50].includes(ch))register('白马',byName.get('白马'));
    const terms=[...vocabulary.keys()].filter(w=>/^\p{Script=Han}{2,5}$/u.test(w)).sort((a,b)=>b.length-a.length);
    if(!terms.length)continue;
    const regexp=new RegExp(terms.join('|'),'gu');
    for(const [i,p] of content.paragraphs.entries()){
      const n=i+1,simple=cn(p.text);
      for(const hit of simple.matchAll(regexp)){
        const word=hit[0],place=vocabulary.get(word);
        if(!eligible(word,ch,n,simple,hit.index))continue;
        let at=hit.index;
        if(cn(p.text.slice(at,at+word.length))!==word){
          at=Array.from(p.text).slice(0,Array.from(simple.slice(0,hit.index)).length).join('').length;
        }
        if(cn(p.text.slice(at,at+word.length))!==word)throw Error('Place offset '+ch+'.'+n+' '+word);
        const unit=guide.locate(p.id,at);
        if(!unit||unit.kind!=='scene'||unit!==guide.locate(p.id,at+word.length-1))continue;
        const end=/[。！？；]/u;
        let a=at,b=at+word.length;
        while(a&&!end.test(p.text[a-1]))a--;
        while(b<p.text.length&&!end.test(p.text[b]))b++;
        if(!rows.has(unit.id))rows.set(unit.id,[]);
        const row=[place.id,n,at,word.length,a,b];
        if(word!==place.name)row.push(word);
        rows.get(unit.id).push(row);
      }
    }
  }
  return rows;
}
module.exports={compile,eligible};
