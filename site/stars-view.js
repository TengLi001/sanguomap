// A reader above a portrait, map or story. Preserve the underlying reading position.
window.StarView=function({starReadings,readingAddress,events,picture,load,text,go,references}){
  let model;
  const kinds=StarBook.kinds;
  const person=id=>model.people.get(id),name=id=>person(id).name;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function library(){
    if(model===undefined){
      try{model=StarBook.create(StarLibrary,events)}
      catch(error){console.error(error);model=null}
    }
    return model;
  }
  // Match the actual year, event or quotation. Never send a map reader to a nearby year.
  function match({year,event,ref,figures}){
    if(!library())return;
    if(event)return model.scenes.find(s=>s.event===event&&(!figures||figures.some(n=>s.roles.has(model.byName.get(n)))));
    if(ref)return model.scenes.find(s=>s.year===year&&s.groups.some(g=>g.ref===ref));
    return model.years.get(year)?.[0];
  }
  function fromAtlas(button,key,label,{push=true,route}={}){
    const s=library()?.byId.get(key);
    if(!s)return;
    open(button,{who:label,e:{id:s.event,year:s.year},origin:s,route},push);
  }
  const entry='<button class="starEnter" aria-haspopup="dialog">读这一幕</button>';
  function bind(state){
    const button=document.querySelector('#cast .starEnter');
    if(!library()){button.hidden=true;return}
    const args=new URLSearchParams(location.hash.slice(1)),who=model.byName.get(state.who);
    const fellow=state.partner&&model.byName.get(state.partner);
    const matches=who?(model.years.get(state.e.year)||[]).filter(s=>s.event===state.e.id&&
      !s.recalled&&s.roles.has(who)&&(!state.partner||s.roles.has(fellow))):[];
    const scene=matches.find(s=>s.roles.get(who).ref===state.note?.ref)||matches[0];
    button.hidden=!scene;
    if(!scene&&!state.partner&&references.count(state.who)){
      button.hidden=false;button.removeAttribute('aria-haspopup');
      button.textContent='✦ 沿原著读　↗';
      button.dataset.hero=state.who;
      button.dataset.heroEvent=state.e.id;
      if(state.note?.ref)button.dataset.heroRef=state.note.ref;
    }
    if(scene){
      button.textContent='✦ '+scene.title+'　↗';
      button.title='英雄如星 · '+state.who;
      button.onclick=()=>fromAtlas(button,scene.id,state.who,{route:new URLSearchParams({stars:scene.id,follow:who})});
    }
    if(model.byId.has(args.get('stars')))open(button,state,false);
  }
  function open(button,state,push){
    if(document.querySelector('.starBook'))return;
    const params=new URLSearchParams(location.hash.slice(1)),who=model.byName.get(state.who);
    const start=state.origin||model.nearest(who,state.e.id,state.e.year);
    let scene=model.byId.get(params.get('stars'))||start;
    const route=push?state.route:params;
    let filter=route?.get('follow');
    if(!scene.roles.has(filter))filter='';
    let volume=model.volumes.get(params.get('volume'));
    if(filter||!volume?.items.includes(scene))volume=null;
    const via=params.get('via');
    const backToPaper=!push&&['library','paper','reader'].includes(via);
    const fromHome=!push&&params.get('via')==='home';
    const parent=AtlasAddress.base;
    const base=push?location.hash:parent(location.hash);
    let voice=!filter&&!volume&&ChronicleVoices.read(route?.get('voices'),model,scene);
    let focus=voice?.id||filter||(scene.roles.has(who)?who:scene.roles.keys().next().value);
    let timer=0,version=0;
    const modal=document.createElement('dialog');
    modal.className='starBook';modal.setAttribute('aria-label','英雄如星');
    if(state.origin)modal.classList.add('fromAtlas');
    let plate;
    modal.innerHTML='<div class="starShell" tabindex="-1" autofocus><div class="starNight" aria-hidden="true"><canvas></canvas><div class="starMist"></div></div>'+
      '<div class="starTop"><div class="starHead"><button data-exit>← '+(backToPaper?(via==='paper'?'纸本地图':via==='reader'?'原著':'目录'):fromHome?'首页':text(state.who))+'</button><strong>英雄如星</strong></div>'+
      '<div class="starFilters"><button data-sky>同年星图</button><button data-people aria-haspopup="dialog">查找</button><button data-directory aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg>目录</button></div></div>'+
      '<div class="starStage"><div class="starCopy" aria-live="polite" aria-atomic="true"></div>'+
      '<div class="starMap"><div class="starNet"></div><div class="starHelp"></div></div></div>'+
      '<div class="starFoot"><div class="starControls"><button class="starRun" aria-label="自动逐幕读">▷</button><span class="starCount"></span></div>'+
      '<div class="starMeter"><div class="starRail"><div class="starTicks"></div><input type="range" min="0" step="1" aria-label="按幕回看"></div><div class="starScale"></div></div>'+
      '<div class="starNav"><button data-prev aria-label="上一幕">←</button><button data-next aria-label="下一幕">→</button></div></div></div>'+
      '<dialog class="starPopup" aria-labelledby="starPanelTitle"><button class="starClose" aria-label="收起" autofocus>×</button><button class="starCrumb" hidden></button><h3 id="starPanelTitle"></h3><div class="starDetail"></div></dialog>';
    document.body.append(modal);
    const get=s=>modal.querySelector(s),panel=get('.starPopup'),detail=get('.starDetail'),slider=get('input'),run=get('.starRun');
    const list=()=>volume?.items||model.list(filter),number=n=>String(n).padStart(2,'0');
    const controller=new AbortController(),options={signal:controller.signal};
    let reelBase=history.state?.reelBase,landing=null;
    function rememberSky(){
      reelBase=location.hash;
      history.pushState({...history.state,reelBase},'',reelBase+'&reel=oath');
    }
    function leaveReel(target){
      if(!reelBase)return false;
      if(!landing){landing=target;stop();history.back()}
      return true;
    }
    const directory=StarDirectory({starReadings,load,model,modal,popup,text,references,context:()=>({
      view:sky.state,scene:sky.state?sky.state.scene:scene,year:sky.state?.year||scene.year,marked:sky.pinned,
      collection:sky.state?.scope.items||list(),focus:sky.state?sky.pinned:focus,filter,volume
    })});
    function onMap(source,who,year){
      if(source?.recalled)return;
      const params=new URLSearchParams({world:source?.year||year});
      if(source){
        params.set('scene',source.id);
        params.set('role',source.roles.has(who)?who:source.roles.keys().next().value);
      }
      if(('#'+params===base||'#'+params+'&trace=1'===base||'#'+params+'&trace=1&track=novel'===base)&&!history.state?.starStep)return exit();
      const label=source?.title||year+' 年';
      teardown();
      go(params.toString(),false,{returnStar:label});
    }
    const sky=StarOverview({model,directory,onMap,modal,text,popup,jump,save,closePanel,motion,read:proof,enterCircle,rememberSky,leaveReel,cohort:params.get('cohort')==='1'});
    const circle=StarCircle({model,modal,text,save,popup,closePanel,read:proof,choose:()=>directory.index('people',{onlyPeople:true}),
      readPair:(a,b,scene)=>{
        const pair=name(a)+'.'+name(b);
        const params=new URLSearchParams({world:scene.year,pair,when:scene.id});
        if('#'+params===base&&!history.state?.starStep)return exit();
        teardown();go(params.toString(),false,{personFrom:'英雄如星 · 人物交游'});
      },
      locate:s=>{leaveCircle();sky.go(s)}});
    const journey=StarJourneyView({model,modal,events,load,text,popup,jump,save,closePanel,motion,read:proof});
    function enterCircle(id,peer,meeting){
      stop();
      const s=sky.state.scene,roles=[...s?.roles.keys()||[]];
      const source=model.people.has(id)?id:sky.pinned||roles.find(k=>model.circle(k).length)||focus;
      circle.open(source,peer,meeting||s);
      header();
    }
    function leaveCircle(){
      circle.close();sky.pin(sky.pinned);header();
    }
    const exitButton=get('.starHead [data-exit]'),originText=exitButton.textContent;
    function header(){
      const parent=history.state?.starStep;
      const why=parent?.base===base&&typeof parent.label==='string'?parent.label:'';
      exitButton.textContent=circle.active?'← '+sky.state.year+' 年星图':why?'← '+why:originText;
      get('[data-people]').textContent=circle.active?'换人':'查找';
      get('[data-sky]').textContent=scene.recalled?'纵览群星':scene.year+' 年星图';
      get('[data-sky]').hidden=!!sky.state||why===get('[data-sky]').textContent;
      get('[data-directory]').title='英雄如星 · 目录';
    }
    function checkpoint(){
      const label=sky.state?sky.state.year+' 年星图':scene.recalled?scene.title:scene.year+' · '+scene.title;
      history.pushState({...history.state,starStep:{base,label}},'',location.hash);
    }
    const context=push?{event:button?.dataset.origin,q:document.querySelector('#query')?.value}:history.state?.starContext;
    function save(initial=false){
      const url=(base?base+'&':'#')+'stars='+scene.id+(voice?'&voices='+voice.value:'')+(filter?'&follow='+filter:'')+(volume?'&volume='+volume.id:'')+sky.route()+circle.route()+journey.route();
      history[initial?'pushState':'replaceState']({...history.state,starStep:initial?null:history.state?.starStep,starContext:context,starsParent:initial?base:history.state?.starsParent},'',url);
    }
    function stop(){
      sky.pause();clearInterval(timer);timer=0;run.textContent='▷';run.setAttribute('aria-label','自动逐幕读');
    }
    const crumb=get('.starCrumb'),heading=get('#starPanelTitle'),historyPanel=[];
    function updateCrumb(){
      crumb.hidden=!historyPanel.length;
      crumb.textContent=historyPanel.length?'← '+historyPanel.at(-1).label:'';
    }
    function closePanel(){
      version++;historyPanel.length=0;updateCrumb();
      if(panel.open){panel.close();journey.resume()}
    }
    function panelBack(){
      if(!historyPanel.length)return closePanel();
      const prev=historyPanel.pop();version++;
      heading.replaceChildren(...prev.heading);
      detail.replaceChildren(...prev.nodes);
      panel.classList.toggle('starPair',prev.pair);
      panel.setAttribute('data-title',prev.label);
      panel.scrollTop=prev.scroll;updateCrumb();
      (prev.focus?.isConnected?prev.focus:get('.starClose')).focus({preventScroll:true});
    }
    crumb.onclick=e=>{e.stopPropagation();panelBack()};
    function popup(title,html){
      const before=panel.dataset.title;
      if(panel.open&&before!==title&&detail.querySelector('.choiceList,.jumpQuote,.starRouteMenu,.starReadings')){
        historyPanel.push({heading:[...heading.childNodes],nodes:[...detail.childNodes],scroll:panel.scrollTop,
          focus:document.activeElement,label:before,pair:panel.classList.contains('starPair')});
        if(historyPanel.length>6)historyPanel.shift();
      }
      journey.interrupt();stop();version++;panel.classList.remove('starPair');
      panel.dataset.title=title;updateCrumb();
      heading.textContent=title;detail.innerHTML=html;
      if(!panel.open)panel.showModal();
      panel.scrollTop=0;get('.starClose').focus({preventScroll:true});
    }
    function teardown(){
      journey.close();stop();closePanel();circle.close();sky.hide();controller.abort();disconnect();
      modal.close();modal.remove();document.getElementById('chart')?.dispatchEvent(new Event('atlas-reveal'));button?.focus({preventScroll:true});
    }
    function overview(year,id,pin,camp){
      stop();sky.show(year,id,camp);sky.pin(pin);
      header();
    }
    function exit(){
      if(history.state?.starStep?.base===base)return history.back();
      if(backToPaper){
        if(document.referrer.startsWith(new URL('./',location.href).href)&&history.length>1)return history.back();
        return location.replace('./#view='+(via==='library'?'library':'atlas'));
      }
      if(fromHome)return Frontispiece.backHome();
      if(history.state?.starsParent===base){history.back();return}
      history.replaceState(history.state,'',base);teardown();
    }
    function position(i,n){
      if(n===1)return [50,45];
      if(n===2)return i?[77,32]:[23,62];
      const a=2*Math.PI*i/n;
      return [50+36*Math.sin(a),46-35*Math.cos(a)];
    }
    function chooseVoice(value){
      const next=ChronicleVoices.read(value,model);
      if(!next)return;
      stop();closePanel();
      voice=next;scene=voice.scene;focus=voice.id;filter='';volume=null;
      paint();save();
      get('[data-voice-pick][aria-pressed=true]').focus({preventScroll:true});
    }
    function dateLine(place,novel=false){
      const location='<span>'+text(place)+'</span>';
      if(scene.recalled)return '<div class="starDate">追叙 · 未系年'+location+'</div>';
      return '<button class="starDate toAtlas" data-moment>'+(
        novel?'演义 · '+scene.year:'<b>'+scene.year+'</b>')+' 年'+location+'<small>看地点 ↗</small></button>';
    }
    function reading(){
      const {pair,index,name,note,group}=voice;
      const place=group.place||kinds[group.kind];
      return dateLine(place,true)+
        '<h2>'+text(pair.title)+'</h2><div class="voiceNames" role="group" aria-label="从谁读起">'+
        pair.sides.map(([,who],i)=>'<button data-voice-pick="'+pair.key+'-'+i+'" aria-pressed="'+(i===index)+'">'+text(who)+'</button>').join('<i aria-hidden="true">⇄</i>')+'</div>'+
        '<button data-voice-proof class="voiceQuote">「'+text(group.quote)+'」</button><p>'+text(note)+'</p>'+
        '<div class="starActions"><button data-voice-proof>第 '+group.ref.split('.')[0]+' 回 · 查原段 ↗</button>'+
        '<button data-id="'+voice.id+'">'+text(name)+'的往事</button>'+
        '<button data-jump="'+scene.id+'">看整幕</button></div>';
    }
    function paint(){
      if(plate!==scene.art){
        plate=scene.art;
        const image=plate==='river'?Mountains.source('river'):picture(plate||'road');
        modal.style.setProperty('--hills','url("'+image+'")');
      }
      const old=new Map([...modal.querySelectorAll('.starDot')].map(b=>[b.dataset.id,b.getBoundingClientRect()]));
      const animate=old.size&&!motion.matches;
      const all=list(),i=all.indexOf(scene),ids=model.visible(scene,focus),edges=model.edges(scene,ids);
      const coords=new Map(ids.map((id,j)=>[id,position(j,ids.length)]));
      const selected=scene.roles.get(focus)||scene.groups[0],places=scene.groups.filter(g=>g.place).map(g=>g.place);
      const location=places.length>1?places.map(s=>s.split(' · ')[0]).join(' / '):places[0]||(scene.groups.some(g=>g.kind==='reader')?'书信往来':'书中提及');
      const ref=selected.ref.split('.');
      header();
      const pairing=model.pairs.findIndex(pair=>pair.panes.some(p=>p.scene===scene));
      const pairValue=!filter&&!volume&&ChronicleVoices.byScene.get(scene.id);
      get('.starCopy').classList.toggle('twoVoices',!!voice);
      get('.starCopy').innerHTML=voice?reading():dateLine(location)+'<h2>'+text(scene.title)+'</h2><p>'+text(scene.note)+'</p>'+
        '<div class="starActions"><button data-proof="'+scene.groups.indexOf(selected)+'">第 '+ref[0]+' 回 · 读原段 ↗</button>'+
        (pairValue?'<button data-voice-pick="'+pairValue+'">换个角度读</button>':'')+
        (pairing>=0?'<button data-pair="'+pairing+'">两段对读</button>':'')+
        (scene.groups.length>1?'<button data-members>逐人查证</button>':'')+
        (scene.groups.some(g=>g.kind==='echo')?'<button data-jump="'+model.scenes[0].id+'">回到'+text(model.scenes[0].title)+'</button>':'')+'</div>';
      get('.starNet').innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+edges.map(({a,b,group})=>{
        const [x,y]=coords.get(a),[u,v]=coords.get(b),line='<line x1="'+x+'" x2="'+u+'" y1="'+y+'" y2="'+v+'"';
        return line+' pathLength="1"/>'+line+' class="starHit" data-proof="'+scene.groups.indexOf(group)+'"/>';
      }).join('')+'</svg>'+ids.map(id=>{
        const [x,y]=coords.get(id),g=scene.roles.get(id),p=person(id);
        const desc=g.kind==='meet'?'':g.kind==='solo'?g.place.split(' · ')[0]:kinds[g.kind];
        const status=['death','meet','solo'].includes(g.kind)?'':' data-quiet';
        return '<button class="starDot" data-id="'+id+'" aria-label="'+text(p.name+' · '+(desc||kinds[g.kind]))+'" aria-pressed="'+(id===(voice?.id||filter))+'" data-kind="'+g.kind+'"'+status+' style="left:'+x+'%;top:'+y+'%;--light:'+p.color+'"><i></i><b>'+text(p.name)+(desc?'<small>'+text(desc)+'</small>':'')+'</b></button>';
      }).join('');
      if(animate){
        // Continue a returning star from its last screen position. New names rise in.
        for(const node of modal.querySelectorAll('.starDot')){
          const previous=old.get(node.dataset.id),next=node.getBoundingClientRect();
          if(!previous)continue;
          const dx=previous.left-next.left,dy=previous.top-next.top;
          node.style.animation='none';
          node.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],{duration:570,easing:'cubic-bezier(.18,.6,.2,1)'});
        }
      }
      get('.starHelp').innerHTML=scene.roles.size>ids.length?'<button data-members>本幕共 '+scene.roles.size+' 人 · 查看全部 ↗</button>':edges.length?'点星读人　·　点线读相聚的原段':scene.groups.some(g=>g.kind==='echo')?'空心星为回望，未在此处相聚':scene.roles.size>1?'点星查出处　·　此幕不作同场连线':'点星回看此人往事';
      slider.max=all.length-1;slider.value=i;slider.disabled=all.length===1;
      slider.setAttribute('aria-valuetext',(scene.recalled?'旧事':scene.year+' 年')+' '+scene.title);
      const pct=j=>j/Math.max(1,all.length-1)*100+'%';
      get('.starRail').style.setProperty('--played',pct(i));
      // Limit visual ticks only. Keyboard, range and list still reach every entry.
      const stride=Math.max(1,Math.ceil(all.length/22));
      get('.starTicks').innerHTML=all.map((s,j)=>j===i||j===all.length-1||j%stride===0?
        '<i class="'+(i===j?'on':'')+'" style="left:'+pct(j)+'"></i>':'').join('');
      get('.starScale').innerHTML='<span>'+all[0].year+'</span><span>'+(scene.recalled?'旧事':scene.year+' 年')+' · '+text(scene.title)+'</span><span>'+all.at(-1).year+'</span>';
      get('.starCount').textContent=(volume?volume.title+'　':'')+number(i+1)+' / '+number(all.length);
      get('[data-prev]').disabled=i===0;get('[data-next]').disabled=i===all.length-1;
      run.hidden=motion.matches||all.length===1;
    }
    function jump(s,auto=false){
      if(!auto)stop();
      voice=null;
      closePanel();
      if(sky.state){checkpoint();sky.hide()}
      scene=s;
      if(!s.roles.has(filter))filter='';
      if(!volume?.items.includes(s))volume=null;
      focus=filter||(s.roles.has(focus)?focus:s.roles.keys().next().value);
      paint();save();
      if(auto&&s===list().at(-1))stop();
    }
    function step(d,auto=false){
      const items=list(),next=items[items.indexOf(scene)+d];
      if(next)jump(next,auto);else stop();
    }
    function follow(id){
      volume=null;filter=id;focus=id||focus;
      jump(!id||scene.roles.has(id)?scene:model.nearest(id,null,null,scene.order));
    }
    function members(){
      popup(scene.title+' · 逐人查证',[...scene.roles].map(([id,g])=>'<button class="starRow" data-id="'+id+'">'+text(name(id))+'<span>'+text(g.place||kinds[g.kind])+' ↗</span></button>').join(''));
    }
    async function proof(g,source=scene,label){
      const [ch,n]=g.ref.split('.');
      const mate=source.id==='homemail'?'lettersback':source.id==='lettersback'?'homemail':'';
      const next=mate?'<button class="starRow" data-tideread="'+mate+'" data-part="0">'+
        (mate==='lettersback'?'下段 · 营中得信':'上段 · 城中托信')+'<span>对读原句 →</span></button>':'';
      const full=window.Folio?'':'<a class="starRow" data-full-proof href="./#r='+ch+'&p=c'+ch.padStart(3,'0')+'-p'+n.padStart(3,'0')+'&j=stars&js='+source.id+AtlasAddress.append(location.hash)+'">从这里读全回<span>原著 · 第 '+ch+' 回 ↗</span></a>';
      const film=mate&&!window.Folio?'<a class="starRow" href="jingzhou.html?from=stars&scene='+source.id+'#at='+(source.id==='homemail'?'city':'camp')+'">跟使者走一程<span>荆州，谁的家？ ↗</span></a>':'';
      popup('第 '+ch+' 回 · 第 '+n+' 段','<small>'+text(label||g.ids.map(name).join('、')+' · '+kinds[g.kind]+(g.place?' · '+g.place:''))+'</small><article tabindex="0">正在翻卷…</article>'+next+full+film+'<button class="starRow" data-dismiss>← 回到'+text(journey.active?'英雄如星':sky.tide.active?'时代星空':sky.river.current()?.title||sky.reel.active?.title||source.title)+'</button>');
      await fill(detail.querySelector('article'),g);
    }
    function compare(i){
      const pair=model.pairs[i];
      const panes=pair.panes.map(({scene:s,label,ref})=>{
        const [ch,n]=ref.split('.');
        return '<section><small>'+(s.recalled?'追叙':s.year+' 年')+'　·　第 '+ch+' 回第 '+n+' 段</small>'+
          '<h4>'+text(label)+'</h4><article tabindex="0" aria-label="'+text(label)+'原段">正在翻卷…</article>'+
          (s===scene?'':'<button data-jump="'+s.id+'">去「'+text(s.title)+'」 ↗</button>')+'</section>';
      });
      popup(pair.title+'　'+(i+1)+' / '+model.pairs.length,
        '<p>'+text(pair.note)+'</p><div class="starPages">'+panes.join('')+'</div>'+
        '<div class="starPairNav"><button data-dismiss>← 回到'+text(scene.title)+'</button>'+
        '<button data-pair="'+((i+1)%model.pairs.length)+'">下一组 →</button></div>');
      panel.classList.add('starPair');
      detail.querySelectorAll('article').forEach((el,j)=>fill(el,pair.panes[j]));
    }
    async function fill(article,g){
      const [ch,n]=g.ref.split('.'),request=version;
      try{
        const book=await load('reading/'+ch.padStart(3,'0'));
        if(request!==version)return;
        const line=book.paragraphs.find(p=>p.id==='c'+ch.padStart(3,'0')+'-p'+n.padStart(3,'0'));
        const pos=line.text.indexOf(g.quote);if(pos<0)throw Error('citation');
        const full=article.parentElement.querySelector('[data-full-proof]');
        if(full)full.href+=AtlasAddress.cite(line,g.quote);
        const mark=document.createElement('mark');mark.textContent=g.quote;
        article.replaceChildren(line.text.slice(0,pos),mark,line.text.slice(pos+g.quote.length));
        article.scrollTop=mark.getBoundingClientRect().top-article.getBoundingClientRect().top-article.clientHeight*.32;
      }catch{if(request===version)article.textContent='原段暂时未能载入。选句「'+g.quote+'」'}
    }
    modal.onclick=e=>{
      e.stopPropagation();
      const el=e.target.closest('button,[data-proof]');if(!el)return;
      const d=el.dataset;
      if(('exit'in d||'journey'in d)&&journey.saved){
        stop();closePanel();circle.close();sky.hide();return journey.restore();
      }
      if('exit'in d)return circle.active?leaveCircle():exit();
      if('moment'in d)return onMap(scene,focus);
      if(d.starReading){
        const year=sky.state?.year||scene.year;
        const s=starReadings.read(d.starReading,year);
        if(!s)return;
        const choice=get('.starMatches .choiceList')?.choiceState?.save();
        const starLookup={at:location.hash,choice,scroll:panel.scrollTop,name:s.name};
        history.replaceState({...history.state,starLookup},'',location.href);
        teardown();
        return go(readingAddress(s)+(s.groups.length>1?'&open=bookNames':''),false,{heroFrom:year+' 年 · 找人'});
      }
      if(d.hero&&model.byName.has(d.hero)){
        const selected=model.byId.get(d.heroScene);
        const group=selected?.roles.get(model.byName.get(d.hero));
        const year=sky.state?.year||scene.year;
        const label=sky.state?year+' 年星图':scene.title;
        const base=new URLSearchParams({world:year,hero:d.hero});
        if(group){
          base.set('within',group.ref);
          base.set('witness',selected.id);
        }
        teardown();return go(base.toString(),false,{heroFrom:label});
      }
      if(d.refs&&references.decode(d.refs)){
        const year=sky.state?.year||scene.year;
        const label=sky.state?year+' 年星图':scene.title;
        teardown();
        return go('world='+year+'&open='+d.refs,false,{returnStar:label,atlasSteps:1});
      }
      if('directory'in d)return directory.menu();
      if('newCamp'in d||'nearbyPeople'in d)return sky.selectScope(d);
      if('storiesIndex'in d)return directory.stories();
      if(d.editions)return directory.editions(d.editions,d.long);
      if(d.openGuide){
        if(!sky.state){checkpoint();overview(scene.year,scene.id)}
        return sky.opener(d.openGuide);
      }
      if(d.openworld&&journey.active)return onMap(journey.current().scene,journey.focus());
      if(journey.handle(d))return;
      if('journey'in d){
        checkpoint();stop();closePanel();circle.close();sky.hide();header();
        return journey.open('oath');
      }
      if(d.tidescene)return sky.tide.scene(d.tidescene,d.role);
      if(d.tideread){
        const source=model.byId.get(d.tideread);
        return proof(source.groups[+d.part],source);
      }
      if(d.tidestar)return sky.tide.member(d.tidestar);
      if('views'in d)return sky.lens.open();
      if(d.rpath){
        if(circle.active)leaveCircle();
        return sky.travel(d.rpath,d.rid,+d.rindex);
      }
      if(d.rfriends||d.rduo||d.rfilm)return sky.river.handle(d);
      if(d.duobook)return sky.compare(d.duobook);
      if(d.reel)return sky.project(d.reel);
      if(d.neighbor)return sky.reel.actor(d.neighbor);
      if(d.reelto)return sky.go(model.byId.get(d.reelto));
      if('bond'in d)return circle.stories(d.bond);
      if(d.life){if(circle.active)leaveCircle();return sky.go(model.byId.get(d.life))}
      if('network'in d)return enterCircle();
      if(d.social){
        if(!sky.state)overview(scene.year,scene.id);
        return enterCircle(d.social);
      }
      if('sky'in d){checkpoint();return overview(scene.year,scene.id)}
      if('trail'in d){
        if(!sky.state){checkpoint();overview(scene.year,scene.id)}
        return sky.start(d.trail);
      }
      if(d.skyto)return sky.go(model.byId.get(d.skyto));
      if(d.readsky)return proof(sky.state.scene.roles.get(d.readsky),sky.state.scene);
      if(d.followstar){
        const here=sky.state;
        filter=d.followstar;volume=null;
        return jump(here.scene?.roles.has(filter)?here.scene:model.nearest(filter,null,here.year));
      }
      if(el===run){
        if(timer)return stop();
        if(scene===list().at(-1))jump(list()[0]);
        run.textContent='Ⅱ';run.setAttribute('aria-label','暂停');
        timer=setInterval(()=>step(1,true),7000);return;
      }
      if('prev'in d)return step(-1);
      if('next'in d)return step(1);
      if('book'in d){
        volume=model.volumes.get(d.book);filter='';
        return jump(volume?volume.items[0]:scene);
      }
      if(d.skyprofile)return circle.active?enterCircle(d.skyprofile):directory.profile(d.skyprofile);
      if(d.pin)return sky.pin(sky.pinned===d.pin?null:d.pin);
      if(d.past)return directory.past(d.past);
      if('people'in d)return directory.index('people',{onlyPeople:circle.active});
      if('members'in d)return members();
      if('index'in d)return directory.index('scenes');
      if('pairs'in d)return directory.parallel();
      if('follow'in d)return follow(d.follow);
      if('pair'in d)return compare(+d.pair);
      if('proof'in d)return proof(scene.groups[d.proof]);
      if(d.voicePick)return chooseVoice(d.voicePick);
      if('voiceProof'in d&&voice)return proof(voice.group,scene,voice.name+' · 演义选读');
      if(d.id){
        if(voice&&d.id!==voice.id){
          const i=voice.pair.sides.findIndex(([src,who])=>src===scene.id&&who===name(d.id));
          if(i>=0)return chooseVoice(voice.pair.key+'-'+i);
        }
        return directory.profile(d.id);
      }
      if(d.jump)return jump(model.byId.get(d.jump));
      if('dismiss'in d)return panelBack();
      if(el.classList.contains('starClose'))closePanel();
    };
    slider.oninput=()=>jump(list()[+slider.value]);
    slider.onpointerdown=stop;
    modal.onkeydown=e=>{
      e.stopPropagation();
      if(e.key==='Escape'&&panel.open){e.preventDefault();if(!e.repeat)panelBack();return}
      if(panel.open||e.target===slider||e.altKey||e.ctrlKey||e.metaKey)return;
      if(journey.active)return journey.key(e);
      if(sky.reel.active||sky.duo.active||sky.river.active||sky.tide.active){
        if(e.target.type!=='range'&&['ArrowLeft','ArrowRight'].includes(e.key)){
          e.preventDefault();(sky.reel.active?sky.reel:sky.duo.active?sky.duo:sky.tide.active?sky.tide:sky.river).step(e.key==='ArrowLeft'?-1:1);
        }
        return;
      }
      if(sky.state){
        if(e.target.type!=='range'&&['ArrowLeft','ArrowRight'].includes(e.key)){
          e.preventDefault();stop();(circle.active?circle:sky).advance(e.key==='ArrowLeft'?-1:1);
        }
        return;
      }
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
    };
    modal.oncancel=e=>{e.preventDefault();sky.tide.active?sky.tide.escape():sky.reel.active?sky.go(sky.reel.active.scene):sky.duo.active?sky.go(sky.duo.current()):sky.river.active?sky.go(sky.river.current().scene):circle.active?leaveCircle():journey.saved?journey.restore():exit()};
    panel.oncancel=e=>{e.stopPropagation();e.preventDefault();panelBack()};
    motion.addEventListener('change',()=>{if(journey.active)return journey.pause();stop();sky.duo.refresh();sky.river.refresh();sky.tide.refresh();if(sky.state)sky.modeNames();else paint()},options);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();journey.pause()}sky.duo.refresh()},options);
    // Only explicit entries from the sky get a checkpoint. Scrubbing never adds history.
    modal.onAtlasBack=()=>{
      // A pasted link can replace both the star and its underlying map at once.
      // Only reuse the existing camera and drawer if their complete address still matches.
      if(parent(location.hash)!==base){teardown();return false}
      if(reelBase&&location.hash===reelBase){
        const target=landing;
        landing=null;reelBase=null;
        if(target)sky.go(target);
        else sky.show(sky.state.year,sky.state.scene?.id);
        get('[data-directory]').focus({preventScroll:true});
        return true;
      }
      if(sky.state&&history.state?.reelBase&&location.hash.includes('&reel=')){
        reelBase=history.state.reelBase;
        sky.project(new URLSearchParams(location.hash.slice(1)).get('reel'));
        return true;
      }
      const target=new URLSearchParams(location.hash.slice(1)).get('stars');
      teardown();
      if(model.byId.has(target)){
        open(button,state,false);
        return true;
      }
      return location.hash===base;
    };
    if(push)save(true);
    paint();modal.showModal();
    const disconnect=StarSky(get('.starNight'));
    if(route?.has('journey'))return journey.open(route.get('journey'),route.get('guide'),route.get('returnto'),route.get('flow')!=='0',route.get('through'),{frame:route.get('frame'),viewpoint:route.get('viewpoint')});
    if(params.has('sky')&&!push)overview(params.get('sky'),params.get('look'),params.get('pin'),params.get('trail')||params.get('camp'));
    if(sky.state&&params.has('tide'))sky.watch(params.get('tide'),params.get('flow')==='1',params.get('poem'));
    else if(sky.state&&params.has('reel'))sky.project(params.get('reel'));
    else if(sky.state&&params.get('riverbook')==='menu')sky.river.menu();
    else if(sky.state&&params.has('riverbook'))sky.travel(params.get('riverbook'),params.get('thread'),Number(params.get('verse'))-1,params.get('riverbook')==='fall'&&!params.has('verse'));
    else if(sky.state&&params.has('duo'))sky.compare(params.get('duo'),Number(params.get('beat'))-1,params.get('eye'));
    else if(sky.state&&params.has('circle'))enterCircle(params.get('circle'),params.get('withstar'),model.byId.get(params.get('meeting')));
    const restore=history.state?.starLookup;
    if(!push&&restore?.at===location.hash){
      const {starLookup,...rest}=history.state;
      history.replaceState(rest,'',location.href);
      directory.index();
      get('.starMatches .choiceList')?.choiceState?.restore(restore.choice);
      panel.scrollTop=restore.scroll||0;
      const selected=[...detail.querySelectorAll('[data-star-reading]')].find(b=>b.dataset.starReading===restore.name);
      selected?.focus({preventScroll:true});
      return;
    }
    if(push&&state.origin&&state.route?.has('stars')&&!state.route.has('sky'))return;
    if(push&&state.origin){
      overview(scene.year,scene.id,null,state.route?.get('trail')||'');
      if(state.route?.has('reel'))sky.project(state.route.get('reel'));
      if(state.route?.has('tide'))sky.watch(state.route.get('tide'),state.route.get('flow')==='1');
      if(state.route?.get('riverbook')==='menu')sky.river.menu();
      if(state.route?.has('duo'))sky.compare(state.route.get('duo'));
    }
    else if(push&&!who)directory.index();
  }
  return {entry,bind,match,fromAtlas,library};
};
