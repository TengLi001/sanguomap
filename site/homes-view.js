window.Households=function({go,book,picture,cn,panel,close,setYear}){
  const H=Homes,M=MarketGame,R=RegisterGame,root=document.getElementById('homes'),key='sanguomap-homes-v1';
  let raw=null,recent=[],stamp=null,temporary=false,warning='',screen='market',bank='',selected='lan',trial=null,record=null;
  const names={market:'白帝小集',bridge:'收摊后',register:'归家名簿',end:'巷口回音'};
  function load(){
    if(temporary)return;
    try{
      stamp=localStorage.getItem(key);
      const value=JSON.parse(stamp);
      if(stamp!==null&&value?.version!==1)throw Error();
      raw=H.safe(value?.current);
      recent=Array.isArray(value?.recent)?value.recent.slice(0,12).map(H.safe).filter(x=>x&&['bridge','end'].includes(H.read(x).phase)):[];
      warning=value?.current&&!raw?'上次记录无法读取，仍可回看其他篇目。':'';
    }catch{
      temporary=true;warning='';raw=null;recent=[];
    }
  }
  load();
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const hash=value=>'homes='+value+(bank?'&bank='+bank:'');
  const title=x=>names[H.read(x).phase];
  const summary=x=>{
    const {m,r}=H.read(x);
    const who=m?.helped.map(id=>({child:'孩子',mother:'阿娘',elder:'老伯'})[id]).join('、');
    const doors=r?.confirmed.map(i=>R.HOUSES[i]).join('、');
    return [m?(m.ending?H.artifact(m)[0]:'已走 '+m.traded.length+' 摊'):'从建业起笔',r?(r.ending?doors?(r.confirmed.length===4?'四户归家':doors+'归家'):'四户待核':'已试配 '+r.houses.flatMap(h=>[h.person,h.object]).filter(Boolean).length+' 张'):who?who+'收到':'未送出'].join(' · ');
  };
  function save(next){
    if(!temporary){
      try{
        if(localStorage.getItem(key)!==stamp){
          load();close();warning='另一页刚更新了这一程。已读入最新进度，请重新选择。';
          screen=raw?'now':'market';draw(true);return false;
        }
      }catch{temporary=true}
    }
    raw=next;recent=H.remember(recent,raw);warning='';screen='now';
    if(!temporary){
      try{
        stamp=JSON.stringify({version:1,current:raw,recent});localStorage.setItem(key,stamp);
      }catch{temporary=true}
    }
    history.replaceState(null,'','#'+hash('now'));
    window.AtlasActivity?.record({key:'journey:homes',kind:'journey',title:'江上人家 · '+title(raw),detail:summary(raw),href:'atlas.html#'+hash('now')});
    return true;
  }
  const btn=(action,label,cls='',more='')=>'<button data-home="'+action+'" class="'+cls+'" '+more+'>'+label+'</button>';
  const info=msg=>'<p class="hNote" role="status">'+msg+'</p>';
  function head(){
    return '<div class="hBar">'+btn('leave','← '+(bank?'回到江上':'大江东去'))+'<span>江上人家　<i>虚构番外</i></span>'+btn('archive','旧事簿　'+recent.length)+'</div>'+
      (temporary||warning?info(temporary?'浏览器未允许保存或存档异常。本页仍可玩，关闭后新进度会丢失。':warning):'');
  }
  function opening(){
    const later=screen==='register';
    return '<div class="hCover"><article><div class="meta">白帝城　223　——　建业　280</div><h1 tabindex="-1">江上人家</h1>'+
      '<h2>一只木鸟，五十七年。</h2><p>'+(later?'天下归晋，建业的雨刚停。四户人家的旧物送到了案前。巷口有个老人，正等你把一个名字写回去。':'白帝城外，孩子趴在摊前，看一只木鸟。你担里的一束针，能换这只鸟，也能换一双草鞋。五十七年后，有人还记得那天。')+'</p>'+
      (raw?btn('resume','接着走 · '+title(raw)+'　→','primary'):'')+
      '<div class="hStart">'+btn(later?'newR':'newM',later?'在建业开簿':'挑担进白帝',''+(raw?'':'primary'))+
      btn(later?'newM':'newR',later?'从白帝早市读起':'直接去建业')+'</div>'+
      '<small>两章可连读，也可单独开簿。人物与情节为虚构。</small>'+btn('source','小说里怎样写百姓？ ↗','hSource')+'</article></div>';
  }
  const icons={salt:'盐',needle:'针',herb:'药',basket:'篮',cloth:'布',thread:'线',toy:'鸟',shoes:'履',fish:'鱼'};
  function market(m){
    const bag=Object.keys(m.bag).filter(id=>m.bag[id]>0);
    const deals=M.options(m).filter(o=>o.id.startsWith('trade:'));
    return '<div class="hHeading"><h2>今天能换什么</h2>'+btn('stalls','看七个摊 ↗')+'</div>'+
      '<div class="hGoods"><span>肩担</span>'+(bag.length?bag.map(id=>'<b>'+M.GOODS[id]+' × '+m.bag[id]+'</b>').join(''):'担子已空')+'</div>'+
      '<div class="hTrades">'+deals.map(({id,name})=>{
        const [,who,g]=id.split(':'),t=M.STALLS.find(s=>s.id===who);
        return btn(id,'<i>'+icons[g]+'</i><span><b>'+name+'</b><small>'+M.GOODS[t.want]+' 换 '+M.GOODS[g]+'</small></span>','hTrade');
      }).join('')+'</div>'+
      (deals.length?'<small>点摊位交换，每摊限一次。'+(!m.traded.includes('wood')?'木作叔的两件回礼只可选一件。':'')+'</small>':'<small>今天没有可换的东西了。看看担子里还能送出什么。</small>')+
      '<div class="hHeading hGap"><h2>街坊的托付</h2><small>已送 '+m.helped.length+' / 3</small></div>'+
      M.NEEDS.map((n,i)=>{
        const got=m.helped.includes(n.id),can=!got&&m.bag[n.want],tooLate=n.id==='child'&&!got&&!can&&m.traded.includes('wood');
        return '<div class="hNeed"><div><b>'+n.name+'</b><small>'+(got?n.after:tooLate?'木作叔已换过东西，今天拿不到木鸟了。':n.say)+'</small></div>'+
          (can?btn('give:'+n.id,'送'+M.GOODS[n.want],'hGive'):'<em>'+(got?'已送到':'缺'+M.GOODS[n.want])+'</em>')+'</div>';
      }).join('')+
      '<p class="hFeedback" aria-live="polite">'+(m.log.at(-1)||'有人要赶在天黑前，把东西带回家。')+'</p>'+foot(m,'收摊');
  }
  function foot(s,finish){
    return '<div class="hFoot">'+btn('undo','撤回','',!s.actions.length&&!raw.m?.length?'disabled':'')+btn('steps','看经过')+btn('finish',finish+'　→','primary')+'</div>';
  }
  function register(r){
    const card=R.card(selected),count=r.houses.flatMap(h=>[h.person,h.object]).filter(Boolean).length;
    const name=id=>R.card(id)?.name||'—';
    return '<div class="hHeading"><h2>证词与旧物</h2>'+btn('rules','七条线索 ↗')+'</div>'+
      '<div class="hCards">'+R.CARDS.map(c=>{
        const at=r.houses.findIndex(h=>h[c.type]===c.id);
        return btn('pick-'+c.id,'<b>'+c.name+'</b><small>'+(at<0?(c.type==='object'?'旧物':'人名'):R.HOUSES[at])+'</small>','hSlip','aria-pressed="'+(c.id===selected)+'"');
      }).join('')+'</div><p aria-live="polite" class="hTestimony"><b>'+card.name+'</b>　'+card.text+'</p>'+
      '<div class="hAxis"><span>西</span><small>选上方一张卡，再点一户。再点可取回。</small><span>东</span></div>'+
      '<div class="hDoors">'+r.houses.map((h,i)=>btn('place'+i,'<b>'+R.HOUSES[i]+'</b><span>'+name(h.person)+'</span><span>'+name(h.object)+'</span>','hDoor', 'aria-label="'+R.HOUSES[i]+'，人名'+name(h.person)+'，旧物'+name(h.object)+'"')).join('')+
      '</div><div class="hAudit">'+btn('check','对照证词　'+count+' / 8','hGive')+
      '<span role="status">'+(r.audit?(r.audit.tests.some(x=>x===false)?'有冲突 · '+R.RULES[r.audit.tests.indexOf(false)]:'未见冲突，还有空位。'):'证词全对就能落笔，也可以收笔留白。')+'</span></div>'+
      foot(r,'收笔暂记');
  }
  function bridge(m){
    const [name,voice]=H.artifact(m);
    return '<div class="hHeading"><h2>'+name+'</h2>'+btn('steps','看经过 ↗')+'</div><p class="hVerse">'+voice+'</p>'+
      H.responses(m).map(([person,yes,line])=>'<div class="hAfter"><small>'+person+'　·　'+(yes?'已送到':'未送到')+'</small><p>'+line+'</p></div>').join('')+
      '<div class="hFoot">'+btn('undo','回到收摊前')+btn('cross','五十七年后 · 建业　→','primary')+'</div>';
  }
  function ending(state){
    const {title,first,others,close,doors}=H.ending(state);
    return '<div class="hHeading"><h2>'+title+'</h2>'+btn('steps','看经过 ↗')+'</div>'+
      '<p class="hVerse">'+first+others+'</p><p class="hVerse">'+close+'</p>'+
      '<div class="hLetters">'+doors.map(([name,person,voice],i)=>'<details '+(i===state.r.confirmed[0]?'open':'')+'><summary>'+name+'　·　'+person+'</summary><p>'+voice+'</p></details>').join('')+'</div>'+
      '<div class="hFoot">'+btn('undo','回到落笔前')+btn('archive','旧事簿')+btn('again','换个选择','primary')+'</div>';
  }
  function draw(top=false,focus){
    const state=screen==='now'&&raw?H.read(raw):null;
    const phase=state?.phase||screen,later=phase==='register'||phase==='end';
    setYear(later?280:223);
    root.dataset.chapter=phase;
    const image=picture(later?'jianye-lane':'baidi-fair');
    root.style.setProperty('--homeArt','url("'+image+'")');
    const line={market:'早市才开，先看看一束针能换来什么。',bridge:'日头西斜，收摊的人慢慢散去。',register:state?.m?'五十七年过去，巷口的老人想起了白帝的早市。':'雨停了。四户人家在等一个名字。',end:'一城归晋，有人还在等一扇门开。'};
    root.innerHTML=head()+(state?'<div class="hSpread"><div class="hPicture"><article><div class="meta">'+(later?'280 年　·　建业　／　里巷书吏':'223 年　·　白帝城　／　货郎')+'</div><h1 tabindex="-1">'+names[phase]+'</h1><p>'+line[phase]+'</p>'+btn('source','对照原著　·　第 '+(later?'120':'85')+' 回 ↗','hSource')+'</article></div>'+
      '<article class="hPage">'+({market:()=>market(state.m),register:()=>register(state.r),bridge:()=>bridge(state.m),end:()=>ending(state)})[phase]()+'</article></div>':opening());
    if(top){window.scrollTo(0,0);root.querySelector('h1').focus({preventScroll:true})}
    if(focus)root.querySelector(focus)?.focus({preventScroll:true});
  }
  function start(a){
    load();selected='lan';trial=record=null;
    bank=/^[05]b?$/.test(a.get('bank'))?a.get('bank'):'';
    const route=a.get('homes');
    screen=route==='register'||route==='old-register'?'register':route==='now'&&raw?'now':'market';
    draw(true);
    if(route?.startsWith('old-'))archive(route.slice(4));
  }
  function sources(){
    const later=['register','end'].includes(root.dataset.chapter);
    const ids=later?[2,3,0,1]:[0,1,2,3];
    panel('从原著到里巷','<p>以下引文出自《三国演义》。木鸟、货郎、巷口老人和四户人家都是为这篇番外虚构的，配对规则与交易物价也属虚构。</p>'+
      ids.map(i=>{
        const [ref,q,title]=H.clues[i];
        return btn('quote'+i,'<small>第 '+ref.split('.')[0]+' 回　·　'+title+' ↗</small><span>「'+cn(q)+'」</span>','hCite');
      }).join(''));
  }
  function choose(next){
    if(!next)return;
    const phase=raw&&H.read(raw).phase;
    if(raw&&!same(raw,next)&&!['end','bridge'].includes(phase)&&(raw.m?.length||raw.r?.length)){
      trial=next;
      panel('换一条路走？','<p>这会替换《江上人家》未走完的一程。已收录的旧事、原版两款番外的存档都会保留。</p>'+btn('accept','换一条路','primary')+btn('cancel','继续当前一程','hKeep'));return;
    }
    apply(next);
  }
  function apply(next){
    close();selected='lan';if(save(next))draw(true);
  }
  let options=[];
  function archive(prefer){
    options=[];
    if(!window.Folio)try{
      for(const id of (prefer==='register'?['register','market']:['market','register']))for(const x of H.legacy(id,localStorage)){
        if(!options.some(([entry])=>same(entry,x)))options.push([x,id==='market'?'原版小集':'原版名簿']);
      }
    }catch{}
    const saved=recent.map(x=>[x,'旧事']);
    options=(prefer?[...options,...saved]:[...saved,...options]).filter(([x],i,all)=>all.findIndex(([y])=>same(x,y))===i);
    panel('旧事簿','<p>收摊和落笔时各留一页，保留最近十二页。点开可看当时的选择，再从任意一步重走。'+(window.Folio?'':'原版进度仅供接读，不改动原存档。')+'</p>'+
      (options.length?options.map(([x,origin],i)=>btn('record'+i,'<small>'+origin+' · '+title(x)+'</small><strong>'+summary(x)+'</strong><span>›</span>','hRecord')).join(''):'<p>尚未写下旧事。去江边走一趟吧。</p>')+
      btn('again','另起一程','hKeep'));
  }
  function details(x,history=false){
    record=x;
    const state=H.read(x),m=state.m;
    const letter=history&&state.phase==='end'?H.ending(state):null;
    const copy=letter?letter.first+letter.others+letter.close:history&&m?.ending?H.artifact(m)[1]:'';
    const rows=H.log(x);
    panel(history?title(x):'这一程的经过','<h3>'+summary(x)+'</h3>'+(copy?'<p>'+copy+'</p>':'')+
      (history?btn('continue','接着读这一页　→','primary'):'')+
      '<p>点某一步，可回到做出选择之前。'+(rows.length?'':'还没落下第一笔。')+'</p>'+
      rows.map(([place,label],i)=>btn('fork'+i,'<small>'+place+' · '+(i+1)+'</small><strong>'+label+'</strong><span>↶</span>','hRecord')).join(''));
  }
  function act(k){
    if(k==='open')return go(root.childElementCount?hash('now'):'homes=now');
    if(k==='leave')return go('river='+(bank?.[0]||(['register','end'].includes(root.dataset.chapter)?5:0))+(bank.endsWith('b')?'&order=book':''));
    if(k==='resume'){close();screen='now';history.replaceState(null,'','#'+hash('now'));draw(true);return}
    if(k==='newM'||k==='newR')return choose(H.create(k==='newR'));
    if(k==='steps')return details(raw);
    if(k==='archive')return archive();
    if(k==='source')return sources();
    if(k.startsWith('quote'))return book(...H.clues[+k.slice(5)].slice(0,2));
    if(k.startsWith('record'))return details(options[+k.slice(6)][0],true);
    if(k==='continue')return choose(record);
    if(k.startsWith('fork'))return choose(H.log(record)[+k.slice(4)][2]);
    if(k==='cancel'){close();return}
    if(k==='accept')return apply(trial);
    if(k==='again'){
      const i=raw?.m?.findIndex(a=>a.startsWith('trade:wood:'))??-1;
      const alternate=i<0?'':raw.m[i].endsWith(':toy')?'草鞋':'木鸟';
      const rewind=alternate?'<p>那天在白帝，若是拿针换了'+alternate+'，老人会怎样讲起这件事？</p>'+
        btn('rewind','回到木作摊前　→','primary')+'<p>保留抵达木作摊前的选择。已收录的旧事可在簿里重读。</p>':'<p>从白帝重走，或挑一件旧事，回到某个选择之前。</p>';
      return panel('另起一程',rewind+btn('newM','从白帝挑担',alternate?'hKeep':'primary')+btn('newR','单独在建业开簿','hKeep'));
    }
    if(k==='rewind')return choose({m:raw.m.slice(0,raw.m.findIndex(a=>a.startsWith('trade:wood:'))),r:null});
    if(!raw||screen!=='now')return;
    const {m,r,phase}=H.read(raw);
    if(k==='stalls')return panel('白帝七摊','<p>一摊只换一次。木作叔可给木鸟或草鞋，取走草鞋就换不到木鸟了。也可用麻线找补鞋匠换鞋。</p>'+
      M.STALLS.map(s=>'<h3>'+s.name+(m.traded.includes(s.id)?'　·　已换':'')+'</h3><p>'+s.say+'</p>').join(''));
    if(k==='rules')return panel('七条线索','<p>四户由西往东排开。每户一人、一件旧物。重复点同一户可取回这张卡，换一张同类卡会替换旧卡。</p>'+R.RULES.map((rule,i)=>'<p>'+(i+1)+'　'+rule+'　'+({true:'✓',false:'有冲突',null:'待补'})[R.audit(r).tests[i]]+'</p>').join(''));
    if(k==='finish'){
      trial=H.next(raw,'finish');
      return panel(r?'收笔暂记？':'现在收摊？','<p>'+(r?'现在有 '+R.conclude(r).confirmed.length+' 户可以确认。其余留白，日后还可补核。':'已送到 '+m.helped.length+' 户。收摊后会留下这一页，也可以重走。')+'</p>'+btn('accept',r?'落笔':'收摊','primary')+btn('cancel','再想一想','hKeep'));
    }
    if(k.startsWith('pick-')){
      selected=k.slice(5);draw(false,'[data-home="'+k+'"]');
      const doors=root.querySelector('.hDoors');
      if(doors.getBoundingClientRect().bottom>innerHeight)doors.scrollIntoView({block:'end'});
      return;
    }
    const action=k.startsWith('place')?'assign:'+selected+':'+k[5]:k;
    if(r?.actions.length>=10000&&action!=='undo')return panel('名簿已满','<p>这一册已记到一万步。请先撤回，再收笔或另起一程。</p>');
    const next=H.next(raw,action);
    if(next===raw)return;
    if(!save(next))return;
    const current=H.read(raw);
    if(current.phase!==phase){selected='lan';draw(true);return}
    draw(false,k.startsWith('place')?'[data-home="'+k+'"]':k==='check'?'[data-home=check]':'.hTrade,.hNeed button,.hFoot button');
    if(current.phase==='market'){
      const ready=root.querySelector('.hNeed button');
      const target=ready||root.querySelector('.hGoods');
      const rect=target.getBoundingClientRect();
      if(rect.bottom>innerHeight||rect.top<0)target.scrollIntoView({block:ready?'center':'start'});
    }
  }
  function label(){
    if(!root.childElementCount)load();
    return raw?'续读 · '+title(raw):'一只木鸟，五十七年';
  }
  return {act,start,label,code:()=>screen+(bank?'.'+bank:'')};
};
