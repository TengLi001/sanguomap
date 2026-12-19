(function(root){
  'use strict';
  function create(catalog,course,events,historyByYear){
    const date=y=>'<div class="meta"><i></i>公元 <b>'+y+'</b> 年<button class="annualLink" data-act="timeline">编年表 ⌄</button></div>';
    const button=(actor,copy=actor.name)=>'<button class="personInk" data-actor="'+actor.name+'">'+copy+'</button>';
    const markers=list=>list.map(a=>'<button data-actor="'+a.name+'">'+a.name+'</button>').join('');
    function overview(year,count){
      const entry=historyByYear.get(year),{actors}=catalog.get(year);
      const later=course.nearest(year),hasSame=later.year===year;
      const heading=entry.title;
      let summary=entry.summary;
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
      for(const a of actors)summary=summary.replace(a.name,button(a));
      return date(year)+'<h1 class="plain">'+heading+'</h1><p>'+summary+'</p>'+
        '<div class="actions overviewActions"><button class="primary" data-turn="'+later.key+'" title="'+later.year+' 年 · '+later.heading+'">'+
        (hasSame?'读大势':'大势 · '+later.year+' 年')+'　→</button><button data-act="events">'+(count?'纪事 · '+count:'史事与出处')+'</button></div>';
    }
    function actorPage(a){
      const {name,year,where,id}=a;
      const entry=historyByYear.get(year);
      const place=where?'<button data-city="'+id+'">'+where+' ↗</button>':'<span>交趾 · 底图以南</span>';
      const companions=catalog.get(year).actors.filter(p=>p!==a);
      const inText=companions.filter(p=>a.note.includes(p.name));
      const outside=companions.filter(p=>!inText.includes(p));
      let note=a.note;
      for(const actor of inText)note=note.replace(actor.name,button(actor));
      const others=outside.length?'<div class="yearCast"><span class="actorOther">同年</span>'+markers(outside)+'</div>':'';
      const same=events.filter(e=>e.year===year&&e.figures.includes(name));
      const path=catalog.people.get(name);
      const position=path.indexOf(a),previous=path[position-1],next=path[position+1];
      const tip=next||previous;
      const direction=tip?'<button class="actorNext" data-another-year="'+tip.year+'">'+
        (next?'后来':'此前')+'　'+tip.year+' · '+tip.action+' '+(next?'→':'↖')+'</button>':'';
      return '<button class="actorBack" data-actor-back>← '+year+' 年　<span>'+entry.title+'</span></button>'+
        '<h1 tabindex="-1" class="actorHeading">'+name+'<small>'+a.action+'</small></h1>'+
        '<div class="actorMeta">史事所涉地点　'+place+'</div><p>'+note+'</p>'+others+
        '<div class="actorChoices">'+
          (same.length?'<button class="starBridge" data-actor-scenes>演义中的'+name+'　↗</button>':'')+
          '<button data-act="events">纪事与出处</button></div>'+direction;
    }
    return {overview,actorPage};
  }
  if(typeof module==='object')module.exports={create};
  else root.YearReading={create};
})(globalThis);
