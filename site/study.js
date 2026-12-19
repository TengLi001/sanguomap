// The routes below use typed fields, never an href supplied by a backup.
window.Study=function({datesFor,places,chapters,cn,load,book,go,readingRow,picture}){
  const N=Notebook,{escape,describe}=Ink;
  let view='all',query='',snapshot=[],page=12,scope='';
  const valid=x=>!x.ref||Leaf.check(x.ref,chapters);
  const loadChapter=n=>load('reading/'+String(n).padStart(3,'0'));
  const city=x=>places[x.place]?.name||'';
  const filters=[['all','全部'],['quotes','摘句'],['towns','地点'],['notes','随记']];
  const matches=(x,group)=>group==='all'||(group==='towns'?!!x.place:group==='notes'?!!x.note:!!x.ref);
  const simplify=s=>cn(s).replace(/[\s　]/g,'').toLowerCase();
  function html(links,at=''){
    scope=places[at]?at:'';query=places[at]?.name||'';view=scope?'towns':'all';page=12;
    return '<div class="study"><section class="studyWall"><div class="studyPainting"><div class="studyName"><small>三国图志　/　私藏</small><strong>我的书斋</strong></div>'+
      '<div id="continueRow">'+readingRow()+'</div></div><div class="studyRecent"></div></section>'+
      '<div class="studyPages"><div class="studyJumps"><button data-nb="history">最近翻过 ↓</button><button data-nb="games">目录与旅程 ↓</button></div><div class="studyHead"><h3>山河手记</h3><button data-nb="transfer">备份与导入 ↗</button></div>'+
      '<div class="studyTools"><input id="inkQuery" type="search" aria-label="查手记" placeholder="找原句、地名、回目或随记"><div class="inkTabs"></div></div>'+
      '<div class="studyStatus" role="status"></div><div class="inkList"></div>'+
      '<section class="studyMore">'+links+'</section></div></div>';
  }
  function card(x){
    const k=N.id(x),loc=city(x),art=Mountains.source(Mountains.mini[x.place]??({capital:0,pass:4,battle:7}[places[x.place]?.type]??1));
    const cite=x.quote?'<button class="inkQuote" data-nb="read" data-entry="'+k+'">'+escape(x.quote)+'</button>':'';
    const place=x.place?'<button class="inkPlace" data-nb="visit" data-entry="'+k+'">'+escape(loc)+' · '+x.year+' 年 ↗</button>':'';
    return '<article class="inkCard">'+(loc?'<img alt="" src="'+art+'">':'<i aria-hidden="true">摘</i>')+
      '<div><div class="inkBy">'+(x.ref?describe(x.ref):'地点书签')+'</div>'+cite+
      (x.note?'<p>'+escape(x.note)+'</p>':'')+'<div class="inkLinks">'+place+
      (x.ref?'<button data-nb="read" data-entry="'+k+'">读原段 ↗</button>':'')+
      '<button data-nb="edit" data-entry="'+k+'">'+(x.note?'编辑':'写随记')+'</button></div></div></article>';
  }
  function paper(host){
    const q=s=>host.querySelector(s),term=simplify(query);
    snapshot=N.list().filter(valid);
    const result=snapshot.filter(x=>scope?x.place===scope:!term||simplify([city(x),x.ref,x.ref?describe(x.ref):'',x.place?x.year:'',x.quote,x.note,x.ref?chapters[parseInt(x.ref)-1].title:''].join(' ')).includes(term));
    const rows=result.filter(x=>matches(x,view));
    q('.inkTabs').innerHTML=filters.map(([id,name])=>'<button data-nb="filter" data-group="'+id+'" aria-pressed="'+(view===id)+'">'+name+' <small>'+result.filter(x=>matches(x,id)).length+'</small></button>').join('');
    q('.studyStatus').textContent=N.temporary()?Ink.warning:'';
    q('.inkList').innerHTML=rows.length?rows.slice(0,page).map(card).join('')+(page<rows.length?'<button data-nb="more">再翻十二则 ↓</button>':''):
      snapshot.length?'<div class="emptyInk">没有相符的手记。<button data-nb="reset">查看全部</button></div>':
      '<div class="emptyInk"><b>留一句在灯下</b><p>在原著里点「摘句」，或在四邻图上点「记此地」。可以只收一句，也可以给它添一处地名、一行随记。</p><button data-nb="first">读刘备遗诏，试摘一句　→</button></div>';
  }
  function mount(){
    const host=document.querySelector('#drawer .study');if(!host)return;
    host.style.setProperty('--studyPic','url("'+picture('study')+'")');
    const input=host.querySelector('#inkQuery');input.value=query;
    input.oninput=()=>{scope='';query=input.value;page=12;paper(host)};
    const recent=N.recent().filter(valid);
    host.querySelector('.studyRecent').innerHTML='<b>最近翻过</b>'+(recent.length?recent.map((x,i)=>
      '<button data-nb="recent" data-index="'+i+'">'+(x.ref?'<small>原著</small>'+describe(x.ref):'<small>地图</small>'+escape(city(x))+'　·　'+x.year+' 年')+'<span>›</span></button>').join(''):'<p>读过的回目和停过的城，会留在这里。</p>');
    const activities=window.AtlasActivity?.list().filter(x=>x.kind!=='reader'&&!x.key.startsWith('journey:atlas-'))||[];
    if(activities.length){
      const list=host.querySelector('.studyRecent');
      if(!recent.length)list.querySelector('p')?.remove();
      const fragment=document.createDocumentFragment();
      for(const item of activities.slice(0,5)){
        const button=document.createElement('button');
        button.className='studyActivity';
        button.textContent=item.title+'　›';
        button.title=item.detail;
        if(item.key==='journey:stars')button.dataset.resumeStars='';
        else button.onclick=()=>{location.href=AtlasActivity.url(item.href)};
        fragment.append(button);
      }
      list.querySelector('b').after(fragment);
    }
    paper(host);
    host.onclick=async e=>{
      const b=e.target.closest('[data-nb]');if(!b)return;
      const {nb,group,entry,index}=b.dataset;
      const refresh=()=>{if(host.isConnected)paper(host);updatePins()};
      if(nb==='history'||nb==='games'){
        const part=host.querySelector(nb==='history'?'.studyRecent':'.studyMore');
        part.scrollIntoView({block:'start'});part.querySelector('button')?.focus({preventScroll:true});return;
      }
      if(nb==='more'){page+=12;return refresh()}
      if(nb==='reset'){scope='';view='all';query=input.value='';page=12;return refresh()}
      if(nb==='first')return book(...Homes.clues[0].slice(0,2));
      if(nb==='filter'){
        view=group;page=12;refresh();
        host.querySelector('[data-group="'+view+'"]').focus({preventScroll:true});return;
      }
      if(nb==='transfer')return Ink.transfer(loadChapter,refresh);
      const x=nb==='recent'?recent[index]:snapshot.find(a=>N.id(a)===entry);
      if(!x)return;
      if(nb==='visit'||nb==='recent'&&x.place)return go('world='+x.year+'&at='+x.place+(x.ref?'&leaf='+x.ref+'&ink='+x.start+'.'+x.quote.length:''));
      if(nb==='recent')return book(x.ref,null,true);
      const status=host.querySelector('.studyStatus');
      let ch;
      if(x.ref)try{
        ch=await loadChapter(parseInt(x.ref));
        if(!b.isConnected)return;
        if(!N.verify(x,ch)){status.textContent='此摘句与底本不符，已保留原记录。';return}
      }catch{status.textContent='未能加载这一回，请重试。';return}
      if(nb==='read')return book(x.ref,x.quote,false,x.start);
      if(nb==='edit')Ink.edit({ch,years:ch?datesFor(ch.number).years:[],p:+x.ref.split('.')[1],year:x.year,original:x,place:x.place,cn,after:refresh});
    };
  }
  function label(id,year){
    const here=N.list().filter(x=>x.place===id);
    return here.some(x=>!x.ref&&x.year===year)?'已记此地':'记此地';
  }
  function pin(id,year){
    const blurb=label(id,year);
    return '<button class="pinTown" data-ink-town="'+id+'" data-ink-year="'+year+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z"/></svg><b>'+blurb+'</b></button>';
  }
  function related(id){
    const count=N.list().filter(x=>x.place===id).length;
    return count?'<button class="inkHere" data-ink-here="'+id+'">此地手记 · '+count+' ↗</button>':'';
  }
  function updatePins(){
      for(const b of document.querySelectorAll('[data-ink-town]')){
        b.querySelector('b').textContent=label(b.dataset.inkTown,+b.dataset.inkYear);
        const area=b.closest('#intro')?.querySelector('.townActs')||b.closest('.localHero');
        if(area){area.querySelector('.inkHere')?.remove();area.insertAdjacentHTML('beforeend',related(b.dataset.inkTown))}
      }
  }
  function record(place,year){
    Ink.edit({place,year,cn,after:updatePins});
  }
  window.addEventListener('storage',e=>{
    if(e.key&&e.key!==N.key)return;
    updatePins();
    const host=document.querySelector('#drawer .study');
    if(host)paper(host);
  });
  return {mount,html,pin,record,related,updatePins};
};
