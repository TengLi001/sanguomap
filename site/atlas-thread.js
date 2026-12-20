// A year is a context, never enough evidence to place a person in a scene.
// Keep the action, the novel's group, and the historical site separate.
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./stars-journey'),require('./chronicle-voices'));
  else root.AtlasThread=factory(root.StarJourney,root.ChronicleVoices);
})(globalThis,function(journey,voices){
  'use strict';
  // A few editorial choices when an action spans several places or moments.
  // Everything else is looked up by a witnessed role and place or a paired reading.
  const pick={
    '184张角':'banner','192王允':'carriage','192吕布':'carriage','196曹操':'capital',
    '198吕布':'plead','198曹操':'plead','200袁绍':'nightwarning',
    '208曹操':'sails','208周瑜':'wake','219关羽':'courtesy','219吕蒙':'homemail',
    '220曹操':'luoyang','223刘备':'trust','234诸葛亮':'wind','239曹叡':'child',
    '239司马懿':'remember','254司马师':'beg','260曹髦':'southgate','263姜维':'dustgate',
    '263刘禅':'north','280孙皓':'loose'
  };
  // These readers share a paragraph, with a different line in view. The
  // chapter's only star selection is a different person's death.
  const related={
    '191袁绍':'e031','191韩馥':'e031','196汉献帝':'e054','196吕布':'e055',
    '203袁谭':'e111','215孙权':'e225','234司马懿':'e366',
    '256姜维':'e390','256邓艾':'e390'
  };
  const paragraphs={
    '224曹丕':['86.23','望見江南一帶皆是連城','雾散以后'],
    '224徐盛':['86.23','原來徐盛束縛蘆葦為人','假城楼上的人']
  };
  function create(model,events,places,annual){
    const locate=journey.geography(events,places);
    const byEvent=new Map(events.map(e=>[e.id,e]));
    const readings=new Map();
    for(const {key,sides} of voices.byPage.values())sides.forEach(([scene,name],i)=>{
      readings.set(scene+'/'+name,key+'-'+i);
    });
    function anchor(s,g){
      const {city,approx}=locate(s,g);
      const context=byEvent.get(s.event);
      return {scene:s,g,city,approx,context,physical:journey.physical(g)&&!s.recalled,reported:journey.reported(g)};
    }
    // A town can open the role whose own group was placed there. A name
    // named by the event, a quotation or a recollection alone is not a pin.
    function readersAt(e,id=e.locationId){
      const roles=new Map();
      for(const scene of model?.years.get(e.year)||[]){
        if(scene.recalled||scene.event!==e.id)continue;
        for(const g of scene.groups){
          if(!journey.physical(g)||g.place.includes('追叙'))continue;
          const {city,approx}=anchor(scene,g);
          if(approx||city.id!==id)continue;
          for(const who of g.ids){
            const name=model.people.get(who)?.name;
            if(name&&scene.roles.get(who)===g&&e.figures.includes(name)&&!roles.has(name))
              roles.set(name,{scene,who,name,ref:g.ref});
          }
        }
      }
      return [...roles.values()];
    }
    function fromActor(actor){
      const {year,name}=actor,code=year+name;
      if(paragraphs[code]){
        const [ref,quote,title]=paragraphs[code];
        return {kind:'passage',ref,quote,title};
      }
      const who=model?.byName.get(name);
      const scenes=who?model.years.get(year)||[]:[];
      const candidates=[];
      for(const s of scenes){
        const group=s.roles.get(who);
        if(!group||s.recalled||!journey.physical(group)||group.place.includes('追叙'))continue;
        const moment=anchor(s,group);
        if((actor.regional||actor.multiple)&&(moment.approx||moment.city.id!==actor.id))continue;
        const voice=readings.get(s.id+'/'+name);
        const score=pick[code]===s.id?8:!moment.approx&&moment.city.id===actor.id?4:voice?2:0;
        if(score)candidates.push({...moment,voice,score,who,kind:'scene',title:s.title,ref:group.ref});
      }
      const best=candidates.sort((a,b)=>b.score-a.score||Number(!!b.voice)-Number(!!a.voice))[0];
      if(best)return best;
      const options=events.filter(e=>e.year===year&&e.figures.includes(name)&&(!actor.regional||e.locationId===actor.id));
      const event=options.find(e=>e.id===related[code])||options.find(e=>e.locationId===actor.id)||
        (actor.where&&options.find(e=>e.title.includes(actor.where)||e.summary.includes(actor.where)));
      if(event)return {kind:'event',title:event.title,event,where:places.find(p=>p.id===event.locationId)?.name.split('（')[0]};
      return null;
    }
    function route(result){
      if(result?.kind!=='scene')return;
      const params=new URLSearchParams({stars:result.scene.id});
      if(result.voice)params.set('voices',result.voice);
      else params.set('follow',result.who);
      return params;
    }
    // Other independently located scenes of this event can be read from
    // the same map. Prefer the very same paragraph, never infer a route.
    function beside(year,ref,event,here,shown=[]){
      const result=[],used=new Set([here.id]);
      for(const s of model.years.get(year)||[]){
        if(s.recalled||s.event!==event)continue;
        for(const g of s.groups){
          if(!journey.physical(g)||g.place?.includes('追叙'))continue;
          const a=anchor(s,g);
          if(!a.approx&&a.city.id!==here.id&&a.city.name!==here.name)
            result.push({s,g,a,same:g.ref===ref});
        }
      }
      const sites=[],names=new Set(shown);
      for(const {s,g,a,same} of result.sort((l,r)=>Number(r.same)-Number(l.same))){
        const p=a.city;
        if(used.has(p.id)||sites.length>=2||Math.abs(p.lng-here.lng)+Math.abs(p.lat-here.lat)<.045)continue;
        const id=g.ids.find(id=>s.id==='news'&&id==='liu')||g.ids[0];
        if(!id||s.roles.get(id)!==g)continue;
        const name=model.people.get(id).name;
        if(names.has(name))continue;
        names.add(name);
        sites.push({id:p.id,where:p.name,same,actors:[{name,related:s.id,role:id,action:s.title}]});
        used.add(p.id);
      }
      return sites;
    }
    function moment(key,focus){
      const s=model?.byId.get(key);
      // Retrospective interludes are filed with a chapter, not dated by it.
      if(!s||s.recalled)return null;
      const who=s.roles.has(focus)?focus:s.roles.keys().next().value;
      const group=s.roles.get(who);
      const at=anchor(s,group);
      const name=model.people.get(who).name;
      const peers=[...s.roles.keys()].map(id=>({id,name:model.people.get(id).name}));
      // A person mentioned or remembered can share a paragraph with a
      // witness. The marker belongs to the witness alone. Require one place
      // in this scene and paragraph, never infer travel between two mentions.
      let certainty=at.physical&&!at.approx?'scene':'event';
      let city=at.city,witness=null,annualPoint=null;
      if(certainty==='event'&&(!at.physical||s.year!==at.context.year)){
        const candidates=[];
        for(const g of s.groups){
          if(g===group||g.ref!==group.ref)continue;
          const other=anchor(s,g);
          const id=g.ids.find(id=>s.roles.get(id)===g);
          if(id&&other.physical&&!other.approx)candidates.push({city:other.city,id,name:model.people.get(id).name});
        }
        if(new Set(candidates.map(p=>p.city.id)).size===1){
          witness=candidates[0];city=witness.city;certainty='passage';
        }
      }
      if(certainty==='event'&&s.year!==at.context.year){
        const sameYear=annual?.find(s.year,name);
        if(sameYear?.id===city.id){certainty='annual';annualPoint=sameYear}
      }
      const later=at.context.year!==s.year;
      const marker=certainty==='scene'?{name,story:who,action:s.title}:
        witness?{name:witness.name,speaker:witness.id,action:s.title}:
        annualPoint?{name:'年图',actorName:name,action:annualPoint.action}:
        {name:later?at.context.year+' 年纪事':'纪事',event:s.event,action:at.context.title};
      const actors=[marker];
      if(certainty==='scene'&&group.kind==='meet'){
        marker.slot=group.ids.indexOf(who);
        for(const id of group.ids){
          if(id===who||s.roles.get(id)!==group)continue;
          actors.push({name:model.people.get(id).name,speaker:id,slot:group.ids.indexOf(id),action:s.title});
        }
      }
      const sites=[{id:city.id,where:city.name,actors}];
      const others=beside(s.year,group.ref,s.event,city,actors.map(p=>p.name));
      sites.push(...others.filter(p=>actors.length===1||p.same));
      return {...at,city,witness,annualPoint,who,name,peers,certainty,sites,year:s.year,ref:group.ref,title:s.title};
    }
    return {fromActor,route,anchor,moment,beside,readersAt};
  }
  return {create,pick,paragraphs};
});
