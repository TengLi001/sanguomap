// Drawer indexes all start in the current context. The search field always
// covers the collection, without requiring the reader to pick a category.
(function(root){
  'use strict';
  const unique=arr=>[...new Set(arr)];
  function create({cn,references,printView,index,panel,row,places,events,annual,thread,stars,links,life,river,off}){
    const short=e=>places[e.locationId].name.split('（')[0];
    const findName=name=>name+' '+(AtlasSearch.aliases[name]||[]).join(' ');
    const host=id=>document.getElementById(id);
    const summary=(title,body)=>'<details class="yearRoute"><summary>'+title+'</summary>'+body+'</details>';
    const two=(data,name,note)=>'<button '+data+' class="indexEntry"><strong>'+name+'</strong><span>'+note+'</span><i aria-hidden="true">›</i></button>';
    function people(year,place,story,actor,hero){
      const now=annual.get(year).actors;
      const here=now.filter(a=>a.id===place);
      const readings=events.filter(e=>e.year===year);
      const near=readings.filter(e=>e.locationId===place);
      const localNames=unique([...here.map(a=>a.name),...near.flatMap(e=>e.figures)]);
      const named=unique(readings.flatMap(e=>e.figures));
      const start=story?.peers.map(p=>p.name)||now.map(a=>a.name);
      const model=stars.library(),all=unique([...index.order,...annual.people.keys(),...model.byName.keys(),...references.names]);
      const groups=hero?[{label:'同篇',items:hero.part.names},{label:'原著',items:references.names},{label:'全部',items:all}]:[
        {label:story?'此幕':year+' 年',items:story?start:unique([...here.map(a=>a.name),...start])},
        {label:place&&localNames.length?'此地':'演义',items:place&&localNames.length?localNames:named},
        {label:'全部',items:all}
      ];
      const key=name=>[findName(name),model.people.get(model.byName.get(name))?.style,...references.terms.get(name)||[],now.find(a=>a.name===name)?.where].join(' ');
      const item=name=>{
        if(hero&&hero.part.spans.has(name))return two('data-book-peer="'+name+'"',name,'第 '+hero.part.spans.get(name).n+' 段 · '+(name===hero.name?'正在读':'留在同篇'));
        if(hero&&references.count(name))return two('data-hero="'+name+'"',name,'沿原著读 · '+references.count(name)+' 段');
        const a=now.find(a=>a.name===name);
        if(story?.page&&story.peers.some(p=>p.name===name)){
          if(story.page.other&&name!==story.name)return two('data-episode-eye="'+story.page.other+'"',name,'换个视角 · '+story.title);
          if(story.name===name)return two('data-story-proof',name,'读原段 · '+story.title);
        }
        if(story?.scene&&story.peers.some(p=>p.name===name)){
          const peer=story.peers.find(p=>p.name===name);
          return two('data-person-scene="'+story.scene.id+'" data-role="'+peer.id+'"',name,'演义 · '+story.title);
        }
        if(a)return two('data-actor="'+name+'"',name,[a.where||'交趾',a.action].join(' · '));
        const exact=near.find(e=>e.figures.includes(name));
        if(index.names.has(name)){
          const e=exact||index.select(name,'',null,year).e;
          return two('data-who="'+name+'" data-item="'+e.id+'"',name,e.year+' · '+short(e)+' · '+e.title);
        }
        const past=annual.people.get(name);
        if(past){
          const a=past.reduce((x,y)=>Math.abs(year-x.year)<=Math.abs(year-y.year)?x:y);
          return two('data-actor="'+name+'" data-at-year="'+a.year+'"',name,a.year+' · '+(a.where||'交趾')+' · '+a.action);
        }
        if(!model.byName.has(name))return two('data-refs="'+references.token([name])+'"',name,'原著 · '+references.count(name)+' 段');
        const id=model.byName.get(name),s=model.nearest(id,null,year);
        return two('data-person-scene="'+s.id+'" data-role="'+id+'"',name,(s.recalled?'旧事':s.year)+' · '+s.title);
      };
      const scenes=(model.years.get(year)||[]).filter(s=>!s.recalled);
      const lead=actor||here[0]||now[0];
      const annualScene=lead&&thread?.().fromActor(lead)?.scene;
      const pair=[story?.scene,annualScene,...scenes.filter(s=>readings.some(e=>e.id===s.event&&e.locationId===place)),scenes[0]].find(s=>s&&scenes.includes(s));
      const subject=hero?.sample?null:hero?.name||story?.name||actor?.name;
      const together=subject&&references.count(subject)?
        row('data-partners="'+subject+'"','两人合读',subject+'与谁合读'):'';
      const more=summary('人物选读与小测',
        row('data-start-quiz="1"','五问','谁在场？')+
        row('data-who="关羽" data-item="e258"','关羽','一封没有亲送的信')+
        row('data-who="刘禅" data-item="e301"','刘禅','托孤时他在哪里')+
        row('data-who="张飞" data-item="e075"','张飞','雨停以后才赶到'));
      panel(hero?'第 '+hero.part.ch+' 回 · 人物':(place?places[place].name+' · ':'')+year+' 年的人物',
        '<div id="nameIndex"></div>'+
        together+
        (hero?'<p class="localNote">选择同篇的人会留在这一段。片段也可能提到未在场的人。</p>':(pair?row('data-starscene="'+pair.id+'"','英雄如星',scenes.length===1?'演义选段 · '+pair.title:'看 '+year+' 年的群星'):'')+more+
        '<p class="localNote">年图选读当年的史事。演义按纪事系年，一起列名的两人可能身在两地。</p>'));
      AtlasChoices.mount(host('nameIndex'),{items:all,groups,key,row:item,size:5,placeholder:'查姓名、字或别称',format:cn,
        empty:term=>'名录里没找到这个写法。'+(printView.entry(term)||'可以试试姓名或别称。')});
    }
    function entries(hostNode,list,{year,actor,eventRow,allLabel='全部',atPlace=false}){
      if(!list.length)return;
      const same=actor?list.filter(e=>e.figures.includes(actor.name)):[];
      const timed=list.filter(e=>e.year===year);
      const highlights=list.filter(e=>e.importance>=3);
      const primary=same.length?same:atPlace&&timed.length?timed:highlights;
      const label=same.length?actor.name:atPlace&&timed.length?year+' 年':'要事';
      const groups=list.length>5&&primary.length<list.length?[{label,items:primary},{label:allLabel,items:list}]:[];
      const key=e=>[e.title,short(e),e.year,...e.figures.map(findName),...links[e.id].chapters].join(' ');
      AtlasChoices.mount(hostNode,{items:list,groups,key,row:eventRow,search:list.length>5,
        size:5,placeholder:atPlace?'找年份、人物或事件':'找人物、地点或事件',format:cn});
    }
    function play(g,origin,local){
      const caption=local?'番外 · '+g.role:g.locationName+' · '+g.role;
      return '<a class="indexEntry gameEntry" data-side-play="'+g.id+'" href="'+GamePath.launch(g.id,origin)+'"><strong>'+
        (local?g.locationName:g.year+' 年')+'</strong><span>'+g.gameTitle+'<small>'+caption+'　'+g.mechanic.split(' · ')[0]+'</small></span><i aria-hidden="true">↗</i></a>';
    }
    function games(year,origin){
      const all=[...Interludes.items,...(off?[]:AtlasSideData.stories)].sort((a,b)=>a.year-b.year);
      const nearest=all.reduce((p,v)=>Math.abs(v.year-year)<Math.abs(p.year-year)?v:p);
      const key=g=>[g.year,g.town,g.name,g.terms,g.locationName,g.gameTitle,g.role,g.mechanic,g.title,g.chapter].join(' ');
      panel('从故事入局','<div id="gameShelf"></div><p class="localNote">玩法为虚构。途中能原路返回，结局可看同年人物或原文。</p>');
      AtlasChoices.mount(host('gameShelf'),{items:all,key,active:nearest,row:g=>g.model?Interludes.button(g):play(g,origin,false),search:all.length>4,size:4,placeholder:'找地方、年份或玩法',format:cn});
    }
    function outings(year,place,suggested,local,origin,subject,game){
      const same=life.findIndex(([y,id])=>y===year&&(!place||id===place));
      const port=river.findIndex(([y,id])=>id===place||!place&&y===year);
      const route=life.findIndex(([y])=>y===year);
      const step=same>=0?same:route;
      const primary=suggested?row('data-read-episode="'+suggested.key+'"',places[suggested.id].name,suggested.label+' · '+suggested.title):
        place||subject?'':year===208?row('data-film="letter"','新野','刘备何时知道荆州已降？'):
        year===219?row('data-film="city"','荆州','一封家书怎样改变军心？'):
        year===207?row('data-v="open"','隆中','三顾草庐，等先生醒来'):
        year===223?row('data-home="open"','白帝','江上人家 · 在渡口摆一天摊'):'';
      if(game&&local&&place&&local.location===place&&game.place!==place)game=null;
      const shown=game?Interludes.button(game):local?play(local,origin,true):'';
      const optional=game?'<h3>'+game.year+' 年 · 演义</h3>'+shown+primary:primary||local?'<h3>'+(subject&&local&&!primary?local.year+' 年 · '+local.locationName+'的另一面':year+' 年 · 从这里读')+'</h3>'+
        primary+shown:'';
      const nearby=port>=0?river[port]:null;
      const voyage=suggested?.key.startsWith('river-')?'':row('data-river="'+Math.max(0,port)+'"','顺江','大江东去'+(nearby?' · '+places[nearby[1]].name+'登舟':' · 江行六泊'));
      const path=suggested?.key.startsWith('life-')?'':step>=0?row('data-life="'+step+'"','行迹','刘备一生 · '+life[step][2]):row('data-mode="life"','行迹','刘备一生 · 十七站');
      const games=off&&game&&Interludes.items.length===1?'':row('data-act="gameShelf"','入局','小游戏 · 按年代与地点');
      panel('故事与游历',optional+'<h3>沿图走一程</h3>'+voyage+path+row('data-mode="stories"','书信','关羽三篇')+
        row('data-mode="quest"','找城','山河寻踪 · 读线索辨地名')+
        games+summary('更多故事与推演',row('data-v="open"','隆中','三顾草庐')+
          row('data-home="open"','江上','江上人家 · 虚构番外')+
          (!off?'<a class="indexEntry" href="journey.html"><strong>赤壁</strong><span>赤壁九幕 · 试做决断</span><i>↗</i></a>':''))+
        row('data-act="contents"','全书','读《三国演义》'));
    }
    return {people,entries,outings,games};
  }
  root.AtlasDirectory={create};
})(globalThis);
