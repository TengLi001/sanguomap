(function(root){
  'use strict';
  function create(catalog,course,thread,historyByYear,references,cn,text,regional){
    const date=y=>'<div class="meta"><i></i>公元 <b>'+y+'</b> 年<button class="annualLink" data-act="timeline">编年表 ⌄</button></div>';
    const button=(actor,copy=actor.name)=>'<button class="personInk" '+catalog.link(actor)+'>'+copy+'</button>';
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
      if(year===209)summary=summary.replace('小说','刘备在南岸立营，改名公安。小说');
      if(year===215)summary+='孙权转兵合肥，撤军时遇袭。';
      if(year===217)summary+='同年，吕蒙接替鲁肃，屯陆口。';
      if(year===214)summary+='关羽则留守荆州。';
      if(year===267)summary=summary.replace('晋武帝','晋武帝司马炎');
      if(year===275)summary='晋改元咸宁。洛阳人遭逢大疫，史书记载死者以万计。';
      if(year===224)summary='曹丕率水军经寿春到广陵。徐盛沿江布下疑城，江水又涨，魏军未能渡江。';
      if(year===208)summary='秋，刘琮降曹，刘备经长坂退往夏口。孙权从柴桑遣周瑜等人西上。冬，两军合力，在赤壁击退曹操。江陵仍由曹仁把守。';
      if(year===219)summary='春，夏侯渊战死，曹操随后退出汉中。秋，关羽围樊。冬，吕蒙进入江陵。图中版图取冬季局势。';
      const prose=withNames(year,root.GeoSketch?.phrase(year,null,summary)||summary);
      return root.GeographicReading?.phrase(year,prose)||prose;
    }
    function overview(year,count){
      const heading=historyByYear.get(year).title,summary=narrative(year);
      const later=course.nearest(year),hasSame=later.year===year;
      const choices=catalog.get(year).actors;
      const lead=choices.find(a=>a.id===historyByYear.get(year).id)||choices[0];
      const primary=hasSame?'<button class="primary" data-turn="'+later.key+'" title="'+year+' 年 · '+later.heading+'">读大势　→</button>':
        '<button class="primary" data-year-lead="'+lead.name+'">从'+lead.name+'看　→</button>';
      return date(year)+'<h1 class="plain">'+heading+'</h1><p>'+summary+'</p>'+
        '<div class="actions overviewActions">'+primary+'<button data-act="events">'+(count?'本年纪事 · '+count:'史事与出处')+'</button></div>';
    }
    // A comparison has its own visible year and its own pointer. Do not let
    // a second year change the map unless the reader follows the citation.
    function compare(a){
      if(a.note!==a.entry[3])return null;
      const peers=catalog.people.get(a.name).filter(p=>p!==a);
      const before=peers.filter(p=>p.year<a.year);
      const after=peers.filter(p=>p.year>a.year);
      const nearby=before.at(-1)||after[0];
      return nearby?{actor:nearby,label:nearby.year<a.year?'前事':'后事'}:null;
    }
    function excerpt(a){
      const sentences=a.entry[3].match(/[^。！？]+[。！？]?/g)||[];
      const named=sentences.filter(s=>s.includes(a.name));
      const chosen=named.find(s=>a.where&&s.includes(a.where))||named[0];
      if(!chosen||/^(他|这时|随后|此时|其后|同年|当时|次年|于是)/.test(chosen))return a.entry[3];
      return chosen;
    }
    function related(a){
      const lead=compare(a);
      if(!lead)return '';
      const p=lead.actor;
      return '<button class="actorEarlier" '+catalog.link(p)+' data-at-year="'+p.year+'"><small>'+lead.label+'　'+p.year+' 年 · '+p.placeLabel+' ↗</small>'+
        '<span>'+excerpt(p)+'</span></button>';
    }
    function actorPage(a,from,track){
      const {name,year,where,id}=a;
      const entry=historyByYear.get(year);
      const sequence=track?.sameYear?.length>1;
      const place=where?'<button data-city="'+id+'">'+a.placeLabel+' ↗</button>':'<span>交趾 · 底图以南</span>';
      const ordered=sequence?'<div class="annualStops" role="group" aria-label="'+name+'同年史事">'+track.sameYear.map(p=>{
        const label=p.where+(p.actor.siteRole?'<small>'+p.actor.siteRole+'</small>':'');
        return p.actor===a?'<button aria-current="step" data-city="'+a.id+'">'+label+' ↗</button>':
          '<button data-person-stop="'+p.index+'" title="'+p.title+'" aria-label="'+p.actor.placeLabel+' · '+p.title+'">'+label+'</button>';
      }).join('<i aria-hidden="true">·</i>')+'</div>':place;
      const own=a.note!==a.entry[3];
      const sketch=root.GeoSketch?.find(year,id);
      const line=sketch?root.GeoSketch.phrase(year,id,a.note,name):own?a.note:excerpt(a);
      const prose=withNamesExcept(a,line);
      const note='<p>'+(root.GeographicReading?.forActor(a,prose)||prose)+'</p>'+(sequence?'':related(a));
      const count=references.count(name);
      const result=thread().fromActor(a);
      const view=result?.kind==='scene';
      // A scene, an exact quote or a local guide can be opened directly.
      // Otherwise keep the current map under a dated index for this name.
      const direct=result?.kind==='passage';
      const local=count&&!view&&!direct&&regional?.(a);
      const bookEntry=local?'<button class="actorHero" data-year-reading data-hero-sky data-hero="'+name+'" data-hero-year="'+year+
        '" data-hero-part="'+local.part.id+'">✦ 英雄如星 · 第 '+local.part.ch+' 回 · '+(local.at.role==='destination'?'议守'+local.at.name:local.at.name)+' ↗</button>':'';
      const picker='<button class="actorHero" data-act="bookParts">'+(view?name+'选读':'✦ 英雄如星 · 选读')+' ⌄</button>';
      const refs=!count?'':bookEntry||(direct?'<button class="actorHero" data-hero="'+name+'" data-hero-ref="'+result.ref+'">✦ 英雄如星 ↗</button>':picker);
      const study=root.Collation?.find(year,id);
      const parallel=study?.novelPlace?'<button class="starBridge" data-collate="'+study.id+'">史传与演义 · 掉头受箭 ↗</button>':'';
      const across=view&&result.city.id!==id?result.city.name.split('（')[0]+' · ':'';
      const elsewhere=result?.kind==='event'&&result.where&&result.event.locationId!==id&&!result.title.includes(result.where);
      const bridge=result?'<button class="'+(bookEntry?'actorSide':'starBridge')+'" data-actor-scenes>'+(
        view?'✦ 英雄如星 · '+across+result.title:
        result.kind==='passage'?'第 '+result.ref.split('.')[0]+' 回 · '+result.title:
        (elsewhere?'演义 · '+result.where+' · ':'演义纪事 · ')+result.title)+'　↗</button>':parallel;
      const direction=track&&!sequence&&!bridge&&!bookEntry&&!compare(a)?PersonTrack.next(track):'';
      const bookIndex=count&&!track?'<button class="actorBooks" data-refs="'+references.token([name])+'">查原著 '+count+' 段</button>':'';
      const summary=bridge||refs?'<div class="actorChoices">'+(bookEntry?refs+bridge:bridge+refs)+'</div>':'';
      const record='<button data-act="events" aria-label="'+year+' 年纪事与出处">史事 · '+year+' 年　⌄</button>';
      const head=from||year+' 年　<span>'+entry.title+'</span>';
      return '<button class="actorBack" data-actor-back>← '+head+'</button>'+
        '<h1 tabindex="-1" class="actorHeading">'+name+'<small>'+a.action+'</small></h1>'+
        '<div class="actorLocation">'+record+ordered+bookIndex+'</div>'+note+
        summary+direction;
    }
    function withNamesExcept(a,note){
      const day=catalog.get(a.year);
      for(const actor of day.subjects||day.actors){
        if(actor!==a&&(!a.regional&&!actor.regional||a.id===actor.id))note=note.replace(actor.name,button(actor));
      }
      return note;
    }
    function episodePage(m){
      const {page:p,city,year,name}=m;
      const [ch,n]=p.ref.split('.');
      const a=catalog.find(year,name,city.id);
      const match=a&&a.id===city.id&&!p.note;
      const history=match?'<button data-story-history="'+name+'">史事 · '+a.action+' →</button>':
        '<button data-story-history>'+year+' 年图 →</button>';
      const other=p.other?'<button class="personInk" data-episode-eye="'+p.other+'">换到'+p.peer+' ⇄</button>':'';
      const star=m.scene?'<button class="starBridge" data-story-star="'+m.who+'">英雄如星 · '+m.scene.title+' ↗</button>':'';
      const proof='<button class="episodeProof" data-story-proof>第 '+ch+' 回 · 第 '+n+' 段 ↗</button>';
      const place='<button data-city="'+city.id+'">'+city.name+' ↗</button>';
      const note=p.note?'<p class="anchorNote">'+p.note+'</p>':'';
      const letter=m.letter?'襄阳发信，宛城收信。消息到了新野，靠的是宋忠的口述。':'';
      const copy=p.aside?(letter||p.lead)+'<br><strong>'+name+'</strong>　'+p.aside:p.lead;
      const otherYear=p.key.startsWith('oldfriend-3-')?'<button data-episode-point="oldfriend-2-'+(p.name==='张辽'?1:0)+'">208 · 华容道 ↗</button>':
        p.key.startsWith('oldfriend-2-')?'<button data-episode-point="oldfriend-3-'+(p.name==='张辽'?0:1)+'">200 · 传令时 ↗</button>':'';
      return '<button class="actorBack" data-episode-return>← '+p.label+'　<span>'+p.part+'</span></button>'+
        '<h1 class="actorHeading" tabindex="-1">'+name+'<small>演义 · '+year+' 年</small></h1>'+
        '<div class="actorMeta">'+(m.physical?'小说写到 ':p.note?'参照地 ':'选读地点 ')+place+' · '+proof+'</div>'+
        '<p>'+copy+(other?'　'+other:'')+'</p>'+note+
        '<div class="actorChoices">'+(otherYear||star)+history+'</div>';
    }
    function scenePage(m,fromStar,track,available,from,plate){
      if(m.page)return episodePage(m);
      const {year,name,city,g,scene,context,certainty,peers,who}=m;
      const entry=historyByYear.get(year),historic=catalog.find(year,name,city.id)||catalog.find(year,name);
      const joined=historic&&thread().fromActor(historic)?.scene===scene;
      const [chapter,n]=g.ref.split('.');
      const where='<button data-city="'+city.id+'">'+city.name+' ↗</button>';
      const heading=from?'<button class="actorBack" data-story-return>← '+from+'</button>':
        track?'<button class="actorBack" data-end-trace>← '+year+' 年　<span>'+entry.title+'</span></button>':
        fromStar?'<button class="actorBack returnStar" data-story-return>← 英雄如星　<span>'+scene.title+'</span></button>':
        '<button class="actorBack" data-story-star="'+who+'">← 英雄如星　<span>'+scene.title+'</span></button>';
      const roleNote=m.reported?'这段记下了'+name+'的身后消息。':({
        named:'这一段提到了'+name+'。',letter:'这里读到的是'+name+'的来信。',reader:name+'是收信人。',
        memory:'这段写的是对'+name+'的追忆。',echo:'这段回望了'+name+'的往事。'
      })[g.kind]||'';
      const dated=context.year!==year?context.year+' 年':'';
      const explanation=certainty==='scene'?'小说写到 '+where:
        m.witness?'同段 · '+m.witness.name+'在 '+where:
        m.annualPoint?'当年史事相关地 '+where:dated+'纪事关联地 '+where;
      const note=plate?'<p class="anchorNote">地名据纪事与导读。点图中人名换读，点当前名字查原句。</p>':certainty==='scene'?'':'<p class="anchorNote">'+(
        m.witness?roleNote+'图上标的是'+m.witness.name+'的场景。':
        m.annualPoint?m.annualPoint.note||roleNote+'年图在此记录'+name+m.annualPoint.action+'。':
        (roleNote||(g.place?'原段场景为「'+g.place+'」。':''))+
          (dated?'图上参照'+dated+'「'+context.title+'」所涉地点。':
          roleNote?'不能据此确定其所在。':'星点标示「'+context.title+'」所涉地点。'))+'</p>';
      const beside=peers.filter(p=>p.id!==who);
      let summary;
      if(plate){
        summary='<blockquote class="sceneWord">'+text(cn(plate.line))+'</blockquote><p>'+text(plate.note||scene.note.replace('点两颗星，各读一岸。',''))+'</p>';
      }else if(certainty==='scene'&&g.quote){
        // The map shows the local evidence. The star screen tells the
        // scene as a whole, including other places and other voices.
        const same=beside.filter(p=>scene.roles.get(p.id)===g&&g.kind==='meet');
        const group=same.length?same:beside;
        const people=group.map(p=>'<button class="personInk" data-story-person="'+p.id+'">'+p.name+'</button>');
        const other=people.length?'<div class="castAtPlace">'+(same.length?'同场':'同幕另读') +people.join('')+'</div>':'';
        summary='<blockquote class="sceneWord">'+text(cn(g.quote))+'</blockquote>'+other;
      }else{
        let line=scene.note.replace('点两颗星，各读一岸。','');
        for(const p of beside)line=line.replace(p.name,'<button class="personInk" data-story-person="'+p.id+'">'+p.name+'</button>');
        summary='<p>'+line+'</p>';
      }
      const history=joined?'<button data-story-history="'+historic.name+'">史事 · '+historic.name+historic.action+'　→</button>':
        '<button data-story-history>年图 · '+entry.title+'　→</button>';
      const stars=track||from?'<button class="actorBooks" data-story-star="'+who+'">英雄如星 · '+scene.title+' ↗</button> · ':'';
      const play=!plate?.item.game&&root.Interludes?.select({year,scene:scene.id});
      const interlude=play?'<button data-play-story="'+play.id+'">入局 · '+play.name+' ↗</button>':'';
      const more=track?PersonTrack.next(track):available?'<button class="actorNext" data-begin-trace>沿图看'+name+'　·　'+available.items.length+(available.sceneSteps?' 幕':' 处')+' →</button>':'';
      return heading+'<h1 tabindex="-1" class="actorHeading">'+name+'<small>演义 · '+year+' 年</small></h1>'+
        '<div class="actorMeta">'+stars+explanation+'</div>'+summary+note+
        '<div class="actorChoices"><button class="starBridge" data-story-proof>第 '+chapter+' 回 · 第 '+n+' 段　↗</button>'+
        interlude+(plate?.item.study?'<button data-collate="'+plate.item.study+'">史传对读 · 孙权受箭 ↗</button>':
        track&&!joined?'':history)+'</div>'+more;
    }
    return {overview,narrative,withNames,compare,excerpt,actorPage,scenePage};
  }
  if(typeof module==='object')module.exports={create};
  else root.YearReading={create};
})(globalThis);
