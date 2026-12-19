// One index for the scene and the sky. Defaults stay near the reader.
// Results carry the same ids as the full book, including indirect mentions.
window.StarDirectory=function({starReadings,load,model,modal,popup,text,references,context}){
  const get=key=>modal.querySelector(key);
  const person=id=>model.people.get(id),name=id=>person(id).name;
  const simple=AtlasOpenCC.Converter({from:'t',to:'cn'});
  const personKey=p=>[p.name,p.style,...(references.terms.get(p.name)||[]),...(AtlasSearch.aliases[p.name]||[])].join(' ');
  const sceneTerms=new Map();
  function sceneKey(s){
    if(!sceneTerms.has(s))sceneTerms.set(s,simple([s.recalled?'追叙':s.year,s.title,s.note,...s.groups.flatMap(g=>[g.place,g.quote]),...[...s.roles.keys()].map(id=>personKey(person(id)))].join(' ')));
    return sceneTerms.get(s);
  }
  function sceneRow(s,active,action){
    const names=[...s.roles.keys()].map(name);
    const here=names.slice(0,3).join('、')+(names.length>3?'等':'');
    const part=s.groups[0].place?.split(' · ')[0]||'书中往还';
    const date=s.recalled?'追叙':s.year;
    return '<button class="starRow" '+action+'="'+s.id+'" aria-current="'+(active===s)+'">'+
      '<time>'+date+'</time><div><b>'+text(s.title)+'</b><small>'+text(part+' · '+here)+'</small></div><span>'+(s===active?'此幕':'›')+'</span></button>';
  }
  function list(options){
    const {title,before='',...props}=options;
    popup(title,before+'<div class="starMatches"></div>');
    AtlasChoices.mount(get('.starMatches'),{size:innerHeight<730?4:5,format:simple,...props});
  }
  // Only fetch what stays on this page. Reuse the atlas's chapter cache
  // and keep a stable guide caption if the original is slow or unavailable.
  let previewTimer;
  function preview(year,rows){
    clearTimeout(previewTimer);
    const buttons=rows.querySelectorAll('[data-star-reading] small');
    if(!buttons.length)return;
    previewTimer=setTimeout(()=>buttons.forEach(async node=>{
      if(!node.isConnected)return;
      const name=node.parentElement.dataset.starReading;
      const s=starReadings.opening(name,year);
      if(!s)return;
      try{
        const chapter=await load('reading/'+String(s.part.ch).padStart(3,'0'));
        if(!node.isConnected)return;
        const line=chapter.paragraphs[s.span.n-1].text;
        const clip=BookStars.excerpt(line,{...s.span,clip:null},innerWidth<430?16:23);
        if(clip)node.textContent=simple(clip.before+clip.word+clip.after);
      }catch{/* Keep the caption on a weak connection. */}
    }),100);
  }
  function index(mode='people',options={}){
    const {view,scene,year,collection,focus}=context();
    const isPeople=mode==='people',current=[...scene?.roles.keys()||[]];
    const atYear=model.years.get(year)||[],yearIds=new Set(atYear.flatMap(s=>[...s.roles.keys()]));
    const roles=current.map(person);
    const added=options.onlyPeople?[]:references.names.filter(name=>!model.byName.has(name)).map(name=>({name,raw:true}));
    const population=[...model.people.values(),...added];
    const around=[...yearIds].map(person);
    const shelf=options.onlyPeople?null:starReadings.at(year);
    if(shelf&&isPeople){
      const byName=new Map(population.map(p=>[p.name,p]));
      for(const [name,hint] of shelf){
        const p=byName.get(name);
        if(p&&hint.kind&&!current.includes(p.id)&&!yearIds.has(p.id))around.push(p);
      }
    }
    const peopleGroups=[
      {label:'此幕',items:roles},{label:year+' 年',items:around},{label:'全书',items:population}
    ];
    const sameYear=collection.filter(s=>s.year===year);
    const sceneGroups=[{label:year+' 年',items:sameYear}];
    if(collection.length!==model.scenes.length)sceneGroups.push({label:'选读',items:collection});
    sceneGroups.push({label:'全书',items:model.scenes});
    const header=options.onlyPeople?null:'<div class="switchIndex">'+
      '<button data-swap="people" aria-pressed="'+isPeople+'">找人</button>'+
      '<button data-swap="scenes" aria-pressed="'+!isPeople+'">选幕</button></div>';
    const common={title:options.onlyPeople?'换一个人':'查找',query:options.query||''};
    if(isPeople){
      const attr=view?'data-skyprofile':'data-follow';
      list({...common,items:population,groups:peopleGroups,key:personKey,active:person(focus),
        onRows:(_,rows)=>preview(year,rows),
        placeholder:'搜全书 · 姓名、字或别称',row:p=>{
          const role=scene?.roles.get(p.id);
          if(p.raw||!role&&shelf?.get(p.name)?.kind){
            const entry=starReadings.describe(p.name,year);
            if(entry){
              const line=entry.split?'':'<small>'+text(simple(starReadings.opening(p.name,year).part.title))+'</small>';
              return '<button class="starRow" data-star-reading="'+text(p.name)+'"><b>'+text(p.name)+'</b><span>'+entry.label+'　›</span>'+line+'</button>';
            }
            return '<button class="starRow" data-refs="'+references.token([p.name])+'"><div><b>'+text(p.name)+'</b></div><span>原著 · '+references.count(p.name)+' 段　›</span></button>';
          }
          const feature=role?StarBook.kinds[role.kind]:yearIds.has(p.id)?'本年选读':'';
          return '<button class="starRow" '+attr+'="'+p.id+'"><div><b>'+text(p.name)+'</b>'+
            (p.style?'　'+text(p.style):'')+'</div><span>'+feature+(feature?' · ':'')+model.list(p.id).length+' 幕　›</span></button>';
        }});
    }else{
      list({...common,items:model.scenes,groups:sceneGroups,key:sceneKey,active:scene,
        placeholder:'搜全书 · 幕名、人物、地名、年份或原句',row:s=>sceneRow(s,scene,view?'data-skyto':'data-jump')});
    }
    if(header){
      const h=get('#starPanelTitle');h.innerHTML=header;
      h.querySelectorAll('[data-swap]').forEach(b=>b.onclick=e=>{
        e.stopPropagation();
        if(b.dataset.swap!==mode)index(b.dataset.swap,{query:get('.choiceQuery').value});
        get('[data-swap][aria-pressed=true]').focus({preventScroll:true});
      });
    }
  }
  function past(id){
    const {scene,view}=context(),items=model.list(id);
    list({title:name(id)+'的往事',items,key:sceneKey,active:scene,placeholder:'搜幕名、地点、年份或原句',
      row:s=>sceneRow(s,scene,view?'data-skyto':'data-jump')});
  }
  function profile(id){
    const p=person(id);
    if(!p)return;
    const {scene,year,view,marked}=context();
    const g=scene?.roles.get(id),all=model.list(id);
    const detail=g?(StarBook.kinds[g.kind]+(g.place?' · '+g.place:' · 不据此定位')):('此幕未出现');
    const reference=g?'<button class="jumpQuote" '+(view?'data-readsky="'+id+'"':'data-proof="'+scene.groups.indexOf(g)+'"')+'>'+
      '「'+text(g.quote)+'」<span>第 '+g.ref.split('.')[0]+' 回　查原段 ↗</span></button>':
      '<p>选读从'+(all[0].recalled?'追叙':all[0].year+' 年')+'的「'+text(all[0].title)+'」开始。</p>';
    const peers=model.circle(id);
    popup(p.name+(p.style?'　字'+p.style:''),'<small>'+(scene?.recalled?'追叙':year+' 年')+'　'+text(detail)+'</small>'+reference+
      '<button class="starRow" data-gold '+(view?'data-followstar':'data-follow')+'="'+id+'">跟随'+text(p.name)+'<span>顺读 '+all.length+' 幕　→</span></button>'+
      (g||references.count(p.name)?'<button class="starRow" data-hero="'+text(p.name)+'"'+(g?' data-hero-scene="'+scene.id+'"':'')+'>沿原著读'+text(p.name)+
        '<span>'+(g?'接第 '+g.ref.split('.')[0]+' 回 · 第 '+g.ref.split('.')[1]+' 段':'全书 '+references.count(p.name)+' 段')+'　↗</span></button>':'')+
      (peers.length?'<button class="starRow" data-social="'+id+'">见过哪些人？<span>同场 '+peers.length+' 人　↗</span></button>':'')+
      (all.length>1?'<button class="starRow subtle" data-past="'+id+'">挑一幕往事<span>'+text(all[0].title)+'起　›</span></button>':'')+
      (view?'<button class="starRow subtle" data-pin="'+id+'">'+(marked===id?'取消标记':'标在星图和年尺上')+'<span>◇</span></button>':''));
  }
  function menu(){
    const {scene,view,year,focus,filter,volume}=context();
    const who=focus||scene?.roles.keys().next().value;
    const current=scene?.recalled?'演义追叙':year+' 年';
    const link=(attrs,title,hint='')=>'<button class="starRow" '+attrs+'>'+text(title)+'<span>'+text(hint)+'　›</span></button>';
    const fold=(title,subtitle,content)=>'<details name="starChapter"><summary><b>'+title+'</b><small>'+subtitle+'</small></summary>'+content+'</details>';
    const relation=who?link('data-social="'+who+'"',name(who)+'的交游图','有据的同场'):'';
    const active=filter?link('data-follow=""','退出跟随'+name(filter),'回到全部选幕'):volume?link('data-book=""','离开「'+volume.title+'」','回到全部选幕'):'';
    popup('英雄如星 · 目录','<div class="starRouteMenu"><small>'+text(current+(scene?'　'+scene.title:''))+'</small>'+active+
      fold('看两个人','从一次相逢，看到各自的后来',relation+
        link('data-open-guide="duos"','两人的不同处境','双星记')+link('data-pairs','从两段原文对读','原著')+
        link('data-open-guide="river"','相逢、追念与别离','星河回响'))+
      fold('读一段故事','沿一件事，读几位当事人的往来',
        link('data-stories-index','按主题选读','短篇与全卷')+
        link('data-open-guide="views"','一封降书经过谁的手？','荆州六人')+
        link('data-index','按年或幕名找','全书选幕'))+
      fold('看百年变迁','从桃园旧誓到三分归一',
        link('data-journey','沿山河看人物','英雄如星')+
        link('data-open-guide="film"','看一代代人登场','百年长卷')+
        link('data-open-guide="tide"','把时间拨回这一年','时代星空')+
        link('data-open-guide="ages"','从结义读到归晋','斗转星移'))+
      (view?'<button class="starRow subtle" data-open-guide="guide">怎样读星图<span>图例与说明　›</span></button>':'')+'</div>');
  }
  function stories(){
    const {scene}=context();
    const grouped=new Map();
    for(const type of ['trails','volumes']){
      for(const item of model[type].values()){
        if(item.id==='ages')continue;
        if(!grouped.has(item.title))grouped.set(item.title,{title:item.title});
        grouped.get(item.title)[type]=item;
      }
    }
    const items=[...grouped.values()];
    const nearby=items.filter(s=>[s.trails,s.volumes].some(x=>x?.items.includes(scene)));
    const groups=[{label:'此幕相关',items:nearby},{label:'全部',items}];
    function row({title,trails,volumes}){
      const a=trails||volumes,first=a.items[0],last=a.items.at(-1);
      const subtitle=trails?trails.note:first.title+' → '+last.title;
      const attr=trails&&volumes?'data-editions="'+trails.id+'" data-long="'+volumes.id+'"':trails?'data-trail="'+trails.id+'"':'data-book="'+volumes.id+'"';
      return '<button class="starRow" '+attr+'><div><b>'+text(title)+'</b><small>'+text(subtitle)+'</small></div><span>'+
        (trails&&volumes?'两种读法':a.items.length+' 幕')+'　›</span></button>';
    }
    list({title:'按主题选读',items,groups,placeholder:'搜题名、人物或地点',row,
      key:s=>[s.title,s.trails?.note,...[s.trails,s.volumes].flatMap(v=>v?.items.map(sceneKey)||[])].join(' ')});
  }
  function editions(a,b){
    const brief=model.trails.get(a),full=model.volumes.get(b);
    if(!brief||brief.title!==full?.title)return;
    popup(brief.title,'<div class="starReadings"><p>'+text(brief.note)+'</p>'+
      '<button class="starRow" data-trail="'+a+'">在星图上循线看<span>'+brief.items.length+' 幕　→</span></button>'+
      '<button class="starRow" data-book="'+b+'">逐幕细读全卷<span>'+full.items.length+' 幕　→</span></button></div>');
  }
  function parallel(){
    const items=model.pairs.map((p,i)=>({...p,i})),{scene}=context();
    list({title:'两段原文对读',items,groups:[{label:'此幕相关',items:items.filter(p=>p.panes.some(a=>a.scene===scene))},{label:'全部',items}],
      placeholder:'搜题名、人物或地点',key:p=>p.title+' '+p.panes.map(s=>sceneKey(s.scene)).join(' '),
      row:p=>'<button class="starRow" data-pair="'+p.i+'"><div><b>'+text(p.title)+'</b><small>'+text(p.panes.map(s=>s.scene.title).join(' · '))+'</small></div><span>对读　›</span></button>'});
  }
  return {index,list,profile,past,menu,stories,editions,parallel};
};
