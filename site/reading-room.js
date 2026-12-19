// One reading surface for site and file editions. Keep the entry quotation
// independent of the live place in the text, including when changing chapters.
window.ReadingRoom=function({resume,film,clip,bounds,literal,onPosition,drawer,chapters,load,cn,text,locations,datesFor,entry,quote,offset,depth,back,pop,readOn,visit}){
  // A concordance can cite two literal names in separate parts of one
  // paragraph. Keep the first spelling as the excerpt anchor for Ink.
  const mentions=Array.isArray(quote)?quote:null;
  if(mentions)quote=mentions[0];
  const get=s=>drawer.querySelector(s), prefs=Leaf.settings();
  const [start,first]=entry.split('.').map(Number);
  const previous=Leaf.last(chapters);
  const cited=!!(quote||literal||bounds?.length||clip);
  let ch,lines,names,turn=0,active=true;
  let engaged=!previous||readOn&&(!cited||entry===previous.ref);
  const selectedYears=new Map();
  let edgeTarget=null,mapDate;
  let baseScroll=0,current,prevWidth,prevHeight,prevTextHeight,timer,lastSaved,lastIndexed;
  const btn=(act,label,title=label)=>'<button data-act="'+act+'" title="'+title+'" aria-label="'+title+'">'+label+'</button>';
  const options=chapters.map(c=>'<option value="'+c.number+'">第 '+c.number+' 回　'+text(cn(c.title))+'</option>').join('');
  drawer.className='readingRoom';
  drawer.innerHTML='<div class="roomSide" aria-hidden="true"><div id="couplet"></div></div>'+
    '<section class="leafPage"><div class="roomHead">'+(pop?btn('pop','←','上一级'):'')+
    '<label class="roomSelect"><h2 id="drawerTitle"></h2><select id="chooseChapter" aria-label="跳至回目">'+options+'</select></label>'+
    '<div class="leafTools">'+btn('convert','简','切换简繁')+btn('smaller','<span>A</span>−','缩小字号')+btn('larger','A＋','放大字号')+
    btn('night','<svg viewBox="0 0 24 24"><path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/></svg>','夜读')+'</div>'+
    (film?'<button class="returnFilm" data-act="close" aria-label="回到山河一梦">↩ 回到梦中</button>':btn('close','×','关闭'))+'</div><div class="leafMeter"></div>'+
    '<div id="leafScroll" tabindex="0" role="region" aria-label="《三国演义》正文"><div id="leafOpening"></div><div id="chapter"></div>'+
    '<div id="leafEnd"></div></div><div id="leafNotice" role="status" hidden></div>'+
    '<div class="roomFoot"><button data-act="earlier" aria-label="上一回">‹<span>上一回</span></button>'+
    '<label class="roomSelect"><span id="leafPos"></span><select id="choosePara" aria-label="跳至段落"></select></label>'+
    btn('anchor',quote?'引文':'起读处','回到起读处')+
    '<button data-ink-excerpt>摘句</button>'+
    '<button data-act="names" aria-expanded="false" aria-controls="leafPlaces">地名</button>'+
    '<div class="booktools">'+(window.Folio?'':'<a title="在纸本里精读本段" href="#">纸本精读 ↗</a>')+'</div>'+
    '<button data-act="later" aria-label="下一回"><span>下一回</span>›</button></div></section>'+
    '<div class="nameShade" hidden></div><aside id="leafPlaces" aria-label="卷中地名"></aside>';
  const scroll=get('#leafScroll'),chapter=get('#chapter'),placeBox=get('#leafPlaces');
  const para=get('#choosePara'),toc=get('#chooseChapter'),notice=get('#leafNotice');
  const act=name=>get('[data-act="'+name+'"]');
  const show=t=>text(prefs.simple?cn(t):t);
  const rect=n=>n.getBoundingClientRect();
  function note(t){
    clearTimeout(timer);notice.hidden=false;notice.textContent=t;
    timer=setTimeout(()=>notice.hidden=true,1800);
  }
  function style(){
    drawer.dataset.night=prefs.night;
    drawer.style.setProperty('--point',prefs.size+'px');
    act('convert').textContent=prefs.simple?'繁':'简';
    act('convert').title=prefs.simple?'改读繁体':'改读简体';
    act('night').setAttribute('aria-pressed',prefs.night);
    act('smaller').disabled=prefs.size<=16;act('larger').disabled=prefs.size>=28;
  }
  function ordinal(n){
    const digit='零一二三四五六七八九';
    const tens=n%100;
    return (n>=100?'一百'+(tens&&tens<10?'零':''):'')+
      (tens>=10?((tens>=20||n>=100)?digit[Math.floor(tens/10)]:'')+'十':'')+(n%10?digit[n%10]:'');
  }
  function vignette(p){
    if(/水$|江$|河$/.test(p.name))return 3;
    if(/山$|谷$|岭$|坡$|洞$/.test(p.name))return 7;
    if(/上庸|涿郡|隆中/.test(p.name))return 5;
    return Mountains.mini[p.id]??({pass:4,capital:0,battle:7,region:5}[p.type]??1);
  }
  function print(){
    const pair=show(ch.title).split('，').join('<br>');
    get('#couplet').innerHTML='<small>第'+ordinal(ch.number)+'回</small><b>'+pair+'</b><i>演義</i>';
    get('#leafOpening').innerHTML='<small>三 国 演 义　 ·　 第 '+ch.number+' 回</small><strong>'+pair+'</strong>';
    chapter.lang=prefs.simple?'zh-Hans':'zh-Hant';
    chapter.innerHTML=ch.paragraphs.map((a,i)=>{
      if(a.id===Bookends.credit)return '<section id="'+a.id+'">'+Bookends.ending(a.text,show)+'</section>';
      const edge=a.id===edgeTarget?.id;
      const selected=edge||ch.number===start&&i+1===first;
      const highlight=edge?edgeTarget.quote:quote,at=edge?undefined:offset;
      const pos=selected&&highlight?(at===undefined?a.text.indexOf(highlight):a.text.slice(at,at+highlight.length)===highlight?at:-1):-1;
      let s=pos<0?show(a.text):show(a.text.slice(0,pos))+'<mark>'+show(highlight)+'</mark>'+show(a.text.slice(pos+highlight.length));
      if(bounds?.length&&selected&&!edge&&AtlasAddress.citeAt(a,bounds)){
        let end=0;s='';
        for(const [i,len] of bounds){
          s+=show(a.text.slice(end,i))+'<mark>'+show(a.text.slice(i,i+len))+'</mark>';
          end=i+len;
        }
        s+=show(a.text.slice(end));
      }else if(mentions&&mentions.length>1&&selected&&!edge&&pos>=0){
        let cursor=0;s='';
        const hits=mentions.map(word=>({word,at:a.text.indexOf(word)})).sort((a,b)=>a.at-b.at);
        for(const hit of hits){
          if(hit.at<cursor)continue;
          s+=show(a.text.slice(cursor,hit.at))+'<mark>'+show(hit.word)+'</mark>';
          cursor=hit.at+hit.word.length;
        }
        s+=show(a.text.slice(cursor));
      }
      return '<p id="'+a.id+'" data-num="'+(i+1)+'"'+(selected?' class="marked"':'')+'>'+s+'</p>';
    }).join('');
    lines=[...chapter.children];
    for(const id of [Bookends.lyric,Bookends.verse])Bookends.typeset(get('#'+id),id);
    act('anchor').textContent=edgeTarget?'卷末':quote?'引文':'起读处';
    act('anchor').setAttribute('aria-label',edgeTarget?'返回卷末':'回到起读处');
    get('#leafEnd').innerHTML=ch.number===120?'':'<small>Project Gutenberg #23950　·　'+(prefs.simple?'简体由 OpenCC 转换':'原文字形')+'</small>'+
      '<button data-turn>下一回　→<strong>'+show(chapters[ch.number].title)+'</strong></button>';
  }
  function places(){
    mapDate=datesFor(ch.number);
    if(selectedYears.has(ch.number))mapDate.year=selectedYears.get(ch.number);
    const multi=mapDate.years.length>1;
    const yearMenu=multi?'<label class="leafMapYear">查图用年<select aria-label="查图用年" data-leaf-year>'+
      mapDate.years.map(y=>'<option value="'+y+'"'+(y===mapDate.year?' selected':'')+'>'+y+' 年</option>').join('')+
      '</select></label><small>本回纪事跨年。所选年份只供查图和手记参考。</small>':'';
    const study=Collation.leaves.find(x=>x.ref.split('.')[0]===String(ch.number));
    const sketch=GeoSketch.sketches.find(s=>s.chapter===ch.number);
    const topic=PlaceReadings.inChapter(ch.number),hasReading=study||topic||sketch;
    const game=Interludes.items.find(g=>g.chapter===ch.number);
    const story=!window.Folio&&AtlasSideData.stories.find(s=>s.chapter===ch.number);
    act('names').textContent=story||game?'本回':hasReading?'史地':'地名';
    act('names').setAttribute('aria-label',story||game?'本回地名与游戏':hasReading?'本回史地与地名':'卷中地名');
    placeBox.innerHTML='<div class="namesHead">'+(story||game?'本回选读':hasReading?'本回史地':'卷中地名')+'<button aria-label="收起地名" data-fold>×</button></div>'+
      (study?'<button class="chapterStudy" data-chapter-study="'+study.id+'"><small>史传对读　·　'+study.year+' 年 ↗</small>'+study.title+'</button>':'')+
      (sketch?'<button class="chapterStudy" data-sketch="'+GeoSketch.at(sketch.id).token+'"><small>地形图解　·　'+sketch.year+' 年 ↗</small>'+sketch.question+'</button>':'')+
      (topic?'<button class="chapterStudy" data-chapter-names="'+topic.id+'"><small>地名小考　·　'+topic.year+' 年 ↗</small>'+topic.title+'</button>':'')+
      (game?'<button class="chapterStudy leafGame" data-play-story="'+game.id+'"><small>第 '+game.paragraphs[0]+' 段 · 互动创作</small>'+game.name+' ↗</button>':'')+
      (story?'<a class="chapterStudy" data-side-play="'+story.id+'"><small>第 '+Number(story.anchor.slice(-3))+' 段衍生 · 虚构番外</small>'+story.gameTitle+' · '+story.role+' ↗</a>':'')+
      yearMenu+'<small>点地名查段落，点箭头看四邻</small>'+
      names.map(({place:p,hits},i)=>'<div class="leafPlace"><div><button data-name="'+i+'" aria-expanded="false">'+
      '<img alt="" src="'+Mountains.source(vignette(p))+'"><span>'+p.name+
      '<small>'+hits.length+' 段</small></span></button><button data-map="'+i+'" aria-label="在地图看'+p.name+'四邻">↗</button></div>'+
      '<div class="leafHits" hidden><small>今地参考　'+text(p.modern)+'</small>'+hits.map(p=>'<button data-jump="'+p+'" aria-label="读第 '+p+' 段">'+p+'</button>').join('')+'</div></div>').join('')+
      '<small>选录正文提及处'+(multi?'':'<br>地图参考本回纪事 · '+mapDate.year+' 年')+'</small>';
    if(multi)get('[data-leaf-year]').onchange=e=>{
      mapDate.year=Number(e.target.value);selectedYears.set(ch.number,mapDate.year);
    };
  }
  function inkLabel(){
    const b=get('[data-ink-excerpt]');
    const saved=Notebook.list().some(x=>x.ref===current.ref);
    const ending=ch.paragraphs[current.p-1]?.id===Bookends.credit;
    b.toggleAttribute('data-credit',ending&&!saved);
    if(ending&&!saved){b.textContent='版本';b.title='查看版本说明';return}
    b.textContent=saved?'已摘':'摘句';
    b.title='第 '+current.p+' 段 · 摘句与随记';
  }
  function sync(force=false){
    if(!active||!lines)return;
    const {top,width,height}=rect(scroll);
    prevWidth=width;prevHeight=height;prevTextHeight=chapter.offsetHeight;
    let i=lines.findIndex(line=>rect(line).bottom>top+12);
    if(i<0)i=lines.length-1;
    const r=rect(lines[i]),p=i+1;
    const ref=ch.number+'.'+p;
    const delta=top+12-r.top;
    const depth=Math.min(.999,Math.max(0,delta/r.height));
    const changed=current?.ref!==ref;
    current={ref,p,depth,gap:Math.min(0,delta),begin:scroll.scrollTop===0};
    if(!engaged&&Math.abs(scroll.scrollTop-baseScroll)>.65*scroll.clientHeight)engaged=true;
    if(changed)onPosition?.(ref);
    if(changed||force){
      para.value=p;inkLabel();
      get('#leafPos').textContent=ch.paragraphs[i].id===Bookends.credit?'卷末':p+' / '+Bookends.total(ch)+' 段';
      const game=get('[data-side-play]');
      if(game)game.href=GamePath.launch(game.dataset.sidePlay,resume(ref).split('#')[1]);
      const a=get('.booktools a');
      if(a){
        const line=ch.paragraphs[i];
        const citation=ref!==entry?'':bounds?.length?AtlasAddress.citeAt(line,bounds):AtlasAddress.cite(line,mentions||quote,offset);
        a.href='./#r='+ch.number+'&p='+line.id+'&rf=1'+back(ref)+citation;
      }
      names.forEach(({hits},k)=>get('[data-name="'+k+'"]').closest('.leafPlace').classList.toggle('present',hits.includes(p)));
      for(const b of placeBox.querySelectorAll('[data-jump]'))b.classList.toggle('present',+b.dataset.jump===p);
    }
    get('.leafMeter').style.setProperty('--read',(100*scroll.scrollTop/Math.max(1,scroll.scrollHeight-height))+'%');
    if(engaged){
      clearTimeout(lastSaved);
      lastSaved=setTimeout(save,220);
    }
  }
  function save(){
    if(current)Notebook.remember({ref:current.ref});
    if(!current||!engaged)return;
    Leaf.set(current.ref,current.depth);
    indexPassage();
  }
  // Opening a quotation is already a visit. It should reappear on the
  // cover even if the reader never scrolls far enough to move the bookmark.
  function indexPassage(){
    if(!current||lastIndexed===current.ref)return;
    lastIndexed=current.ref;
    window.AtlasActivity?.record({key:'reader:room',kind:'reader',title:current.ref==='120.48'?'回到卷末':'继续读 · 第'+ch.number+'回第'+current.p+'段',
      detail:cn(ch.title),href:resume(current.ref)});
  }
  function restore({p,depth=0,gap=0,begin=false},highlight=false){
    const el=lines[p-1];
    if(begin)scroll.scrollTop=0;
    else {
      const mark=highlight&&el.querySelector('mark');
      const offset=mark?rect(mark).top-rect(el).top-9:depth*rect(el).height+gap;
      scroll.scrollTop+=rect(el).top-rect(scroll).top+offset-12;
    }
    baseScroll=scroll.scrollTop;
    sync(true);
  }
  function hop(p){
    engaged=true;fold();restore({p});
    scroll.focus({preventScroll:true});
  }
  function fold(){
    placeBox.classList.remove('unfold');
    get('.nameShade').hidden=true;
    get('.leafPage').inert=false;
    act('names').setAttribute('aria-expanded','false');
  }
  async function turnTo(n,p=1,origin=false,edge=null){
    if(n<1||n>120)return;
    const request=++turn;notice.hidden=true;
    fold();
    if(!ch){
      get('#drawerTitle').textContent='翻页中';
      get('#leafOpening').textContent='正在展开第 '+n+' 回…';
    }
    toc.value=n;
    try{
      const data=ch?.number===n?ch:await load('reading/'+String(n).padStart(3,'0'));
      if(!active||request!==turn)return;
      ch=data;
    }catch{
      if(!active||request!==turn)return;
      if(ch){toc.value=ch.number;note('未能翻页，请重试')}
      else {
        get('#drawerTitle').textContent='第 '+n+' 回';
        get('#leafOpening').innerHTML='<button data-retry>本回未能载入，点此重试</button>';
      }
      return;
    }
    edgeTarget=edge;
    if(!origin){if(current)Notebook.remember({ref:current.ref});engaged=true}
    if(origin&&literal){
      const hit=literal(ch.paragraphs[p-1].text);
      if(hit){quote=hit.term;offset=hit.index;act('anchor').textContent='引文'}
    }
    if(origin&&clip&&/^\d{1,3}\.\d{1,3}\.\d{1,5}\.\d{1,3}$/.test(clip)){
      const [bookNo,line,at,length]=clip.split('.').map(Number);
      const raw=ch.paragraphs[p-1]?.text;
      if(bookNo===n&&p===line&&length>0&&length<=120&&raw&&at+length<=raw.length){
        quote=raw.slice(at,at+length);offset=at;act('anchor').textContent='引文';
      }
    }
    names=Margins.index(ch,locations,cn);
    get('#drawerTitle').textContent='第 '+n+' 回';
    act('earlier').disabled=n===1;act('later').disabled=n===120;
    para.innerHTML=ch.paragraphs.map((a,i)=>a.id===Bookends.credit?
      '<option value="'+(i+1)+'">卷末 · 版本说明</option>':'<option value="'+(i+1)+'">第 '+(i+1)+' 段　'+text(cn(a.text.slice(0,12)))+'…</option>').join('');
    print();places();
    restore({p,depth:origin?depth:0,begin:p===1&&!(origin&&(quote||depth))},!!edge||origin&&!!quote);
    if(engaged)save();
    else indexPassage();
    if(document.activeElement!==toc)scroll.focus({preventScroll:true});
  }
  function click(e){
    if(e.target.classList.contains('nameShade')){fold();act('names').focus();return}
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if('retry' in d)return +toc.value===start?turnTo(start,first,true):turnTo(+toc.value);
    if(!ch)return;
    if('bookEdge' in d){
      const target=Bookends.edges[d.bookEdge];
      if(target)return turnTo(target.chapter,target.p,false,target);
      return;
    }
    if('inkExcerpt' in d){
      sync();
      if(b.hasAttribute('data-credit'))return Bookends.version(chapter);
      Ink.excerpt({ch,p:current.p,quote:current.ref===entry?quote:null,offset,year:mapDate.year,years:mapDate.years,cn,
        after:message=>{if(active){inkLabel();note(message)}}});
      return;
    }
    if(d.act==='earlier'||d.act==='later'||'turn' in d)return turnTo(ch.number+(d.act==='earlier'?-1:1));
    if(d.act==='anchor')return edgeTarget?turnTo(120,48):turnTo(start,first,true);
    if(d.act==='names'){
      const open=placeBox.classList.toggle('unfold');
      act('names').setAttribute('aria-expanded',open);
      if(open){
        get('.nameShade').hidden=false;
        get('.leafPage').inert=true;
        get('[data-fold]').focus();
      }else fold();
      return;
    }
    if('fold' in d){fold();act('names').focus();return}
    if(d.name){
      const hits=b.parentNode.nextElementSibling,opening=hits.hidden;
      placeBox.querySelectorAll('.leafHits').forEach(el=>el.hidden=true);
      placeBox.querySelectorAll('[data-name]').forEach(el=>el.setAttribute('aria-expanded','false'));
      hits.hidden=!opening;b.setAttribute('aria-expanded',opening);
      if(opening)b.scrollIntoView({block:'nearest'});
      return;
    }
    if(d.jump)return hop(+d.jump);
    if(d.map){
      sync();engaged=true;save();
      return visit(mapDate.year,names[d.map].place.id,current.ref);
    }
    if(!['convert','smaller','larger','night'].includes(d.act))return;
    sync();const at=current;
    if(d.act==='night')prefs.night=!prefs.night;
    else if(d.act==='convert'){prefs.simple=!prefs.simple;print()}
    else {prefs.size+=d.act==='larger'?2:-2;note('字号　'+prefs.size)}
    style();Leaf.save(prefs);restore(at);
  }
  function resize(){
    if(!current||!active)return;
    if(placeBox.classList.contains('unfold')&&!act('names').offsetWidth)fold();
    const {width,height}=rect(scroll);
    if(width!==prevWidth||height!==prevHeight||chapter.offsetHeight!==prevTextHeight)restore(current);
  }
  function keys(e){
    if(e.target.matches('select,button,a')||e.altKey||e.metaKey||e.ctrlKey||!ch)return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();turnTo(ch.number+(e.key==='ArrowLeft'?-1:1));
    }
  }
  drawer.addEventListener('click',click);
  drawer.addEventListener('keydown',keys);
  scroll.onscroll=()=>{
    if(!active)return;
    const {width,height}=rect(scroll);
    if(current&&(width!==prevWidth||height!==prevHeight||chapter.offsetHeight!==prevTextHeight))resize();
    else sync();
  };
  // Restore this exact passage if the browser cannot keep the drawer in its page cache.
  get('.booktools a')?.addEventListener('click',e=>{
    if(!current||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    history.replaceState({...history.state,roomReturn:{ref:current.ref,hash:location.hash}},'');
  });
  toc.onchange=()=>turnTo(+toc.value);
  para.onchange=()=>hop(+para.value);
  const observer=new ResizeObserver(resize);observer.observe(scroll);observer.observe(chapter);
  addEventListener('resize',resize);
  addEventListener('pagehide',save);
  style();turnTo(start,first,true);
  return {
    dismiss(){if(placeBox.classList.contains('unfold')){fold();act('names').focus();return true}},
    destroy(){
      sync();save();active=false;observer.disconnect();clearTimeout(timer);clearTimeout(lastSaved);
      drawer.removeEventListener('click',click);drawer.removeEventListener('keydown',keys);
      removeEventListener('pagehide',save);removeEventListener('resize',resize);
      drawer.className='';drawer.removeAttribute('data-night');drawer.style.removeProperty('--point');
      return engaged&&current?.ref;
    }
  };
};
