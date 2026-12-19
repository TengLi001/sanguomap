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
      {id:'banks',year:209,heading:'两岸各驻一军',names:['周瑜','刘备'],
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
  }];

  function create(places){
    const pages=new Map();
    const topics=sheets.map(info=>{
      const frame=info.frame.map(id=>places[id]);
      const topic={...info,frame,steps:[]};
      for(const [page,p] of info.pages.entries()){
        const pins=p.pins.map(([id,note])=>({...places[id],note}));
        const arrows=p.links.map(code=>({from:+code[0],to:+code[2],directed:code[1]==='>'}));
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
    return {topics,find,here,search};
  }

  function offer(t){
    return '<button class="questionLink" data-turn="'+t.key+'"><span>读地形 · '+t.topic.steps.length+' 图</span>'+t.question+'　→</button>';
  }
  function answer(topic){
    const steps=topic.steps;
    return '<div class="queryHead geoAnswer"><small>山河地图　／　'+topic.title+'</small><strong>'+topic.question+'</strong></div>'+
      '<p>'+topic.answer+'</p><button class="pairLead" data-turn="'+steps[0].key+'"><small>'+steps[0].year+' — '+
      steps.at(-1).year+' 年 · '+steps.length+' 图</small><strong>'+steps[0].heading+'</strong><span>沿图看　→</span></button>'+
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
    const key=t.arrows.some(a=>a.directed)?'箭头示方向 · 虚线对照':'虚线对照两地';
    document.getElementById('courseKey').textContent=key;
    const history=from?'<button data-act="questionBack">← '+from+'</button>':'<span>'+t.topic.title+'</span>';
    let body=t.body;
    for(const name of t.names){
      if(!annual.find(t.year,name))continue;
      const data='data-actor="'+name+'"';
      body=body.replace(name,'<button class="personInk" '+data+'>'+name+'</button>');
    }
    const go=next?'<button data-act="next" class="primary">'+next.year+' 年 · '+next.heading+'　→</button>':
      '<button class="primary" data-act="freeMap">回到 '+t.year+' 年图　→</button>';
    intro.innerHTML='<div class="courseTop">'+history+'<span>'+(t.page+1)+' / '+list.length+'</span></div>'+
      '<div class="meta"><i></i>公元 <b>'+t.year+'</b> 年</div>'+
      '<h1 tabindex="-1">'+t.heading+'</h1><p>'+body+'</p>'+
      '<div class="actions">'+go+(next?'<button data-act="freeMap">年图</button>':'<button data-turn="'+list[0].key+'">重看</button>')+'</div>'+
      '<div class="geoTheme">'+t.question+'</div>';
  }
  return {create,offer,answer,rail,draw};
});
