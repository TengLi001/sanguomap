// Show the year first. The town stays selected while its calendar moves.
(function(root){
  'use strict';
  function create({model,text,cn,references,row:renderRow,owner,thread,links}){
    const subject=a=>a.name+' · '+a.action;
    const x=y=>(y-184)/96*100+'%';
    const short=place=>place.name.split('（')[0];
    function label(day){
      return day.actors.length?subject(day.actors[0]):day.events.length?'演义 · '+day.events[0].title:
        day.annual?'史事 · '+day.annual.title:day.chapters.length?'大势 · '+day.chapters[0].heading:'城池考订';
    }
    function calendar(track,id,year,water){
      const record=water||model.read(id),{keys,region,dates}=record;
      const at=record.between(year),name=water?water.name+'沿线':short(region.p);
      const range=track.querySelector('#time');
      range.setAttribute('aria-label',name+' · 逐年查看，前后翻看有记录的年份');
      range.setAttribute('aria-valuetext',year+' 年 · '+name+(at.today?' · '+label(at.today):''));
      const arrow=(key,to,dir)=>{
        const b=track.querySelector('[data-act='+key+']');
        b.disabled=to===undefined;
        b.dataset.hop=to||'';
        b.title=dir+(to?' · '+to+' 年 · '+label(dates.get(to)):'');
        b.setAttribute('aria-label',b.title);
      };
      arrow('prev',at.prev,'前一处记录');arrow('next',at.next,'后一处记录');
      const play=track.querySelector('#play');
      track.querySelector('.playback').hidden=!keys.length;
      play.disabled=!keys.length||keys.length===1&&at.today!==undefined;
      play.title=keys.length>1?'依次看'+name+'有记录的 '+keys.length+' 个年份':'看有记录的年份';
      const rail=track.querySelector('.rail');
      const ticks=rail.querySelector('.ticks:not(.names)');
      const caption=water?'water-'+water.id:id;
      if(ticks.dataset.city!==caption){
        ticks.dataset.city=caption;
        ticks.innerHTML=keys.map(y=>'<i class="localTick" style="left:'+x(y)+'"></i>').join('');
      }
      const printed=rail.querySelector('.names'),active=printed.contains(document.activeElement);
      const shown=CityBook.labels(keys,year,rail.clientWidth,innerWidth<830?38:49);
      printed.innerHTML=shown.map(y=>'<button data-time="'+y+'" style="left:'+x(y)+'"'+(y===year?' aria-current="date"':'')+
        ' aria-label="'+y+' 年'+(dates.has(y)?' · '+text(label(dates.get(y))):'')+'">'+y+'</button>').join('');
      if(active)printed.querySelector('[aria-current]')?.focus({preventScroll:true});
    }
    function prose(e,id=e.locationId){
      const hits=thread().readersAt(e,id).map(r=>({...r,at:e.summary.indexOf(r.name)}))
        .filter(r=>r.at!==-1).sort((a,b)=>a.at-b.at||b.name.length-a.name.length);
      const out=[];
      let pos=0,count=0;
      for(const {scene,who,name,ref,at} of hits){
        if(at<pos)continue;
        out.push(text(e.summary.slice(pos,at)),'<button class="personInk" data-person-scene="'+scene.id+
          '" data-role="'+who+'" aria-label="'+name+' · 第 '+ref.split('.')[0]+' 回 · 看这一幕">'+name+'</button>');
        pos=at+name.length;
        if(++count===2)break;
      }
      return out.join('')+text(e.summary.slice(pos));
    }
    function page(id,year,water){
      const record=model.read(id),{today,closest}=record.between(year);
      const {lead,p}=record.region;
      const actors=today?.actors||[],now=today?.events||[];
      const shown=actors.slice(0,2);
      const names=shown.map(a=>a.name).join('、')+(actors.length>2?'等':'');
      const people=shown.map(a=>'<button '+root.YearPeople.link(a)+'><b>'+a.name+'</b>　'+text(a.action)+' <i>↗</i></button>').join('');
      const leadLine=actors[0]?.note||today?.annual?.summary||(lead===p.note?root.Gazetteer.caption(p):lead);
      const history=actors.length||today?.annual;
      const act=water?.scene?now.find(e=>e.id===water.scene.event):!history&&now.length>1?
        now.find(e=>thread().readersAt(e,id).some(r=>e.summary.includes(r.name)))||now[0]:now[0];
      const chapters=act&&!history?[...new Set([...links[act.id].chapters,
        ...thread().readersAt(act,id).map(r=>+r.ref.split('.')[0])])].sort((a,b)=>a-b):[];
      const chapter=chapters.length===1?' · 第 '+chapters[0]+' 回':chapters.length?' · '+chapters[0]+'–'+chapters.at(-1)+' 回':'';
      const novel=water?.scene?'<button class="readingWater" data-person-scene="'+water.scene.id+'" data-role="'+water.who+'"><em>演义</em>'+water.name+' · '+text(water.scene.title)+'　↗</button>':act?'<button data-event="'+act.id+'"><em>演义'+chapter+'</em>'+text(act.title)+' <span>↗</span></button>':'';
      const detail=act&&!history?novel+'<p>'+prose(act,id)+'</p>':
        '<p>'+(!today&&closest?'这一年暂无记录。':'')+text(leadLine)+'</p>'+novel;
      const other=!today&&closest?'<button class="pastHere" data-year-here="'+closest+'">'+(closest<year?'此前':'后来')+' · '+closest+' 年　'+text(label(record.dates.get(closest)))+'　→</button>':'';
      const more=actors.length>2?'<button data-act="castShelf">等 '+actors.length+' 人 ↗</button>':'';
      const entry=people?'<div class="localPeople"><em>史事</em>'+people+more+'</div>':'';
      return {names,today,summary:entry+detail+other,
        action:record.keys.length?'看'+short(p)+'历年':'读'+short(p)+'原著'};
    }
    function index(host,id,year,yearsFirst=false){
      const record=model.read(id);
      const dated=record.rows,here=dated.filter(r=>r.year===year);
      const guide=model.passages(record);
      const groups=[
        {label:here.length===dated.length?'':'本年',items:here.length===dated.length?[]:here},
        {label:'历年',items:dated},{label:'原著',items:guide}
      ];
      if(yearsFirst)groups.shift();
      const items=[...dated,...guide];
      const names=names=>names.flatMap(name=>[name,...references.terms.get(name)||[]]);
      const key=({year,actor,event,proof,turn,annual,part,point})=>{
        if(part)return ['第'+part.ch+'回',part.ch,part.title,point.kind,point.label,...names(part.names)].join(' ');
        if(actor)return [year,'史事',...names([actor.name]),actor.action,actor.note].join(' ');
        if(event)return [year,'演义',event.title,...names(event.figures)].join(' ');
        return [year,proof?.source,turn?.heading,annual?.title].join(' ');
      };
      function line(r){
        const {year:y,actor,event,proof,turn,annual,part,point}=r;
        const row=(attrs,note,title)=>renderRow(attrs+(y===year?' aria-current="date"':''),note,title);
        if(part)return row('data-sample="'+part.opening+'"',part.ch+' 回 · '+point.kind,cn(part.title));
        if(actor)return row(root.YearPeople.link(actor)+' data-at-year="'+y+'"',y+' · 史事',subject(actor));
        if(event)return row('data-event="'+event.id+'"',y+' · 演义',event.title);
        if(proof)return row('data-evidence="'+id+'" data-date="'+y+'"',y+' · 考订',owner(id,y)+' · '+proof.source);
        if(turn)return row('data-turn="'+turn.key+'"',y+' · 大势',turn.heading);
        return row('data-world="'+y+'" data-place="'+id+'"',y+' · 史事',annual.title);
      }
      const {closest}=record.between(year);
      AtlasChoices.mount(host,{items,groups,key,row:line,active:dated.find(r=>r.year===closest),
        placeholder:'找年份、人物、回次或纪事',search:items.length>5,size:4,format:cn});
    }
    return {calendar,page,index,prose};
  }
  root.CityBookView={create};
})(globalThis);
