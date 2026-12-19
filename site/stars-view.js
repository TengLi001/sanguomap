// A reader above a portrait, map or story. Preserve the underlying reading position.
window.StarView=function({events,picture,load,text,go}){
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
  function match({year,event,ref}){
    if(!library())return;
    if(event)return model.scenes.find(s=>s.event===event);
    if(ref)return model.scenes.find(s=>s.year===year&&s.groups.some(g=>g.ref===ref));
    return model.years.get(year)?.[0];
  }
  function fromAtlas(button,key,label,{push=true,route}={}){
    const s=library()?.byId.get(key);
    if(!s)return;
    open(button,{who:label,e:{id:s.event,year:s.year},origin:s,route},push);
  }
  const entry='<button class="starEnter" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 18 10 5 20 14Z"/><circle cx="4" cy="18" r="2"/><circle cx="10" cy="5" r="2"/><circle cx="20" cy="14" r="2"/></svg>看星河</button>';
  function bind(state){
    const button=document.querySelector('#cast .starEnter');
    if(!library()){button.hidden=true;return}
    button.onclick=()=>open(button,state,true);
    const args=new URLSearchParams(location.hash.slice(1));
    if(model.byId.has(args.get('stars')))open(button,state,false);
  }
  function open(button,state,push){
    if(document.querySelector('.starBook'))return;
    const params=new URLSearchParams(location.hash.slice(1)),who=model.byName.get(state.who);
    const start=state.origin||model.nearest(who,state.e.id,state.e.year);
    let scene=model.byId.get(params.get('stars'))||start;
    let filter=params.get('follow');
    if(!scene.roles.has(filter))filter='';
    let volume=model.volumes.get(params.get('volume'));
    if(filter||!volume?.items.includes(scene))volume=null;
    const via=params.get('via');
    const backToPaper=!push&&['library','paper','reader'].includes(via);
    const fromHome=!push&&params.get('via')==='home';
    const base=push?location.hash:'#'+location.hash.slice(1).split('&').filter(k=>!/^(stars|voices|follow|volume|sky|look|pin|camp|trail|circle|withstar|meeting|reel|cohort|duo|beat|eye|riverbook|thread|verse|tide|flow|journey|guide|returnto|through|frame|viewpoint|poem)=/.test(k)).join('&');
    const route=push?state.route:params;
    let voice=!filter&&!volume&&ChronicleVoices.read(route?.get('voices'),model,scene);
    let focus=voice?.id||filter||(scene.roles.has(who)?who:scene.roles.keys().next().value);
    let timer=0,version=0;
    const modal=document.createElement('dialog');
    modal.className='starBook';modal.setAttribute('aria-label','英雄如星');
    if(state.origin)modal.classList.add('fromAtlas');
    let plate;
    modal.innerHTML='<div class="starShell" tabindex="-1" autofocus><div class="starNight" aria-hidden="true"><canvas></canvas><div class="starMist"></div></div>'+
      '<div class="starTop"><div class="starHead"><button data-exit>← '+(backToPaper?(via==='paper'?'纸本地图':via==='reader'?'原著':'目录'):fromHome?'首页':text(state.who))+'</button><strong><button data-journey>英雄如星 ▷</button></strong></div>'+
      '<div class="starFilters"><button data-sky>纵览群星</button><button data-network>交游图</button><button data-volume></button><button data-people aria-haspopup="dialog" data-gold></button><button data-index aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg>选幕</button></div></div>'+
      '<div class="starStage"><div class="starCopy" aria-live="polite" aria-atomic="true"></div>'+
      '<div class="starMap"><div class="starNet"></div><div class="starHelp"></div></div></div>'+
      '<div class="starFoot"><div class="starControls"><button class="starRun" aria-label="自动逐幕读">▷</button><span class="starCount"></span></div>'+
      '<div class="starMeter"><div class="starRail"><div class="starTicks"></div><input type="range" min="0" step="1" aria-label="按幕回看"></div><div class="starScale"></div></div>'+
      '<div class="starNav"><button data-prev aria-label="上一幕">←</button><button data-next aria-label="下一幕">→</button></div></div></div>'+
      '<dialog class="starPopup" aria-labelledby="starPanelTitle"><button class="starClose" aria-label="收起" autofocus>×</button><h3 id="starPanelTitle"></h3><div class="starDetail"></div></dialog>';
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
    const sky=StarOverview({model,modal,text,popup,jump,save,closePanel,motion,read:proof,enterCircle,rememberSky,leaveReel,cohort:params.get('cohort')==='1'});
    const circle=StarCircle({model,modal,text,save,popup,closePanel,read:proof,choose:()=>people(false,true),
      locate:s=>{leaveCircle();sky.go(s)}});
    const journey=StarJourneyView({model,modal,events,load,text,popup,jump,save,closePanel,motion,read:proof});
    function enterCircle(id,peer,meeting){
      stop();
      const s=sky.state.scene,roles=[...s?.roles.keys()||[]];
      const source=model.people.has(id)?id:sky.pinned||roles.find(k=>model.circle(k).length)||focus;
      circle.open(source,peer,meeting||s);
      get('[data-sky]').textContent='返回星图';
      get('[data-people]').textContent='换人 ⌄';
    }
    function leaveCircle(){
      circle.close();get('[data-sky]').textContent='返回原幕';
      sky.pin(sky.pinned);
    }
    const context=push?{event:button?.dataset.origin,q:document.querySelector('#query')?.value}:history.state?.starContext;
    function save(initial=false){
      const url=(base?base+'&':'#')+'stars='+scene.id+(voice?'&voices='+voice.value:'')+(filter?'&follow='+filter:'')+(volume?'&volume='+volume.id:'')+sky.route()+circle.route()+journey.route();
      history[initial?'pushState':'replaceState']({...history.state,starContext:context,starsParent:initial?base:history.state?.starsParent},'',url);
    }
    function stop(){
      sky.pause();clearInterval(timer);timer=0;run.textContent='▷';run.setAttribute('aria-label','自动逐幕读');
    }
    function closePanel(){
      version++;
      if(panel.open){panel.close();journey.resume()}
    }
    function popup(title,html){
      journey.interrupt();stop();version++;panel.classList.remove('starPair');
      get('#starPanelTitle').textContent=title;detail.innerHTML=html;
      if(!panel.open)panel.showModal();
      panel.scrollTop=0;get('.starClose').focus({preventScroll:true});
    }
    function teardown(){
      journey.close();stop();closePanel();circle.close();sky.hide();controller.abort();disconnect();
      modal.close();modal.remove();document.getElementById('chart')?.dispatchEvent(new Event('atlas-reveal'));button?.focus({preventScroll:true});
    }
    function returnDetail(){
      closePanel();sky.hide();paint();save();
      get('[data-sky]').textContent='纵览群星';get('[data-sky]').focus({preventScroll:true});
    }
    function overview(year,id,pin,camp){
      stop();sky.show(year,id,camp);sky.pin(pin);
      get('[data-sky]').textContent='返回原幕';
    }
    function exit(){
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
    function reading(){
      const {pair,index,name,note,group}=voice;
      const place=group.place||kinds[group.kind];
      const date=scene.recalled?'旧事 · 未系年':scene.year+' 年';
      return '<div class="starDate">演义 · '+date+'<span>'+text(place)+'</span></div>'+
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
      get('[data-volume]').textContent=volume?volume.title+' ⌄':'选卷 ⌄';
      get('[data-volume]').title=volume?.title||'选择主题卷';
      get('[data-people]').textContent=(filter?'跟随'+name(filter):'群星 · '+model.people.size+' 人')+' ⌄';
      const pairing=model.pairs.findIndex(pair=>pair.panes.some(p=>p.scene===scene));
      const pairValue=!filter&&!volume&&ChronicleVoices.byScene.get(scene.id);
      get('.starCopy').classList.toggle('twoVoices',!!voice);
      get('.starCopy').innerHTML=voice?reading():'<div class="starDate"><b>'+scene.year+'</b> 年<span>'+text(location)+'</span></div><h2>'+text(scene.title)+'</h2><p>'+text(scene.note)+'</p>'+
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
      closePanel();if(sky.state){sky.hide();get('[data-sky]').textContent='纵览群星'}scene=s;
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
    function rows(items,active=scene,attribute='data-jump'){
      return items.map(s=>'<button class="starRow" '+attribute+'="'+s.id+'" aria-current="'+(s===active)+'">'+(s.recalled?'追叙':s.year)+'　'+text(s.title)+'<span>'+(s===active?'此幕':'→')+'</span></button>').join('');
    }
    function sceneIndex(){
      const view=sky.state,items=view?view.scope.items:list();
      const title=view?(view.scope.title||'纵览')+' · 选幕':volume?.title||(filter?name(filter)+' · 往事':'山河往事');
      const years=[...new Set(items.map(s=>s.year))];
      popup(title,'<div class="starFind"><input class="starSearch" type="search" aria-label="按幕名或人物查找" placeholder="幕名、姓名或字">'+
        '<select aria-label="按年份筛选"><option value="">全部年份</option>'+years.map(y=>'<option value="'+y+'">'+y+' 年</option>').join('')+'</select></div>'+
        (!view&&model.pairs.length?'<button class="starRow" data-gold data-pairs>两段对读<span>'+model.pairs.length+' 组 ↗</span></button>':'')+'<div class="starMatches"></div>');
      const input=get('.starSearch'),select=get('.starFind select');
      function find(){
        const q=input.value.trim();
        const filtered=items.filter(s=>(!select.value||+select.value===s.year)&&(!q||s.title.includes(q)||[...s.roles.keys()].some(id=>(name(id)+(person(id).style||'')).includes(q))));
        get('.starMatches').innerHTML=filtered.length?rows(filtered,view?view.scene||null:scene,view?'data-skyto':'data-jump'):'<p>没有匹配的场景。可以换个年份或人物。</p>';
      }
      input.oninput=select.onchange=find;find();
    }
    function people(missing=false,overview=false){
      const note=missing?'<p>'+text(state.who)+'的星图还在整理中。可以先从以下人物读起。</p>':'';
      popup(overview?'纵览 · 人物':'选择同行的人',(overview?(circle.active?'<p>选择一人，查看与谁有过同场记录。</p>':'<p>点开人物，可标记其星位和有选段的年份。</p>'):note+'<p class="starNote">星位示意人物关系，年份沿用图志纪事。同一场景内有原文依据才连线。空心星用于来信、提名与追忆。</p>')+'<input class="starSearch" type="search" aria-label="按姓名或字筛选" placeholder="输入姓名或字"><div class="starMatches"></div>');
      const search=get('.starSearch');
      search.oninput=()=>{
        const q=search.value.trim();
        const found=[...model.people.values()].filter(p=>(p.name+(p.style||'')).includes(q));
        get('.starMatches').innerHTML=(!q&&!overview?'<button data-follow="" class="starRow">全部人物<span>'+model.scenes.length+' 幕</span></button>':'')+
          found.map(p=>'<button class="starRow" '+(overview?'data-skyprofile':'data-follow')+'="'+p.id+'">'+text(p.name)+(p.style?' <small>字 '+text(p.style)+'</small>':'')+'<span>'+model.list(p.id).length+' 幕 →</span></button>').join('')+(found.length?'':'<p>当前选读中没有此人。</p>');
      };
      search.oninput();
    }
    function members(){
      popup(scene.title+' · 逐人查证',[...scene.roles].map(([id,g])=>'<button class="starRow" data-id="'+id+'">'+text(name(id))+'<span>'+text(g.place||kinds[g.kind])+' ↗</span></button>').join(''));
    }
    function profile(id){
      const g=scene.roles.get(id),p=person(id);
      const summary={meet:'同场 · '+g.place,solo:g.place,death:'辞世 · '+g.place,letter:'寄信人，未据此定位',reader:'收信人，未据此定位',named:'列入名单，未据此定位',memory:'旁人口中追念，未在场',echo:'编者回望，原段引自往事'};
      popup(p.name+(p.style?'　字'+p.style:''),'<small>'+(scene.recalled?'追叙':scene.year+' 年')+'　'+text(summary[g.kind])+'</small><p>「'+text(g.quote)+'」</p>'+
        '<button class="starRow" data-proof="'+scene.groups.indexOf(g)+'">查这一段<span>第 '+g.ref.split('.')[0]+' 回 ↗</span></button>'+
        '<button data-gold class="starRow" data-follow="'+id+'">跟随'+text(p.name)+'<span>只看相关的 '+model.list(id).length+' 幕 →</span></button>'+rows(model.list(id)));
    }
    async function proof(g,source=scene,label){
      const [ch,n]=g.ref.split('.');
      const mate=source.id==='homemail'?'lettersback':source.id==='lettersback'?'homemail':'';
      const next=mate?'<button class="starRow" data-tideread="'+mate+'" data-part="0">'+
        (mate==='lettersback'?'下段 · 营中得信':'上段 · 城中托信')+'<span>对读原句 →</span></button>':'';
      const full=window.Folio?'':'<a class="starRow" href="./#r='+ch+'&p=c'+ch.padStart(3,'0')+'-p'+n.padStart(3,'0')+'&j=stars&js='+source.id+'">从这里读全回<span>原著 · 第 '+ch+' 回 ↗</span></a>';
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
      if('exit'in d)return exit();
      if(d.openworld&&journey.active){
        const {scene,city,approx}=journey.current();
        const target='world='+scene.year+(approx?'':'&at='+city.id);
        teardown();
        return go(target,false,{returnStar:scene.title});
      }
      if(journey.handle(d))return;
      if('journey'in d){
        stop();closePanel();circle.close();sky.hide();
        return journey.open(scene.id,focus);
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
      if(d.social)return enterCircle(d.social);
      if('sky'in d)return circle.active?leaveCircle():sky.state?returnDetail():overview(scene.year,scene.id);
      if('trail'in d)return sky.start(d.trail);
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
      if('volume'in d){
        const books=[...model.volumes.values()].sort((a,b)=>a.items[0].order-b.items[0].order);
        return popup('选卷','<button class="starRow" data-book="" data-gold>通读全书<span>'+model.scenes.length+' 幕</span></button>'+
          books.map(({id,title,items})=>'<button class="starRow starVolume" data-book="'+id+'" aria-current="'+(id===volume?.id)+'"><b>'+text(title)+'</b><small>'+items[0].year+' — '+items.at(-1).year+'</small><span>'+items.length+' 幕 ↗</span></button>').join(''));
      }
      if('book'in d){
        volume=model.volumes.get(d.book);filter='';
        return jump(volume?volume.items[0]:scene);
      }
      if(sky.state&&'people'in d)return people(false,true);
      if(d.member)return sky.profile(d.member,true);
      if('backroster'in d)return sky.roster();
      if(d.skyprofile)return circle.active?enterCircle(d.skyprofile):sky.profile(d.skyprofile);
      if(d.pin)return sky.pin(sky.pinned===d.pin?null:d.pin);
      if('people'in d)return people();
      if('members'in d)return members();
      if('index'in d)return sceneIndex();
      if('pairs'in d)return popup('两段对读',model.pairs.map((pair,i)=>'<button class="starRow" data-pair="'+i+'">'+text(pair.title)+'<span>'+pair.panes.map(p=>p.scene.year).join(' · ')+' ↗</span></button>').join(''));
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
        return profile(d.id);
      }
      if(d.jump)return jump(model.byId.get(d.jump));
      if('dismiss'in d||el.classList.contains('starClose'))closePanel();
    };
    slider.oninput=()=>jump(list()[+slider.value]);
    slider.onpointerdown=stop;
    modal.onkeydown=e=>{
      e.stopPropagation();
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
    modal.oncancel=e=>{e.preventDefault();sky.tide.active?sky.tide.escape():sky.reel.active?sky.go(sky.reel.active.scene):sky.duo.active?sky.go(sky.duo.current()):sky.river.active?sky.go(sky.river.current().scene):circle.active?leaveCircle():sky.state?returnDetail():journey.saved?journey.restore():exit()};
    panel.oncancel=e=>{e.stopPropagation();e.preventDefault();closePanel()};
    motion.addEventListener('change',()=>{if(journey.active)return journey.pause();stop();sky.duo.refresh();sky.river.refresh();sky.tide.refresh();if(sky.state)sky.modeNames();else paint()},options);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();journey.pause()}sky.duo.refresh()},options);
    // Only explicit entries from the sky get a checkpoint. Scrubbing never adds history.
    modal.onAtlasBack=()=>{
      if(reelBase&&location.hash===reelBase){
        const target=landing;
        landing=null;reelBase=null;
        if(target)sky.go(target);
        else sky.show(sky.state.year,sky.state.scene?.id);
        get('[data-openfilm]').focus({preventScroll:true});
        return true;
      }
      if(sky.state&&history.state?.reelBase&&location.hash.includes('&reel=')){
        reelBase=history.state.reelBase;
        sky.project(new URLSearchParams(location.hash.slice(1)).get('reel'));
        return true;
      }
      teardown();
      return location.hash===base;
    };
    if(push)save(true);
    paint();modal.showModal();
    const disconnect=StarSky(get('.starNight'));
    // Keep paired reading and off-stage mentions at their source. A single
    // portrait may enter its own journey only at an attested appearance.
    if(push&&!state.origin&&!state.partner&&who&&scene.event===state.e.id&&scene.roles.get(who)?.place){
      return journey.open(scene.id,who);
    }
    if(route?.has('journey'))return journey.open(route.get('journey'),route.get('guide'),route.get('returnto'),route.get('flow')!=='0',route.get('through'),{frame:route.get('frame'),viewpoint:route.get('viewpoint')});
    if(params.has('sky')&&!push)overview(params.get('sky'),params.get('look'),params.get('pin'),params.get('trail')||params.get('camp'));
    if(sky.state&&params.has('tide'))sky.watch(params.get('tide'),params.get('flow')==='1',params.get('poem'));
    else if(sky.state&&params.has('reel'))sky.project(params.get('reel'));
    else if(sky.state&&params.get('riverbook')==='menu')sky.river.menu();
    else if(sky.state&&params.has('riverbook'))sky.travel(params.get('riverbook'),params.get('thread'),Number(params.get('verse'))-1,params.get('riverbook')==='fall'&&!params.has('verse'));
    else if(sky.state&&params.has('duo'))sky.compare(params.get('duo'),Number(params.get('beat'))-1,params.get('eye'));
    else if(sky.state&&params.has('circle'))enterCircle(params.get('circle'),params.get('withstar'),model.byId.get(params.get('meeting')));
    if(push&&state.origin&&state.route?.has('stars')&&!state.route.has('sky'))return;
    if(push&&state.origin){
      overview(scene.year,scene.id,null,state.route?.get('trail')||'');
      if(state.route?.has('reel'))sky.project(state.route.get('reel'));
      if(state.route?.has('tide'))sky.watch(state.route.get('tide'),state.route.get('flow')==='1');
      if(state.route?.get('riverbook')==='menu')sky.river.menu();
      if(state.route?.has('duo'))sky.compare(state.route.get('duo'));
    }
    else if(push&&!who)people(true);
  }
  return {entry,bind,match,fromAtlas};
};
