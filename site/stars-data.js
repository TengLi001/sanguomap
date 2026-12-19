// Each group is one piece of evidence at one moment. Never merge groups by chapter,
// event or location. The order of scenes within the same year is editorial.
(function(root){
  const person=(id,name,style,color)=>({id,name,style,color});
  const people=[
    person('liu','刘备','玄德','#ffce77'),person('guan','关羽','云长','#7be6d8'),
    person('zhang','张飞','翼德','#ff9476'),person('zhao','赵云','子龙','#a7cdff'),
    person('liang','诸葛亮','孔明','#dad0ff'),person('cao','曹操','孟德','#f2a4bd')
  ];
  const group=(kind,ids,place,ref,quote)=>({kind,ids:ids.split(' '),place,ref,quote});
  const meet=(...args)=>group('meet',...args);
  const scene=(id,event,title,note,...groups)=>({id,event,title,note,groups});
  const scenes=[
    scene('oath','e002','桃园一誓','三人还没有排定长幼，先把各自的名字，写进了同一句誓言。',
      meet('liu guan zhang','涿郡 · 桃园','1.14','念劉備、關羽、張飛，雖然異姓，既結為兄弟，則同心協力')),
    scene('wine','e075','青梅煮酒','曹操指向刘备，又指向自己。雷声响起时，关羽和张飞还没有赶到。',
      meet('liu cao','许昌 · 后园','21.8','今天下英雄，惟使君與操耳。')),
    scene('rain','e075','雨停之后','等雨住了，后园才闯进两个人。曹操笑着叫人取酒，给他们压惊。',
      meet('guan zhang liu cao','许昌 · 后园','21.11','天雨方住，見兩個人撞入後園，手提寶劍，突至亭前，左右攔擋不住。操視之，乃關、張二人也。')),
    scene('hill','e100','故人下山','山上那人还没报姓名，刘备先喊了一声「子龙」。关羽和刘备一起下马。',
      meet('liu zhao guan','卧牛山','28.29','原來果然是趙子龍。玄德，關公，俱下馬相見')),
    scene('return','e098','古城重聚','桃园的三个人又坐到了一处。这次，书里数到第四个名字，是赵云。',
      meet('liu guan zhang zhao','古城','28.32','今日君臣重聚義，正如龍虎會風雲。時玄德，關，張，趙雲')),
    scene('cottage','e127','草庐初见','两次留名，这一次终于等到先生更衣出迎。刘备见了他，先俯身下拜。',
      meet('liu liang','隆中 · 草庐','38.6','玄德下拜曰：「漢室末冑、涿郡愚夫，久聞先生大名，如雷貫耳。')),
    scene('boat','e140','汉津相问','关羽把一家人请到船上坐定，第一句却问起了没有上船的那个人。',
      meet('guan liu','汉津 · 船中','42.14','雲長問曰：「二嫂如何不見？」玄德訴說當陽之事。')),
    scene('pass','e166','华容相逢','一个人正等在路上，另一个开口问的却是别来无恙。',
      meet('guan cao','华容道','50.18','操從其說，即縱馬向前，欠身謂雲長曰：「將軍別來無恙？」')),
    scene('letter','e216','一封蜀书','关羽与孔明同坐。关平来到父亲面前，呈上了刘备的信。',
      meet('guan liang','荆州','63.12','孔明與雲長等正坐間，人報關平到。'),
      group('letter','liu','','63.12','關平入，呈上玄德書信。')),
    scene('edict','e247','一诏两地','刘备登坛在沔阳。等费诗捧诏而来，关羽迎接他的地方却在荆州。张飞和赵云也在封赏名单上。',
      group('solo','liu','沔阳 · 登坛','73.5','許靖、法正請玄德登壇'),
      group('solo','guan','荆州 · 迎诏','73.21','齎捧誥命投荊州來。雲長出郭，迎接入城。'),
      group('named','zhang zhao','','73.5','封關羽、張飛、趙雲、馬超、黃忠為五虎大將軍')),
    scene('autumn','e265','岁暮星沉','书中把这一别记在建安二十四年的冬天。再回望桃园，三人曾盼望同日而终。',
      group('death','guan','临沮一带 · 据纪事','77.8','於是關公父子皆遇害'),group('death','ping','临沮一带 · 据纪事','77.8','於是關公父子皆遇害')),
    scene('plea','e280','公与私','刘备念及亡弟，赵云劝他先想天下。此刻说话的是两个人。',
      meet('liu zhao','成都','81.1','漢賊之讎，公也；兄弟之讎，私也。'),
      group('memory','guan','','81.1','孫權害了朕弟')),
    scene('night','e281','阆中一夜','张飞日夜思念关羽。消息传出阆中时，刘备已择期出师。',
      group('death','zhang','阆中','81.11','飛大叫一聲而亡。時年五十五歲。'),
      group('memory','guan','','81.10','此是君侯思念關公，以致如此。')),
    scene('trust','e301','白帝托孤','隆中初见时，刘备向孔明下拜。十六年后，刘备一手掩泪，一手握住了他。',
      meet('liu liang','白帝城 · 永安宫','85.14','先主命內侍扶起孔明，一手掩淚，一手執其手')),
    scene('farewell','e301','患难至今','托付完孔明，刘备又叫住了赵云。从卧牛山的那声「子龙」到今天，已是二十三年。',
      meet('liu zhao','白帝城 · 永安宫','85.16','朕與卿於患難之中，相從到今，不想於此地分別。')),
    scene('echo','e301','回望桃园','一人辞世，两人已先去。让我们回到最初的桃园，再听一次他们共同许下的愿望。',
      group('death','liu','白帝城 · 永安宫','85.16','言畢，駕崩，壽六十三歲'),
      group('echo','guan zhang','','1.14','不求同年同月同日生，但願同年同月同日死。')),
    scene('wind','e371','秋风五丈原','当年的草庐外，来客等先生醒来。这一次，众将走近，孔明再也没有回答。',
      group('death','liang','五丈原','104.12','孔明不答。眾將近前視之,已薨矣。'))
  ];
  // Optional backgrounds use the same atlas plates as the portable book.
  const plates={oath:'grove',wine:'grove',rain:'grove',cottage:'snow',boat:'crossing',letter:'snow',
    autumn:'mist',night:'mist',trust:'dusk',farewell:'dusk',echo:'grove',wind:'mist'};
  const extend=typeof module==='object'?require('./stars-east'):root.EastVolume;
  const volumes=typeof module==='object'?require('./stars-volumes'):root.StarVolumes;
  const supplemental=typeof module==='object'?require('./stars-connections'):root.StarConnections;
  const library=volumes(extend({people,scenes:scenes.map(s=>({...s,art:plates[s.id]||'road'}))},
    {person,scene,group,meet}),{person,scene,group});
  const data=supplemental.extend(library,{scene,group,meet});
  if(typeof module==='object')module.exports=data;else root.StarLibrary=data;
})(globalThis);
