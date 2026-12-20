(function(root){
  'use strict';
  function create({model,historyByYear,cn,panel,text,trail,references}){
    const source=a=>a.actor?'史事':'第 '+a.ref.split('.')[0]+' 回';
    const cut=a=>a.actor?'史事':'第 '+a.ref.split('.')[0]+' 回 · '+a.ref.split('.')[1]+' 段';
    function launch(s){
      if(!s)return '';
      const desc=s.count?s.count===s.names.length?s.sites.map(a=>a.where).join(' · '):
        s.rows.filter(r=>r.point?.id).map(r=>r.name+' · '+r.point.where).join('　'):'本年未标地点，沿年尺查其他年份';
      const n=s.sites.length===1&&s.count===s.names.length?' · '+caption(s):'';
      return '<button class="groupPrompt" data-co="'+s.names.join('.')+'" data-co-year="'+s.year+'">'+
        '<small>'+s.year+' 年　／　同图看人</small><strong>'+s.names.join(' · ')+'</strong>'+
        '<span>'+desc+n+'</span><i aria-hidden="true">→</i></button>';
    }
    function results(s,pair,row){
      const {names,year,shared}=s;
      const primary=s.years.size?launch(s):'<p class="localNote">'+year+' 年未收录这几人的在场选段或人物史事。</p>';
      const both=pair&&pair.point.year===year?row('data-read-pair="'+pair.code+'" data-when="'+pair.point.key+'"',
        '两人合读',pair.point.title+' · '+pair.items.length+' 条'):'';
      const parts=names.map(name=>row('data-find="'+year+' '+name+'"',name,'单独读 · '+year+' 年')).join('');
      const options='<details class="yearRoute"><summary>分开查每个人</summary>'+parts+'</details>';
      let passage='';
      if(shared&&new Set(shared.map(a=>a.id)).size>1){
        const scene=new Map();
        for(const a of [...shared].sort((a,b)=>a.order-b.order)){
          if(!scene.has(a.scene.id))scene.set(a.scene.id,{a,names:[]});
          scene.get(a.scene.id).names.push(a.name);
        }
        const hits=[...scene.values()];
        const quote=[hits[0],hits.find(t=>t.a.id!==hits[0].a.id)];
        passage='<section class="parallelText"><h3>读同一段中的两处地方</h3>'+
          quote.map(({a,names})=>'<button data-starhit="'+a.scene.id+'"><b>'+names.join('、')+' · '+a.where+' ↗</b><span>'+text(cn(a.quote))+'</span></button>').join('')+
          row('data-ref="'+shared[0].ref+'"','读全段',cut(shared[0]))+'</section>';
      }
      const scope=!s.count?'':s.count<names.length?'只给有依据的人标出地点。':
        s.rows.some(r=>r.point?.actor)?'史事所标为相关地，未必本人在场。':'选段有先后，同年未必同时。';
      return primary+(scope?'<p class="localNote">'+scope+'</p>':'')+both+passage+references.entry(names,row)+options+
        row('data-world="'+year+'"','年图',historyByYear.get(year).title);
    }
    function line(r){
      const a=r.point;
      if(!a){
        const namesake=references.normalize(r.name);
        const label='<strong>'+r.name+'</strong><span>本年暂无可标的记录</span>';
        return '<div class="coEntry missing">'+(namesake?'<button data-hero="'+namesake+'" class="coMain">'+label+'<small>查原著 ↗</small></button>':
          '<div class="coMain">'+label+'</div>')+'</div>';
      }
      const place=a.actor?.placeLabel||a.where;
      const cite=r.items.length>1?'<button class="coSource" data-co-select="'+r.index+'" aria-haspopup="dialog" aria-label="'+r.name+' · '+cut(a)+'，换一条记录">'+source(a)+' ⌄</button>':
        '<span class="coSource">'+source(a)+'</span>';
      return '<div class="coEntry"><button class="coMain" data-co-read="'+r.index+'" aria-label="读'+r.name+' · '+place+' · '+a.title+' · '+cut(a)+'">'+
        '<strong>'+r.name+'</strong><span>'+place+'<small>'+a.title+'</small></span>›</button>'+cite+'</div>';
    }
    function caption(s){
      if(!s.count)return '暂无可标记录';
      const points=s.rows.map(r=>r.point).filter(a=>a?.id);
      if(points.every(a=>a.actor))return '史事相关地';
      if(points.every(a=>a.scene))return '演义选段';
      return '史事与演义';
    }
    function draw(s,from){
      const {year,rows,shared}=s;
      const history=rows.some(r=>r.point?.actor),novel=rows.some(r=>r.point?.scene);
      const scope=!s.count?'这年没有可标在图上的记录。可沿年尺找有记载的年份。':
        history&&novel?'史事标出事件相关地，回次标出演义场景。各条有先后。':
        history?'标出各人牵涉的史事地点，不能据此认定本人在场。':
        '取自《三国演义》，各人选段有先后，未必同时。';
      const note=shared?'<button class="coTogether" data-co-quote="'+shared[0].ref+'">'+shared.map(a=>a.name).join('、')+' · 同读'+cut(shared[0])+' ↗</button>':'';
      return '<button class="actorBack" data-co-back>← '+(from?text(from):year+' 年　'+historyByYear.get(year).title)+'</button>'+
        '<h1 class="actorHeading">'+year+' 年<small>同图看人</small></h1>'+
        '<div class="coLines">'+rows.map(line).join('')+'</div><p class="coScope">'+scope+'</p>'+note;
    }
    function select(s,i){
      const r=s.rows[i];
      if(!r||r.items.length<2)return false;
      trail.enter('coPick-'+i);
      const group=s.rows.filter(p=>p!==r&&p.point).map(p=>p.point);
      const keep=group.length?'保留　'+group.map(p=>p.name+' · '+p.where).join('　'):'其余人暂缺本年记录';
      panel(r.name+' · '+s.year+' 年','<p class="localNote">'+keep+'</p><div id="coEntries"></div>');
      const history=r.items.filter(a=>a.actor),novel=r.items.filter(a=>a.scene);
      const grouped=history.length&&novel.length&&r.items.length>3;
      const groups=grouped?[{label:'史事',items:history},{label:'演义',items:novel}]:[];
      const row=a=>{
        const same=group.filter(p=>a.ref&&a.ref===p.ref);
        const city=group.filter(p=>a.id&&a.id===p.id);
        const related=same.length?'同段 · '+same.map(p=>p.name).join('、'):
          city.length?'同地 · '+city.map(p=>p.name).join('、'):'';
        const note=related?'<small class="coNotice">'+related+'</small>':'';
        return '<button class="indexEntry stopRow coReading" data-co-set="'+i+'" data-co-key="'+a.key+'"'+
          (r.point===a?' aria-current="true"':'')+'><strong>'+a.where+'</strong><span>'+a.title+
          '<small>'+cut(a)+(a.actor?.siteRole?' · '+a.actor.siteRole:'')+'</small>'+note+
          '</span><i>'+(a===r.point?'●':'›')+'</i></button>';
      };
      const key=a=>a.where+a.title+cut(a);
      root.AtlasChoices.mount(document.getElementById('coEntries'),{items:r.items,active:r.point,row,key,
        search:!grouped&&r.items.length>5,placeholder:'查地点或幕题',format:cn,size:5,
        groups,initialGroup:grouped&&r.point.scene?1:0});
      return true;
    }
    function dates(s){
      if(!s.years.size)return false;
      trail.enter('coYears');
      const items=[...s.years.keys()].sort((a,b)=>a-b).map(y=>({year:y,names:s.names.filter(n=>model().index(n).has(y))}));
      const active=items.reduce((a,b)=>Math.abs(b.year-s.year)<Math.abs(a.year-s.year)?b:a);
      const many=items.filter(t=>t.names.length>=2);
      panel('哪一年有记录','<div id="coEntries"></div><p class="localNote">只列出所选人物有史事或在场选段的年份。年尺等距按年排列，前后箭头'+
        (many.length>=2?'跳到至少两人有记录的年份。':'跳到有记录的年份。')+'</p>');
      const row=a=>'<button class="indexEntry stopRow" data-co-jump="'+a.year+'"'+(s.year===a.year?' aria-current="true"':'')+'>'+
        '<strong>'+a.year+' 年 · '+historyByYear.get(a.year).title+'</strong><span>'+a.names.join('、')+'</span><i>'+(a.year===s.year?'●':'›')+'</i></button>';
      root.AtlasChoices.mount(document.getElementById('coEntries'),{items,active,row,key:a=>a.year+' '+a.names.join(' ')+historyByYear.get(a.year).title,
        search:items.length>5,size:5,format:cn,placeholder:'查年份或人名',groups:many.length&&many.length<items.length?[{label:'全部',items},{label:'多人有记录',items:many}]:[]});
      return true;
    }
    function rail(s,track){
      const btn=track.querySelector('.compareBtn');
      btn.dataset.act='coYears';
      btn.setAttribute('aria-haspopup','dialog');
      btn.textContent='有记录的年份 ⌄';btn.disabled=!s.years.size;
      const ticks=track.querySelector('.ticks');
      ticks.innerHTML=[...s.years].map(([y,n])=>'<i class="'+(n>1?'coMany':'coOne')+'" style="left:'+(y-184)/96*100+'%"></i>').join('');
    }
    function progress(s,track){
      for(const [key,when] of [['prev',s.before],['next',s.after]]){
        const btn=track.querySelector('[data-act='+key+']');
        btn.disabled=!when;
        btn.setAttribute('aria-label',when?'看 '+when+' 年':key==='prev'?'已在第一条记录':'已在最后一条记录');
      }
      track.querySelector('#play').disabled=!s.stops.length||s.stops.length===1&&s.year===s.stops[0];
      track.querySelector('#time').setAttribute('aria-valuetext',s.year+' 年，'+s.count+' 人标在图上');
    }
    return {launch,results,draw,select,dates,rail,progress,caption};
  }
  root.YearGroupView={create};
})(globalThis);
