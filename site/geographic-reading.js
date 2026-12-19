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
    places:['chibi','wulin','chaisang','fankou','jiangxia','hanjin','hanjinkou','sanjiangkou'],
    frame:['changbanpo','jiangling','chaisang','baiqiu','jiangxia'],
    rivers:['汉水','长江'],
    sides:{jiangling:[-1,-1],chaisang:[.2,1],chibi:[0,1],jiangxia:[.25,-1],changbanpo:[-1,0]},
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
        pins:[['changbanpo','追兵赶到'],['jiangxia','夏口一带'],['chaisang','诸葛亮求援']],links:['0>1','1>2'],
        body:'刘备没能先到江陵。从长坂脱身后，他与关羽的船队会合，又遇上刘琦，退到夏口。再往东，孙权正驻军柴桑。诸葛亮请命去求援。',
        detail:'前一支箭头是刘备退往江夏的方向，后一支是使者的方向。《资治通鉴》另写刘备进驻樊口。夏口和樊口不能当作同一处军营。',
        refs:[['三國志/卷32','先主传','俱到夏口'],['三國志/卷35','诸葛亮传','請奉命求救'],['資治通鑑/卷065','建安十三年','進住鄂縣之樊口']],course:'allies'},
      {id:'quan',tick:'孙权',year:208,heading:'长江还能挡住谁',names:['孙权','曹操'],
        pins:[['chaisang','孙权议战'],['jiangling','曹军有船'],['jiangxia','刘备求援']],links:['1-0','2-0'],water:[0],
        body:'站在柴桑往上游看。有人劝孙权迎降，理由恰是这条长江。过去江东能凭江自守，如今曹操也有船，有了水陆并进的条件。孙权还要不要出兵？',
        detail:'亮线只把江陵与柴桑之间的水势连起来。曹军没有沿它打到柴桑。这里先读《周瑜传》所记迎曹一方的理由，下一图再看周瑜如何回答。',
        refs:[['三國志/卷35','诸葛亮传','時權擁軍在柴桑'],['三國志/卷54','周瑜传','長江之險']],course:'allies'},
      {id:'yu',tick:'周瑜',year:208,heading:'船有了，谁来驾船',names:['周瑜','孙权'],
        pins:[['jiangling','曹军东下'],['chaisang','援军西上'],['chibi','两军相逢']],links:['0>2','1>2'],water:[0,1],
        body:'周瑜看到另一面。北军舍鞍马而用船，正要跟惯于水战的对手交锋。隆冬远征，人马经得住吗？孙权派周瑜、程普等人西上，与刘备一同迎敌。',
        detail:'《周瑜传》还提到北方后患、马草与士兵水土不服。两支箭头对读进军方向，省去中途会师等环节，不推算两军的速度和抵达时刻。',
        refs:[['三國志/卷54','周瑜传','不習水土'],['三國志/卷35','诸葛亮传','并力拒曹公']],course:'fire'}
    ]
  }];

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
      return topic.steps.find(t=>t.year===year&&t.pins.some(p=>p.id===id))||topic.steps[0];
    }
    function related(year,id){
      if(id)return here(id,year)?.topic;
      return find(words[year]?.[1])?.topic;
    }
    return {topics,find,here,search,related};
  }

  const words={
    208:['赤壁','banks-cao','赤壁战前各方局势'],209:['公安','jing-banks','江陵与公安'],
    210:['荆州','jing-north','南郡的交接'],217:['陆口','jing-upper','长江上下游'],219:['江陵','jing-rear','前线和后方']
  };
  const context={
    flight:['江陵','jing-chase','曹军急追的原因'],allies:['江东','banks-quan','孙权的处境'],
    fire:['船舰','banks-cao','赤壁战前各方局势'],jiangling:['江陵','jing-banks','江陵与公安'],
    public:['江陵','jing-north','南郡的交接'],home:['江陵','jing-rear','前线和后方']
  };
  // Refer to the same year and the named reader's own perspective.
  // One phrase in the notice is enough. Do not turn every place into a link.
  const clues={
    208:{刘琮:['南下','banks-cao'],刘备:['夏口','banks-bei'],曹操:['长江','banks-cao'],
      周瑜:['赤壁','banks-yu'],孙权:['长江','banks-quan']},
    209:{周瑜:['江陵','jing-banks'],刘备:['长江两岸','jing-banks'],曹仁:['江陵','jing-banks']},
    210:{刘备:['荆州','jing-north'],鲁肃:['江陵','jing-north']},
    217:{吕蒙:['西屯陆口','jing-upper']},
    219:{关羽:['沿汉水向南看','jing-rear'],吕蒙:['江陵','jing-rear']}
  };
  const pagesByKey=new Map(sheets.flatMap(t=>t.pages.map(p=>[t.id+'-'+p.id,p])));
  function forActor(a,line){
    const clue=clues[a.year]?.[a.name];
    if(!clue)return line;
    const [word,key]=clue;
    const page=pagesByKey.get(key);
    if(!page?.names.includes(a.name)||page.year!==a.year)return line;
    const label='读图 · '+page.heading;
    return line.replace(word,'<button class="sketchWord" data-turn="'+key+'" title="'+label+'" aria-label="'+word+' · '+label+'">'+word+'</button>');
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
    document.getElementById('courseKey').textContent=key;
    const history=from?'<button data-act="questionBack">← '+from+'</button>':'<span>'+t.topic.title+'</span>';
    let body=t.body;
    for(const name of t.names){
      if(!annual.find(t.year,name))continue;
      const data='data-actor="'+name+'"';
      body=body.replace(name,'<button class="personInk" '+data+'>'+name+'</button>');
    }
    const label=next&&(next.tick||next.year+' 年');
    const go=next?'<button data-act="next" class="primary">'+label+' · '+next.heading+'　→</button>':
      t.topic.after?'<button class="primary" data-turn="'+t.topic.after+'">去看赤壁交战　→</button>':
      '<button class="primary" data-act="freeMap">回到 '+t.year+' 年图　→</button>';
    intro.innerHTML='<div class="courseTop">'+history+'<span>'+(t.page+1)+' / '+list.length+'</span></div>'+
      '<div class="meta"><i></i>公元 <b>'+t.year+'</b> 年</div>'+
      '<h1 tabindex="-1">'+t.heading+'</h1><p>'+body+'</p>'+
      '<div class="actions">'+go+(next?'<button data-act="freeMap">年图</button>':'<button data-turn="'+list[0].key+'">重看</button>')+'</div>'+
      '<div class="geoTheme">'+t.question+'</div>';
  }
  return {create,offer,answer,rail,draw,phrase,forActor};
});
