// The year belongs to the history thread. Novel dates come from their linked events.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.Collation=api;
})(globalThis,function(){
  const leaves=[
    {id:'hill',year:200,place:'xiapi',event:'e087',title:'关羽是降，还是被擒？',
      sources:[['01','武帝纪','備將關羽屯下邳，復進攻之，羽降。'],['36','关羽传','曹公禽羽以歸，拜為偏將軍，禮之甚厚。']],
      ref:'25.8',quote:'吾今只降漢帝，不降曹操',
      note:'同一部《三国志》，写曹操用「降」，写关羽用「禽」。两种措辞都没有列出条件。小说把这一刻留给关羽自己说话，让他在土山上向张辽开出三件事。'},
    {id:'fire',year:208,place:'chibi',event:'e164',title:'船挨着，还是锁着？',
      sources:[['54','周瑜传','然觀操軍船艦，首尾相接，可燒而走也。']],
      ref:'49.35',quote:'又被鐵環銷住，無處逃避。',
      note:'黄盖在传中看见了火势可以相连的条件。小说又添了一道铁环，把船上人想逃而不得的瞬间写了出来。单凭「首尾相接」四字，无法断定船是怎样连起来的。'},
    {id:'gate',year:209,place:'jiangling',event:'e168',title:'周瑜到了城下，谁在城上？',
      sources:[['54','周瑜传','以下雋、漢昌、劉陽、州陵為奉邑，屯據江陵。']],
      ref:'51.31',quote:'吾奉軍師將令，已取城了。吾乃常山趙子龍也。',
      note:'读传要看最后四字。周瑜领南郡太守是官职，「屯據江陵」才交代他驻在哪里。小说却让赵云从城楼上开口，读者和周瑜一起，到了城下才知道谁先入城。'},
    {id:'loan',year:210,novelYear:209,place:'jiangling',event:'e179',title:'借荆州，谁签了字？',
      sources:[['54','鲁肃传','惟肅勸權借之，共拒曹公。']],
      ref:'54.5',quote:'玄德親筆寫成文書一紙，押了字。保人諸葛孔明也押了字。',
      note:'传里点出鲁肃的用意，没在这句话里开列疆界。图志按南郡交接处理江陵城，不能由此推到整个荆州。小说写完两个人押字还没停，接着读，看看谁也成了保人。'},
    {id:'arrows',year:213,place:'ruxukou',novelYear:208,novelPlace:'sanjiangkou',event:'e157',title:'草船借箭，谁在调转船头？',
      sources:[['47','吴主传注引《吴历》','弓弩不得妄發。'],['47','吴主传注引《魏略》','船偏重將覆，權因回船，復以一面受箭，箭均船平，乃還。']],
      ref:'46.10',quote:'孔明教把船掉轉，頭東尾西，逼近水寨受箭',
      note:'建安十八年，曹操与孙权在濡须一带相持。裴松之的注文列出两说。《吴历》写曹操下令不得随意放箭。《魏略》写孙权转船，让两边均匀受重，免于倾覆。小说里，鲁肃把船借给孔明，孔明转船是为了取箭。人物、目的与年月各有区别。'},
    {id:'bridge',year:215,place:'hefei',event:'e229',title:'合肥一战，先退的是谁？',
      sources:[['17','张辽传','權守合肥十餘日，城不可拔，乃引退。遼率諸軍追擊，幾復獲權。']],
      ref:'67.30',quote:'孫權收回馬來有三丈餘遠，然後縱轡加鞭，那馬一跳飛過橋南。',
      note:'传里先写孙权撤军，再写张辽追击。小说在上一段让吴军追着佯败的乐进赶去，转眼孙权自己成了被追的人。回看第五十三回，那里救下孙权的是程普。'},
    {id:'mail',year:219,place:'jiangling',event:'e258',title:'家里报平安，军心为何散了？',
      sources:[['54','吕蒙传','羽人還，私相參訊，咸知家門無恙，見待過於平時，故羽吏士無鬬心。']],
      ref:'76.15',quote:'有附家書者，有口傳音信者，皆言家門無恙，衣食不缺。',
      note:'两段都有「家門無恙」。传里一句写到军心，小说把传话的过程拆给了城中家眷、使者和营中士卒。再往下读一段，听听士卒收到消息后怎样说。'}
  ];
  const books={後漢書:'后汉书',三國志:'三国志',晉書:'晋书'};
  function source(book,label,quote){
    const url='https://zh.wikisource.org/wiki/'+book+(quote?'#:~:text='+encodeURIComponent(quote):'');
    return '<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>';
  }
  function bibliography([year,,,,volume,path]){
    const [book,num]=path.split('/卷');
    return '<details class="yearRoute bibliography"><summary>查 '+year+' 年史料 · 两卷</summary>'+
      source('資治通鑑/卷0'+volume,'《资治通鉴》卷 '+volume)+source(path,'《'+books[book]+'》卷 '+Number(num))+
      '<p class="localNote">联网打开维基文库。两卷供查当年主事，可能沿用同一材料，未必涵盖提要中的每一项。</p></details>';
  }
  function find(year,place){
    if(place){
      const second=leaves.find(x=>x.novelYear===year&&x.novelPlace===place);
      if(second)return second;
    }
    return leaves.find(x=>x.year===year&&(!place||x.place===place||
      x.place==='jiangling'&&['jingzhou','nanjun'].includes(place)||x.id==='bridge'&&place==='xiaoyaojin'));
  }
  return {leaves,find,source,bibliography};
});
