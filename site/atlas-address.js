// Fixed local atlas destinations only. Search text, excerpts, private notes and
// a previous caller never become part of another caller's portable address.
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./atlas-trail'));
  else root.AtlasAddress=factory(root.AtlasTrail);
})(globalThis,function(trail){
  'use strict';
  const starKeys=new Set('stars voices follow volume sky look pin camp trail circle withstar meeting reel cohort duo beat eye riverbook thread verse tide flow journey guide returnto through frame viewpoint poem'.split(' '));
  const id=/^[a-zA-Z0-9_-]{1,48}$/;
  const name=/^\p{Script=Han}{1,10}$/u;
  const year=/^(?:18[4-9]|19\d|2[0-7]\d|280)$/;
  const ref=/^[1-9]\d{0,2}\.[1-9]\d{0,2}$/;
  const allowed={
    world:year,via:year,along:/^(han|jiang|huang)$/,banks:/^[a-z0-9_]{1,19}(?:[.][a-z0-9_]{1,19}){0,2}$/,vs:year,at:id,lens:id,turn:id,scene:id,role:id,actor:name,site:id,episode:id,trace:/^1$/,track:/^(history|novel)$/,
    co:/^\p{Script=Han}{1,10}(?:\.\p{Script=Han}{1,10}){1,3}$/u,
    pick:/^(?:[a-z]{1,24}|_)(?:\.(?:[a-z]{1,24}|_)){1,3}$/,
    pair:/^\p{Script=Han}{1,10}\.\p{Script=Han}{1,10}$/u,when:id,
    sample:/^[1-9]\d{0,2}\.[1-9]\d{0,2}\.\d{1,5}\.[1-9]\d?$/,names:/^1$/,repeat:/^1$/,
    hero:name,with:name,brief:/^1$/,inYear:/^1$/,hit:/^(0|[1-9][0-9]{0,4})$/,near:/^[\p{Script=Han}]{1,10}\.(0|[1-9]\d{0,4})$/u,witness:id,within:/^[1-9]\d{0,2}\.[1-9]\d{0,2}$/,part:/^[a-z][a-z0-9-]{0,79}$/,land:/^1$/,marks:/^(?:0|[1-9]\d?)$/,
    port:/^[0-5]b?$/,layer:/^(realm|near|relief|events)$/,leaf:ref,read:ref,
    fromRun:/^[012]$/,fromChibi:/^[0-8]b?(?:x[012]{9})?$/,
    people:name,item:/^e\d{3}$/,peer:name,life:/^(?:[0-9]|1[0-6])$/
  };
  const base=hash=>'#'+hash.replace(/^#/,'').split('&').filter(k=>!starKeys.has(k.split('=')[0])).join('&');
  const strip=hash=>hash.replace(/^#/,'');
  function capture(hash){
    if(typeof hash!=='string'||!hash||hash.length>2000)return '';
    const raw=new URLSearchParams(strip(hash)),p=new URLSearchParams();
    for(const [k,v] of raw){
      if(p.has(k))return '';
      if(k==='open'){
        const list=trail.tokens(raw).filter(step=>step!=='fullText');
        if(list.length)p.set(k,list.join('.'));
      }else if(starKeys.has(k)){
        if(id.test(v))p.set(k,v);
      }else if(Object.hasOwn(allowed,k)&&allowed[k].test(v))p.set(k,v);
    }
    if(['world','life','people'].filter(k=>p.has(k)).length!==1)return '';
    if(p.has('people')&&(!p.has('item')||!p.has('stars')))return '';
    if(!p.has('world')&&!p.has('stars'))return '';
    if(!p.has('actor'))p.delete('site');
    if(p.get('track')==='history'&&!p.has('actor')||
       p.get('track')==='novel'&&(!p.has('scene')||!p.has('role')||!p.has('trace')))p.delete('track');
    if(!p.has('hero')&&!p.has('sample'))p.delete('via');
    if(!p.has('hero'))p.delete('within');
    if(!p.has('hero')||p.has('with')||p.has('brief'))p.delete('inYear');
    if(!p.has('within')||p.has('with'))p.delete('witness');
    if(!p.has('within')||p.has('with')||p.has('witness')||p.has('brief'))p.delete('near');
    if(!p.has('within')||p.has('with')||p.has('witness')||p.has('near')||!p.has('part'))p.delete('hit');
    if(p.has('read')&&p.has('open'))p.delete('read');
    if(p.get('flow')==='1')p.set('flow','0');
    const value=p.toString();
    return value.length<=960?value:'';
  }
  function read(value){
    if(!value||typeof value!=='string'||capture(value)!==value)return null;
    const p=new URLSearchParams(value);
    const label=p.has('stars')?'回到英雄如星':
      p.has('co')?p.get('world')+' 年 · '+p.get('co').replaceAll('.','、'):
      p.has('pair')?p.get('pair').replace('.','与')+' · '+p.get('world')+' 年':
      p.has('along')?p.get('world')+' 年 · 沿'+({han:'汉水',jiang:'长江',huang:'黄河'})[p.get('along')]+'看':
      p.has('sample')?'原著摘读 · 第 '+p.get('sample').split('.')[0]+' 回':
      p.has('hero')?'英雄如星 · '+p.get('hero')+(p.has('with')?'与'+p.get('with'):''):p.has('actor')?p.get('actor')+' · '+p.get('world')+' 年':
      p.has('scene')||p.has('episode')?p.get('world')+' 年 · 演义':
      p.get('turn')?.startsWith('banks-')?'208 年 · 赤壁战前':
      p.get('turn')?.startsWith('jing-')?p.get('world')+' 年 · 江汉之间':
      p.has('turn')?p.get('world')+' 年 · 大势':
      p.has('vs')?'两图对读':p.get('world')+' 年地图';
    return {value,p,label,href:'atlas.html#'+value};
  }
  // A pasted atlas URL has no paper caller. The immediately preceding page
  // must be the same site's guide for this exact unit.
  // The marker is consumed at open. A copied URL, a new tab or an
  // unrelated document must never get a control that leaves this site.
  function fromLibrary(previous,current){
    if(!previous)return false;
    let page,atlas;
    try{page=new URL(previous);atlas=new URL(current)}catch{return false}
    const base=new URL('./',atlas);
    const p=new URLSearchParams(atlas.hash.slice(1));
    return /^https?:$/.test(base.protocol)&&page.origin===base.origin&&
      [base.pathname,base.pathname+'index.html'].includes(page.pathname)&&
      p.get('shelf')==='1'&&p.has('world')&&!p.has('stars');
  }
  function guideLabel(previous,current,part){
    if(!previous||!part)return '';
    let url;
    try{url=new URL(previous)}catch{return ''}
    const base=new URL('./',current);
    if(url.origin!==base.origin||![base.pathname,base.pathname+'index.html'].includes(url.pathname))return '';
    const p=new URLSearchParams(url.hash.slice(1));
    if(!/^\d{1,3}$/.test(p.get('s'))||p.get('su')!==part.id||p.has('r'))return '';
    return '第 '+part.ch+' 回 · 故事导读';
  }
  function append(hash){
    const value=capture(hash);
    return value?'&fromMap='+encodeURIComponent(value):'';
  }
  // The paper atlas shows the actor's associated city. Retain the actor
  // while the user inspects that year and place, release it when they move on.
  function paper(params){
    const linked=read(params.get('fromMap'));
    if(!linked||params.has('j')||linked.p.has('stars')||!linked.p.has('world'))return null;
    const place=params.get('l')||'';
    return (year,city)=>linked.p.get('world')===String(year)&&place===(city||'')?linked:null;
  }
  const citation=/^c\d{3}-p\d{3}(?:\.\d{1,5}\.[1-9]\d{0,2}){1,4}$/;
  // Encode offsets into the installed edition, never text from an annotation.
  function cite(line,terms,offset){
    const pairs=[];
    for(const term of (Array.isArray(terms)?terms:[terms]).slice(0,4)){
      if(!term||term.length>300)continue;
      const pos=offset??line.text.indexOf(term);
      if(pos<0||line.text.slice(pos,pos+term.length)!==term)continue;
      pairs.push([pos,term.length]);
    }
    const value=[line.id,...pairs.sort((a,b)=>a[0]-b[0]).flat()].join('.');
    return citation.test(value)?'&cite='+value:'';
  }
  function spans(value,line){
    if(!line||!citation.test(value))return [];
    const [id,...v]=value.split('.');
    if(line.id!==id)return [];
    const pairs=[];
    let end=0;
    for(let i=0;i<v.length;i+=2){
      const start=+v[i],length=+v[i+1];
      if(start<end||length>300||start+length>line.text.length)return [];
      pairs.push([start,length]);end=start+length;
    }
    return pairs;
  }
  function citeAt(line,bounds){
    const value=[line.id,...bounds.flat()].join('.');
    return spans(value,line).length?'&cite='+value:'';
  }
  return {capture,read,fromLibrary,guideLabel,append,base,paper,cite,spans,citation,citeAt};
});
