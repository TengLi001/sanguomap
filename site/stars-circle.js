// A separate lens on the same book. Only a shared 'meet' paragraph creates a spoke.
window.StarCircle=function({model,modal,save,closePanel,text,read,locate,choose,popup,readPair}){
  const shell=modal.querySelector('.starShell'),view=document.createElement('section');
  view.className='starCircle';view.setAttribute('aria-label','人物交游图');
  const who=id=>model.people.get(id),name=id=>text(who(id).name);
  const pageSize=8;
  let center='',peers=[],selected=0,position=0;
  const current=()=>peers[selected]?.items[position];
  function open(id,peer,scene){
    if(!who(id))return;
    closePanel();center=id;peers=model.circle(id);
    const k=peers.findIndex(row=>row.peer===peer);
    const here=peers.findIndex(row=>row.items.some(a=>a.scene===scene));
    selected=k>=0?k:Math.max(0,here);
    position=Math.max(0,peers[selected]?.items.findIndex(a=>a.scene===scene)??0);
    shell.classList.add('circleOpen');shell.append(view);
    render();
  }
  function close(){center='';peers=[];view.remove();shell.classList.remove('circleOpen')}
  function advance(step){
    const next=position+step;
    if(!peers[selected]?.items[next])return;
    position=next;render('[data-time="'+position+'"]');
  }
  function stories(id){
    const story=model.bonds.get(id);
    if(!story){
      const rank=b=>[b.a,b.b].includes(center)?1:0;
      const rows=[...model.bonds.values()].sort((a,b)=>rank(b)-rank(a));
      const pair=peers[selected],bridge=pair?.items.length>1?'<button class="starRow" data-rpath="meet" data-rid="'+[center,pair.peer].sort().join('-')+'" data-rindex="'+position+'">初见与别离<span>'+name(center)+' · '+name(pair.peer)+' ↗</span></button>':'';
      popup('人物小传 · 相逢与别后',bridge+'<div class="bondList"></div>');
      const current=rows.filter(rank);
      return AtlasChoices.mount(modal.querySelector('.bondList'),{items:rows,placeholder:'查姓名、篇名或关系',size:4,
        groups:[{label:center?name(center):'本传',items:current},{label:'全部',items:rows}],
        key:b=>[name(b.a),name(b.b),b.kind,b.title].join(' '),
        row:b=>'<button class="starRow trailOption" data-bond="'+b.id+'"><div>'+text(b.title)+'<small>'+name(b.a)+' 与 '+name(b.b)+'　·　'+text(b.kind)+'</small></div><span>'+b.chain.length+' 幕 ↗</span></button>'});
    }
    const {a,b,chain,beats,title,note,kind}=story;
    const encounters=model.circle(a).find(x=>x.peer===b)?.items||[];
    const n=Math.max(0,encounters.findIndex(x=>x.scene===current()?.scene));
    const link=encounters.length>1?'<button class="starRow" data-rpath="meet" data-rid="'+story.id+'" data-rindex="'+n+'">初见与别离<span>同场 '+encounters.length+' 幕 ↗</span></button>':'';
    popup(title,'<small>'+name(a)+' 与 '+name(b)+'　·　'+text(kind)+'</small><p>'+text(note)+'</p>'+link+
      chain.map((s,i)=>{
        const here=s.roles.get(a),there=s.roles.get(b),same=here?.kind==='meet'&&here===there;
        return '<button class="starRow trailOption" data-life="'+s.id+'"><div>'+s.year+'　'+text(s.title)+'<small>'+text(beats[i])+'　·　'+(same?'同场':[a,b].filter(k=>s.roles.has(k)).map(k=>name(k)+' '+StarBook.kinds[s.roles.get(k).kind]).join('、'))+'</small></div><span>星图 ↗</span></button>';
      }).join('')+'<button class="starRow" data-bond="">← 全部人物小传</button>');
  }
  function render(focus){
    const row=peers[selected],item=current();
    const page=Math.floor(selected/pageSize),pages=Math.ceil(peers.length/pageSize);
    const group=peers.slice(page*pageSize,page*pageSize+pageSize);
    const coords=group.map((_,i)=>{
      const a=(i/group.length)*Math.PI*2-(group.length===2?0:Math.PI/2);
      return [50+39*Math.cos(a),48+38*Math.sin(a)];
    });
    const wires=coords.map(([x,y],i)=>{
      const active=row===group[i];
      const d='M50 48 Q'+((x+50)/2+(y-48)*.16)+' '+((y+48)/2-(x-50)*.16)+' '+x+' '+y;
      return '<path d="'+d+'" class="'+(active?'lit':'')+'" vector-effect="non-scaling-stroke"/>';
    }).join('');
    const nodes=group.map(({peer,items},i)=>{
      const [x,y]=coords[i],index=i+pageSize*page;
      return '<button class="arcNode" data-companion="'+peer+'" aria-pressed="'+(index===selected)+'" style="--light:'+who(peer).color+';left:'+x+'%;top:'+y+'%"><i></i><b>'+name(peer)+'</b><small>'+items.length+' 幕</small></button>';
    }).join('');
    const wheel='<div class="circleRight"><div class="circlePlot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+wires+'</svg>'+nodes+
      '<button class="arcHub" data-pick style="--light:'+who(center).color+'" aria-label="更换中心人物，当前'+name(center)+'">'+name(center)+'</button></div>'+
      '<div class="circlePager">'+(pages>1?'<button data-page="-1" aria-label="上一组人物">←</button>':'')+
      '<span>同场 '+peers.length+' 人'+(pages>1?'　·　第 '+(page+1)+' / '+pages+' 组':'')+'</span>'+
      (pages>1?'<button data-page="1" aria-label="下一组人物">→</button>':'')+'</div></div>';
    const storyId=[center,row?.peer].sort().join('-'),bond=model.bonds.get(storyId);
    const shortcut='<button class="arcBio" data-story="'+(bond?storyId:'')+'">'+(bond?text(bond.kind)+' · '+text(bond.title):'人物小传')+' ↗</button>';
    const about='<div class="arcAbout"><span>人物交游</span><small>仅计选段中的同场</small></div>';
    let story='<h2>'+name(center)+'</h2><p>现有选段还没有记下与其他收录人物同场的片段。可以先读个人往事。</p><button data-lone>读'+name(center)+'的往事 ↗</button>';
    if(item){
      const {scene:s,group:g}=item;
      const start=row.items[0].scene.year,end=row.items.at(-1).scene.year;
      story='<h2>'+name(center)+'<em>与</em>'+name(row.peer)+'</h2>'+
        '<div class="arcYears">'+start+(end===start?'':' — '+end)+' 年　·　同场 '+row.items.length+' 幕</div>'+
        '<div aria-live="polite"><h3><button data-locate aria-label="在星图定位此幕">'+s.year+' 年　'+text(s.title)+' ↗</button></h3><p>'+text(s.note)+'</p></div>'+
        '<div class="arcActions"><button data-evidence>第 '+g.ref.split('.')[0]+' 回 · 原段 ↗</button><button data-read-both>沿图合读 ↗</button></div>'+
        '<button data-recenter>以'+name(row.peer)+'为中心　⇄</button>';
    }
    const timeline=row?'<div class="arcFoot"><button data-back aria-label="前一次同场" '+(!position?'disabled':'')+'>←</button><div class="arcTimes">'+
      row.items.map(({scene:s},i)=>'<button data-time="'+i+'" aria-current="'+(i===position)+'"><b>'+s.year+'</b><small>'+text(s.title)+'</small></button>').join('')+
      '</div><button data-forward aria-label="后一次同场" '+(position===row.items.length-1?'disabled':'')+'>→</button></div>':'';
    view.innerHTML='<article>'+about+shortcut+story+'</article>'+wheel+timeline;
    if(item){
      const el=view.querySelector('[aria-current=true]'),rail=el.parentElement;
      rail.scrollLeft=el.offsetLeft-(rail.clientWidth-el.offsetWidth)/2;
    }
    if(focus)view.querySelector(focus)?.focus({preventScroll:true});
    save();
  }
  view.onclick=e=>{
    e.stopPropagation();const button=e.target.closest('button');if(!button)return;
    const d=button.dataset;
    if('story'in d)return stories(d.story);
    if(d.companion){selected=peers.findIndex(r=>r.peer===d.companion);position=0;render('[data-companion="'+d.companion+'"]')}
    if(d.page){
      const pages=Math.ceil(peers.length/pageSize);
      selected=((Math.floor(selected/pageSize)+Number(d.page)+pages)%pages)*pageSize;
      position=0;render('[data-page="'+d.page+'"]');
    }
    if('pick'in d)return choose();
    if('recenter'in d)return open(peers[selected].peer,center,current().scene);
    if('lone'in d)return locate(model.list(center)[0]);
    if('readBoth'in d)return readPair(center,peers[selected].peer,current().scene);
    if('locate'in d)return locate(current().scene);
    if('evidence'in d)return read(current().group,current().scene);
    if('back'in d)return advance(-1);
    if('forward'in d)return advance(1);
    if('time'in d){position=Number(d.time);render('[data-time="'+position+'"]')}
  };
  return {open,close,advance,stories,get active(){return !!center},
    route:()=>center?'&circle='+center+(current()?'&withstar='+peers[selected].peer+'&meeting='+current().scene.id:''):''};
};
