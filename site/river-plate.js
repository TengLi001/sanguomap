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
    }
  };
  function select(hero,moment,voices){
    const scene=hero?.staging?.scene||moment?.scene;
    const item=plates[scene?.id];
    if(!item||item.year!==scene.year)return null;
    if(hero&&(!hero.land||hero.partner||hero.geography?.page||hero.part.id!==item.part||hero.period.year!==item.year))return null;
    const active=item.roles.find(r=>r.id===(hero?.who||moment?.who));
    if(!active||hero&&hero.span.ref!==active.ref)return null;
    for(const r of item.roles){
      const g=scene.roles.get(r.id);
      if(g?.ref!==r.ref||g.quote!==r.line)return null;
      if(hero&&!hero.staging.groups.some(a=>a.g===g&&a.people.some(p=>p.role===r.id)))return null;
    }
    const speaker=voices?.byPage.get(item.voice)?.sides.find(([id,n])=>id===item.id&&n===active.name);
    return {item,active,note:speaker?.[3]};
  }
  function map(view,places){
    if(!view)return null;
    const {item}=view;
    return {year:item.year,sourceLabel:'战事与导读',regional:true,plate:true,focusSite:item.places[0][0],
      sites:item.places.map(([id,where])=>({id,where:places[id].name,
        actors:[{name:where,action:places[id].name+' · 地点纪事',bookPlace:id}]}))};
  }
  function draw(host,view,picture){
    const visible=!!view;
    document.body.classList.toggle('readingPlate',visible);
    host.hidden=!visible;
    if(!visible){
      if(host.firstChild){host.replaceChildren();delete host.dataset.plate}
      return;
    }
    const {item,active}=view;
    if(host.dataset.plate!==item.id){
      host.dataset.plate=item.id;
      host.setAttribute('aria-label',item.summary);
      const pins=item.roles.map(r=>'<button data-plate-role="'+r.id+'"><b>'+r.name+'</b><span>'+r.at+'</span></button>').join('');
      host.innerHTML='<div class="platePage"><img alt="" aria-hidden="true">'+
        '<svg aria-hidden="true" viewBox="0 0 1961 802" preserveAspectRatio="xMidYMid slice"></svg>'+pins+
        '<p class="plateCaption">'+item.caption+'　·　演义示意</p></div>';
      host.querySelector('img').src=picture(item.art);
    }
    const svg=host.querySelector('svg');
    for(const r of item.roles){
      const el=host.querySelector('[data-plate-role="'+r.id+'"]'),here=r===active;
      el.setAttribute('aria-current',String(here));
      el.setAttribute('aria-label',(here?'读原句':'换到')+' · '+r.name+' · '+r.at+' · 第 '+r.ref.split('.')[1]+' 段');
    }
    if(svg.dataset.id===active.id)return;
    svg.dataset.id=active.id;
    const [x,y]=active.target,other=item.roles.find(r=>r!==active),[u,v]=other.target;
    svg.innerHTML='<path class="plateSight" pathLength="1" d="M'+x+','+y+' L'+u+','+v+'"/>'+
      '<circle class="plateHere" cx="'+x+'" cy="'+y+'" r="14"/>'+
      '<path class="plateLight" pathLength="1" d="M'+x+','+y+' L'+u+','+v+'"/>';
  }
  return {plates,select,draw,map};
});
