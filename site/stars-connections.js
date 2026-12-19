// An edited reading path can include a letter or an absence. Only a shared
// meet group in the novel creates a connection in the encounter graph.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.StarConnections=api;
})(globalThis,function(){
  'use strict';
  function extend(data,{scene,group,meet}){
    const after=new Map([
      ['terms',[
        scene('oldcoat','e088','新袍穿在里面','曹操量了关羽的身形，为他做一件新袍。关羽穿上了，刘备送的旧袍却仍在最外面。',
          meet('guan cao','许昌','25.15','關公受之，穿於衣底，上仍用舊袍罩之。')),
        scene('redsteed','e088','最称心的礼物','金帛不曾换来一拜。送出赤兔马，关羽拜了两次。曹操这才听明白，马跑得越快，关羽就越快见到刘备。',
          meet('guan cao','许昌','25.18','吾知此馬日行千里，今幸得之，若知兄長下落，可一日而見面矣。'))
      ]],
      ['beneathflag',[
        scene('whitehill','e089','两人并坐','关羽骑着赤兔赶到白马。两人坐下，诸将围立在身旁。曹操指给他看的，是山下颜良的大军。',
          meet('guan cao','白马 · 土山','25.27','操引關公上土山觀看。操與關公坐，諸將環立。'))
      ]],
      ['frontline',[
        scene('hangseal','e091','留下的与带走的','金银封在库里，印悬在堂上。关羽带着两位嫂嫂出了北门。那匹赤兔马呢？小说让它又出现了一次。',
          group('solo','guan','许昌','26.25','懸漢壽亭侯印於堂上，請二夫人上車。關公上赤兔馬')),
        scene('bridgecoat','e091','刀尖上的第二件袍','曹操追来送行，又递上一件锦袍。关羽没有下马。他把新袍披在了外面，却隔着一柄刀的距离。',
          meet('guan cao','桥上 · 许昌以北','27.5','雲長恐有他變，不敢下馬，用青龍刀尖挑錦袍披於身上'))
      ]],
      ['pass',[
        scene('lastreins','e166','最后来的故人','曹操已经过去，守路的人还在犹豫。张辽忽然赶到，关羽长叹一声。土山上，正是他把关羽的话带下山。',
          meet('guan liao','华容道','50.19','張遼驟馬而至，雲長見了，又動故舊之情；長歎一聲，並皆放去'))
      ]]
    ]);
    const scenes=data.scenes.flatMap(s=>[s,...(after.get(s.id)||[]).map(x=>({...x,art:['oldcoat','redsteed','hangseal'].includes(x.id)?'city':'road'}))]);
    const bonds=data.bonds.map(b=>b[0].split(' ').sort().join('-')==='guan-liao'?
      [b[0],b[1],b[2],b[3]+' lastreins xuchang',b[4]+' 再遇 独归',b[5]]:b);
    bonds.push(
      ['guan cao','两件锦袍','恩义','vouch mount terms oldcoat redsteed whitehill hangseal bridgecoat pass lastreins','求情 传话 三约 赠袍 赠马 并坐 挂印 辞行 重逢 回马','为什么曹操送了两次袍子？先看关羽怎样收礼，再看两人谁先放谁走。'],
      ['liu zhao','两次托付之间','故交','hands hill return recognise plea farewell','握别 相认 并坐 旧事 进谏 临别','从公孙瓒帐下的一次握手，到托孤时那一声「故交」。刘备希望赵云为他看顾谁？'],
      ['cao shao','推上盟坛的人','对手','alliance seats refuse barefoot nightwarning flight heir','推举 同席 疑信 迎客 夜谏 脱身 临终','曹操提名，袁绍登坛。到了官渡，两人接待同一位来客的方式已大不相同。'],
      ['quan su','众人散后','君臣','invite couch sleeve legacy pavilion relay','引见 留客 密语 遗书 赴宴 继任','孙权两次私下和鲁肃说话。等到他又说起子敬的名字，陆口已换了几任主人。'],
      ['yu su','荐来的人','故交','invite cross debate visit baqiu legacy mourning','请来 渡江 引见 问计 辞世 遗荐 送别','周瑜请鲁肃来见孙权。鲁肃后来领着另一位客人，敲响了周瑜的门。'],
      ['yu quan','江东有谁','君臣','inherit invite resolve baqiu legacy relay','急问 请贤 赐剑 遗书 拆信 回望','周瑜先替孙权推荐了一个人，临终的信里又写下了那个名字。'],
      ['meng xun','病榻前的来客','交接','ill relay young homemail banquet command oldmarshal','探病 荐任 接印 入城 宴席 受命 卸甲','陆逊探病时还没有领兵。吕蒙看中了他身上哪一点，才放心把陆口交给他？'],
      ['yi shuang','同扶一位少主','共事','remember assist palace wealth wishlost','托孤 扶立 夺桥 犹疑 事败','十年前同受一纸托付，十年后一个人守住浮桥，一个人在城外等到天明。'],
      ['ai wei','在对面认出老师','对手','teacher echoes wheat summitcry edictwest late dawn fall cart','忆师 对阵 屯田 过岭 闻降 解甲 被收 兵变 末路','隔着两军，姜维看见邓艾摆出老师的旧阵法。再读两人各自走向的终局。'],
      ['yu liang','来客与送客人','对手','debate fog pledge away wake baqiu watch mourning','相见 雾中 献策 别舟 江上 长叹 料事 吊唁','鲁肃陪孔明登门。再陪他来见周瑜时，鲁肃听见的只有哭声。']
    );
    return {...data,scenes,bonds};
  }
  return {extend};
});
