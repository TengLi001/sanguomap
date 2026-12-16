window.StarTideView=function({model,shell,motion,age,save,popup,closePanel,back,text,read}){
  const root=document.createElement('section'),{first,last}=model;
  root.className='tideBook';
  root.innerHTML='<div class="tideHeader"><button data-back>← 星图</button><strong><span>时代星空</span><button data-song>六幕长歌 ▷</button></strong><div><button data-info>图例</button><button data-quiet title="点击画面或按 Escape 恢复文字">净空</button></div></div>'+
    '<div class="tideStage"><canvas aria-hidden="true"></canvas></div>'+
    '<div class="tideCaption"><div><time></time><h2></h2></div><p></p></div>'+
    '<div class="tideFooter"><div class="tideControls"><button data-play></button><button data-speed aria-label="切换播放速度">1×</button>'+
    '<input type="range" min="'+first+'" max="'+last+'" step="1" aria-label="逐年观星"><button data-list></button></div>'+
    '<div class="tideNav">'+StarTide.milestones.map(([y,title])=>'<button data-year="'+y+'"><small>'+y+'</small>'+title+'</button>').join('')+'</div></div>';
  const get=s=>root.querySelector(s),canvas=get('canvas'),range=get('input'),play=get('[data-play]');
  const art=StarTideArt(canvas),clock=StarTide.create(model);
  let frame,time,duration,speed=1,request=0,previous=0,quiet=false;
  const resize=new ResizeObserver(()=>{if(root.isConnected){art.resize();paint()}});
  const {chapters,total}=StarPoem,years=get('.tideNav').innerHTML;
  let song=false,elapsed=0;
  const finish=()=>song?elapsed>=total:time>=last+.99;
  function configure(mode){
    song=mode;
    root.classList.toggle('poemMode',mode);
    get('strong span').textContent=mode?'六幕长歌':'时代星空';
    get('[data-song]').textContent=mode?'逐年观星 ↗':'六幕长歌 ▷';
    get('.tideNav').innerHTML=mode?chapters.map((part,i)=>'<button data-cut="'+i+'"><small>'+['壹','贰','叁','肆','伍','陆'][i]+'</small>'+part.name+'</button>').join(''):years;
    range.min=mode?0:first;range.max=mode?total:last;range.step=mode?.1:1;
    range.setAttribute('aria-label',mode?'六幕进度':'逐年观星');
    frame=null;
  }
  function verse(){
    const old=frame?.poem,poem=StarPoem.sample(model,elapsed);
    const {part,year,reprise,caption,beat}=poem;
    frame=clock.sample(year+.45);frame.poem=poem;
    range.value=elapsed;
    if(old?.part!==part||old.beat!==beat){
      range.setAttribute('aria-valuetext',part.title+' · '+(reprise?'尾声':year+' 年'));
      root.dataset.verse=part.index;
      get('time').textContent=reprise?'尾声':year+' 年';
      get('h2').textContent=reprise?'又见桃园':part.title;get('p').textContent=caption;
      get('[data-list]').textContent=poem.closing?'开篇词 ↗':'读此幕 ↗';
      for(const b of root.querySelectorAll('[data-cut]'))b.setAttribute('aria-current',+b.dataset.cut===part.index);
      age.set(reprise?184:year);
      if(request)save();
    }
    art.draw(frame,motion.matches,quiet);
  }
  function paint(){
    if(song)return verse();
    const old=frame?.year;
    frame=clock.sample(time);
    const {year,chapter}=frame;
    if(year!==old){
      range.value=year;range.setAttribute('aria-valuetext',year+' 年');
      get('time').textContent=year+' 年';get('h2').textContent=chapter[1];
      const items=model.years.get(year)||[];
      const current=frame.visible.filter(s=>s.fall||s.birth||s.echo);
      const words=[['fall','星陨'],['birth','初见'],['echo','追念']].map(([key,label])=>{
        const a=current.filter(s=>s[key]).map(s=>s.person.name);
        return a.length?label+' · '+a.slice(0,3).join('、')+(a.length>3?'等':''):'';
      }).filter(Boolean);
      duration=year===chapter[0]?2900:words.length?1680:items.length?1080:580;
      get('p').textContent=year===chapter[0]?chapter[2]:words.length?words.join('　'):items.length?'此年选读 · '+items[0].title:chapter[2];
      get('[data-list]').textContent=items.length?items.length+' 幕 ↗':'星册 ↗';
      const mark=StarTide.milestones.findLast(([y])=>year>=y);
      for(const b of root.querySelectorAll('[data-year]'))b.setAttribute('aria-current',+b.dataset.year===mark[0]);
      age.set(year);save();
    }
    art.draw(frame,motion.matches,quiet);
  }
  function pause(){
    if(request&&song&&frame)save();
    cancelAnimationFrame(request);request=previous=0;
    play.textContent=finish()?'重放':'▷ 播放';
  }
  function tick(now){
    const dt=previous?Math.min(150,now-previous)*speed:0;
    previous=now;
    if(song)elapsed=Math.min(total,elapsed+dt/1000);
    else time=Math.min(last+.999,time+dt/duration);
    paint();
    if(finish()){pause();if(quiet)clear(false)}else request=requestAnimationFrame(tick);
  }
  function toggle(){
    if(request)return pause();
    if(finish()){if(song)elapsed=0;else time=first}
    play.textContent='Ⅱ 暂停';request=requestAnimationFrame(tick);
  }
  function seek(y){
    pause();
    if(song)elapsed=Math.max(0,Math.min(total,Number(y)||0));
    else time=Math.min(last,Math.max(first,Math.round(+y)||first))+.45;
    paint();
    play.textContent=finish()?'重放':'▷ 播放';
    if(song)save();
  }
  function cut(i){
    if(i>=chapters.length)return seek(total);
    const part=chapters[Math.max(0,i)];
    seek(part.start+[4.7,4.8,6.9,2.9,7.7,5.6][part.index]);
  }
  function switchMode(){
    const year=frame.year;
    pause();configure(!song);
    if(song){
      if(motion.matches)cut(0);
      else {seek(0);toggle()}
    }else seek(year);
  }
  function clear(v){
    quiet=v;root.classList.toggle('tideQuiet',v);paint();
    if(!v)get('[data-quiet]').focus({preventScroll:true});
    else root.focus({preventScroll:true});
  }
  function escape(){if(quiet)clear(false);else back()}
  function open(year,auto=false,offset=null){
    closePanel();shell.classList.remove('skyStill');shell.classList.add('tideOpen','ageFilm');
    root.tabIndex=-1;shell.append(root);art.resize();resize.observe(canvas);
    configure(offset!==null);
    if(song&&(!auto||motion.matches)&&Number(offset)===0)cut(0);
    else seek(song?offset:year);
    play.hidden=motion.matches;get('[data-speed]').hidden=motion.matches;
    root.focus({preventScroll:true});
    if(auto&&!motion.matches){if(!song)time=frame.year;toggle()}
  }
  function close(){
    if(!root.isConnected)return;
    pause();resize.disconnect();root.remove();frame=null;quiet=false;
    root.classList.remove('tideQuiet');shell.classList.remove('tideOpen','ageFilm');
    canvas.width=canvas.height=0;
  }
  function rows(items,id){
    return items.map(s=>'<button class="starRow" data-tidescene="'+s.id+'" data-role="'+(id||'')+'">'+(s.recalled?'追叙':s.year)+'　'+text(s.title)+'<span>'+text(id?StarBook.kinds[s.roles.get(id).kind]:[...s.roles.keys()].map(k=>model.people.get(k).name).slice(0,3).join('、'))+' ↗</span></button>').join('');
  }
  function scene(key,id){
    const s=model.byId.get(key),groups=id?[s.roles.get(id)]:s.groups;
    popup((s.recalled?'追叙':s.year+' 年')+' · '+s.title,'<p>'+text(s.note)+'</p>'+
      groups.map(g=>'<p>「'+text(g.quote)+'」</p><button class="starRow" data-tideread="'+key+'" data-part="'+s.groups.indexOf(g)+'">'+text(g.ids.map(id=>model.people.get(id).name).join('、'))+'<span>查原段 ↗</span></button>').join('')+
      '<button class="starRow" data-skyto="'+key+'">在纵览群星中展开<span>去此幕 ↗</span></button>');
  }
  function member(id){
    const p=model.people.get(id);
    popup(p.name+(p.style?' · '+p.style:''),rows(model.list(id),id));
  }
  function list(){
    const items=model.years.get(frame.year)||[];
    popup(frame.year+' 年 · 星册',rows(items)+'<h4>已读到的星 · '+frame.visible.length+'</h4><div class="tideNames">'+
      frame.visible.map(s=>'<button data-tidestar="'+s.id+'">'+text(s.person.name)+'</button>').join('')+'</div>');
  }
  range.onpointerdown=pause;range.oninput=()=>seek(range.value);
  root.onclick=e=>{
    e.stopPropagation();
    if(quiet)return clear(false);
    if(e.target===canvas){
      const x=e.offsetX,y=e.offsetY,dist=s=>Math.hypot(x-s.px,y-s.py);
      const near=frame.visible.find(s=>s.label&&Math.abs(s.label.x-x)<s.label.bw&&Math.abs(s.label.y-y)<12)
        ||frame.visible.filter(s=>dist(s)<18).sort((a,b)=>dist(a)-dist(b))[0];
      if(near)member(near.id);
      return;
    }
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if('song'in d)return switchMode();
    if('cut'in d)return cut(+d.cut);
    if('back'in d)return back();
    if('year'in d)return seek(d.year);
    if('quiet'in d)return clear(true);
    if('play'in d)return toggle();
    if('speed'in d){speed=speed===1?2:speed===2?.5:1;b.textContent=speed+'×'}
    if('list'in d&&frame.poem?.closing)return read(StarPoem.opening,frame.poem.scene,'《三国演义》开篇词');
    if('list'in d)return song?scene(frame.poem.scene.id):list();
    if('info'in d&&song)return popup('六幕长歌','<p>六段星空依小说选段编排。「读此幕」可核对当前原文。花瓣、星线、火色和北斗都是写意画面，不是星历或会面记录。最后三颗星回望桃园。</p><p>下方选幕，拖动进度细看片中每一刻。点「逐年观星」回到当年星册。</p>');
    if('info'in d)popup('怎样读时代星空','<p>金环是选段里的初见，亮星表示当年在场。年内合看多幕，星群按阅读分组聚散，不代表会面、方位或终身归属。</p><p>书中明确写到辞世，才有流星。暂别选段的人慢慢变暗。空环是旧迹，追念会让它再亮一次。两岸往还的追叙附在 278 年，实际年月未详。</p><p>点星或星名看人物故事，点幕数看当年选段。左右键逐年，净空后轻点画面或按 Esc 恢复文字。</p>');
  };
  return {open,close,escape,member,scene,pause,step:n=>song?cut(frame.poem.part.index+n):seek(frame.year+n),
    refresh(){if(root.isConnected){pause();play.hidden=motion.matches;get('[data-speed]').hidden=motion.matches;paint()}},
    route:()=>frame?'&tide='+frame.year+(song?'&poem='+elapsed.toFixed(2):''):'',get active(){return root.isConnected}};
};
