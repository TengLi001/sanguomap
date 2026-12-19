// A plate depicts the scene in the novel. Only the terrain above it
// uses map coordinates. A change of reader never pans a boat to a city.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.RiverPlate=api;
})(globalThis,function(){
  'use strict';
  const plates={
    sails:{
      id:'sails',part:'caihe-executed-fireboats-depart',year:208,art:'riverwatch',
      places:[['chibi','纪事'],['sanjiangkou','导读']],
      voice:'fire',caption:'隔江望帆',summary:'曹营隔江望见黄盖的帆船。船与水寨的距离仅作示意。',
      roles:[
        {id:'cao',name:'曹操',at:'中军',ref:'49.33',line:'操在中軍遙望隔江',target:[519,187]},
        {id:'gai',name:'黄盖',at:'火船',ref:'49.32',line:'黃蓋在第三隻火船上',target:[1035,388]}
      ]
    },
    fog:{
      id:'fog',part:'fog-arrows-on-both-sides',year:208,art:'watercamp',
      places:[['sanjiangkou','纪事'],['chibi','导读']],
      caption:'江雾两端',summary:'诸葛亮与鲁肃同舟。隔着江雾，曹营听见船上鼓声。点船可试着调船受箭。',
      pair:'同一江雾',game:'oars',study:'arrows',
      roles:[
        {id:'liang',name:'诸葛亮',at:'船中',ref:'46.8',
          note:'孔明让船上一齐擂鼓。他料定雾越重，曹操越不敢派人出寨。'},
        {id:'su',name:'鲁肃',at:'同舟',ref:'46.8',line:'倘曹兵齊出，如之奈何？',
          note:'船已靠近水寨，孔明又让人擂鼓。鲁肃担心曹军冲出来，船就难以脱身。'},
        {id:'cao',name:'曹操',at:'水寨',ref:'46.9',
          note:'听见鼓声，却看不清来船。曹操担心有埋伏，命弓弩手隔雾放箭。'}
      ]
    }
  };
  function select(hero,moment,voices,pairs){
    const scene=hero?.staging?.scene||moment?.scene;
    const item=plates[scene?.id];
    if(!item||item.year!==scene.year||scene.recalled)return null;
    if(hero&&(!hero.land||hero.geography?.page||hero.part.id!==item.part||hero.period.year!==item.year))return null;
    const active=item.roles.find(r=>r.id===(hero?.who||moment?.who));
    if(!active||hero&&hero.span.ref!==active.ref)return null;
    const readers=hero?.partner?hero.names?.map((n,i)=>item.roles.find(r=>r.name===n&&hero.spans?.[i]?.ref===r.ref)):null;
    if(hero?.partner&&(!hero.pairStage?.exact||readers?.length!==2||readers[0]!==active||readers[1]?.name!==hero.partner))return null;
    for(const r of item.roles){
      const g=scene.roles.get(r.id);
      if(g?.ref!==r.ref||!['solo','meet'].includes(g.kind)||r.line&&!g.quote.includes(r.line))return null;
      if(hero&&!hero.staging.groups.some(a=>a.g===g&&a.people.some(p=>p.role===r.id)))return null;
    }
    const speaker=voices?.byPage.get(item.voice)?.sides.find(([id,n])=>id===item.id&&n===active.name);
    // Use the subject's own words from the existing two-sided reading,
    // even where two characters share the same group and paragraph.
    const pane=item.pair&&pairs?.find(p=>p.title===item.pair)?.panes.find(p=>
      p.scene===scene&&p.id===active.id&&p.ref===active.ref);
    const line=active.line||pane?.quote;
    if(!line)return null;
    return {item,active,readers,line,note:speaker?.[3]||active.note};
  }
  function map(view,places){
    if(!view)return null;
    const {item}=view;
    return {year:item.year,sourceLabel:'战事与导读',regional:true,plate:true,focusSite:item.places[0][0],
      sites:item.places.map(([id,where])=>({id,where:places[id].name,
        actors:[{name:where,action:places[id].name+' · 地点纪事',bookPlace:id}]}))};
  }
  // Same hull, camera and sheaves as the game. The river here is a
  // still illustration, with only the sound marks moving towards camp.
  function drawBoat(page){
    const b=document.createElement('button');
    b.dataset.playStory='oars';b.className='plateBoat';
    b.setAttribute('aria-label','草船借箭 · 试着调船受箭');
    b.innerHTML='<canvas width="1080" height="450" aria-hidden="true"></canvas><span>试着调船 ↗</span>';
    page.appendChild(b);
    const c=b.querySelector('canvas').getContext('2d');
    c.translate(540,330);c.scale(244,244);
    c.fillStyle='#00192993';
    c.beginPath();c.ellipse(0,.07,1.8,.29,0,0,Math.PI*2);c.fill();
    c.lineWidth=.009;
    for(let i=0;i<48;i++){
      const t=i*2.399,x=Math.cos(t)*(1.71+i%3*.088),y=Math.sin(t)*(.28+i%5*.039)+.05;
      c.strokeStyle=i%2?'#aed9d259':'#a0c5e698';
      c.beginPath();c.moveTo(x,y);c.lineTo(x+.15,y+.008*Math.cos(t));c.stroke();
    }
    globalThis.OarsBoat.paint(c,0,[[],[]]);
    c.globalCompositeOperation='source-atop';
    const shade=c.createLinearGradient(0,-1,0,.25);
    shade.addColorStop(0,'#c6dbe22b');shade.addColorStop(.46,'#2e50621a');shade.addColorStop(1,'#0a2235ad');
    c.fillStyle=shade;c.fillRect(-2.5,-1.35,5,2);
  }
  function drum(){
    return [0,1,2].map(i=>'<path class="plateDrum" style="--beat:'+i+'" d="M'+(871-i*67)+','+(365-i*39)+
      ' Q975,'+(318-i*56)+' '+(1079+i*67)+','+(365-i*39)+'"/>').join('');
  }
  function draw(host,view,picture){
    const visible=!!view;
    document.body.classList.toggle('readingPlate',visible);
    host.hidden=!visible;
    if(!visible){
      if(host.firstChild){host.replaceChildren();delete host.dataset.plate}
      return;
    }
    const {item,active,readers}=view;
    if(host.dataset.plate!==item.id){
      host.dataset.plate=item.id;
      host.setAttribute('aria-label',item.summary);
      const pins=item.roles.map(r=>'<button data-plate-role="'+r.id+'"><b>'+r.name+'</b><span>'+r.at+'</span></button>').join('');
      host.innerHTML='<div class="platePage"><img alt="" aria-hidden="true">'+
        '<svg aria-hidden="true" viewBox="0 0 1961 802" preserveAspectRatio="xMidYMid slice"></svg>'+pins+
        '<p class="plateCaption">'+item.caption+'　·　演义示意</p></div>';
      host.querySelector('img').src=picture(item.art);
      if(item.game==='oars')drawBoat(host.firstChild);
    }
    const svg=host.querySelector('svg');
    for(const r of item.roles){
      const el=host.querySelector('[data-plate-role="'+r.id+'"]'),here=readers?readers.includes(r):r===active;
      el.setAttribute('aria-current',String(here));
      el.setAttribute('aria-label',(here?'读原句':'换到')+' · '+r.name+' · '+r.at+' · 第 '+r.ref.split('.')[1]+' 段');
    }
    if(svg.dataset.id===active.id)return;
    svg.dataset.id=active.id;
    if(item.id==='fog'){
      svg.innerHTML=drum();
      return;
    }
    const [x,y]=active.target,other=item.roles.find(r=>r!==active),[u,v]=other.target;
    svg.innerHTML='<path class="plateSight" pathLength="1" d="M'+x+','+y+' L'+u+','+v+'"/>'+
      '<circle class="plateHere" cx="'+x+'" cy="'+y+'" r="14"/>'+
      '<path class="plateLight" pathLength="1" d="M'+x+','+y+' L'+u+','+v+'"/>';
  }
  return {plates,select,draw,map};
});
