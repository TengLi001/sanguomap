// Textual uses, official names and modern reference points answer different questions.
// The surviving text stays untouched. Each line links back to a specific paragraph.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.PlaceReadings=api;
})(globalThis,function(){
  const topics=[
    {id:'chang',year:221,title:'许昌与武昌，何时有了「昌」？',
      places:['xuchang','xudu','wuchang'],terms:['许昌武昌','武昌许昌','黄初二年','地名改称','改名'],
      lead:'下邳城破，曹操班师。一段路，小说先写「許都」，再写「許昌」。等到赤壁将战，孔明又说起「武昌」。翻一翻史传，这两个新名字竟出现在同一年。',
      entries:[
        {title:'许 → 许昌',place:'xuchang',ref:'20.2',quote:'操軍回許昌，封賞出征人員',
          context:'班师回许',volume:'02',book:'文帝纪',record:'改許縣爲許昌縣。',
          note:'许是县名，许都是说天子在此建都。直到黄初二年（221），许县才改称许昌。图上许都、许昌合读。',
          links:[['许都故城 · 今许昌市建安区','https://www.xuchang.gov.cn/zjxc/005010/20251205/49e3c6e9-df14-4442-a9d5-10c356cc2676.html']]},
        {title:'鄂 → 武昌',place:'wuchang',ref:'49.25',quote:'武昌一望之地，最為緊要。',
          context:'孔明嘱刘琦守岸',volume:'47',book:'吴主传',record:'權自公安都鄂，改名武昌',
          note:'同在 221 年，孙权从公安迁都到鄂。寻三国时的武昌，须往今天的鄂州看。图中取今城区参考点，不能据此定位古城墙。',
          links:[['吴王城 · 今鄂州','https://www.ezhou.gov.cn/zjez/ezrw/ezdm/202012/t20201217_375360.html'],
            ['今地坐标取约数 · GeoNames','https://www.geonames.org/1811619/ezhou.html'],['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']]},
        {title:'再早一处「许昌」',ref:'2.7',quote:'會稽妖賊許昌造反',context:'孙坚旧事',
          note:'这里的许昌是人名。顺着下一句读下去，还能找到他儿子的名字。'}]},
    {id:'jing',year:209,title:'江陵、南郡、荆州，隔多远？',
      places:['jiangling','nanjun','jingzhou'],terms:['江陵南郡','荆州江陵','荆州南郡','南郡江陵'],
      lead:'把图放到江陵，三个名字几乎叠在一起。从城门往外看，一处城、一郡、一州，各有各的尺度。',
      entries:[
        {title:'江陵在荆州',place:'jiangling',ref:'41.9',quote:'江陵乃荊州要地，不如先取江陵為家。',
          context:'孔明劝刘备取江陵',volume:'54',book:'周瑜传',record:'權拜瑜偏將軍，領南郡太守。',
          note:'江陵是南郡治所，南郡属荆州。史传紧接着写周瑜「屯據江陵」。图上借江陵城为郡、州标出一个参照点，城的归属只说到城为止。',
          links:[['宜荆荆都市圈历史逻辑析 · 湖北省文旅厅','https://wlt.hubei.gov.cn/bmdt/ztzl/zshb/202406/t20240617_5240056.shtml']]},
        {title:'到了「南郡」城下',place:'nanjun',ref:'51.31',quote:'吾奉軍師將令，已取城了。吾乃常山趙子龍也。',
          context:'周瑜仰望敌楼',note:'小说把争夺南郡写到一座城楼上。读到「取城」，还能继续问下去，谁控制了城外的地方？',study:'gate'}]},
    {id:'han',year:219,title:'同一年，两处汉水',
      places:['hanshui','hanmiddle'],terms:['汉江','汉水','汉中汉水','汉水中游','汉水上游','汉水口'],
      lead:'赵云在汉水边等黄忠，关羽在汉水口备战筏。两处都在建安二十四年。若把它们钉在同一点，就把相隔数百里的两边战事放在了一起。',
      entries:[
        {title:'赵云的营前 · 汉中一带',place:'hanshui',ref:'71.19',quote:'吾營前臨漢水，地勢危險',
          context:'赵云嘱张翼守营',volume:'36',book:'赵云传注引《云别传》',record:'夏侯淵敗，曹公爭漢中地',
          note:'从定军山看向汉中。曹军运米北山，黄忠去夺粮，赵云出迎。读这一段用汉水上游作参照，具体营址未定。'},
        {title:'关羽备筏 · 襄阳、樊城一带',place:'hanmiddle',ref:'74.16',quote:'又於漢水口預備戰筏',
          context:'成何提醒于禁',volume:'36',book:'关羽传',record:'秋，大霖雨，漢水汎溢',
          note:'再向东找襄阳、樊城。关羽围樊，水涨后于禁所率七军覆没。小说还写关羽命人筑堰放水，史传这一句只记大雨和河水漫溢。河道依现代底图示意。'}]},
    {id:'newcity',year:228,title:'新城，孟达的郡还是诸葛恪围的城？',
      places:['xincheng','hefei'],terms:['新城','合肥新城','新城郡','房陵'],
      lead:'两处都写作「新城」。先读来信，再看围城。把两句话放回地图，战场已从汉水流域移到淮南。',
      entries:[
        {title:'孟达等回信',place:'xincheng',year:228,ref:'94.8',quote:'卻說孟達在新城，專望心腹人回報。',
          context:'孟达等候孔明的答复',volume:'40',book:'刘封传',record:'合房陵、上庸、西城三郡',recordLabel:'新城郡的由来',
          note:'新城是郡名。魏合并三郡，由孟达领新城太守。地图借今湖北房县一带标出方位，不能据此确定收信的具体地点。'},
        {title:'诸葛恪围城',place:'hefei',year:253,ref:'108.13',quote:'卻說諸葛恪連月攻打新城不下',
          context:'张特守城',volume:'04',book:'三少帝纪',record:'吳太傅諸葛恪圍合肥新城',
          note:'这是吴军进攻的合肥新城。图上借合肥标出大致位置，不能把旧城、新城和逍遥津看作同一个点。'}]},
    {id:'xia',year:208,title:'江夏的兵，为何又到夏口？',
      places:['jiangxia'],terms:['夏口','江夏夏口','夏口江夏'],
      lead:'先找刘琦的官职，再看船队的去向。两个「夏」字背后，一处说的是他领何地的兵，一处说的是他与刘备到了哪里。',
      entries:[
        {title:'江夏太守，俱到夏口',place:'jiangxia',ref:'42.16',quote:'江夏之兵，小姪已盡起至此矣。',
          context:'刘琦见战船拦路',volume:'32',book:'先主传',record:'遇表長子江夏太守琦眾萬餘人，與俱到夏口。',
          note:'江夏是郡名。这里取武汉一带示意赤壁前后的故事方位。今天的江夏区不能用来圈定汉末江夏郡的范围。',
          links:[['江夏沿革 · 江夏区政府','https://www.jiangxia.gov.cn/mljx_22450/202406/t20240627_2421495.shtml']]}]}
  ];
  const get=id=>topics.find(t=>t.id===id);
  const at=id=>topics.find(t=>t.places.includes(id));
  const inChapter=ch=>topics.find(t=>t.entries.some(e=>e.ref.split('.')[0]===String(ch)));
  const line=(id,ref)=>get(id)?.entries.find(e=>e.ref===ref);
  const search=(term,id)=>topics.filter(t=>t.places.includes(id)||term==='地名小考'||t.terms.includes(term)||t.id==='chang'&&term==='221');
  return {topics,get,at,inChapter,line,search};
});
