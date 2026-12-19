// A recommendation keeps the current reading, place or year. A shared
// year alone does not put a character into a scene or an invented story.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;else root.OutingGuide=api;
})(globalThis,function(){
  'use strict';
  const specials={
    207:{action:'data-v="open"',name:'隆中',title:'三顾草庐',detail:'随刘备上山，等先生醒来。',image:'grove'},
    208:{action:'data-film="letter"',name:'新野',title:'刘备何时知道荆州已降？',detail:'跟着宋忠，看降书送到了谁手里。',image:'letter'},
    219:{action:'data-film="city"',name:'荆州',title:'一封家书怎样改变军心？',detail:'从城里回到军营，听听使者怎么说。',image:'city'},
    223:{action:'data-home="open"',name:'白帝',title:'江上人家',detail:'到渡口摆一天摊。',image:'baidi-fair',source:'番外'}
  };
  function create({annual,events,places,thread,collate}){
    const town=id=>places[id]?.name.split('（')[0]||'';
    function select({year,place,suggested,local,game,actor,moment,hero,pair}){
      const stamp=(type,name,at=year)=>[at+' 年',name,type].filter(Boolean).join(' · ');
      const page=suggested&&!pair?{
        action:'data-read-episode="'+suggested.key+'"',id:suggested.id,tag:stamp(suggested.label,town(suggested.id)),
        title:suggested.title,detail:suggested.lead
      }:null;
      const special=!place&&!actor&&!hero&&!moment&&!pair&&specials[year];
      const other=page||(special&&{...special,tag:stamp(special.source||'演义',special.name)})||null;
      if(game&&!(local&&place&&local.location===place&&game.place!==place)){
        return [{action:'data-play-story="'+game.id+'"',tag:stamp('演义互动',game.town,game.year),
          title:game.name,image:game.image,detail:game.description},other].filter(Boolean);
      }
      if(local&&!pair){
        return [{side:local,id:local.location,tag:stamp('虚构番外',local.locationName,local.year),
          title:local.gameTitle,detail:local.role+' · '+local.mechanic.split(' · ')[0]},other].filter(Boolean);
      }
      if(other)return [other];
      const part=(action,title,ref,quote,id)=>({action,title,id,detail:quote,
        tag:'演义 · 第 '+ref.split('.')[0]+' 回 · 第 '+ref.split('.')[1]+' 段'});
      if(hero)return [part('data-book-read="'+hero.span.ref+'"',hero.part.title,hero.span.ref,
        '从'+(hero.sample?'选中的字句':hero.name+(hero.partner?'与'+hero.partner:''))+'回到原文')];
      if(pair?.point.proofs?.length){
        const p=pair.point.proofs[0];
        return [part('data-pair-read="0"',pair.name+' · '+pair.point.title,p.ref,p.quote,place)];
      }
      if(moment)return [part('data-story-proof',moment.title,moment.ref,moment.g.quote,place)];
      const people=pair?[]:actor?[actor]:annual.get(year).actors.filter(a=>!place||a.id===place);
      for(const a of people){
        const reading=thread().fromActor(a);
        if(reading?.kind==='scene'&&(!place||place===reading.city.id)){
          return [{action:'data-person-scene="'+reading.scene.id+'" data-role="'+reading.who+'"',
            tag:stamp('演义 · 第 '+reading.ref.split('.')[0]+' 回',town(reading.city.id)),
            id:reading.city.id,title:a.name+' · '+reading.title,detail:reading.g.quote}];
        }
        if(reading?.kind==='passage'){
          return [{action:'data-ref="'+reading.ref+'"',id:a.id,tag:stamp('演义 · 第 '+reading.ref.split('.')[0]+' 回',town(a.id)),
            title:a.name+' · '+reading.title,detail:reading.quote}];
        }
        const leaf=collate(year,a.id);
        if(leaf)return [{action:'data-collate="'+leaf.id+'"',tag:stamp('史传与演义',town(a.id)),id:a.id,
          title:leaf.title,detail:'读史传引文，再回到第 '+leaf.ref.split('.')[0]+' 回。'}];
        if(reading?.kind==='event'&&(!place||place===reading.event.locationId))return [eventPage(reading.event)];
      }
      function eventPage(e){
        return {action:'data-event="'+e.id+'"',tag:stamp('演义纪事',town(e.locationId)),
          title:e.title,detail:e.figures.join('、'),id:e.locationId};
      }
      if(!actor&&!pair){
        const e=events.filter(e=>e.year===year&&(!place||e.locationId===place)).sort((a,b)=>b.importance-a.importance)[0];
        if(e)return [eventPage(e)];
      }
      if(!actor&&people.length){
        const a=people[0];
        return [{action:'data-actor="'+a.name+'"',tag:stamp('史事',a.where),title:a.name+' · '+a.action,detail:a.note,id:a.id}];
      }
      if(place)return [{action:'data-city="'+place+'"',tag:stamp('地志',town(place)),id:place,
        title:'走读'+town(place),detail:'从这里看历年史事与原著。'}];
      return [{action:'data-act="events"',tag:stamp('编年与出处'),title:'回看本年史事',detail:annual.get(year).actors.map(a=>a.name+' · '+a.action).join('　')}];
    }
    return {select};
  }
  function groups(all,year,place){
    const near=all.filter(g=>g.year===year);
    if(!near.length||near.length===all.length)return [];
    if(place){
      const here=g=>(g.place||g.location)===place;
      near.sort((a,b)=>Number(here(b))-Number(here(a)));
    }
    return [{label:year+' 年',items:near},{label:'全部',items:all}];
  }
  return {create,groups};
});
