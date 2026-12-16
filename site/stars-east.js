// A volume can weave new scenes around stable chapter anchors in the first book.
(function(root){
  function extend({people,scenes},{person,scene,group,meet}){
    const east=[
      person('quan','孙权','仲谋','#ffae5a'),person('yu','周瑜','公瑾','#ff7571'),
      person('su','鲁肃','子敬','#6ddde7'),person('gai','黄盖','公覆','#f8e790'),
      person('hao','孙皓','元宗','#c5baff')
    ];
    const solo=(...args)=>group('solo',...args),death=(...args)=>group('death',...args);
    const parts=new Map(),volume=[];
    function insert(after,art,item,inVolume=true){
      if(!parts.has(after))parts.set(after,[]);
      parts.get(after).push({...item,art});
      if(inVolume)volume.push(item.id);
    }
    insert('return','river',scene('inherit','e102','接过江东','孙权接过父兄的基业，先问周瑜怎样守住。周瑜的回答，落在一个「人」字上。',
      meet('quan yu','江东','29.26','權曰：「今承父兄之業，將何策以守之？」瑜曰：「自古『得人者昌，失人者亡』。')));
    insert('return','grove',scene('invite','e102','为君延客','周瑜亲自去请鲁肃。说服这位故人的那句话里，臣也可以选择自己的君主。',
      meet('yu su quan','江东','29.28','肅從其言，遂同周瑜來見孫權。權甚敬之，與之談論，終日不倦。')));
    insert('return','dusk',scene('couch','e102','一榻夜谈','众人都已散去，到了深夜，孙权只留下鲁肃。就在这一榻之间，鲁肃说出了「鼎足江东」。',
      meet('quan su','江东','29.29','權留魯肅共飲，至晚同榻抵足而臥。')));
    insert('boat','river',scene('cross','e141','同舟向东','船还没靠岸，鲁肃已在替孔明担心。他叮嘱客人见到孙权时，别把曹军说得太强。',
      meet('su liang','往柴桑 · 舟中','43.1','魯肅、孔明辭了玄德、劉琦，登舟望柴桑郡來。二人在舟中共議')));
    insert('boat','grove',scene('sleeve','e149','执手一问','众人都在堂上等一个答复。孙权起身，鲁肃跟了出来。那句最难说的话，留到此刻才说。',
      meet('quan su','柴桑','43.4','權知肅意，乃執肅手而言曰：「卿欲如何？」')));
    insert('boat','grove',scene('guest','e150','阶前相迎','鲁肃口中的卧龙，终于来到孙权面前。两人一开口，先提起牵线的子敬。',
      meet('quan liang','柴桑','43.20','孫權曰：「多聞魯子敬談足下之才，今幸得相見，敢求教益。」孔明曰')));
    insert('boat','dusk',scene('debate','e142','夜访公瑾','鲁肃第二次带孔明去见人。这一晚，周瑜迎出中门。坐定后，先发问的还是鲁肃。',
      meet('yu su liang','柴桑','44.6','魯子敬引孔明來拜。瑜出中門迎入。敘禮畢，分賓主而坐。')));
    insert('boat','river',scene('resolve','e152','一言定计','孙权听了周瑜的话，当众表明心意。周瑜却还有一件事放不下，入夜后又去见他。',
      meet('quan yu','柴桑','44.18','卿言當伐，甚合孤意。此天以卿授我也。」瑜曰')));
    insert('boat','mist',scene('fog','e157','江雾两端','鲁肃与孔明在船上听鼓声。隔着浓雾，曹操在自己的寨中听见了同一阵鼓。',
      meet('su liang','江上 · 船中','46.8','魯肅驚曰：「倘曹兵齊出，如之奈何？」孔明笑曰'),
      solo('cao','曹营 · 水寨','46.9','卻說曹操寨中，聽得擂鼓吶喊')));
    insert('boat','dusk',scene('pledge','e158','公覆夜至','周瑜独坐帐中，黄盖悄悄来访。第二天众人眼里的那场争执，起于这一夜的相托。',
      meet('gai yu','三江口 · 帐中','46.22','忽見黃蓋潛入軍中來見周瑜。瑜問曰：「公覆夜至，必有良謀見教。」')));
    insert('boat','mist',scene('visit','e158','众人散后','鲁肃去看过黄盖，又来到孔明船中。他问起白天的事，听到孔明道破其中缘由。',
      meet('su liang','三江口 · 舟中','46.28','魯肅也往看問了，來至孔明船中，謂孔明曰')));
    insert('boat','river',scene('away','e164','一舟先去','周瑜派来的人隔船传话。孔明站在船尾，请他们替自己向都督告别。',
      solo('liang','返夏口 · 舟中','49.16','諸葛亮暫回夏口，異日再容相見。')));
    insert('boat','river',scene('sails','e164','隔江望帆','黄盖在第三只船上。隔江的曹操认出了旗号，还以为来人是要投降。点两颗星，各读一岸。',
      solo('gai','江上 · 船中','49.32','黃蓋在第三隻火船上'),
      solo('cao','曹营 · 中军','49.33','操在中軍遙望隔江')));
    insert('boat','river',scene('wake','e164','船到江心','翻过一回，叙述又回到江面。左、中、右三路船影里，这次才点出周瑜的名字。',
      solo('yu','赤壁 · 江心','50.2','正中是周瑜，程普，徐盛，丁奉，大隊船隻都到')));
    insert('pass','mist',scene('baqiu','e187','星落巴丘','周瑜在巴丘写下给孙权的最后一封信。信里托付的人，正是当初他亲自请来的那位客人。',
      death('yu','巴丘','57.3','仰天長歎曰：「既生瑜，何生亮？」連叫數聲而亡。')));
    insert('pass','dusk',scene('legacy','e187','一纸荐书','周瑜的信送到，孙权拆开才读到鲁肃的名字。这一次，送来举荐的是一封遗书。',
      group('reader','quan','','57.4','權聞周瑜死，放聲大哭。拆視其書'),
      group('letter','yu','','57.4','眾將將所遺書緘，遣人飛報孫權'),
      group('named','su','','57.4','乃薦魯肅以自代也。')));
    insert('pass','mist',scene('watch','e187','将星在东','在荆州，刘备问孔明，周瑜之后谁会领兵。孔明说出鲁肃的名字，接着把目光投向东方。',
      meet('liang liu','荆州','57.6','玄德問孔明曰：「周瑜既死還當如何？」孔明曰：「代瑜領兵者，必魯肅也。亮觀天象，將星聚於東方。'),
      group('named','su','','57.6','代瑜領兵者，必魯肅也。'),
      group('memory','yu','','57.6','周瑜既死還當如何？')));
    insert('pass','mist',scene('mourning','e188','柴桑一哭','鲁肃看见孔明伏地大哭，也跟着伤感。回想当年，他曾亲自领这位客人去见周瑜。',
      meet('su liang','柴桑','57.8','魯肅見孔明如此悲切，亦為感傷'),
      group('memory','yu','','57.8','人盡道公瑾與孔明不睦，今觀其祭奠之情，人皆虛言也。')));
    insert('letter','river',scene('pavilion','e224','陆口相迎','从前在船上叮咛孔明的鲁肃，如今站在岸上等另一位客人。那面红旗上只写了一个「关」字。',
      meet('su guan','陆口 · 亭中','66.13','魯肅驚疑，接入亭內。敘禮畢，入席飲酒，舉盃相勸，不敢仰視。雲長談笑自若。')));
    insert('autumn','mist',scene('luoyang','e271','建安暮年','当年在许昌，曹操把天下英雄数到两个人便停了。二十年后，洛阳的故事写到了尽头。',
      death('cao','洛阳','78.19','須臾，氣絕而死。壽六十六歲，時建安二十五年春正月也。')),false);
    insert('wind','mist',scene('jianye','e381','建业风起','当年向周瑜问计的年轻人，如今也要在榻前交代后事。小说把他的年寿写作七十一岁。',
      death('quan','建业','108.4','囑訖而薨。在位二十四年，壽七十一歲。')));
    insert('wind','river',scene('last','e424','江流依旧','孙权的孙子孙皓出降。三国的故事在建业收束。回到八十年前，江东的第一问仍是怎样守住父兄的基业。',
      solo('hao','建业','120.41','皓從之，亦輿櫬自縛，率諸文武，詣王濬軍前歸降。')));
    // Each pane reuses a scene's original paragraph. It may highlight a different
    // clause in that paragraph to bring out the contrast.
    const pairs=[
      ['两次托付','初掌江东，孙权问周瑜如何守成。五十二年后，轮到他把后事交给别人。',
        ['inherit','quan','孙权问计','今承父兄之業，將何策以守之？'],
        ['jianye','quan','榻前嘱托','乃召太傅諸葛恪、大司馬呂岱至榻前囑以後事。']],
      ['两荐鲁肃','第一次，周瑜亲自领他来。十年后，信里要他接过自己的位置。',
        ['invite','su','亲自引见','肅從其言，遂同周瑜來見孫權。'],
        ['legacy','yu','遗书荐举','魯肅忠烈，臨事不苟，可以代瑜之任。']],
      ['同舟与同悲','鲁肃第一次陪孔明过江，怕他把话说得太重。到柴桑吊唁时，他又被孔明的恸哭打动。',
        ['cross','su','舟中的叮咛','先生見孫將軍，切不可實言曹操兵多將廣。'],
        ['mourning','su','灵前的眼泪','魯肅見孔明如此悲切，亦為感傷']],
      ['同一江雾','同一场雾，船上的笑声与寨中的迟疑，隔了一个段落。',
        ['fog','liang','孔明在船上','吾料曹操於重霧中必不敢出。'],
        ['fog','cao','曹操在寨中','重霧迷江，彼軍忽至，必有埋伏，切不可輕動。']],
      ['谁知内情','黄盖早已亲口应下。次日，鲁肃还在追问孔明，为什么没有劝阻周瑜。',
        ['pledge','gai','黄盖夜访','某願行此計。'],
        ['visit','su','鲁肃问客','先生是客，何故袖手旁觀，不發一語？']],
      ['一旗两望','旗上写的是同一个名字。黄盖知道自己为何而来，曹操却从旗号里看到了降意。',
        ['sails','gai','黄盖 · 来船','旗上大書「先鋒黃蓋」。'],
        ['sails','cao','曹操 · 中军','公覆來降，此天助我也！']],
      ['两度观星','从荆州望向江东的人，二十四年后也成了后人仰望的那颗星。',
        ['watch','liang','荆州 · 孔明观星','亮觀天象，將星聚於東方。'],
        ['wind','liang','五丈原 · 众将近前','孔明不答。眾將近前視之,已薨矣。']]
    ];
    const all=scenes.flatMap(s=>[s,...parts.get(s.id)||[]]);
    if(all.length!==scenes.length+[...parts.values()].reduce((sum,items)=>sum+items.length,0))throw Error('Check insertion anchors for the eastern volume');
    return {people:[...people,...east],scenes:all,pairs,volumes:[{id:'east',title:'江东群星',ids:volume}]};
  }
  if(typeof module==='object')module.exports=extend;else root.EastVolume=extend;
})(globalThis);
