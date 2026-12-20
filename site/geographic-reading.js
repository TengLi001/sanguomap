// A geographic question is a short reading of the main map. Keep the same
// viewport from one year to the next, and use the existing town and year data.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.GeographicReading=api;
})(globalThis,function(){
  'use strict';
  const sheets=[{
    id:'jing',title:'江汉之间',question:'荆州为什么如此重要？',
    search:/^(?:荆州(?:为(?:什么|何)(?:如此|这么|那么)?重要|的重要性|的?地理位置|的?战略地位|的?地势)|为什么(?:要争|争夺|都要争|都要抢)荆州|江汉之间|荆州形势)$/,
    places:['jingzhou','nanjun','jiangling','gongan','fancheng','xiangyang','changbanpo','lukou'],
    frame:['yiling','xiangyang','jiangxia','lukou','gongan'],
    rivers:['汉水','长江'],
    sides:{jiangling:[.6,-1],gongan:[-1,.6],xiangyang:[-1,0],fancheng:[-1,0],changbanpo:[-1,0],lukou:[1,0]},
    answer:'沿汉水看襄樊，沿长江看江陵。北上要顾汉水两岸，东西往来又离不开长江。谁能守住前线，取决于身后还有谁。',
    scope:'这里说的荆州是州域。南郡是其中一郡，江陵是郡治。图上用江陵讲南郡的得失，不能据一座城判断全州归属。',
    pages:[
      {id:'chase',year:208,heading:'曹操为何急追',names:['曹操','刘备'],
        pins:[['xiangyang','曹军南下'],['changbanpo','追上刘备'],['jiangling','军需所在']],links:['0>1','1-2'],
        body:'江陵城里储着军需。曹操怕刘备先占江陵，轻装急追，在长坂追上了他。刘备此后斜趋汉津，与关羽的船队会合，转往夏口。',
        detail:'《先主传》把江陵的储备放在急追之前。黄线到长坂为止，虚线把长坂和争夺的目标放在一起看。',
        refs:[['三國志/卷32','先主传','以江陵有軍實']],course:'flight'},
      {id:'banks',year:209,heading:'两岸各驻一军',names:['周瑜','刘备','曹仁'],
        pins:[['xiangyang','曹氏防区'],['jiangling','周瑜屯驻'],['gongan','刘备治所']],links:['0-1','1-2'],
        body:'赤壁之后，曹仁仍守江陵。又经一场争夺，周瑜才领南郡太守，驻在江陵。刘备则在江南的公安。把两处放在一起，便知道「得荆州」还得细问是哪座城。',
        detail:'《周瑜传》并记江陵、公安两处。图按年图将周瑜屯江陵放在 209 年，曹仁撤离的具体月份不作推定。',
        refs:[['三國志/卷54','周瑜传','屯據江陵'],['資治通鑑/卷066','建安十四年','備立營於油口']],course:'jiangling'},
      {id:'north',year:210,heading:'让谁挡在北面',names:['鲁肃','刘备'],
        pins:[['xiangyang','汉水要地'],['jiangling','南郡交接'],['yiling','西向巴蜀'],['jiangxia','东向江夏']],links:['0-1','2-1','1-3'],
        body:'顺江往东是孙权一方，往西通向巴蜀。北边的襄阳还在曹氏手里。鲁肃劝孙权让刘备分担抗曹的压力。江陵换了守方，北边要防的人没有换。',
        detail:'按本图编年，这一年江陵转归刘备一方。这里用南郡的交接解释鲁肃的考虑，「借荆州」所指的地域与期限不从地图推定。东西两端只标方向。',
        refs:[['三國志/卷54','鲁肃传','共拒曹公'],['三國志/卷35','诸葛亮传','西通巴、蜀']],course:'public'},
      {id:'upper',year:217,heading:'从下游望回去',names:['吕蒙'],
        pins:[['jiangling','关羽一方'],['lukou','吕蒙接防'],['gongan','江南据点']],links:['0-1','0-2'],
        body:'鲁肃去世，吕蒙接掌他的军队，屯在陆口。对吕蒙来说，关羽既与自己接境，又占着长江上游。当年用来合力挡曹操的安排，在他眼里已有另一重风险。',
        detail:'以鲁肃去世、吕蒙接掌为年代依据。传文随后写吕蒙对上游的判断，没有给这次议论标明具体日期。陆口只取江边约地。',
        refs:[['三國志/卷54','鲁肃传','建安二十二年'],['三國志/卷54','吕蒙传','居國上流'],['資治通鑑/卷068','建安二十二年','嚴畯']]},
      {id:'rear',year:219,heading:'樊城之外，江陵之内',names:['关羽','吕蒙'],
        pins:[['fancheng','关羽围城'],['jiangling','将士家属'],['gongan','守将迎降']],links:['1-0','1-2'],
        body:'关羽向北围樊城，军资和将士家属却在身后。孙军取公安、江陵，吕蒙安抚城中家属。前线还在汉水边，军心已被长江边的消息改变。',
        detail:'《关羽传》分记樊城作战和后方军资，《吕蒙传》写使者来往和军中反应。这一页合读秋冬先后两件事，没有把它们放在同一天。',
        refs:[['三國志/卷36','关羽传','攻曹仁於樊'],['三國志/卷54','吕蒙传','皆撫慰']],course:'home'}
    ]
  },{
    id:'banks',title:'赤壁战前',question:'赤壁之战之前，各方分别面临什么局势？',
    search:/^(?:208年?)?(?:赤壁(?:之战)?(?:前|之前|战前)(?:的|夕)?(?:各方|各家|双方|三方|三家|各军|曹刘孙|孙刘曹)?(?:分别|各自)?的?(?:面临|面对|有|是)?(?:什么|哪些|怎样的|怎么样的)?(?:处境|形势|形势如何|局势|局面|选择|态势|困境|情况)?(?:如何|怎样)?|赤壁之战的?(?:背景|起因|战前形势)|赤壁各方形势|赤壁前夜)$/,
    places:['chibi','wulin','chaisang','fankou','xiakou','jiangxia','hanjin','hanjinkou','sanjiangkou'],
    frame:['changbanpo','jiangling','chaisang','baiqiu','xiakou'],
    rivers:['汉水','长江'],
    sides:{jiangling:[-1,-1],chaisang:[.2,1],chibi:[0,1],xiakou:[.25,-1],changbanpo:[-1,0]},
    answer:'曹操有了荆州水军，可以沿江东进。刘备刚从长坂脱身，急需援军。孙权要决定能否在江上挡住曹军。周瑜看重的是两军用船的本领。',
    scope:'四图都在 208 年，按人物换看法。各页取自战前不同阶段。线条示意方位，沿江的线借用现代长江，不复原航路、营寨或具体交战点。',
    after:'fire',
    pages:[
      {id:'cao',tick:'曹操',year:208,heading:'从江陵顺流而下',names:['曹操','刘琮'],
        pins:[['jiangling','曹军进驻'],['chibi','下游江面'],['chaisang','孙权驻军']],links:['0>1','1-2'],water:[0],
        body:'刘琮投降，荆州的船和水军也归了曹操。看江陵以东，长江从上游通向孙权所在的江东。北方来的军队，现在也能顺江而下了。',
        detail:'《武帝纪》记曹军进江陵，又自江陵出征。《周瑜传》补足曹军得到荆州水军这一层。赤壁标示下游战场的大致方位。',
        refs:[['三國志/卷01','武帝纪','公進軍江陵'],['三國志/卷54','周瑜传','曹公得其水軍']],course:'flight'},
      {id:'bei',tick:'刘备',year:208,heading:'求援要往哪边去',names:['刘备','孙权'],
        pins:[['changbanpo','追兵赶到'],['xiakou','两军到夏口'],['chaisang','诸葛亮求援']],links:['0>1','1>2'],
        body:'刘备没能先到江陵。从长坂脱身后，他与关羽的船队会合，又遇上刘琦，退到夏口。再往东，孙权正驻军柴桑。诸葛亮请命去求援。',
        detail:'前一支箭头是刘备退往夏口的方向，后一支是使者的方向。《资治通鉴》另写刘备进驻樊口。夏口和樊口不能当作同一处军营。',
        refs:[['三國志/卷32','先主传','俱到夏口'],['三國志/卷35','诸葛亮传','請奉命求救'],['資治通鑑/卷065','建安十三年','進住鄂縣之樊口']],course:'allies'},
      {id:'quan',tick:'孙权',year:208,heading:'长江还能挡住谁',names:['孙权','曹操'],
        pins:[['chaisang','孙权议战'],['jiangling','曹军有船'],['xiakou','刘备求援']],links:['1-0','2-0'],water:[0],
        body:'站在柴桑往上游看。有人劝孙权迎降，理由恰是这条长江。过去江东能凭江自守，如今曹操也有船，有了水陆并进的条件。孙权还要不要出兵？',
        detail:'亮线只把江陵与柴桑之间的水势连起来。曹军没有沿它打到柴桑。这里先读《周瑜传》所记迎曹一方的理由，下一图再看周瑜如何回答。',
        refs:[['三國志/卷35','诸葛亮传','時權擁軍在柴桑'],['三國志/卷54','周瑜传','長江之險']],course:'allies'},
      {id:'yu',tick:'周瑜',year:208,heading:'船有了，谁来驾船',names:['周瑜','孙权'],
        pins:[['jiangling','曹军东下'],['chaisang','援军西上'],['chibi','两军相逢']],links:['0>2','1>2'],water:[0,1],
        body:'周瑜看到另一面。北军舍鞍马而用船，正要跟惯于水战的对手交锋。隆冬远征，人马经得住吗？孙权派周瑜、程普等人西上，与刘备一同迎敌。',
        detail:'《周瑜传》还提到北方后患、马草与士兵水土不服。两支箭头对读进军方向，省去中途会师等环节，不推算两军的速度和抵达时刻。',
        refs:[['三國志/卷54','周瑜传','不習水土'],['三國志/卷35','诸葛亮传','并力拒曹公']],course:'fire'}
    ]
  },{
    id:'ridge',ridge:true,title:'汉中以北',question:'北伐为什么不走子午谷？',
    search:/^(?:(?:为什么|为何)北伐不走子午谷|北伐(?:为什么|为何)不走子午谷|(?:诸葛亮|孔明)(?:为什么|为何)不(?:用|取|走|采纳)(?:魏延的?)?子午谷(?:奇谋|之计|之谋)?|(?:魏延的?)?子午谷(?:奇谋|之计)|北伐路线|出秦岭|汉中以北|诸葛亮北伐路线|魏延献计|秦岭古道)$/,
    places:['ziwu','baoxiedao','jigu','xiegu','jieting','qishan','chencang','wuzhangyuan','hanzhong'],
    starts:{ziwu:'plan',baoxiedao:'grain',jigu:'screen',jieting:'throat',xiegu:'grain',chencang:'winter',qishan:'screen',wuzhangyuan:'grain'},
    frame:['qishan','jieting','hanzhong','changan'],rivers:['汉水'],
    sides:{hanzhong:[0,1],changan:[0,-1],ziwu:[-1,0],jigu:[-1,0],qishan:[-1,0],xiegu:[1,0],wuzhangyuan:[-1,-1]},
    answer:'先看长安南面的谷口，再看西面的祁山。魏延要抢到援军前面，诸葛亮更愿意先取陇右。两军能否按时会合，粮食能接上多久，都是横在山路上的难题。',
    scope:'虚线标提议或两地对照，箭头只标行动方向。箕谷、街亭按今图取区域参照，子午谷只标北侧谷口一带。五幅图选取 228 和 234 年的几次转折。',
    pages:[
      {id:'plan',tick:'献计',year:228,heading:'十日能到长安吗',names:['诸葛亮'],
        pins:[['hanzhong','南郑议兵'],['ziwu','拟转向北'],['changan','拟取长安']],links:['0-1','1-2'],
        keyNote:'虚线 · 献策未行',proposal:true,reading:['魏延','mianxian-machaos-tomb-ziwu-plan-refused','92.1'],
        body:'魏延想从汉中沿秦岭向东，折向北取长安。他算的是十天，还得等诸葛亮从另一条谷道赶来。若守将不逃、粮食无着，两军隔着山，谁来接应？',
        detail:'《魏延传》正文记魏延想分兵、异道会于潼关。子午、十日和长安的细节见裴注引《魏略》，其中说诸葛亮以为太险，宁取陇右。这里借 228 年春的年图对照，议兵日未详。点魏延读《演义》第 92 回的写法。',
        refs:[['三國志/卷40','魏延传','與亮異道會於潼關'],['三國志/卷40','裴注引魏略','當子午而北']],course:'fork'},
      {id:'screen',tick:'分兵',year:228,heading:'哪一路是主力',names:['赵云','诸葛亮'],
        pins:[['hanzhong','出兵'],['qishan','主力向西'],['jigu','赵云邓芝'],['xiegu','声称出此']],links:['0>1','0>2','2-3'],
        keyNote:'箭头 · 进兵方向　虚线 · 扬言',
        body:'春天，蜀军扬言要走斜谷，魏将曹真率军来挡。赵云与邓芝在箕谷牵制。往西看，诸葛亮亲自率领的主力，已在攻祁山。',
        detail:'箕谷的兵力较弱，失利后还能收拢部伍固守。虚线提示对外宣称的方向，不能据此推定赵云走完斜谷或抵达关中。',
        refs:[['三國志/卷35','诸葛亮传','使趙雲、鄧芝為疑軍'],['三國志/卷36','赵云传','失利於箕谷']],course:'fork'},
      {id:'throat',tick:'街亭',outing:'jieting',year:228,heading:'山上缺了什么',names:['马谡','诸葛亮'],
        pins:[['qishan','主力所在'],['jieting','汲水受阻'],['hanzhong','退回汉中']],links:['0-1','0>2'],
        body:'马谡守街亭，依南山布阵。张郃截断取水的路，蜀军溃散。祁山和街亭相隔一段路，街亭一失，诸葛亮难以继续进兵，只得退回汉中。',
        detail:'《张郃传》写断水，《马良传》附马谡事写蜀军失去进兵所凭。图上只对照主力和前军的位置，不画山头、营垒或水源的具体位置。',
        refs:[['三國志/卷17','张郃传','郃絶其汲道'],['三國志/卷39','马良传附马谡事','亮進無所據']],course:'fork'},
      {id:'winter',tick:'陈仓',year:228,heading:'入冬，换一个方向',names:['诸葛亮','蜀军'],
        pins:[['hanzhong','后方'],['qishan','春日战场'],['chencang','冬季围城']],links:['0-1','0>2'],
        body:'春天的祁山留在西面。入冬，诸葛亮改出散关，围攻陈仓。曹真抵挡，蜀军没等到城破，先用尽了粮食。',
        detail:'虚线留作春天的方向参照。箭头把汉中与陈仓相连，中间省略散关和山间转折。请勿顺着直线寻找古道。',
        refs:[['三國志/卷35','诸葛亮传','圍陳倉，曹真拒之，亮糧盡而還']],course:'fork'},
      {id:'grain',tick:'斜谷',year:234,heading:'这一次，主力出斜谷',names:['诸葛亮','司马懿'],
        pins:[['hanzhong','运粮后方'],['xiegu','大军出谷'],['wuzhangyuan','屯田久驻']],links:['0>1','1>2'],
        body:'六年前，蜀军曾扬言要从斜谷出兵。这年春天，诸葛亮真的率大军走了这一路。他以流马运粮，又分兵屯田，打算在渭南与司马懿长期相持。',
        detail:'《诸葛亮传》把屯田和以往缺粮的经验连在一起。《郭淮传》记司马懿也屯渭南。这里的渭南指渭水以南。五丈原标的是战区，魏军营址不作推定。',
        refs:[['三國志/卷35','诸葛亮传','亮悉大眾由斜谷出'],['三國志/卷35','诸葛亮传','分兵屯田'],['三國志/卷26','郭淮传','司馬宣王屯渭南']],course:'last'}
    ]
  }];

  const subjects=[
    [/^(?:(?:(?:诸葛亮|孔明|蜀汉|蜀国|蜀军)的?)?(?:首次|第一次|初次|一)?北伐(?:中原|曹魏|图|地图)?|秦岭|蜀道|出祁山|六出祁山|一出祁山|诸葛亮出祁山)$/,'ridge-plan','诸葛亮北伐 · 从汉中越过秦岭'],
    [/^(?:火烧赤壁|赤壁(?:之战|大战|鏖战|地图)|孙刘联军|孙刘联盟)$/,'banks-cao','赤壁战前 · 谁能守住江面'],
    [/^(?:争夺荆州|荆州之争|荆州争夺战|借荆州|刘备借荆州|荆州地图)$/,'jing-chase','荆州之争 · 从长坂到江陵']
  ];
  function create(places){
    const pages=new Map();
    const topics=sheets.map(info=>{
      const frame=info.frame.map(id=>places[id]);
      const topic={...info,frame,steps:[]};
      for(const [page,p] of info.pages.entries()){
        const pins=p.pins.map(([id,note])=>({...places[id],note}));
        const arrows=p.links.map((code,i)=>({from:+code[0],to:+code[2],directed:code[1]==='>',water:!!p.water?.includes(i)}));
        const key=topic.id+'-'+p.id;
        const t={...p,key,page,pins,arrows,topic,title:info.title,question:info.question,
          years:[p.year],references:p.refs.map(([slug,name,quote])=>[slug,name+' · '+quote,quote])};
        pages.set(key,t);topic.steps.push(t);
      }
      return topic;
    });
    const find=key=>pages.get(key);
    const search=term=>topics.find(t=>t.search.test(term.replace(/[\s?？。，,！!]/g,'')));
    function here(id,year){
      const topic=topics.find(t=>t.places.includes(id));
      if(!topic)return;
      const entry=topic.starts?.[id];
      return topic.steps.find(t=>t.id===entry)||topic.steps.find(t=>t.year===year&&t.pins.some(p=>p.id===id))||topic.steps[0];
    }
    function related(year,id){
      if(id)return here(id,year)?.topic;
      return find(words[year]?.[1])?.topic;
    }
    // Broader subjects can also have other matches, including Guan Yu in 219.
    // Keep ordinary search results alongside a single route through the maps.
    function suggest(term){
      const key=term.replace(/[?？。，,！!]/g,'');
      const match=subjects.find(([re])=>re.test(key));
      if(!match)return '';
      const [,start,title]=match;
      const t=find(start),steps=t.topic.steps;
      const years=steps[0].year+(steps[0].year===steps.at(-1).year?'':' — '+steps.at(-1).year);
      return '<button class="questionLink" data-turn="'+start+'"><span>'+years+' 年 · '+steps.length+' 幅地图</span>'+title+'　→</button>';
    }
    return {topics,find,here,search,related,suggest};
  }

  const words={
    208:['赤壁','banks-cao','赤壁战前各方局势'],209:['公安','jing-banks','江陵与公安'],
    210:['荆州','jing-north','南郡的交接'],217:['陆口','jing-upper','长江上下游'],219:['江陵','jing-rear','前线和后方'],
    227:['秦岭','ridge-plan','秦岭以北的进兵方向'],228:['祁山','ridge-plan','北伐对照'],234:['斜谷','ridge-grain','从疑军到主力']
  };
  const context={
    flight:['江陵','jing-chase','曹军急追的原因'],allies:['江东','banks-quan','孙权的处境'],
    fire:['船舰','banks-cao','赤壁战前各方局势'],jiangling:['江陵','jing-banks','江陵与公安'],
    public:['江陵','jing-north','南郡的交接'],home:['江陵','jing-rear','前线和后方'],
    memorial:['秦岭','ridge-plan','魏延的提议'],fork:['祁山','ridge-screen','主力与疑军'],last:['斜谷','ridge-grain','大军出谷']
  };
  // Refer to the same year and the named reader's own perspective.
  // One phrase in the notice is enough. Do not turn every place into a link.
  const clues={
    208:{刘琮:['南下','banks-cao'],刘备:['夏口','banks-bei'],曹操:['长江','banks-cao'],
      周瑜:['赤壁','banks-yu'],孙权:['长江','banks-quan']},
    209:{周瑜:['江陵','jing-banks'],刘备:['长江两岸','jing-banks'],曹仁:['江陵','jing-banks']},
    210:{刘备:['荆州','jing-north'],鲁肃:['江陵','jing-north']},
    217:{吕蒙:['西屯陆口','jing-upper']},
    219:{关羽:['沿汉水向南看','jing-rear'],吕蒙:['江陵','jing-rear']},
    228:{诸葛亮:['祁山','ridge-screen'],赵云:['箕谷','ridge-screen'],马谡:['街亭','ridge-throat'],蜀军:['陈仓','ridge-winter']},
    234:{诸葛亮:['斜谷','ridge-grain'],司马懿:['渭水','ridge-grain']}
  };
  const pagesByKey=new Map(sheets.flatMap(t=>t.pages.map(p=>[t.id+'-'+p.id,p])));
  function forGuide(s,point){
    for(const [key,p] of pagesByKey){
      if(!p.reading||s.part.id!==p.reading[1]||s.period.year!==p.year||point.id!=='ziwu')continue;
      return '<button class="bookMapNote" data-turn="'+key+'">魏延献计未行 · 对照北伐五图 ↗</button>';
    }
    return '';
  }
  function forActor(a,line){
    const clue=clues[a.year]?.[a.name];
    if(!clue)return line;
    const [word,key]=clue;
    const page=pagesByKey.get(key);
    if(!page?.names.includes(a.name)||page.year!==a.year)return line;
    const label='读图 · '+page.heading;
    return line.replace(word,'<button class="sketchWord" data-turn="'+key+'" title="'+label+'" aria-label="'+word+' · '+label+'">'+word+'</button>');
  }
  function forEvent(id,prose){
    if(id!=='e328')return prose;
    return prose.replace('子午谷','<button class="sketchWord" data-turn="ridge-plan" aria-label="子午谷 · 读图看魏延的设想">子午谷</button>');
  }
  function phrase(year,prose){
    const target=words[year]||context[year];
    if(!target)return prose;
    const [word,page,note]=target;
    return prose.replace(word,'<button class="sketchWord" data-turn="'+page+'" aria-label="'+word+' · 读图看'+note+'">'+word+'</button>');
  }
  function offer(t){
    return '<button class="questionLink" data-turn="'+t.key+'"><span>读地形 · '+t.topic.steps.length+' 图</span>'+t.question+'　→</button>';
  }
  function answer(topic){
    const steps=topic.steps;
    const period=steps[0].year===steps.at(-1).year?steps[0].year:steps[0].year+' — '+steps.at(-1).year;
    return '<div class="queryHead geoAnswer"><small>山河地图　／　'+topic.title+'</small><strong>'+topic.question+'</strong></div>'+
      '<p>'+topic.answer+'</p><button class="pairLead" data-turn="'+steps[0].key+'"><small>'+period+' 年 · '+steps.length+' 图</small><strong>'+steps[0].heading+'</strong><span>沿图看　→</span></button>'+
      '<p class="localNote">'+topic.scope+'</p>';
  }
  function rail(t,track){
    const list=t.topic.steps,max=list.length-1;
    track.innerHTML='<div class="playback"><button data-act="prev" aria-label="上一图">‹</button>'+
      '<button id="play" data-act="play" aria-label="自动播放">▶</button><button data-act="next" aria-label="下一图">›</button></div>'+
      '<div class="rail"><div class="line"></div><div class="ticks">'+list.map((s,i)=>'<i style="left:'+100*i/max+'%"></i>').join('')+'</div>'+
      '<input id="time" type="range" aria-label="'+t.question+'" min="0" max="'+max+'" step="1">'+
      '<div class="ticks names">'+list.map((s,i)=>'<button data-turn="'+s.key+'" style="left:'+100*i/max+'%" aria-label="'+s.year+' 年 · '+s.heading+'">'+(s.tick||s.year)+'</button>').join('')+'</div></div>'+
      '<button class="compareBtn" data-act="sources">读图依据　↗</button>';
  }
  function draw(t,track,intro,annual,from){
    const list=t.topic.steps,next=list[t.page+1];
    const time=track.querySelector('#time');
    time.value=t.page;time.setAttribute('aria-valuetext',t.year+'年 · '+t.heading);
    track.style.setProperty('--pos',100*t.page/(list.length-1)+'%');
    track.querySelector('[data-act=prev]').disabled=!t.page;
    track.querySelector('[data-act=next]').disabled=!next;
    track.querySelectorAll('[data-turn]').forEach((b,i)=>b.setAttribute('aria-current',i===t.page?'step':'false'));
    const key=t.water?(t.arrows.some(a=>a.directed)?'箭头示方向 · 今长江':'亮线示今长江'):
      t.arrows.some(a=>a.directed)?(t.arrows.some(a=>!a.directed)?'箭头示方向 · 虚线对照':'箭头示方向'):'虚线对照两地';
    document.getElementById('courseKey').textContent=t.keyNote||key;
    const history=from?'<button data-act="questionBack">← '+from+'</button>':'<span>'+t.topic.title+'</span>';
    let body=t.body;
    for(const name of t.names){
      if(!annual.find(t.year,name))continue;
      const data='data-actor="'+name+'"';
      body=body.replace(name,'<button class="personInk" '+data+'>'+name+'</button>');
    }
    if(t.key==='ridge-throat'){
      body=body.replace('取水的路','<button class="personInk" data-play-story="water" aria-label="试走取水的路 · 街亭汲水" title="演义推演 · 街亭汲水">取水的路 ↗</button>');
    }
    if(t.reading){
      const [name,part,ref]=t.reading;
      body=body.replace(name,'<button class="personInk" data-hero="'+name+'" data-hero-part="'+part+'" data-hero-ref="'+ref+'" title="演义 · 原段与人物">'+name+'</button>');
    }
    const label=next&&(next.year!==t.year?next.year+' 年':next.tick||next.year+' 年');
    const go=next?'<button data-act="next" class="primary">'+label+' · '+next.heading+'　→</button>':
      t.topic.after?'<button class="primary" data-turn="'+t.topic.after+'">去看赤壁交战　→</button>':
      '<button class="primary" data-act="freeMap">回到 '+t.year+' 年图　→</button>';
    intro.innerHTML='<div class="courseTop">'+history+'<span>'+(t.page+1)+' / '+list.length+'</span></div>'+
      '<div class="meta"><i></i>公元 <b>'+t.year+'</b> 年</div>'+
      '<h1 tabindex="-1">'+t.heading+'</h1><p>'+body+'</p>'+
      '<div class="actions">'+go+(next?'<button data-act="freeMap">年图</button>':'<button data-turn="'+list[0].key+'">重看</button>')+'</div>'+
      '<div class="geoTheme">'+t.question+'</div>';
  }
  return {create,offer,answer,rail,draw,phrase,forEvent,forActor,forGuide};
});
