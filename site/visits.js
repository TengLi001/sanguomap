window.ThreeVisits=function({picture,book,cn,places,geo,go,panel,close,row}){
  const V=Visits,host=document.getElementById('visits');
  let cached=null,persistent=true,s=V.fresh(),note='',noteRef='',rivers='';
  try{cached=V.decode(localStorage.getItem(V.key))}catch{persistent=false}
  const act=(id,label,cls='')=>'<button class="'+cls+'" data-v="'+id+'">'+label+'</button>';
  const next=(id,label)=>act(id,label+'　→','vNext');
  const proof=(id,label)=>{
    const [ref,q]=V.passages[id];
    return '<button data-vq="'+id+'" class="vProof"><span>「'+cn(q)+'」</span><small>'+(label||'第 '+ref.replace('.',' 回 · 第 ')+' 段')+' ↗</small></button>';
  };
  function read(id){
    if(Object.hasOwn(V.passages,id))book(...V.passages[id]);
  }
  function persist(){
    const code=V.encode(s);
    cached={...s};
    try{localStorage.setItem(V.key,code)}catch{persistent=false}
    window.AtlasActivity?.record({key:'journey:visits',kind:'journey',title:'三顾草庐 · '+V.labels[s.page],detail:'重回隆中，已看 '+V.count(s)+' 处',href:'atlas.html#visits='});
    history.replaceState(null,'','#visits='+code);
  }
  function start(code){
    s=V.decode(code)||{...(cached||V.fresh())};
    note=noteRef='';
    draw();
  }
  function shelf(){
    return row('data-v="open"','入画','三顾草庐'+(cached?' · '+V.labels[cached.page]+'再读':' · 循声访卧龙'));
  }
  function nav(){
    return '<div class="vBar">'+act('exit','← <span>隆中</span>','vExit')+
      '<div class="vPath" role="group" aria-label="三顾草庐篇章">'+V.labels.map((label,i)=>
        '<button data-v="page'+i+'" '+(V.labels.slice(0,i).some((_,j)=>!V.done(s,j))?'disabled':'')+(s.page===i?' aria-current="step"':'')+'>'+label+'</button>').join('')+
      '</div>'+act('journal','<span>访记</span><b>'+V.count(s)+'/9</b>','vJournal')+'</div>';
  }
  function journal(){
    panel('隆中访记','<p class="localNote">三顾草庐 · 已看 '+V.count(s)+' / 9 处。集齐九处，去「余韵」再读一首诗。'+(persistent?'进度存在本浏览器。':'浏览器未允许保存，进度仅在本页有效。')+'</p>'+
      V.scenes.map(({act,spots},i)=>'<h3>'+act+'　'+(V.done(s,i)?['留名','留书','留步'][i]:'')+'</h3>'+
      spots.map(([name,,,title,,ref],j)=>V.visited(s,i*3+j)?
        row('data-vq="'+(j===1&&V.done(s,i)?['gate','letter','awake'][i]:ref)+'"',name,title+' · 核原段'):
        V.labels.slice(0,i).every((_,k)=>V.done(s,k))?row('data-v="page'+i+'"',name,'回画中寻找'):'<p class="localNote">'+name+'　待访</p>').join('')).join('')+
      '<p class="localNote">取材自《三国演义》第三十七、三十八回。引文按底本简转，叙述与互动为编者改写。画中景物为想象，点击顺序可自由选择。初访的秋色是插画设定，原文明确写了再访隆冬、三访新春。</p>');
  }
  const departure={art:'farewell',caption:'出山 · 晨光',alt:'朝阳下两人背向草堂，沿山路走入远处的田野。'};
  function painting(i,end=false){
    const scene=end?departure:V.scenes[i],src=picture(scene.art);
    return '<div class="vVista" style="--scene:url('+src+')"><div class="vSheet"><img src="'+src+'" alt="'+scene.alt+'">'+
      (end?'':scene.spots.map(([name,x,y],j)=>{
        const seen=V.visited(s,i*3+j);
        return '<button class="vPoint'+(seen?' vSeen':'')+'" data-v="spot'+(j+1)+'" style="left:'+x+'%;top:'+y+'%" aria-pressed="'+(s.spot===j+1)+'" aria-label="'+name+(seen?'，已看':'，未看')+'"><span>'+name+'</span><i></i></button>';
      }).join(''))+'</div><small class="vCaption">'+(end?scene.caption:'点画中题签寻访')+'</small>'+act('art','看全画 ⤢','vArt')+'</div>';
  }
  const heading=(k,t,p)=>'<div class="vKicker">'+k+'</div><h1 tabindex="-1">'+t+'</h1><p>'+p+'</p>';
  const notice=()=>'<div class="vNote" role="status">'+note+(noteRef?act('reference','读出处 ↗'):'')+'</div>';
  function task(i){
    if(i===0)return '<div class="vTask"><small>点去官爵与称谓，只留下姓名</small><div class="vName">'+
      ['汉左将军','宜城亭侯','领豫州牧皇叔','刘备'].map((part,j)=>'<button data-v="cut'+j+'" aria-pressed="'+!!(s.cut&(1<<j))+'">'+part+'</button>').join('')+'</div></div>';
    if(i===1)return '<div class="vTask"><small>选出信里的一句　·　刘备求教于人</small><div class="vLetter">'+
      ['verse','letter','fate'].map(id=>act(id,cn(V.passages[id][1]))).join('')+'</div></div>';
    return '<div class="vTask"><small>'+(s.wait?'孔明翻了个身，童子想上前通报。':'等了半晌，堂上还没有动静。')+'</small><div class="vChoices">'+next('wait',s.wait?'再候一个时辰':'静候片刻')+act('call','让童子通报')+'</div></div>';
  }
  function story(){
    const i=s.page,j=s.spot-1,scene=V.scenes[i];
    const k=scene.act+'　/　'+scene.caption;
    if(j<0)return heading(k,scene.title,scene.lead)+proof(scene.ref)+notice()+'<div class="vChoices">'+next('spot1',scene.cta)+(V.done(s)?act('advance',scene.next+' →'):'')+'</div>';
    let [,,,title,lead,ref]=scene.spots[j];
    if(j===1&&!V.done(s)){
      if(i===2&&s.wait){title='又睡着了';lead='关、张已经等得不耐烦了。刘备望着堂上，看见孔明似乎就要醒来。';ref='turn'}
      return heading(k,title,lead)+proof(ref)+task(i)+notice();
    }
    if(j===1){
      title=['只留姓名','一纸托付','一觉春长'][i];
      lead=['童子终于听明白了。可先生清早就出了门。刘备只好留个口信，等人回来。','有心济世，却缺少谋划。刘备把自己的难处写在信里，拜托诸葛均转交。','刘备拦住了童子，又站了一个时辰。堂上终于响起吟诗声。这一回，声音的主人正是孔明。'][i];
      ref=['gate','letter','awake'][i];
    }
    if(i===2&&s.wait===2&&!V.visited(s,8))return heading(k,title,lead)+proof(ref)+notice()+next('spot3','听他谈起那封信');
    const other=!V.done(s)?2:[1,2,3].find(n=>!V.visited(s,i*3+n-1));
    const more=other?act('spot'+other,'去'+scene.spots[other-1][0]+' →',V.done(s)?'vSide':'vNext'):'';
    return heading(k,title,lead)+proof(ref)+notice()+'<div class="vChoices">'+(V.done(s)?next('advance',scene.next):'')+more+'</div>';
  }
  // Same linear longitude/latitude reference as the bundled relief raster.
  function hangingMap(){
    const x=lng=>(lng-100.5)/24*900,y=lat=>(39-lat)/14*600;
    const {north,south,east,west}=Mountains.bounds;
    if(!rivers)rivers=geo.rivers.filter(g=>['Chang Jiang','Yangtze','Han','Huang','Gan','Yuan'].includes(g.properties.name)).map(g=>
      '<path d="'+g.geometry.coordinates.map(points=>'M'+points.map(([a,b])=>x(a).toFixed(1)+','+y(b).toFixed(1)).join(' ')).join(' ')+'"/>').join('');
    const targets=[['chengdu','西川',2],['jingzhou','荆州',1],['jiangdong','江东',3]];
    return '<div class="vVista vGeo"><div class="vSheet"><div class="vGround" style="background-image:url('+Mountains.source('relief')+');left:'+x(west)/9+'%;top:'+y(north)/6+'%;width:'+(x(east)-x(west))/9+'%;height:'+(y(south)-y(north))/6+'%"></div>'+
      '<svg viewBox="0 0 900 600" aria-hidden="true">'+rivers+'</svg>'+
      '<i class="vNorth">↑ 北</i><span class="vFrom" style="left:'+x(places.longzhong.lng)/9+'%;top:'+y(places.longzhong.lat)/6+'%">隆中</span>'+
      targets.map(([id,label,n])=>'<button class="vLand" data-v="'+id+'" style="left:'+x(places[id].lng)/9+'%;top:'+y(places[id].lat)/6+'%"'+(s.map>=n?' aria-pressed="true"':'')+'><i></i><span>'+(s.map>=n?['','一 ','二 '][n]:'')+label+'</span></button>').join('')+
      '</div><small class="vCaption">方位示意　·　西川借成都、江东借吴郡定位</small></div>';
  }
  function chart(){
    const headings=['堂上一幅画','往西看','话还没说完'];
    const leads=['童子挂起西川图。孔明说，刘备得先有个家。点图试试，隆中往南是哪一处？','先取荆州为家。沿长江向西，第二处基业要落在哪里？','听到荆州与西川，刘备却迟疑了。两地的主人都姓刘，自己怎忍心取而代之？'];
    return heading('挂图　/　隆中对',headings[s.map],leads[s.map])+proof(['chart','west','question'][s.map])+notice()+
      (s.map===2?next('advance','听孔明答复'):act('hint','看原话 ↗','vSide'));
  }
  function closing(){
    return heading('余韵　/　三顾草庐','未出，先说归','刘备再三拜请。孔明终于答应出山。住了一夜，临走前，他把田地托给了弟弟。')+
      proof('yes')+proof('home')+(V.count(s)===9?'<div class="vBonus">九处访遍　·　后人有诗</div>'+proof('after'):
      act('journal','再寻 '+(9-V.count(s))+' 处，读卷末诗　↗','vSide'))+
      '<div class="vChoices">'+next('journey','去寻「何处为家」')+act('replay','重走三顾')+'</div>';
  }
  function draw(focus=false){
    const i=s.page;
    host.dataset.part=i;
    host.innerHTML=nav()+'<div class="vFrame">'+(i===3?hangingMap():painting(Math.min(i,2),i===4))+
      '<article class="vStory">'+(i<3?story():i===3?chart():closing())+
      (!persistent?'<small class="vTemporary">进度仅在本页有效</small>':'')+'</article></div>';
    if(focus){
      const title=host.querySelector('h1');
      title.focus({preventScroll:true});
      const box=host.querySelector('.vStory').getBoundingClientRect();
      if(box.bottom>innerHeight||box.top<0)host.querySelector('.vStory').scrollIntoView({block:'nearest'});
    }
  }
  function click(d){
    if(d.vq)return read(d.vq);
    const id=d.v;
    if(id==='open')return go('visits=');
    if(id==='exit')return go('world=207&at=longzhong');
    if(id==='journal')return journal();
    if(id==='art'){
      const scene=s.page===4?departure:V.scenes[s.page];
      return panel(scene.caption,'<img class="vGallery" alt="'+scene.alt+'" src="'+picture(scene.art)+'">');
    }
    if(id==='journey')return go('quest=2');
    if(id==='reference')return read(noteRef);
    if(id==='hint')return read('west');
    note=noteRef='';
    if(id==='replay')s=V.fresh();
    else if(id==='advance'){if(!V.page(s,s.page+1))return}
    else if(id.startsWith('page')){
      if(!V.page(s,+id.slice(-1)))return;
      if(document.getElementById('drawer').open)close();
    }
    else if(id.startsWith('spot')){
      if(!V.choose(s,+id.slice(-1)))note='先生还在睡。先到阶下等一等。';
    }
    else if(id.startsWith('cut')){
      const n=+id.slice(-1);
      if(n===3)note='这是童子要记住的名字，留着它。';
      else s.cut^=1<<n;
    }
    else if(id==='letter')s.letter=1;
    else if(id==='verse'||id==='fate'){
      note=id==='verse'?'这是诸葛均在炉边吟的歌。':'这是初访时崔州平对刘备说的话。';
      noteRef=id;
    }
    else if(id==='wait')s.wait=Math.min(2,s.wait+1);
    else if(id==='call'){note='刘备轻声拦住童子。';noteRef='wait'}
    else if(id==='jiangdong'){note='孔明说江东可以结援。';noteRef='ally'}
    else if(id==='chengdu'||id==='jingzhou'){
      if(s.map===2){note=id==='jingzhou'?'荆州是第一处。':'西川是第二处。';noteRef='west'}
      else if(id==='chengdu'&&!s.map)note='这是后来的基业。先在汉水以南找「家」。';
      else if(id==='jingzhou'&&s.map)note='荆州已经找到了，西川在群山之间。';
      else s.map=id==='jingzhou'?1:2;
    }
    const refocus=document.activeElement?.matches('[data-v]')&&host.contains(document.activeElement);
    persist();draw(true);
    if(refocus&&(id.startsWith('cut')||id==='wait'))host.querySelector('[data-v="'+id+'"]')?.focus({preventScroll:true});
  }

  return {start,shelf,click,read,code:()=>V.encode(s)};
};
