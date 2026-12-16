// A schematic frontispiece. Its six ports share the voyage's text, ids and order.
(function(root){
  const names=['白帝城','夷陵','荆州','赤壁','柴桑','建业'];
  function previous(){
    try{
      const value=localStorage.getItem('sanguomap-river-v1');
      const match=/^river=([0-5])(&order=book)?$/.exec(value);
      return match?{id:+match[1],book:!!match[2]}:null;
    }catch{return null}
  }
  const route=(id,book)=>'river='+id+(book?'&order=book':'');
  const heights=[93,118,102,131,111,89];
  function panorama(){
    // Four silhouettes, a brushline along the ridge, and thin streamlines.
    let seed=713;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    let ink='';
    for(let j=0;j<4;j++){
      let d='',hatch='',y=85;
      for(let x=0;x<=900;x+=3){
        const summit=Math.cos(x*.021+2*j)*16+Math.sin(x*.039+j)*8+Math.sin(x*.005+3*j)*22;
        y=.69*y+.31*(52+j*19+summit+(rand()-.5)*32);
        d+=(x?'L':'M')+x+' '+Math.round(y);
        if(rand()<.45)hatch+='M'+x+' '+Math.round(y)+'l-'+Math.round(3+rand()*12)+' '+Math.round(rand()*22);
      }
      ink+='<path d="'+d+'V200H0Z" fill="'+['#25474b','#1a393d','#102e33','#0d252a'][j]+'"/>'+
        '<path d="'+d+hatch+'" fill="none" stroke="#c1bf97" stroke-width=".7" opacity=".23"/>';
    }
    let river='M-60 123';
    heights.forEach((y,i)=>{river+=' S'+(i*150+20)+' '+y+' '+(i*150+75)+' '+y});
    river+=' S940 106 970 110';
    let water='';
    for(let i=-4;i<=5;i++){
      const offset=i*2.8+i*i*.18;
      water+='<path d="'+river+'" fill="none" transform="translate(0 '+offset.toFixed(1)+')" stroke="'+(i===0?'#ffdc8a':'#78afaf')+'" opacity="'+(i===0?1:.48-Math.abs(i)*.06)+'" stroke-width="'+(i===0?2:1)+'"/>';
    }
    return '<svg aria-hidden="true" viewBox="0 0 900 200" preserveAspectRatio="none">'+ink+
      '<path d="'+river+'V201H-60Z" fill="#0b2429"/>'+water+'</svg>';
  }
  function mount(host,path){
    const sheet=host.querySelector('.riverScroll'),read=host.querySelector('.tome[href*="river="]');
    const stops=Annals.river;
    // Vary the city pictograms on this schematic. These are decorative,
    // not reconstructions of contemporary buildings.
    sheet.innerHTML='<div class="scrollMast"><h3>江行六泊</h3><span>点一处江岸，读一句原文</span><div class="turnRiver" role="group" aria-label="选择读法"><button data-order="water">顺江读</button><button data-order="book">按回读</button></div></div>'+
      '<div class="scrollLandscape" role="group" aria-label="沿江六站示意，左右键切换">'+panorama()+
      names.map((name,i)=>'<button class="mooring" style="--berth:'+heights[i]/2+'%" data-moor="'+i+'"><img alt="" src="'+Mountains.source(i===2?1:i===5?0:Mountains.mini[stops[i][1]])+'"><i></i><strong>'+name+'</strong><small></small></button>').join('')+'</div>'+
      '<div class="wharf"><div class="wharfPoem" aria-live="polite" aria-atomic="true"></div><div class="wharfLinks"><button class="previewNext"></button><a class="ashore"></a><a class="board"></a></div></div>';
    const get=s=>sheet.querySelector(s),pins=[...sheet.querySelectorAll('.mooring')];
    let current,book,saved;
    function choose(id,order){
      current=id;book=order;
      const [year,place,,,ref,line]=stops[id];
      const url=path+'#'+route(id,book),here=saved?.id===id&&saved.book===book;
      const leg=Voyage.step(stops,id,book);
      get('[data-order=book]').setAttribute('aria-pressed',book);
      get('[data-order=water]').setAttribute('aria-pressed',!book);
      pins.forEach((pin,i)=>{
        pin.setAttribute('aria-pressed',i===id);
        pin.querySelector('small').textContent=book?'第'+Voyage.ref(stops[i])+'回':stops[i][0]+' 年';
        pin.setAttribute('aria-label',names[i]+'，'+pin.querySelector('small').textContent+(i===saved?.id?'，上次停靠':''));
        pin.classList.toggle('moored',i===saved?.id);
      });
      get('.wharfPoem').innerHTML='<span>'+names[id]+'　·　第 '+Voyage.ref(stops[id])+' 回</span>'+
        '<a href="'+url+'&read='+ref+'" aria-label="读原著第'+ref.split('.')[0]+'回第'+ref.split('.')[1]+'段">「'+line+'」 ↗</a>';
      const shore=get('.ashore'),board=get('.board');
      shore.href=path+'#world='+year+'&at='+place+'&port='+id+(book?'b':'');
      shore.textContent='看四邻 ↗';
      board.href=url;
      board.textContent=(here?'续行':leg.there?'登船':'读终章')+' · '+names[id]+' →';
      const next=get('.previewNext');
      next.textContent=(leg.there?'下站':'回到')+' · '+names[leg.next??Voyage.order(book)[0]]+' ›';
      next.onclick=()=>choose(leg.next??Voyage.order(book)[0],book);
      board.title=leg.there?'下一站 · '+names[leg.next]:'终点 · 再读开篇';
    }
    function refresh(){
      saved=previous();
      const life=host.querySelector('.tome[href*="life="]');
      let last;
      try{last=localStorage.getItem('atlas-life')}catch{}
      const index=/^(?:[1-9]|1[0-6])$/.test(last)?+last:0;
      life.href=path+'#life='+index;
      life.querySelector('small').textContent=index?'续读 · '+Annals.life[index][2]:'十七站 · 从桃园到白帝';
      read.href=path+'#'+route(saved?.id??0,!!saved?.book);
      read.querySelector('small').textContent=saved?'续行 · '+names[saved.id]+' · '+(saved.book?'按回读':'顺江读'):'沿长江 · 顺流六站';
      if(saved)choose(saved.id,saved.book);
      else choose(3,false);
    }
    for(const [i,pin] of pins.entries()){
      pin.onclick=()=>choose(i,book);
      pin.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        const next=e.key==='Home'?0:e.key==='End'?5:(i+(e.key==='ArrowRight'?1:5))%6;
        pins[next].focus({preventScroll:true});choose(next,book);
      };
    }
    get('[data-order=book]').onclick=()=>choose(current,true);
    get('[data-order=water]').onclick=()=>choose(current,false);
    refresh();
    host.refreshRiver=refresh;
  }
  root.RiverScroll={mount};
})(globalThis);
