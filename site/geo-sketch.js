// A topological drawing for a written description. No point in this
// diagram is a GIS coordinate. The literary gate only appears in its text.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.GeoSketch=api;
})(globalThis,function(){
  'use strict';
  const sketches=[{
    id:'xiapi',year:198,place:'下邳',event:'e070',chapter:19,
    title:'两水绕下邳',question:'泗水能守城，怎么也能破城？',
    terms:['沂','泗','沂水','泗水','沂泗','沂泗水','小沂水','水淹下邳','水灌下邳','两水绕下邳','下邳水攻'],
    words:['沂、泗水','沂、泗二水','沂泗二水','水灌城'],
    pair:['吕布','曹操'],when:'plead',after:'白门楼 · 吕布与曹操',
    summary:'泗水过城西。沂水在城北分流，一支往西南入泗，另一支绕过城东、城南再入泗。后一支叫小沂水。',
    credit:'水系据《水经注》卷二十五 · 攻守据《演义》',
    views:[
      {label:'吕布守城',ref:'19.16',quote:'自恃糧食足備，且有泗水之險，安心坐守',
        detail:'陈宫劝吕布趁曹军立足未稳出击。吕布却打算等对方攻到城下，再把来兵赶进泗水。'},
      {label:'曹操引水',ref:'19.31',quote:'下邳一城，只剩得東門無水；其餘各門，都被水淹。',
        detail:'曹操令军士决水，曹军驻在高地。吕布还仗着坐骑能渡水。图上点出小说的东门，水淹范围未详。'}
    ],
    record:'《武帝纪》把这次围城记在建安三年。曹操曾想撤兵，采纳荀攸、郭嘉之计，决水灌城。《通鉴》系年相同。',
    caution:'《水经注》记作建安二年。本图取它所述的水道关系，围城仍系于 198 年。城形、河弯只作示意，未标堤口与淹没范围。',
    books:[['水經注/25','《水经注》卷二十五 · 泗水与沂水','沂水于下邳縣北西流'],
      ['三國志/卷01','《三国志》卷一 · 武帝纪','遂決泗、沂水以灌城'],
      ['資治通鑑/卷062','《资治通鉴》卷六十二 · 建安三年','乃引沂、泗灌城']]
  }];
  function at(id,n=0){
    const item=sketches.find(t=>t.id===id);
    if(!item||!Number.isInteger(n)||!item.views[n])return null;
    return {item,n,view:item.views[n],token:'sketch-'+id+'-'+n};
  }
  function get(token){
    const code=/^sketch-([a-z]+)-([01])$/.exec(token);
    return code&&at(code[1],+code[2]);
  }
  function find(year,id){
    return sketches.find(t=>t.year===year&&(!id||t.id===id));
  }
  function phrase(year,id,summary,who){
    const item=find(year,id);
    const key=item?.words.find(word=>summary.includes(word));
    if(!key)return summary;
    const s=at(item.id,who===item.pair[1]||who===item.event?1:0);
    const badge='<button class="sketchWord" data-sketch="'+s.token+'" aria-label="'+key+' · 看'+item.title+'示意图">'+key+'</button>';
    return summary.replace(key,badge);
  }
  function citation(token,ref){
    const s=get(token);
    if(s?.view.ref===ref)return s.view.quote;
  }
  function search(term,row){
    const item=sketches.find(s=>s.terms.includes(term));
    return item?row('data-sketch="'+at(item.id).token+'"','地形图解',item.title+' · '+item.year+' 年'):'';
  }
  return {sketches,at,get,find,phrase,citation,search};
});
