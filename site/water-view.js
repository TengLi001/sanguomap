(function(root){
  'use strict';
  function create({waters,places,panel,trail,cn,text,row}){
    const route=(name,id)=>'data-along="'+name+'" data-visit="'+id+'"';
    const idName=id=>places[id].name.split('（')[0];
    function search(term,year){
      const water=waters().find(term);
      if(!water)return '';
      const id=term==='汉水中游'?'hanmiddle':term==='汉水上游'?'hanshui':waters().start(water,year);
      return row(route(water.id,id),year+' · '+water.name,water.title+' · 沿水看 '+water.ids.length+' 地');
    }
    function links(id,along){
      return waters().at(id).filter(w=>w.id!==along).map(w=>
        '<button class="readWater" '+route(w.id,id)+'>沿'+w.name+'看　↗</button>').join('');
    }
    function controls(id,view,key,host){
      const water=view?.water||waters().at(id)[0];
      key.textContent=view?water.name+' · '+water.ids.length+' 地 ⌄':water?'沿'+water.name+'看 →':'古今地名 ↗';
      key.dataset.act=view?'waterIndex':water?'openWater':'gazetteer';
      key.setAttribute('aria-label',view?water.name+'沿线地点目录':water?'沿'+water.name+'读图':'古今地名');
      key.classList.toggle('along',!!view);
      host.setAttribute('aria-label',view?'沿'+water.name+'看各地，点地名切换':'点地名移步，点当前地点读纪事');
      if(!view)return;
      host.innerHTML=view.zones.map(({current:c,selected,name})=>{
        const note=c.name?c.source+' · '+c.name:c.source||name+'一带';
        return '<button class="waterPin" '+(selected?'aria-current="location" data-city="'+c.id+'"':route(water.id,c.id))+
          ' aria-label="'+(selected?'查看':'改看')+c.where+'，'+note+'"><strong>'+c.where+'</strong><small>'+note+'</small></button>';
      }).join('');
    }
    function open(view){
      if(!view)return false;
      const {year,water,zones,live}=view;
      trail.enter('waterIndex');
      const sites=zones.flatMap(z=>z.rows);
      const groups=[{label:'本年',items:live},...zones.map(z=>({label:z.name,items:z.rows}))];
      const subtitle=water.id==='huang'?'古今黄河河道多次变迁。这里只用现代河道比方位。':'河线依据现代底图，图上的点只作方位参照。';
      panel(water.name+' · '+year+' 年','<div id="waterIndex"></div><p class="referenceScope">'+subtitle+'图上每段先标一地。切换地点保留年份。史事按年图，演义人物按本段原文。</p>');
      const key=r=>[r.where,r.name,r.source,r.title,...places[r.id].alias||[],...r.events.flatMap(e=>[e.title,...e.figures])].join(' ');
      const line=r=>'<button class="indexEntry" '+route(water.id,r.id)+(r.id===view.id?' aria-current="location"':'')+'>'+
        '<strong>'+r.where+'</strong><span>'+text([r.source,r.name,r.title].filter(Boolean).join(' · ')||places[r.id].modern)+'</span><i>'+(r.id===view.id?'●':'›')+'</i></button>';
      AtlasChoices.mount(document.getElementById('waterIndex'),{items:sites,key,row:line,groups,size:4,
        active:sites.find(r=>r.id===view.id),format:cn,placeholder:'查沿线地名、本年纪事或人物'});
      return true;
    }
    function band(view){
      const {here,water}=view;
      const other=view.zones.find(z=>!z.selected&&z.current.name);
      const connected=waters().at(view.id).find(w=>w.id!==water.id);
      const follow=connected?'<button '+route(connected.id,view.id)+'>沿'+connected.name+'看 →</button>':
        other?'<button '+route(water.id,other.current.id)+'>'+other.current.where+' · '+other.current.name+' →</button>':'';
      const label=view.id==='xiakou'?'江汉交汇':here.name+'一带';
      return '<div class="waterBand"><span>'+water.name+'　／　'+label+'</span>'+follow+'</div>';
    }
    return {search,controls,open,links,band};
  }
  root.WaterView={create};
})(globalThis);
