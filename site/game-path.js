// Only carry a local, validated map address. A game receipt, shared challenge,
// private note or text search never needs to reveal the reader's prior path.
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./side-stories-data'),require('./atlas-address'));
  else root.GamePath=factory(root.AtlasSideData,root.AtlasAddress);
})(globalThis,function(side,address){
  'use strict';
  function near(year,place,book){
    if(book){
      const refs=(book.spans||[book.span]).map(p=>'c'+String(book.part.ch).padStart(3,'0')+'-p'+String(p.n).padStart(3,'0'));
      return side.stories.find(s=>s.paragraphs.some(ref=>refs.includes(ref)))||null;
    }
    return side.stories.find(s=>s.year===year&&(!place||s.location===place))||null;
  }
  function fragment(origin){
    const value=address.capture(origin);
    return value?'#fromMap='+encodeURIComponent(value):'';
  }
  function launch(id,origin){
    return side.get(id)?'games/'+id+'/'+fragment(origin):null;
  }
  function caller(hash){
    const keys=new URLSearchParams(hash.replace(/^#/,''));
    if([...keys].length!==1)return null;
    return address.read(keys.get('fromMap'));
  }
  function town(g){return 'atlas.html#world='+g.year+'&at='+g.location}
  function page(g,paragraph=g.anchor){
    const match=/^c(\d{3})-p(\d{3})$/.exec(paragraph);
    if(!match||+match[1]!==g.chapter||+match[2]<1)return town(g);
    return town(g)+'&open=read-'+g.chapter+'-'+Number(match[2]);
  }
  function quote(year,place,ref){
    if(!place)return;
    const g=near(year,place);
    if(g&&ref===g.chapter+'.'+Number(g.anchor.slice(-3)))return g.quote;
  }
  function label(origin,g){
    if(!origin)return g.year+' 年 · '+g.locationName;
    const p=origin.p,here=p.get('at')===g.location&&p.get('world')===String(g.year);
    const ref=p.get('read')||p.get('open')?.split('.').at(-1)?.match(/^read-(\d+)-(\d+)$/)?.slice(1).join('.');
    if(ref)return '第 '+ref.replace('.', ' 回 · 第 ')+' 段';
    if(p.has('hero'))return p.get('hero')+(p.has('with')?'与'+p.get('with'):'')+' · 原著';
    if(p.has('actor'))return p.get('world')+' 年 · '+p.get('actor');
    if(here&&!p.has('vs'))return g.year+' 年 · '+g.locationName;
    return origin.label;
  }
  return {near,launch,fragment,caller,town,page,label,quote};
});
