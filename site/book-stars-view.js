// Only a located passage can put a person on the map. Literal place
// names and a guide's setting remain available as separate readings.
(function(root){
  'use strict';
  const pointTitle=p=>p.role==='character'&&p.label?.length<=5?p.label:p.kind;
  const cities=part=>part.points.map(p=>p.name).join('、');
  const asideLabel=s=>s.scene?.recalled?'追叙':({
    letter:'来信',reader:'收信',named:'被提及',memory:'被追忆',echo:'编者回望'
  })[s.aside?.kind]||'选段';
  const chapter=p=>'第 '+p.ch+' 回';
  function create({host,intro,track,load,selections,calendar,cn,text,panel,references,places,book,row}){
    const copy=value=>text(cn(value));
    function constellation(s,{items,main}){
      const {name,sample}=s,shown=items.slice(0,6),count=shown.length;
      const parallel=shown.some(p=>p.relation==='parallel');
      const place=g=>{
        if(!g||!g.g.place||g.g.place.includes('据纪事'))return '';
        const [a,b]=g.g.place.split(' · ');
        const otherRoom=parallel&&s.staging.groups.some(p=>p!==g&&p.g.place?.split(' · ')[0]===a&&p.g.place!==g.g.place);
        const word=(otherRoom||!parallel)&&b?b:a;
        return word.length<=5?word:'';
      };
      const points=shown.map((p,i)=>{
        const {group:g,relation:r}=p;
        const distinct=r==='parallel'&&place(g)!==place(main);
        const label=r==='meet'?'同场':r==='parallel'?(distinct&&place(g)||'同幕'):p.aside?asideLabel(p):p.same?'同段':'同篇';
        const angle=(count===1?-.24:count===2?-.1:count%2?-.5:0)*Math.PI+2*Math.PI*i/count;
        return {...p,label,x:50+34*Math.cos(angle),y:42+33*Math.sin(angle)};
      });
      const threads=points.map(({x,y,same,relation})=>'<line class="'+(same?'sameLine':'elsewhere')+' '+relation+'" x1="50" y1="42" x2="'+x+'" y2="'+y+'"/>').join('');
      const separate=main&&main.ref!==s.span.ref;
      const relation=s.aside?asideLabel(s)+' · 同段未必同场':main?(separate?'选幕':'')+'第 '+main.n+' 段'+(!parallel&&place(main)?' · '+place(main):''):
        shown.some(p=>p.same)?'同段未必同场':'同篇未必同场';
      const node=p=>{
        const {name:n,group:g,span,same,relation:r,label}=p;
        const at=g?' data-peer-scene="'+s.scene.id+'" data-peer-ref="'+g.ref+'"':
          p.witness?' data-peer-scene="'+p.witness+'" data-peer-ref="'+span.ref+'"':'';
        const source=(g?'选幕 · ':'')+'第 '+(g||span).n+' 段';
        return '<button data-book-peer="'+n+'" data-same="'+same+'" data-relation="'+r+'"'+at+
          ' style="left:'+p.x+'%;top:'+p.y+'%" aria-label="改读'+n+'，'+label+'，'+source+'">'+
          '<i aria-hidden="true"></i><span>'+n+'</span><small>'+label+'</small></button>';
      };
      const here=parallel&&place(main)?' data-place="'+text(place(main))+'"':'';
      host.innerHTML='<div class="bookOrbit"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
        '<ellipse cx="50" cy="42" rx="34" ry="33"/><ellipse cx="50" cy="42" rx="41" ry="39"/>'+threads+'</svg>'+
        '<strong class="bookCenter"'+here+'><i aria-hidden="true"></i>'+(s.series?.term.length<=5?copy(s.series.term):name)+'</strong>'+
        points.map(node).join('')+'</div>'+
        '<div class="bookLegend">'+(count?'<button data-act="bookPeers">同篇 '+items.length+' 人 ⌄</button>'+text(relation):'此处只检出一个名字')+
        (sample?'':'<button data-partners="'+name+'">两人合读 ⌄</button>')+'</div>';
    }
    async function proof(target,{span,part},limit){
      try{
        const ch=await load('reading/'+String(part.ch).padStart(3,'0'));
        if(!target.isConnected)return;
        const q=BookStars.excerpt(ch.paragraphs[span.n-1].text,span,limit||(innerWidth<540?39:58));
        if(q)target.innerHTML=copy(q.before)+'<mark>'+copy(q.word)+'</mark>'+copy(q.after);
      }catch{if(target.isConnected)target.textContent='原著暂时未载入，点此重试'}
    }
    async function jointLines(target,s,ref){
      try{
        const ch=await load('reading/'+String(s.part.ch).padStart(3,'0'));
        if(!target.isConnected)return;
        const original=ch.paragraphs[Number(ref.split('.')[1])-1].text;
        const bounds=BookStars.ranges(s.spans,ref);
        const parts=BookStars.lines(original,bounds,innerWidth<540?42:56);
        target.innerHTML=parts.map(([str,hit])=>hit?'<mark>'+copy(str)+'</mark>':copy(str)).join('');
      }catch{if(target.isConnected)target.textContent='原著暂未载入，点此重试'}
    }
    const lensLabel=s=>s.land?'看星图，留在同一篇切换人物':'看地图 · '+(s.witnesses?s.witnesses.city.name+' · 第 '+s.witnesses.n+' 段在场人物':cities(s.part));
    const lensText=s=>s.land?'看星图':'看地图';
    function lens(s){
      if(!s.part.names.length||s.partner)return '';
      return '<button class="bookLens" data-book-land aria-label="'+lensLabel(s)+'">'+lensText(s)+'</button>';
    }
    function lead(s,origin){
      const {period:p,part}=s;
      const from=origin?text(origin):'回到 '+p.origin+' 年图';
      const label=s.series?'原字「'+copy(s.series.term)+'」':s.sample?'原著摘读':s.partner?'两人合读':'英雄如星';
      const year=p.current.label+' · '+p.year+' 年';
      const back='<button class="actorBack" data-hero-back>← '+from+'</button>';
      const switcher=s.items.length===1&&lens(s);
      return (switcher?'<div class="bookReturn">'+back+switcher+'</div>':back)+
        '<div class="bookOverline timed"><span>'+label+' · 演义 '+chapter(part)+'</span>'+
        '<button data-act="bookDates" aria-haspopup="dialog" title="读图年份与依据">'+year+' ⌄</button></div>';
    }
    function labelFor(n,span){
      return span.speaker?'据导读，「'+n.at(-1)+'曰」指'+n:n;
    }
    function pairNote(s,plate){
      const {pairStage:stage,witnesses:w,geography:g,names}=s;
      if(plate)return copy(plate.item.summary);
      const place=g.page?'图中段号标出原句提到的地名。'+(g.visible.some(p=>p.regional)?'州郡等大地名只取一处示意。':''):'';
      if(stage){
        const [a,b]=stage.groups;
        const at=q=>q.g.place?.includes('据纪事')?'':q.g.place;
        const where=w?.city.name||at(a);
        const line=stage.meet?'第 '+a.n+' 段'+(where?'在'+where:'')+'同场。':
          [a,b].map((q,i)=>names[i]+'在第 '+q.n+' 段'+(at(q)?'（'+at(q)+'）':'')).join('，')+'，分属两组引文。';
        return copy((stage.exact?'':'另看同篇，')+line)+(place|| (w?'点图中人名读原句。':''));
      }
      return (place||'图上标出导读涉及的地点。')+'提及未必同场。';
    }
    function both(s,origin,plate){
      const {part,names,spans,count}=s;
      const title=names.map(n=>'<button data-book-peer="'+n+'" aria-label="留在这一篇，单读'+n+'">'+n+'</button>').join('<small>与</small>');
      const branch=s.branch?'<button class="nameBranch" data-act="bookNames">'+s.branch.label+' · 同名分读 ⌄</button>':'';
      const entries=[...new Set(spans.slice().sort((a,b)=>a.n-b.n).map(p=>p.ref))];
      const marks=entries.map(ref=>{
        const label=spans.map((p,i)=>p.ref===ref?labelFor(names[i],p):'').filter(Boolean).join('、');
        return '<button data-book-read="'+ref+'"><span>读原段</span><small>'+label+'　·　第 '+ref.split('.')[1]+' 段　↗</small></button>';
      }).join('');
      const refs=count?'<button data-refs="'+references.token(names,part.ch)+'">姓名同段 '+count+' 处　⌄</button>':'';
      const together=s.shared?(spans.some(p=>p.verified||p.speaker)?'同段选读':'同段提及'):
        s.common?'分读两段。<button data-twin="'+names.join('.')+'" data-twin-part="'+part.id+'" data-twin-ref="'+s.common+'">'+(s.inferred?'据导读，':'')+'合读第 '+s.common.split('.')[1]+' 段 ↗</button>':'同篇不同段';
      const to=s.mapPair,p=to?.point;
      const here=p?.scene&&p.scene===s.scene&&p.year===s.period.year;
      const caption=here?'两人年表 · '+to.items.length+' 处':p?'另读 '+p.year+' 年 · '+(p.actor?'同年史事':copy(p.title)):'';
      const scene=to&&'<button class="bookLens" data-read-pair="'+to.code+'" data-when="'+p.key+'">'+caption+' ↗</button>';
      const guidance=pairNote(s,plate);
      intro.innerHTML=lead(s,origin)+
        '<h1 class="actorHeading pairNames" tabindex="-1">'+title+'</h1>'+branch+
        '<h2 class="bookHeading">'+copy(part.title)+'</h2>'+marks+
        '<p class="anchorNote">'+(s.pairStage?.exact&&(s.shared||!s.common)?'':together+'。')+guidance+'</p>'+
        '<div class="bookActions">'+(scene||'')+refs+'</div>';
      for(const b of intro.querySelectorAll('[data-book-read]'))jointLines(b.querySelector('span'),s,b.dataset.bookRead);
    }
    function sequence(s){
      const line=book().mentions(s);
      if(!line)return '';
      const {index,spans}=line;
      const turn=(dir,title,sign)=>'<button data-mention-move="'+dir+'" aria-label="'+title+s.name+'"'+
        (spans[index+dir]?'':' disabled')+'>'+sign+'</button>';
      return '<div class="lineTurns" role="group" aria-label="逐处读本段中的'+s.name+'">'+
        turn(-1,'本段上一处提到','‹')+'<span aria-live="polite">本段 '+(index+1)+' / '+spans.length+'</span>'+
        turn(1,'本段下一处提到','›')+'</div>';
    }
    function draw(s,origin,plate){
      if(s.partner){host.replaceChildren();return both(s,origin,plate)}
      const {name,part,span,land,scene,who}=s;
      host.hidden=land;
      const others=land?book().peers(s):[],same=others.filter(p=>p.same);
      if(!land)constellation(s,book().sky(s,s.staging));
      else host.replaceChildren();
      const peers=land&&others.length?'<button class="nameBranch" data-act="bookPeers">同篇 '+others.length+' 人 ⌄</button>':'';
      const original=land&&s.geography.page;
      const turns=plate?'':sequence(s);
      const w=land&&!original?s.witnesses:null;
      const beside=w?.ref===span.ref?w.people.filter(a=>a.name!==name):[];
      const joined=beside.length&&beside.length<=2&&beside.every(a=>same.some(p=>p.name===a.name));
      const peerLinks=people=>people.map(p=>'<button data-book-peer="'+p.name+'"'+(p.witness?' data-peer-scene="'+p.witness+'"':'')+' aria-label="同段换读'+p.name+'">'+p.name+'</button>').join('');
      const reading=land&&!plate&&same.length&&!joined?'<div class="linePeople"><span>同段换读</span>'+peerLinks(same.slice(0,2))+'</div>':'';
      const group=s.branch?'<button class="nameBranch" data-act="bookNames">'+s.branch.label+' · 同名分读 ⌄</button>':'';
      const sceneLink=plate?.item.study?'<button data-collate="'+plate.item.study+'">史传对读 · 孙权受箭 ↗</button>':scene?'<button data-book-scene="'+scene.id+'" data-role="'+who+'">'+(s.aside?asideLabel(s):s.reported?'身后消息':'在场选读')+' · '+scene.title+' ↗</button>':'';
      const refs=s.count?'<button data-refs="'+references.token([name],part.ch)+'">查姓名 '+s.count+' 段　⌄</button>':'';
      const witness=w?'<div'+(joined?' class="linePeople"':'')+'><button data-city="'+w.city.id+'">'+w.city.name+' ↗</button><span>第 '+w.n+' 段 · '+
        (joined?'同场</span>'+peerLinks(beside):w.people.map(p=>p.name).join('、')+(w.people.length>1?'同场':'在场')+'</span>')+'</div>':'';
      const note=p=>p.label?.startsWith(p.name+' · ')?p.label.slice(p.name.length+3):p.label;
      const location=original?s.geography.visible.map(p=>'<div><button data-city="'+p.id+'">'+p.name+' ↗</button><span>第 '+p.n+' 段 · '+(p.same?'同句':'同段')+'提及'+(p.regional?' · 区域示意':'')+'</span></div>').join(''):witness+part.points.filter(p=>p.id!==w?.city.id).map(p=>'<div><button data-city="'+p.id+'">'+p.name+' ↗</button>'+(root.GeographicReading?.forGuide(s,p)||'<span>'+p.kind+(p.label?' · '+copy(note(p)):'')+'</span>')+'</div>').join('');
      intro.innerHTML=lead(s,origin)+
        (s.sample?'<h1 class="bookHeading" tabindex="-1">'+copy(part.title)+'</h1>':
          '<h1 class="actorHeading" tabindex="-1">'+name+group+peers+'</h1><h2 class="bookHeading">'+copy(part.title)+'</h2>')+
        (turns?'<div class="steppedLine">':'')+'<button data-book-read><span>读原段</span><small>'+(s.aside?asideLabel(s):span.speaker?labelFor(name,span):span.verified&&!s.reported?'在场原句':'原著')+' · 第 '+span.n+' 段　↗</small></button>'+
        (turns?turns+'</div>':'')+
        (s.echo?'<div class="bookEcho">身后提及　<button data-person-scene="'+s.echo.scene.id+'" data-role="'+s.echo.who+'">回看 '+s.echo.year+' 年 · '+s.echo.city.name+' ↗</button></div>':'')+
        reading+(land?'<div class="bookPlaces">'+location+'</div>':'')+
        (land&&!original&&!s.sample?'<p class="bookAbout">'+copy(plate?.note||part.summary)+'</p>':'')+
        (sceneLink||refs?'<div class="bookActions">'+sceneLink+refs+'</div>':'');
      const quote=intro.querySelector('[data-book-read] span');
      if(plate)quote.innerHTML='<mark>'+copy(plate.line)+'</mark>';
      else proof(quote,s);
    }
    function rail(s,move){
      const {name,items}=s,one=items.length===1;
      // A dense novel like Cao Cao's has hundreds of stops. The live range
      // uses every stop, the printed scale only the beginning of each chapter.
      const list=items.map((a,i)=>!s.series&&items[i-1]?.ch===a.ch?'':'<i class="literary" style="left:'+(100*i/Math.max(1,items.length-1))+'%"></i>').join('');
      track.innerHTML='<div class="playback" '+(one?'hidden':'')+'><button data-act="prev" aria-label="上一段">‹</button><button id="play" data-act="play" aria-label="自动播放">▶</button><button data-act="next" aria-label="下一段">›</button></div>'+
        '<div class="rail" '+(one?'hidden':'')+'><div class="line"></div><div class="ticks">'+list+'</div>'+
        '<input id="time" type="range" aria-label="'+(s.series?copy(s.series.term):name)+'的原著片段" min="0" max="'+(items.length-1)+'" step="1"><div class="ticks names"></div></div>'+
        '<div class="bookControls">'+(one||s.partner?'':'<button class="bookLens" data-book-land></button>')+
        '<button class="compareBtn personList" data-act="bookParts" aria-haspopup="dialog"><b>'+(s.series?'原字':s.partner?'两人合读':s.inYear?s.inYear+' 年':s.brief?'选读':name)+'</b> <span></span> ⌄</button></div>';
      track.querySelector('#time').oninput=e=>move(+e.target.value);
    }
    function progress(s){
      const {index,items,part}=s;
      const lens=track.querySelector('[data-book-land]');
      if(lens){
        lens.hidden=!s.part.names.length;
        lens.textContent=lensText(s);
        lens.setAttribute('aria-label',lensLabel(s));
      }
      const max=Math.max(1,items.length-1);
      if(s.inYear){
        const indexButton=track.querySelector('.personList');
        indexButton.querySelector('b').textContent=innerWidth<=360?'本年':s.inYear+' 年';
        indexButton.setAttribute('aria-label',s.name+' · '+s.inYear+' 年对照 · 第 '+(index+1)+' / '+items.length+' 篇，打开目录');
      }
      const input=track.querySelector('#time');
      input.value=index;input.setAttribute('aria-valuetext',chapter(part)+(s.series?' 第 '+s.span.n+' 段':'')+' · '+part.title);
      track.querySelector('[data-act=prev]').disabled=index===0;
      track.querySelector('[data-act=next]').disabled=index===items.length-1;
      track.querySelector('.personList span').textContent=(index+1)+' / '+items.length;
      track.style.setProperty('--pos',100*index/max+'%');
      const line=track.querySelector('.names'),seen=new Set([part.ch]);
      const indices=PersonTrack.ticks(items.length,index,line.clientWidth);
      const focused=line.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
      line.innerHTML=indices.map(i=>{
        const p=items[i];
        if(s.series){
          const {n}=s.series.rows[i],tick=items[0].ch===items.at(-1).ch?'第 '+n+' 段':p.ch+' · '+n;
          return '<button data-repeat-step="'+i+'" style="left:'+100*i/max+'%" '+(i===index?'aria-current="step"':'')+
            ' aria-label="'+chapter(p)+' 第 '+n+' 段，'+copy(p.title)+'">'+tick+'</button>';
        }
        if(i!==index&&seen.has(p.ch))return '';
        seen.add(p.ch);
        return '<button data-book-part="'+p.id+'" style="left:'+100*i/max+'%" '+(i===index?'aria-current="step"':'')+
          ' aria-label="'+chapter(p)+'，'+text(p.title)+'">'+chapter(p)+'</button>';
      }).join('');
      if(focused)line.querySelector('[aria-current]')?.focus({preventScroll:true});
    }
    function repeats(s,host){
      if(!s.series)return;
      host.removeAttribute('data-resume');
      const items=s.series.rows;
      const key=r=>[r.ref,'第'+r.ch+'回',s.items[s.series.positions.get(r.key)].title,
        cities(s.items[s.series.positions.get(r.key)]),r.simple].join(' ');
      const row=r=>{
        const i=s.series.positions.get(r.key),p=s.items[i],here=i===s.index;
        const clip=BookStars.excerpt(r.raw,r,30);
        return '<button class="indexEntry stopRow startHere" data-repeat-step="'+i+'" '+(here?'aria-current="true"':'')+'>'+
          '<strong>第 '+r.ch+' 回<small>第 '+r.n+' 段</small></strong><span>'+
          '<span class="choiceExcerpt">'+copy(clip.before)+'<mark>'+copy(clip.word)+'</mark>'+copy(clip.after)+'</span>'+
          '<small>'+copy(p.points[0].name+' · '+p.title)+'</small></span><i>'+(here?'●':'›')+'</i></button>';
      };
      AtlasChoices.mount(host,{items,active:items[s.index],size:4,key,format:cn,row,
        search:items.length>4,placeholder:'查地点、回次或段中的字'});
    }
    function parts(s,identities=false){
      if(s.sample){
        if(!s.repeat)return panel('原著摘读','<p class="referenceScope">当前只读这一段。</p>');
        panel('原字'+(s.series?'「'+copy(s.series.term)+'」':'')+' · 按回次读图',
          '<div id="bookParts" data-resume>正在查找同样的字…</div><p class="referenceScope">每段只列第一处。地名取自导读，同字也可能写到不同的人或事。</p>');
        return repeats(s,document.getElementById('bookParts'));
      }
      const {name,partner,corpus,part,groups,branch}=s;
      const split=identities&&branch;
      const items=!split&&branch?branch.items:corpus;
      const brief=split?[]:selections().stops(s);
      const sets=split?[branch,...groups.filter(g=>g!==branch)]:[];
      const readingYear=s.period?.year||s.year;
      const section=split?[]:calendar().strip(book(),s,readingYear);
      const origin=s.originActor;
      // A history reader has not yet selected a novel passage. Do not
      // light up a default passage from an unrelated date as current.
      const dates=origin?new Map([...calendar().yearsFor(book(),s).values()].flat().map(r=>[r.part,r])):null;
      const cue=s.originCue;
      const active=!origin||cue?part:null;
      const start=p=>cue&&p===active;
      const caption=p=>start(p)?'从这里读 · '+(cue.place?cue.place+' · ':'')+cue.title:'';
      const target=p=>{
        const d=dates?.get(p);
        return !d?'未定年':d.year+' 年图';
      };
      const basisNote=p=>dates?.get(p)?.basis.kind==='chapter'?'同回 · ':'';
      if(brief.length)sets.push({label:origin?'选读':'先读',items:brief},{label:'全部',items});
      if(section.length){
        if(!sets.length)sets.push({label:'全部',items});
        const byPart=new Map(section.map(t=>[t.part,t]));
        sets.push({label:readingYear+' 年',items:section.map(t=>t.part),row:p=>{
          const {basis}=byPart.get(p);
          const pinned=p===active&&(cue||s.inYear);
          const span=pinned?s.span:byPart.get(p).span;
          return '<button class="indexEntry stopRow startHere" data-book-part="'+p.id+'" data-in-year="1" '+(p===active?'aria-current="true"':'')+'>'+
            '<strong>'+chapter(p)+'<small>第 '+span.n+' 段</small></strong><span>'+copy(p.title)+
            '<small>'+copy(caption(p)||(pinned&&s.period?.current?.label||basis.label)+' · 导读提到'+p.points[0].name)+'</small></span><i>'+(p===active?'●':'›')+'</i></button>';
        }});
      }
      const caution=s.inYear?'按原书先后读。所选年份用于对照地图，不表示人物在这一年到过所列各地。':brief.length?'按选幕、篇题和原文自动选读，依回次排列。年份来自演义选幕，地名只标有依据的在场地点。':
        split?'同名分读。选定一篇后，只在这一组内前后翻读。':'';
      const title=name+(partner?'与'+partner:'')+' · '+(split?'同名分读':branch?branch.label:'原著片段');
      const context=origin?'<p class="readingOrigin">'+readingYear+' 年 · '+(origin.where||origin.placeLabel)+
        (active?' · '+copy(origin.action):'　原著按回次选读')+'</p>':'';
      panel(title,context+'<div id="bookParts"></div><p class="referenceScope">'+(origin?'年份供对照地图。「同回」表示据同一回的纪事参照。':caution)+'全部篇目中的地名取自导读，可能是去向或消息来源。</p>');
      const branchOf=p=>groups.find(g=>g.items.includes(p))?.label||'';
      const key=p=>[p.ch,'第'+p.ch+'回',branchOf(p),p.title,p.summary,cities(p),...p.names.flatMap(n=>references.terms.get(n)||[n])].join(' ');
      const pick=({at,city,part:p,cue,ref})=>{
        const title=at?at.scene.year+' 年':chapter(p);
        const position=city?city.name:at?'演义':origin?target(p):'第 '+ref.split('.')[1]+' 段';
        const detail=at?chapter(p)+' · 第 '+ref.split('.')[1]+' 段 · '+at.scene.title:
          (origin?basisNote(p)+p.points[0].name+' · ':'')+(cue==='导读辨人'?'导读辨人 · ':'')+p.title;
        const label=at?copy(p.title):'<span class="choiceExcerpt">'+copy(p.title)+'</span>';
        return '<button class="indexEntry stopRow startHere" data-book-part="'+p.id+'" data-brief="1" '+(p===active?'aria-current="true"':'')+'>'+
          '<strong>'+title+'<small>'+position+'</small></strong><span>'+label+'<small>'+copy(detail)+'</small></span><i>'+(p===active?'●':'›')+'</i></button>';
      };
      const row=p=>p.part?pick(p):origin?'<button class="indexEntry stopRow startHere" data-book-part="'+p.id+'" '+(p===active?'aria-current="true"':'')+'>'+
        '<strong>'+chapter(p)+'<small>'+target(p)+'</small></strong><span>'+copy(p.title)+'<small>'+copy(caption(p)||basisNote(p)+cities(p))+'</small></span><i>'+(p===active?'●':'›')+'</i></button>':
        '<button class="indexEntry stopRow" data-book-part="'+p.id+'" '+(p===active?'aria-current="true"':'')+'>'+
        '<strong>'+p.ch+' · '+p.points[0].name+'</strong><span>'+(split?branchOf(p)+' · ':'')+(!p.spans.has(name)?'选幕引句 · ':[name,partner].some(n=>p.spans.get(n)?.speaker)?'导读辨人 · ':'')+copy(p.title)+'</span><i>'+(p===active?'●':'›')+'</i></button>';
      const onRows=(visible,rows)=>{
        for(const [i,pick] of visible.entries()){
          const line=rows.children[i].querySelector('.choiceExcerpt');
          if(!line)continue;
          const span=book().atLine(pick.part,name,pick.ref);
          proof(line,{part:pick.part,span},innerWidth<540?19:27);
        }
      };
      const sameYear=section.some(r=>r.part===active);
      const initialGroup=s.inYear||cue&&sameYear?sets.length-1:cue&&brief.length?1:0;
      AtlasChoices.mount(document.getElementById('bookParts'),{items,groups:sets,active,size:5,key,format:cn,row,onRows,initialGroup,search:items.length>5,
        placeholder:'查地点、回次或同篇的人'});
    }
    function peers(s){
      const {part,span}=s,items=book().peers(s);
      const groups=[{label:'本段',items:items.filter(p=>p.same)},{label:'同篇其他段',items:items.filter(p=>!p.same)}];
      panel(chapter(part)+' · 同篇换读','<div id="bookPeers"></div><p class="referenceScope">本段换人保留第 '+span.n+' 段。谈话、来信和追忆也会提到未在场的人。</p>');
      const row=p=>'<button class="indexEntry" data-book-peer="'+p.name+'"'+(p.witness?' data-peer-scene="'+p.witness+'" data-peer-ref="'+p.span.ref+'"':'')+'><strong>'+p.name+'</strong><span>'+(p.aside?asideLabel(p)+' · ':p.span.speaker?'导读辨人 · ':p.same?'本段 · ':'')+'第 '+p.span.n+' 段</span><i>›</i></button>';
      AtlasChoices.mount(document.getElementById('bookPeers'),{items,groups,size:5,key:p=>[p.name,...references.terms.get(p.name)||[]],row,format:cn,placeholder:'查同篇的人'});
    }
    function dates(s){
      const {part,name,context,scene}=s;
      const byCity=e=>part.points.some(p=>p.id===e.locationId);
      const rank=e=>(e.id===s.period.current.section?.key?16:0)+(e.id===scene?.event?8:0)+(e.figures.includes(name)?4:0)+(byCity(e)?2:0);
      const items=context.slice().sort((a,b)=>rank(b)-rank(a)||a.year-b.year);
      const primary=items[0];
      const {options,year}=s.period;
      const toMap=option=>row('data-book-year="'+option.year+'"',option.year+' 年','打开年图');
      const timeline=options.map(o=>{
        const title=o.scenes.map(scene=>text(scene.title)).join('、')||
          (o.stamp?.ref?'「'+text(cn(o.stamp.literal))+'」':'');
        const label=o.section&&o.stamp?.ref?(o.kind==='dated'?'本段纪年':'同篇纪年'):o.label;
        return '<button '+(o.year===year?'disabled ':'')+'data-book-context="'+o.year+'" aria-pressed="'+(o.year===year)+'"><strong>'+o.year+' 年</strong><span>'+label+
          (title?'<em>'+title+'</em>':'')+'</span><small>'+(o.year===year?'当前':'换到此年')+'</small></button>';
      }).join('');
      const overview=options.length>1?'本篇与同回纪事涉及不同年份。换年后，人名与原文位置保持不变。':
        '城池和山河按这一年打开。';
      const evidence=options.some(o=>o.scenes.length)?
        '选幕沿用该情节的年份。同回纪事只供参考。':'同回纪事只供参考，不能据此断定每一句的年份或人物所在。';
      const {stamp,source,kind,section}=s.period.current;
      const proof=!stamp?'':stamp.ref?
        '<button class="dateProof" data-book-stamp>读第 '+stamp.n+' 段「'+text(cn(stamp.literal))+'」 ↗</button>':
        '<p class="referenceScope">导读图签　'+text(stamp.literal)+'</p>';
      const where=kind==='prior'?'前文':'后文';
      const other=source?'<button class="dateProof adjacentProof" data-year-source><small>'+where+' · '+source.year+
        ' 年图</small>'+text(cn(source.scene?.title||source.unit.title))+' ↗</button>':'';
      const note=section?text(section.note):source?'本幕没有单独的纪年。借'+where+'的图看山河，不能据此给本幕定年。':overview+evidence;
      panel(chapter(part)+' · 读图年份',
        '<div class="bookPeriods">'+timeline+'</div>'+proof+other+'<p class="referenceScope">'+note+'</p>'+
        '<h3>同回纪事</h3><div id="bookDates"></div><h3>回到天下大势</h3>'+options.map(toMap).join(''));
      const key=e=>[e.year,places[e.locationId].name,e.title,...e.figures].join(' ');
      const item=e=>row('data-event="'+e.id+'"',e.year+' · '+places[e.locationId].name+
        (e.id===scene?.event?' · 本幕':e.figures.includes(name)?' · '+name:byCity(e)?' · 同地':''),e.title);
      AtlasChoices.mount(document.getElementById('bookDates'),{items,active:primary,key,format:cn,row:item,size:4,search:items.length>4,placeholder:'查姓名、地名或纪事'});
    }
    function layers({land,geography:g,witnesses:w},host,plate=false){
      host.hidden=!land||!g.max;
      if(host.hidden)return;
      const area=host.querySelector('[data-book-marks="0"]');
      area.setAttribute('aria-pressed',!g.page);
      area.textContent=plate?'江面图':w?'在场人物':'导读地点';
      const original=host.querySelector('[data-book-marks="1"]');
      original.setAttribute('aria-pressed',!!g.page);
      original.textContent='原段地名 '+g.mentions.length;
      const next=host.querySelector('[data-book-marks=next]');
      next.hidden=!g.page||g.max===1;
      next.textContent=g.page+' / '+g.max+' ›';
      next.setAttribute('aria-label','换一组地名，当前第 '+g.page+' 组，共 '+g.max+' 组');
    }
    function map(s){
      if(!s.land)return;
      const frame={year:s.period.year,sourceLabel:s.period.current.label,book:true,regional:true};
      if(s.geography.page)return {...frame,sites:s.geography.visible.map(p=>({
        id:p.id,where:p.name,actors:[{name:'第'+p.n+'段',action:'读原文',bookRef:p.ref}]
      }))};
      const w=s.witnesses;
      const sites=s.part.points.filter(p=>!w||p.id!==w.city.id&&p.role!=='frame').map(p=>({
        id:p.id,where:p.name,actors:[{name:places[p.id].inGuide?.[s.part.id]?.pin||places[p.id].captions?.[s.part.id]||pointTitle(p),action:p.label||p.kind,bookPlace:p.id}]
      }));
      if(w){
        if(!s.partner)frame.actor=s.name;
        frame.sourceLabel='选幕 · 第 '+w.n+' 段';
        frame.focusSite=w.city.id;
        sites.unshift({id:w.city.id,where:w.city.name,actors:w.people});
      }
      return {...frame,sites};
    }
    return {draw,rail,progress,parts,repeats,peers,dates,map,layers};
  }
  root.BookStarsView={create};
})(globalThis);
