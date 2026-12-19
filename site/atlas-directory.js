// Drawer indexes all start in the current context. The search field always
// covers the collection, without requiring the reader to pick a category.
(function(root){
  'use strict';
  const unique=arr=>[...new Set(arr)];
  function create({cn,text,picture,references,printView,index,panel,row,places,events,annual,thread,stars,links,life,river,off,book,starReadings}){
    let localIndex;
    const short=e=>places[e.locationId].name.split('（')[0];
    const findName=name=>name+' '+(AtlasSearch.aliases[name]||[]).join(' ');
    const host=id=>document.getElementById(id);
    const summary=(title,body)=>'<details class="yearRoute"><summary>'+title+'</summary>'+body+'</details>';
    const two=(data,name,note)=>'<button '+data+' class="indexEntry"><strong>'+name+'</strong><span>'+note+'</span><i aria-hidden="true">›</i></button>';
    const byPlace=()=>localIndex??=PlacePeople.create({annual,model:stars.library(),events,thread:thread(),book:book()});
    function localRow(own,year){
      const {name}=own;
      if(own.actor)return two('data-at-year="'+year+'" data-actor="'+name+'"',name,'史事 · '+own.actor.action);
      if(own.scene)return two('data-person-scene="'+own.scene.id+'" data-role="'+own.who+'"',name,'演义在场 · '+own.scene.title);
      if(own.part)return two('data-year-reading data-hero="'+name+'" data-hero-year="'+year+'" data-hero-part="'+own.part.id+'"',
        name,'原著导读 · '+text(cn(own.part.title)));
      if(own.event)return two('data-who="'+name+'" data-item="'+own.event.id+'"',name,'演义纪事 · '+text(cn(own.event.title)));
    }
    function localPeople(year,id){
      const records=byPlace().read(year,id);
      if(!places[id]||!records.size)return false;
      const label=places[id].name.split('（')[0];
      panel(label+' · '+year+' 年的人物','<div id="localPeople"></div>'+
        '<button class="localMapLink" data-world="'+year+'" data-realm="1" data-place="'+id+'">在图上看'+label+'　↗</button>'+
        '<p class="localNote">史事和演义分列。导读和纪事也会提到远方的人。</p>');
      AtlasChoices.mount(host('localPeople'),{items:[...records.values()],size:5,key:r=>findName(r.name),
        search:records.size>5,placeholder:'查这里的人物',format:cn,row:r=>localRow(r,year)});
      return true;
    }
    function placeRow(place){
      const {names,title}=place.card;
      return two('data-local-people="'+place.id+'"',place.label+'<small>'+place.records.size+' 人</small>',
        names.join('、')+'<small>'+text(cn(title))+'</small>');
    }
    function people(year,place,story,actor,hero,co,picker){
      const now=annual.get(year).actors;
      const here=now.filter(a=>a.id===place);
      const readings=events.filter(e=>e.year===year);
      const near=readings.filter(e=>e.locationId===place);
      const local=place&&!hero&&!co&&!story?byPlace().read(year,place):null;
      const sites=[];
      if(!place&&!story&&!hero&&!co){
        for(const [id,records] of byPlace().places(year)){
          const card=byPlace().card(year,id);
          if(places[id]&&card)sites.push({id,label:places[id].name.split('（')[0],records,card});
        }
      }
      const previous=local&&!local.size?localIndex.closest(year,place):null;
      const localNames=local?[...(previous?.records||local).keys()]:unique([...here.map(a=>a.name),...near.flatMap(e=>e.figures)]);
      const localFirst=!!local?.size&&(!actor||actor.regional);
      const named=unique(readings.flatMap(e=>e.figures));
      const start=story?.peers.map(p=>p.name)||now.map(a=>a.name);
      const model=stars.library(),all=unique([...index.order,...annual.people.keys(),...model.byName.keys(),...references.names]);
      const groups=co?[{label:'同图',items:co.names},{label:year+' 年',items:start},{label:'全部',items:all}]:hero?[{label:'同篇',items:hero.part.names},{label:'原著',items:references.names},{label:'全部',items:all}]:[
        {label:story?'此幕':year+' 年',items:story?start:unique([...here.map(a=>a.name),...start])},
        sites.length?{label:'按地',items:sites,row:placeRow}:{label:previous?'此地 '+previous.year+' 年':place&&localNames.length?'此地':'演义',items:place&&localNames.length?localNames:named,
          row:previous?name=>localRow(previous.records.get(name),previous.year):null},
        {label:'全部',items:all}
      ];
      // Group the annual index by the same locations seen on the map.
      // A second person at a site remains a separate action.
      if(!hero&&!story&&!co){
        const rows=new Map();
        for(const name of groups[0].items){
          const a=now.find(actor=>actor.name===name);
          if(!rows.has(a.id))rows.set(a.id,{where:a.where||'交趾',actors:[]});
          rows.get(a.id).actors.push(a);
        }
        groups[0].items=[...rows.values()];
        groups[0].count=now.length;
      }
      const key=name=>name.records?places[name.id].name:[findName(name),model.people.get(model.byName.get(name))?.style,...references.terms.get(name)||[],now.find(a=>a.name===name)?.where].join(' ');
      const item=name=>{
        if(name.records)return placeRow(name);
        if(name.actors)return '<div class="yearPlaceGroup" role="group" aria-label="'+name.where+'"><b>'+name.where+'</b>'+
          name.actors.map(a=>'<button data-actor="'+a.name+'" aria-label="'+a.name+' · '+a.placeLabel+' · '+a.action+'">'+
            '<strong>'+a.name+'</strong><small>'+a.action+'</small><i aria-hidden="true">›</i></button>').join('')+'</div>';
        const seen=co?.rows.find(r=>r.name===name);
        if(seen?.point)return two('data-co-read="'+seen.index+'"',name,seen.point.where+' · '+seen.point.title);
        if(hero&&hero.part.spans.has(name))return two('data-book-peer="'+name+'"',name,'第 '+hero.part.spans.get(name).n+' 段 · '+(name===hero.name?'正在读':'留在同篇'));
        if(hero&&references.count(name))return two('data-hero="'+name+'"',name,'沿原著读 · '+references.count(name)+' 段');
        const a=annual.find(year,name);
        if(story?.page&&story.peers.some(p=>p.name===name)){
          if(story.page.other&&name!==story.name)return two('data-episode-eye="'+story.page.other+'"',name,'换个视角 · '+story.title);
          if(story.name===name)return two('data-story-proof',name,'读原段 · '+story.title);
        }
        if(story?.scene&&story.peers.some(p=>p.name===name)){
          const peer=story.peers.find(p=>p.name===name);
          return two('data-person-scene="'+story.scene.id+'" data-role="'+peer.id+'"',name,'演义 · '+story.title);
        }
        const own=local?.get(name);
        if(own)return localRow(own,year);
        if(a)return two('data-actor="'+name+'"',name,[a.placeLabel,a.action].join(' · '));
        const exact=near.find(e=>e.figures.includes(name));
        const hint=starReadings.at(year).get(name);
        if(!exact&&!hero&&book().byName.has(name)&&(hint||references.contexts(name).length>1||!index.names.has(name)&&!model.byName.has(name))){
          const s=starReadings.opening(name,year),entry=starReadings.describe(name,year);
          const note=entry.split?entry.label:entry.label+' · '+text(cn(s.part.title));
          return two('data-star-reading="'+name+'"',name,note);
        }
        if(index.names.has(name)){
          const e=exact||index.select(name,'',null,year).e;
          return two('data-who="'+name+'" data-item="'+e.id+'"',name,e.year+' · '+short(e)+' · '+e.title);
        }
        const past=annual.people.get(name);
        if(past){
          const a=past.reduce((x,y)=>Math.abs(year-x.year)<=Math.abs(year-y.year)?x:y);
          return two('data-actor="'+name+'" data-at-year="'+a.year+'"',name,a.year+' · '+a.placeLabel+' · '+a.action);
        }
        if(!model.byName.has(name))return two('data-refs="'+references.token([name])+'"',name,'原著 · '+references.count(name)+' 段');
        const id=model.byName.get(name),s=model.nearest(id,null,year);
        return two('data-person-scene="'+s.id+'" data-role="'+id+'"',name,(s.recalled?'旧事':s.year)+' · '+s.title);
      };
      const scenes=(model.years.get(year)||[]).filter(s=>!s.recalled);
      const lead=actor||here[0]||(!place&&now[0]);
      const annualScene=lead&&thread?.().fromActor(lead)?.scene;
      const localScene=local&&[...local.values()].find(r=>r.scene)?.scene;
      const pair=[story?.scene,localScene,annualScene,...scenes.filter(s=>readings.some(e=>e.id===s.event&&e.locationId===place)),!local&&scenes[0]].find(s=>s&&scenes.includes(s));
      const subject=hero?.sample?null:hero?.name||story?.name||actor?.name;
      const together=subject&&references.count(subject)?
        row('data-partners="'+subject+'"','两人合读',subject+'与谁合读'):'';
      const more=summary('人物选读与小测',
        row('data-start-quiz="1"','五问','谁在场？')+
        row('data-who="关羽" data-item="e258"','关羽','一封没有亲送的信')+
        row('data-who="刘禅" data-item="e301"','刘禅','托孤时他在哪里')+
        row('data-who="张飞" data-item="e075"','张飞','雨停以后才赶到'));
      panel(hero?'第 '+hero.part.ch+' 回 · 人物':(place?places[place].name+' · ':'')+year+' 年的人物',
        (local&&!local.size?'<p class="localNote">'+places[place].name+'本年暂无人物记录。'+(previous?'最近一笔在 '+previous.year+' 年。':'下列是天下人物。')+'</p>':'')+
        '<div id="nameIndex"></div>'+
        together+
        (hero?'<p class="localNote">选择同篇的人会留在这一段。片段也可能提到未在场的人。</p>':(pair?row('data-starscene="'+pair.id+'"','英雄如星',scenes.length===1||localFirst?'演义选段 · '+pair.title:'看 '+year+' 年的群星'):'')+more+
        '<p class="localNote">'+(localNames.length&&local?'此地收录相关史事与演义。导读和纪事也会提到远方的人。':'年图选读当年的史事。演义按纪事系年，一起列名的两人可能身在两地。')+'</p>'));
      AtlasChoices.mount(host('nameIndex'),{items:[...sites,...all],groups,key,row:item,size:5,initialGroup:localFirst?1:0,placeholder:sites.length?'查姓名、字或地名':'查姓名、字或别称',format:cn,
        empty:term=>picker.suggestion(term,year)||('名录里没找到这个写法。'+(printView.entry(term)||'可以试试姓名或别称。'))});
      if(!hero){
        const btn=document.createElement('button');
        btn.type='button';btn.className='buildGroup';btn.dataset.act='coNames';
        btn.textContent=co?'换一组人':'多人同图';
        host('nameIndex').append(btn);
      }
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
    function play(g,origin){
      return '<a class="indexEntry gameEntry" data-side-play="'+g.id+'" href="'+GamePath.launch(g.id,origin)+'"><strong>'+
        g.locationName+'</strong><span>'+g.gameTitle+'<small>番外 · '+g.year+' 年　'+g.role+' · '+g.mechanic.split(' · ')[0]+'</small></span><i aria-hidden="true">↗</i></a>';
    }
    const all=[...Interludes.items,...(off?[]:AtlasSideData.stories)].sort((a,b)=>a.year-b.year);
    function games(year,origin,place){
      const groups=OutingGuide.groups(all,year,place);
      const nearest=all.reduce((p,v)=>Math.abs(v.year-year)<Math.abs(p.year-year)?v:p);
      const key=g=>[g.year,g.town,g.name,g.terms,g.description,g.figures,g.locationName,g.gameTitle,g.role,g.mechanic,g.title,g.chapter].join(' ');
      panel('从故事入局','<div id="gameShelf"></div><p class="localNote">玩法为虚构。途中能原路返回，结局可看同年人物或原文。</p>');
      AtlasChoices.mount(host('gameShelf'),{items:all,key,groups,active:nearest,row:g=>g.model?Interludes.button(g):play(g,origin),search:all.length>3,size:3,placeholder:'找地方、年份或玩法',format:cn});
    }
    const guide=OutingGuide.create({annual,events,places,thread,collate:Collation.find});
    function cover(p,origin){
      const tag=p.side?'a':'button';
      const attrs=p.side?'data-side-play="'+p.side.id+'" href="'+GamePath.launch(p.side.id,origin)+'"':p.action;
      const mini=Mountains.mini[p.id]??({capital:0,pass:4,battle:7,region:5}[places[p.id]?.type]??1);
      const image=p.image?picture(p.image):p.id?Mountains.source(mini):picture('study');
      return '<'+tag+' class="outingLead'+(p.image||!p.id?' scenic':'')+'" '+attrs+'>'+
        '<img src="'+image+'" alt=""><small>'+text(p.tag)+'</small>'+
        '<strong>'+text(cn(p.title))+'</strong><span>'+text(cn(p.detail||''))+'</span><i aria-hidden="true">→</i></'+tag+'>';
    }
    function outings(context){
      const {year,place,origin}=context;
      const choice=context.world&&DecisionMap.match(context);
      const [feature,other]=choice?[DecisionMap.cover(choice)]:guide.select(context);
      const head=cover(feature,origin)+(other?row(other.action,other.name||places[other.id].name,other.title):'');
      // Start at the same port if possible. If the voyage belongs to
      // another year, say so before the reader leaves the current map.
      const port=river.findIndex(([y,id])=>place?id===place:y===year);
      const near=port>=0?river[port]:null;
      const voyage=row('data-river="'+Math.max(0,port)+'"','沿长江',near?near[0]+' 年 · '+places[near[1]].name+'登舟':'大江东去 · 江行六泊');
      const step=life.findIndex(([y,id])=>y===year&&(!place||id===place));
      const path=step>=0?row('data-life="'+step+'"','跟刘备',life[step][2]):row('data-mode="life"','跟刘备','刘备一生 · 十七站');
      const journey=off?'':'<a class="indexEntry" href="'+DecisionMap.launch(origin,choice)+'"><strong>做决断</strong><span>赤壁九幕</span><i>↗</i></a>';
      const matches=OutingGuide.groups(all,year,place)[0]?.items||[];
      const titles=matches.filter(g=>g!==feature.side&&feature.action!=='data-play-story="'+g.id+'"')
        .map(g=>g.name||g.gameTitle);
      const games=row('data-act="gameShelf"','玩一局',titles.length?year+' 年 · '+titles.join('、'):'小游戏 · 按年代与地点');
      // A dilemma can share a chapter with an old journey. Keep that
      // journey first in its section, without listing its start twice.
      const page=choice&&context.suggested;
      const focus=page?row('data-read-episode="'+page.key+'"',page.label,page.title):'';
      const hint=(page?'<strong class="tripFirst">'+text(page.label+' · '+page.title)+'</strong>':'')+'<strong>随人访地、沿江读、找城</strong>';
      const trip='<details class="outingRoutes"><summary><small>走一程</small>'+hint+'<i></i></summary>'+
        focus+(page?.key?.startsWith('life-')?'':path)+(page?.key?.startsWith('river-')?'':voyage)+row('data-mode="stories"','读书信','关羽三篇')+
        row('data-mode="quest"','找城池','山河寻踪 · 据线索辨地名')+
        row('data-v="open"','访草庐','三顾草庐 · 隆中')+
        row('data-home="open"','看民生','江上人家 · 虚构番外')+journey+'</details>';
      panel('故事与游历','<div class="outingShelf">'+head+
        row('data-act="contents"','读原著','《三国演义》全 120 回')+games+trip+'</div>');
    }
    return {people,localPeople,entries,outings,games};
  }
  root.AtlasDirectory={create};
})(globalThis);
