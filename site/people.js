// A tag in an event record only associates a name with an episode.
// Each close reading below is scoped to one event and one or more named readers' viewpoints.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.People=api;
})(globalThis,function(){
  const questions=[
    ['e075','张飞','青梅煮酒。雷响、筷子落地，谁等到雨停了才赶进后园？',['曹操','张飞','刘备']],
    ['e135','曹操','刘琮决定归降。谁在宛城亲自收到了降书？',['刘备','刘琮','曹操']],
    ['e247','关羽','刘备登坛那一回，谁在荆州迎接带来诰命的费诗？',['关羽','刘备','诸葛亮']],
    ['e258','吕蒙','两个人的名字都写在荆州的纪事里。谁出城迎接使者？',['关羽','吕蒙']],
    ['e301','刘禅','白帝城托孤。谁被托付给了丞相，自己却留在成都？',['诸葛亮','刘备','刘禅']]
  ];
  const studies=[
    ['e002','刘备 关羽 张飞','同场','1.14','三人焚香，再拜而說誓曰','誓词说三人同心，誓毕才排定兄弟次序。','spring'],
    ['e075','刘备','席间','21.9','手中所執匙箸，不覺落於地下。','话音一落，刘备失手。雷响才让他有了从容拾箸的理由。','plums'],
    ['e075','曹操','席间','21.8','今天下英雄，惟使君與操耳。','刘备把天下人说了个遍，曹操只指席间两人。','plums'],
    ['e075','关羽 张飞','稍后才到','21.11','原來二人從城外射箭方回','刘备落箸时，二人还在外面。等他们闯进后园，雨已经停了。','plums'],
    ['e098','刘备 关羽 张飞 赵云','重聚','28.31','玄德見兄弟重聚，將佐無缺','再数数席间的人。比起桃园，这次来的人多了。','spring'],
    ['e135','曹操','宛城收信','40.19','直至宛城，接著曹操，獻上降書。','图上标的是归降一事的襄阳。宋忠赶到宛城，才把书信交到曹操手里。','delivery'],
    ['e135','刘备','新野闻讯','40.19','隨捉宋忠至新野見玄德，備言其事。','襄阳决定归降，刘备却要等宋忠从宛城回来，才在新野听到消息。','news'],
    ['e140','关羽 刘备','汉津相见','42.14','雲長問曰：「二嫂如何不見？」','船到了，关羽先问起少了的那一个人。','crossing'],
    ['e144','刘备','渡口','41.5','奈百姓相隨許久，安忍棄之？','追兵将至，刘备回头看的是渡口的百姓。','depart'],
    ['e164','诸葛亮','已离江东','49.16','諸葛亮暫回夏口，異日再容相見。','书中借风在前，江上火起在后。孔明已经乘船离去。','scroll'],
    ['e164','曹操','遥望来船','49.33','公覆來降，此天助我也！','同是一面旗，曹操读到的是黄盖来降。','mist'],
    ['e164','黄盖','舟中','49.32','黃蓋在第三隻火船上','江对岸只看见旗号。书中先把黄盖写在第三条船上。','crossing'],
    ['e164','周瑜','率船赶到','50.2','正中是周瑜，程普，徐盛，丁奉','翻过一回，叙事才把周瑜的船写到江面中央。','crossing'],
    ['e166','关羽','华容道','50.19','於是把馬頭勒回，謂眾軍曰：「四散擺開。」','他想起曹操的恩义，先让开了路。','oldfriend'],
    ['e166','曹操','已过','50.19','雲長回身時，曹操已與眾將過去了。','关羽回过身来时，曹操已经过去。','mist'],
    ['e166','张辽','后至','50.19','張遼驟馬而至，雲長見了，又動故舊之情','张辽赶到时，触动的是关羽第二次犹豫。','oldfriend'],
    ['e216','关羽 诸葛亮','荆州','63.12','孔明與雲長等正坐間，人報關平到。','关平带到父亲眼前的，是刘备请孔明入蜀的信。','scroll'],
    ['e223','刘备','入成都','65.26','玄德入成都，百姓香花燈燭，迎門而接。','留心下一句。官员皆来拜见，偏有两人闭门不出。','spring'],
    ['e247','关羽','荆州受命','73.21','齎捧誥命投荊州來。雲長出郭，迎接入城。','关羽的名字在封赏名单上。受命时，他在荆州迎接使者费诗。','city'],
    ['e247','刘备','沔阳登坛','73.5','築壇於沔陽','原文写沔阳。沿用刘备行迹的标法，借汉中示意这一带。','king'],
    ['e247','张飞 诸葛亮','封赏提名','73.5','諸葛亮為軍師，總理軍國重事。封關羽、張飛','这里只能由文字确认封赏。登坛处的人群中都有谁，尚不能据此逐一判断。','king'],
    ['e248','关羽','启程','73.29','遂起兵奔襄陽大路而來。','襄阳是这一程的去向。前面几段，关羽还在荆州接诏。','depart'],
    ['e249','关羽','到襄阳','73.32','雲長得了襄陽，賞軍撫民。','王甫提醒关羽留意身后的荆州。几回之后，关羽又想起这番话。','depart'],
    ['e251','关羽','帐中听报','74.6','卻說關公正坐帳中，忽探馬飛報','听到消息时，关羽尚在帐中。樊城标记这一带的故事。','camp'],
    ['e252','关羽','远望','74.15','樊城北十里山谷，是何地名？','关羽在高处问路。罾口川是他望见的地方。','camp'],
    ['e253','关羽','舟中','74.17','比及平明，關公及眾將皆搖旗鼓譟，乘大船而來。','风雨是夜里来的，写到关羽乘船出现，已经天明。','crossing'],
    ['e254','关羽','帐中','74.20','關公回到高阜去處，升帳而坐。','此处已从水上转入帐中。纪事仍归在罾口川一带。','camp'],
    ['e255','关羽 华佗','同帐','75.3','即與眾將同引華佗入帳見關公。','樊城是这场故事的地名。两人相见在军帐里。','camp'],
    ['e256','关羽','听闻失城','76.11','忽流星馬到，報說：「荊州已被呂蒙所奪，家眷被陷。」','前一回写吕蒙到荆州，隔了一回，消息才追上关羽。','road'],
    ['e256','吕蒙','入城','75.21','吳兵齊入，襲了荊州。呂蒙便傳令軍中','城门开后，书里紧接着写了吕蒙怎样约束军士。','city'],
    ['e256','陆逊','陆口见面','75.14','是夜至陸口寨中，來見呂蒙','在荆州故事里看见陆逊，先把目光移回他拜访吕蒙的陆口。','letter'],
    ['e257','吕蒙','南郡城下','76.2','忽報呂蒙引兵殺至城下。芳大驚，乃同傅士仁出城投降。','纪事合写公安、南郡两处。傅士仁从公安来，这一段转到了糜芳所在的南郡。','city'],
    ['e258','关羽','尚在路上','76.14','卻說關公在荊州路上，進退無路','城里的事传到关羽耳中。他停下来写了一封信，真正走进荆州的是使者。','road'],
    ['e258','吕蒙','城中迎使','76.15','忽報關公使至，呂蒙出郭迎接入城','吕蒙出城迎接。使者带来关羽的信，回去时又带上许多家书。','city'],
    ['e259','关羽 徐晃','故人相见','76.10','徐晃出馬，欠身而言曰：「自別君侯，倏忽數載。','两人相逢，徐晃先谈起久别。旁人听到的，是对旧日教诲的感谢。','oldfriend'],
    ['e260','关羽','途中','76.11','關公急渡過襄江，望襄陽而奔。','记下此时的去向。两条接连而来的消息，让他一再改变主意。','road'],
    ['e261','关羽 关平','到麦城','76.19','關公從之，催促殘軍前至麥城','是关平先说起麦城。抵达城内，接下来的话题便是哪里还有援兵。','outside'],
    ['e262','关羽','城中','76.24','卻說關公在麥城盼望上庸兵到，卻不見動靜','使者去过上庸，麦城里的人仍在等一个答复。','camp'],
    ['e262','吕蒙','另一场谈话','76.26','權問呂蒙曰：「卦主敵人遠奔，卿以何策擒之？」','叙事随诸葛瑾离开麦城，转到孙权和吕蒙的谈话。两边说的是同一个人。','letter'],
    ['e263','关羽 关平','离城','77.3','關公自與關平、趙累引殘卒二百餘人，突出北門。','父子离城。回读上一段，王甫和周仓选择留下。','outside'],
    ['e263','吕蒙','与孙权议事','77.1','卻說孫權求計於呂蒙。','这一回先写孙权、吕蒙谈论关羽，才把视线转回麦城。','letter'],
    ['e264','关羽 关平','父子相随','77.5','關平知父被擒，火速來救','书里先写父亲，随即转向赶来的儿子。','road'],
    ['e265','关羽 关平 孙权','同段','77.8','孫權沈吟半晌，曰：「斯言是也。」遂命推出。於是關公父子皆遇害','原段给出了建安二十四年冬十二月。地名按本站纪事标注。','outside'],
    ['e266','关羽','显圣传说','77.15','後往往於玉泉山顯聖護民。','小说在写过关羽之死后，转入显圣传说。此处不能计作生前行迹。','mist'],
    ['e280','关羽','被追念','81.1','孫權害了朕弟','这里的关羽活在兄长的谈话里。成都记录刘备的决定。','dusk'],
    ['e280','刘备 赵云','当面争论','81.1','漢賊之讎，公也；兄弟之讎，私也。','赵云劝刘备先想天下，刘备挂念的仍是亡弟。','dusk'],
    ['e301','刘禅','留在成都','85.11','留太子劉禪守成都。','父亲托付的是他，身在永安宫听这番话的却是孔明。','road'],
    ['e301','刘备 诸葛亮','永安宫','85.14','一手掩淚，一手執其手','读过先主的一番话，再回头看两只手各在做什么。','dusk'],
    ['e412','刘禅','父子争辩','118.3','汝獨仗血氣之勇，欲令滿城流血耶？','刘谌想到的是先帝创业，后主问的是满城百姓。','dusk'],
    ['e424','孙皓','听劝','120.41','陛下何不效安樂公劉禪乎？','十七年前成都的选择，成了如今建业劝降的话。','crossing']
  ];
  // A location is an index into an episode, never an automatic location claim for every person.
  const place=e=>e.locationId;
  function create(events,aliases,convert=n=>n,identify=()=>''){
    const names=new Map(),byId=new Map(events.map(e=>[e.id,e])),notes=new Map();
    for(const e of events)for(const name of new Set(e.figures)){
      if(!names.has(name))names.set(name,[]);
      names.get(name).push(e);
    }
    for(const list of names.values())list.sort((a,b)=>a.year-b.year);
    for(const [id,who,label,ref,quote,lead,art] of studies)
      for(const n of who.split(' '))notes.set(id+'/'+n,{label,ref,quote,lead,art});
    const order=[...names.keys()].sort((a,b)=>names.get(b).length-names.get(a).length);
    // Preserve the source form even when conversion changes an uncommon character.
    const terms=new Map(order.map(n=>[n,n]));
    for(const n of order)for(const key of [n,...aliases[n]||[]]){
      const normalized=convert(key);
      if(!terms.has(normalized))terms.set(normalized,n);
    }
    const normalize=n=>n&&(terms.get(n)||terms.get(convert(n)));
    function select(name,item,peer,y=219){
      const who=normalize(name)||'关羽',records=names.get(who);
      peer=normalize(peer);
      const partner=peer!==who&&records.some(e=>e.figures.includes(peer))?peer:null;
      const choices=partner?records.filter(e=>e.figures.includes(partner)):records;
      const note=e=>notes.get(e.id+'/'+who);
      const picks={关羽:'e258',吕蒙:'e258',刘备:'e247',诸葛亮:'e164',曹操:'e075',张飞:'e075',刘禅:'e301'};
      const e=choices.find(t=>t.id===item)||[...choices].sort((a,b)=>{
        const cost=t=>Math.abs(t.year-y)*10-(note(t)?2:0)-(t.id===picks[who]?1:0);
        return cost(a)-cost(b);
      })[0];
      // An event chapter resolves an ambiguous tag (e.g. the two 马忠).
      // Do this after selecting the anchor but before building the controls.
      const identity=identify(who,e);
      const other=partner?identify(partner,e):'';
      const all=identity?records.filter(t=>identify(who,t)===identity):records;
      const list=partner?all.filter(t=>t.figures.includes(partner)&&(!other||identify(partner,t)===other)):all;
      const years=[...new Set(list.map(t=>t.year))],now=list.filter(t=>t.year===e.year);
      const peers=new Map();
      for(const t of all)for(const f of new Set(t.figures))if(f!==who){
        if(!peers.has(f))peers.set(f,[]);
        peers.get(f).push(t);
      }
      const grounds=[...new Set(now.map(place))].map(id=>({id,events:now.filter(t=>place(t)===id)}));
      return {who,identity,all,partner,list,e,years,now,grounds,peers,note:note(e),index:list.indexOf(e)};
    }
    return {order,normalize,select,byId,names,notes};
  }
  return {create,studies,place,questions};
});
