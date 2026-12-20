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
  },{
    id:'hefei',year:215,place:'合肥',sites:['hefei','xiaoyaojin'],event:'e229',chapter:67,novel:2,
    title:'从合肥到逍遥津',question:'孙权在进兵，还是在撤军？',
    terms:['合肥','合淝','逍遥津','小师桥','津桥','张辽威震逍遥津','合肥之战','从合肥到逍遥津'],
    words:['逍遥津北','逍遥津','小师桥','先出城迎击','进兵合肥','留守','出战','攻下','合肥'],
    pair:['张辽','孙权'],choices:'annal.annalxiaoyaojin',after:'张辽守合肥，孙权过津桥',
    summary:'合肥城与津桥只画相互关系。史书写吴军先围城、后撤军，小说把伏击提前到进军途中。朱箭头标吴军行动方向，青箭头标张辽军。虚线是回撤或前队示意。',
    record:'《张辽传》先叙出击，继叙守城十余日，最后才有追兵。《吴主传》叙部队已走，孙权和凌统、甘宁等还在津北。《通鉴》点出逍遥津北。',
    credit:'方向示意 · 点图中人名，读他所处的一刻',
    caution:'桥南缺板据《吴主传》注引《江表传》。小师桥是小说里的称呼。图上不推断当年城门、河道、伏兵与桥址的精确方位。',
    books:[['三國志/卷17','《三国志》卷十七 · 张辽传','還修守備'],
      ['三國志/卷47','《三国志》卷四十七 · 吴主传及注','權乘駿馬越津橋得去'],
      ['三國志/卷55','《三国志》卷五十五 · 甘宁传','從權逍遙津北'],
      ['資治通鑑/卷067','《资治通鉴》卷六十七 · 建安二十年','在逍遙津北']],
    views:[
      {label:'张辽出城',era:'史事 · 初围',site:'hefei',ref:'67.27',quote:'張，李二將軍出戰，樂將軍守城',
        detail:'援军赶不及，张辽想趁吴军尚未合围，先打掉对方的锐气。他连夜募得八百人，天明出击。等军心稳了，再退回合肥守城。',
        pins:[['张辽',203,42,'wei'],['孙权',355,125,'wu']]},
      {label:'孙权撤军',era:'史事 · 十余日后',site:'xiaoyaojin',ref:'67.30',quote:'孫權縱馬上橋，橋南已拆丈餘，並無一片板',
        detail:'合肥没能攻下。吴军大队已经上路，孙权还在津北。张辽追到，凌统护孙权突出包围，自己又折回去迎敌。孙权乘马越过桥南的缺口。',
        pins:[['凌统',196,120,'wu'],['孙权',327,119,'wu']]},
      {label:'演义伏击',era:'演义 · 进军途中',site:'xiaoyaojin',ref:'67.29',quote:'左邊張遼一軍殺來，右邊李典一軍殺來',
        detail:'小说把两次交兵接成了一场。甘宁、吕蒙追赶佯败的乐进，孙权听说前军得胜，正往合肥赶。到逍遥津北，张辽、李典从两边杀出。',
        part:'sunquan-leaps-broken-xiaoshi-bridge',pins:[['张辽',114,133,'wei'],['孙权',298,115,'wu']]}
    ]
  }];
  function at(id,n=0){
    const item=sketches.find(t=>t.id===id);
    if(!item||!Number.isInteger(n)||!item.views[n])return null;
    return {item,n,view:item.views[n],token:'sketch-'+id+'-'+n};
  }
  function get(token){
    const code=/^sketch-([a-z]+)-([0-9])$/.exec(token);
    return code&&at(code[1],+code[2]);
  }
  function find(year,id){
    return sketches.find(t=>t.year===year&&(!id||t.id===id||t.sites?.includes(id)));
  }
  function phrase(year,id,summary,who){
    const item=find(year,id);
    if(!item)return summary;
    const phase=item.sites?who===item.event?item.novel:id===item.sites[1]?1:0:
      who===item.pair[1]||who===item.event?1:0;
    // Never add a second button inside a name, location or markup.
    const fragments=summary.split(/(<button\b[^>]*>[\s\S]*?<\/button>|<[^>]*>)/g);
    for(const key of item.words){
      const i=fragments.findIndex((t,j)=>!(j%2)&&t.includes(key));
      if(i<0)continue;
      const s=at(item.id,phase);
      const badge='<button class="sketchWord" data-sketch="'+s.token+'" aria-label="'+key+' · 看'+item.title+'示意图">'+key+'</button>';
      fragments[i]=fragments[i].replace(key,badge);
      return fragments.join('');
    }
    return summary;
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
