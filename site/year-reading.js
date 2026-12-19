(function(root){
  'use strict';
  function create(catalog,course,thread,historyByYear,references){
    const date=y=>'<div class="meta"><i></i>公元 <b>'+y+'</b> 年<button class="annualLink" data-act="timeline">编年表 ⌄</button></div>';
    const button=(actor,copy=actor.name)=>'<button class="personInk" data-actor="'+actor.name+'">'+copy+'</button>';
    function withNames(year,summary){
      for(const a of catalog.get(year).actors)summary=summary.replace(a.name,button(a));
      return summary;
    }
    function narrative(year){
      let summary=historyByYear.get(year).summary;
      if(year===185)summary=summary.replace('朝廷派','汉廷派');
      if(year===190)summary=summary.replace('天子和百姓','天子和洛阳百姓');
      if(year===196||year===216)summary=summary.replace('献帝','汉献帝');
      if(year===207)summary=summary.replace('曹军','曹操率军');
      if(year===214)summary+='关羽则留守荆州。';
      if(year===267)summary=summary.replace('晋武帝','晋武帝司马炎');
      if(year===275)summary='晋改元咸宁。洛阳人遭逢大疫，史书记载死者以万计。';
      if(year===224)summary='曹丕率水军经寿春到广陵。徐盛沿江布下疑城，江水又涨，魏军未能渡江。';
      if(year===208)summary='秋，刘琮降曹，刘备经长坂退往夏口。冬，周瑜等人与刘备合力，在赤壁击退曹操。江陵仍由曹仁把守。';
      if(year===219)summary='春，夏侯渊战死，曹操随后退出汉中。秋，关羽围樊。冬，吕蒙进入江陵。图中版图取冬季局势。';
      return withNames(year,summary);
    }
    function overview(year,count){
      const heading=historyByYear.get(year).title,summary=narrative(year);
      const later=course.nearest(year),hasSame=later.year===year;
      return date(year)+'<h1 class="plain">'+heading+'</h1><p>'+summary+'</p>'+
        '<div class="actions overviewActions"><button class="primary" data-turn="'+later.key+'" title="'+later.year+' 年 · '+later.heading+'">'+
        (hasSame?'读大势':'大势 · '+later.year+' 年')+'　→</button><button data-act="events">'+(count?'纪事 · '+count:'史事与出处')+'</button></div>';
    }
    function actorPage(a,from){
      const {name,year,where,id}=a;
      const entry=historyByYear.get(year);
      const place=where?'<button data-city="'+id+'">'+where+' ↗</button>':'<span>交趾 · 底图以南</span>';
      const companions=catalog.get(year).actors.filter(p=>p!==a);
      const inText=companions.filter(p=>a.note.includes(p.name));
      let note=a.note;
      for(const actor of inText)note=note.replace(actor.name,button(actor));
      const count=references.count(name);
      const refs=count?'<button class="actorBooks" data-refs="'+references.token([name])+'">英雄如星 · 原著 '+count+' 段 ↗</button>':'<span>英雄如星</span>';
      const result=thread().fromActor(a);
      const bridge=result?'<button class="starBridge" data-actor-scenes>'+(
        result.kind==='scene'?'演义 · '+result.title:
        result.kind==='passage'?'第 '+result.ref.split('.')[0]+' 回 · '+result.title:
        '演义纪事 · '+result.title)+'　↗</button>':'';
      const path=catalog.people.get(name);
      const position=path.indexOf(a),previous=path[position-1],next=path[position+1];
      const tip=next||previous;
      const direction=tip?'<button class="actorNext" data-another-year="'+tip.year+'">'+
        (next?'后来':'此前')+'　'+tip.year+' · '+tip.action+' '+(next?'→':'↖')+'</button>':'';
      return '<button class="actorBack" data-actor-back>← '+(from||year+' 年　<span>'+entry.title+'</span>')+'</button>'+
        '<h1 tabindex="-1" class="actorHeading">'+name+'<small>'+a.action+'</small></h1>'+
        '<div class="actorMeta">'+refs+' · '+place+'</div><p>'+note+'</p>'+
        '<div class="actorChoices">'+bridge+
          '<button data-act="events">纪事与出处</button></div>'+direction;
    }
    function scenePage(m,fromStar){
      const {year,name,city,g,scene,context,certainty,peers,who}=m;
      const entry=historyByYear.get(year),historic=catalog.find(year,name);
      const joined=historic&&thread().fromActor(historic)?.scene===scene;
      const [chapter,n]=g.ref.split('.');
      const where='<button data-city="'+city.id+'">'+city.name+' ↗</button>';
      const heading=fromStar?'<button class="actorBack returnStar" data-story-return>← 英雄如星　<span>'+scene.title+'</span></button>':
        '<button class="actorBack" data-story-star="'+who+'">← 英雄如星　<span>'+scene.title+'</span></button>';
      const role=k=>({named:'书中提及',letter:'来信',reader:'收信',memory:'被追念',echo:'回望'})[k]||'';
      const status=role(g.kind);
      const explanation=certainty==='scene'?'小说写到 '+where:'纪事关联地 '+where;
      const note=certainty==='event'?'<p class="anchorNote">'+(
        status?name+'在这段中的身份为「'+status+'」，不据此判断其所在。':
        (g.place?'原段场景为「'+g.place+'」。':'')+'星点标示「'+context.title+'」所涉地点。')+'</p>':'';
      const beside=peers.filter(p=>p.id!==who);
      let summary=scene.note.replace('点两颗星，各读一岸。','');
      for(const p of beside)summary=summary.replace(p.name,'<button class="personInk" data-story-person="'+p.id+'">'+p.name+'</button>');
      const history=joined?'<button data-story-history="'+historic.name+'">史事 · '+historic.name+historic.action+'　→</button>':
        '<button data-story-history>年图 · '+entry.title+'　→</button>';
      return heading+'<h1 tabindex="-1" class="actorHeading">'+name+'<small>演义 · '+year+' 年</small></h1>'+
        '<div class="actorMeta">'+explanation+'</div><p>'+summary+'</p>'+note+
        '<div class="actorChoices"><button class="starBridge" data-story-proof>第 '+chapter+' 回 · 第 '+n+' 段　↗</button>'+
        history+'</div>';
    }
    return {overview,narrative,withNames,actorPage,scenePage};
  }
  if(typeof module==='object')module.exports={create};
  else root.YearReading={create};
})(globalThis);
