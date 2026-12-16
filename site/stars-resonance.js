// Paths through the novel. Supplementary passages have their own citations, and
// never insert an encounter or lifespan into the atlas's encounter index.
(function(root){
 function build(model){
  const name=id=>model.people.get(id).name,at=id=>model.byId.get(id);
  const modes=new Map();
  function mode(key,title,tag,groups){
   const paths=new Map(groups.map(g=>[g.key,g]));
   modes.set(key,{key,title,tag,paths});
  }
  function row(scene,title,note,focus,options={}){
   const s=at(scene),group=s.roles.get(focus);
   if(!group)throw Error('Unknown source '+scene+'/'+focus);
   return {scene:s,title,note,focus,group,...options};
  }
  const proof=(ids,place,ref,quote)=>({kind:ids.includes(' ')?'meet':'solo',ids:ids.split(' '),place,ref,quote});
  // B26. A single host changes seats, while the cast retains the same positions.
  const knots=[
   ['invite','谁把子敬带来','先被引见的人，是鲁肃。周瑜陪他来见孙权，两人一直谈到天晚。','yu'],
   ['couch','众人散后','门外脚步声渐远，孙权又把鲁肃留下。一张榻、两个人，话题却是整个江东。','quan'],
   ['cross','请问孔明','鲁肃到江夏拜会刘备。问到曹操的虚实，刘备说，除非问孔明。子敬立刻求见。','liu',proof('su liu','江夏 · 后堂','42.25','肅曰：「孔明安在？願求一見。」')],
   ['cross','同舟向东','等到下一回，孔明已经和子敬同坐一条船。尚未靠岸，鲁肃就开始替这位客人操心。','liang'],
   ['sleeve','追到堂外','鲁肃独自跟了出去。孙权握住他的手，问他又是怎样的主意。','quan'],
   ['debate','又到中门','八年前，是周瑜领他去见孙权。今夜换作鲁肃领孔明来见周瑜。三个名字，终于落在同一段里。','yu'],
   ['legacy','没有来客','一封遗书到了孙权手里。周瑜又一次把鲁肃荐给他。这回，再没有人陪着鲁肃走进门。','quan'],
   ['mourning','仍是子敬','再来柴桑时，孔明已是来吊祭的客人。看见他伏地大哭的，还是当初引路的鲁肃。','liang']
  ].map(([id,title,copy,peer,source])=>{
   const s=at(id),group=source||s.roles.get(peer);
   return row(id,title,copy,'su',{peer,group,lit:group.kind==='meet'?group.ids:[],extra:!!source});
  });
  mode('threads','群星牵线','从子敬的一次引见读起',[{key:'su',title:'引路人 · 鲁肃',ids:['su','yu','quan','liu','liang'],rows:knots}]);

  // B27. The titles name a passage's relative time, not a reconstructed clock.
  function night(key,title,entries){
   const rows=entries.map(([id,who,place,time,heading,note,ref,quote])=>{
    const group=proof(who,place,ref,quote);
    return {scene:at(id),focus:who,title:heading,note,group,place,time,extra:true};
   });
   return {key,title,rows};
  }
  mode('night','同一个夜晚','换一双眼睛，看同一夜的江山',[
   night('fog','雾江 · 两岸',[
    ['fog','su','江心 · 舟中','四更','为何唤我','等了两日，孔明都没有动静。到了第三日四更，他忽然把鲁肃请进船舱。江上连对面的人都看不清。','46.7','至第三日四更時分，孔明密請魯肅到船中。'],
    ['fog','su','江心 · 舟中','五更','鼓声一起','水寨近了。四下只有白茫茫的雾，鲁肃先听见了自己船上的鼓声。他转过身去，问孔明怎么办。','46.8','魯肅驚曰：「倘曹兵齊出，如之奈何？」'],
    ['fog','liang','江心 · 舟中','五更','且斟一杯','同一条船，同一阵鼓声。鲁肃在等一个回答，孔明笑了，招呼子敬喝酒，等雾散了再回去。','46.8','吾等只顧酌酒取樂，待霧散便回。'],
    ['fog','cao','北岸 · 水寨','五更','只闻其声','把目光移到北岸。曹操听到的是隔水传来的声音，看不清对面是谁，更不知道那两个人在说什么。','46.9','卻說曹操寨中，聽得擂鼓吶喊'],
    ['fog','su','归舟','日高','雾散才问','江水把船送向归路。子敬终于问出了那个从四更一直留到天亮的问题，你怎么知道今天会有这样的大雾？','46.11','何以知今日如此大霧？']
   ]),
   night('east','南屏 · 风起',[
    ['away','yu','江东 · 帐前','近夜','旗影不动','隆冬近夜，天上没有一丝云。周瑜看着不动的旗，问鲁肃，哪里来的东南风？','49.11','隆冬之時，怎得東南風乎？'],
    ['away','su','江东 · 帐前','近夜','我信他','同在帐前，鲁肃只回了一句话。旗还没有动，他已经把自己的判断告诉了周瑜。','49.11','吾料孔明必不謬談。'],
    ['away','yu','江东 · 帐外','将近三更','旗脚转了','先有声音，接着旗幡动了。周瑜走出帐门，抬头看时，旗脚已朝西北飘去。','49.12','霎時間東南風大起。'],
    ['away','liang','返夏口 · 船尾','风起后','隔船留话','江上的孔明站在船尾，请来人替他捎一句告别。鲁肃相信的那阵风，已经吹到了水面上。','49.16','諸葛亮暫回夏口，異日再容相見。']
   ]),
   night('dipper','五丈原 · 夜望',[
    ['wind','liang','蜀营 · 帐外','是夜','那一颗','孔明让人扶着走到帐外。他仰头看北斗，指向一颗星。众人顺着他的手望去，星色已经暗了。','104.10','是夜孔明令人扶出,仰觀北斗'],
    ['wind','liang','蜀营 · 帐内','归帐后','没有回答','视线从天上落回帐中。众将走到跟前，再没有听见先生回答。','104.12','孔明不答。眾將近前視之,已薨矣。'],
    ['wind','yi','魏营 · 遥望','同夜异地','另一双眼睛','书中又把这一夜写了一遍。司马懿站在另一边，从星光的去向猜测蜀营里刚刚发生的事。','104.19','卻說司馬懿夜觀天文,見一大星,赤色,光芒有角']
   ])
  ]);

  // B28. The two ends are the first and last selected appearances together.
  const pairs=[];
  for(const a of model.people.keys())for(const {peer:b,items} of model.circle(a)){
   if(a>=b||items.length<2)continue;
   pairs.push({key:a+'-'+b,title:name(a)+' · '+name(b),ids:[a,b],rows:items.map(({scene,group},i)=>({
    scene,group,focus:a,title:scene.title,note:scene.note,time:i===0?'初次同场':i===items.length-1?'末次同场':'再相见'
   }))});
  }
  pairs.sort((a,b)=>b.rows.length-a.rows.length);
  mode('meet','人生若只如初见','翻看选段中第一次与最后一次同场',pairs);

  // B29. Memory is quoted from later passages. A flashback staged by the editor is excluded.
  const speakers={tears:'liang',remember:'rui',plea:'liu',night:'zhang',againwhite:'liu',wood:'yi',teacher:'wei',watch:'liu',mourning:'su',relay:'quan',ifonly:'cao',weeping:'cao',weststar:'liang',cupagain:'yan'};
  const recollections=[];
  for(const dead of ['liang','guan','yu','liu','jia','pang','dian','yang']){
   const death=model.deaths.get(dead);
   const rows=model.list(dead).filter(s=>s.roles.get(dead).kind==='memory').map(s=>{
    const witness=speakers[s.id];
    if(!s.roles.has(witness))throw Error('Missing witness at '+s.id);
    const group=s.roles.get(dead);
    return {scene:s,group,focus:dead,witness,title:s.title,note:s.note,
     time:s.year===death.year?'同年':(s.year-death.year)+' 年后'};
   });
   recollections.push({key:dead,title:name(dead)+' · '+death.title,death,rows});
  }
  mode('memory','故人已去','谁还记得那颗星',recollections);

  // B30. Five old lights and five later ones. Entrances mark this sequence's focus.
  const steps=[
   ['autumn','guan','父子同行','建安二十四年冬，关羽与关平的消息一道传来。桃园的三颗星，第一次缺了一角。'],
   ['luoyang','cao','煮酒的人','许昌那年，曹操把天下英雄数到两个人。二十年后，洛阳的星光先落，刘备还在。'],
   ['night','zhang','只剩一人','阆中传来张飞的死讯。把目光移回桃园，曾经同声立誓的三个人，如今只有一人能听到这个消息。'],
   ['brothersagain','bao','两件白袍','张苞比关兴年长一岁。刘备让关兴拜他为兄。两个孩子就在帐前立誓，像极了父亲们的当年。'],
   ['command','xun','江东新主将','当年那个自称年幼的书生，今天站到了孙权面前。陆逊仍然推辞，他担心老臣们不肯听他的话。'],
   ['trust','liu','白帝执手','十六年前，刘备俯身拜见孔明。如今他一手掩泪，一手执着孔明的手。'],
   ['echo','liu','桃园已远','到白帝城这一天，三颗星都落了。那年花下的誓言，从此只能回头去听。'],
   ['home','shan','出城相迎','刘禅出城迎接。回到成都的是父亲的灵柩，还有带着遗诏的丞相。'],
   ['phoenix','wei','今遇伯约','姜维下马，孔明下车，又一次有人紧紧握住了另一个人的手。'],
   ['pages','liang','二十四篇','六年过去，姜维又来到榻前。孔明将平生所学写成二十四篇，告诉他，这些书只传给你。'],
   ['wind','liang','秋风过后','众将走近，孔明没有回答。看向留下的星光，姜维的故事还没有写完。']
  ].map(([id,who,title,copy])=>row(id,title,copy,who));
  mode('fall','一代人的落幕','从临沮到五丈原',[{key:'years',title:'219 — 234 年',rows:steps,
   old:['guan','cao','zhang','liu','liang'],next:['xing','bao','xun','shan','wei'],entrance:[3,3,4,7,8]}]);
  return modes;
 }
 if(typeof module==='object')module.exports=build;else root.StarResonance=build;
})(globalThis);
