(function(root){
  'use strict';
  function create({groups,annual,stars,panel,trail,cn,references,view,open}){
    const byName=name=>[name,...(root.AtlasSearch.aliases[name]||[]),...(references.terms.get(name)||[])];
    const valid=(term,year)=>root.Inquiry.parse(term,{normalize:n=>references.normalize(n)||
      (annual.people.has(n)||stars.library().byName.has(n)?n:null)},cn,year);
    function byTerm(term,year){
      const q=valid(term,year);
      if(!q||q.who.length<2)return null;
      const s=groups().choose(q.who,q.year||year);
      if(!s?.years.size)return null;
      return s;
    }
    function suggestion(term,year){
      const s=byTerm(term,year);
      return s?view.launch(s):'';
    }
    function launch({year,actor,moment,co,pair,place}){
      trail.enter('coNames');
      const model=groups(),allStars=stars.library();
      const person=moment?.name||actor?.name;
      place=root.Localities.canonical(place);
      const first=co?.names||pair?.names||(person?[person]:[]);
      const priority=[...first,...annual.get(year).actors.map(a=>a.name)];
      const {all,now}=model.roster(year,[...annual.people.keys(),...allStars.byName.keys()],priority,place);
      const names=new Set(all.map(a=>a.name)),home=new Set(now.map(a=>a.name));
      const initial=first.filter(n=>names.has(n)||co?.names.includes(n));
      const selected=new Set(initial);
      const preferred=person?model.index(person).get(year)?.filter(a=>moment?a.key===moment.scene?.id:a.actor===actor)||[]:[];
      panel(year+' 年 · 多人同图','<div class="coPicker"><div class="coPicks" aria-label="已选人物"></div>'+
        '<div class="coRoster"></div><div class="coSubmit"><p class="coStatus" role="status"></p>'+
        '<button type="button" class="coShow" disabled>在年图上看 →</button></div></div>');
      const host=document.querySelector('#drawer .coPicker');
      const rack=host.querySelector('.coPicks'),list=host.querySelector('.coRoster'),status=host.querySelector('.coStatus'),submit=host.querySelector('.coShow');
      let state;
      const key=r=>[...byName(r.name),r.point.where,r.point.title,r.point.year].join(' ');
      function note(name,fallback){
        const a=state?.rows.find(r=>r.name===name)?.point;
        if(!a&&fallback.year===year&&fallback.id===place)return fallback.where+' · '+(fallback.actor?'史事':'第 '+fallback.ref.split('.')[0]+' 回');
        if(a)return a.where+' · '+(a.actor?'史事':'第 '+a.ref.split('.')[0]+' 回');
        const choices=model.index(name).get(year)?.filter(t=>t.id)||[];
        if(choices.length>1){
          const sites=new Set(choices.map(t=>t.id));
          return sites.size>1?sites.size+' 地 · '+choices.length+' 条':choices[0].where+' · '+choices.length+' 条';
        }
        return fallback.year===year?fallback.where+' · '+(fallback.actor?'史事':'第 '+fallback.ref.split('.')[0]+' 回'):
          fallback.year+' 年 · '+fallback.where;
      }
      function option({name,point:a}){
        return '<label class="coOption"><input type="checkbox" value="'+name+'"'+(selected.has(name)?' checked':'')+
          '><strong>'+name+'</strong><span>'+note(name,a)+'</span></label>';
      }
      function check(){
        for(const input of list.querySelectorAll('input[type=checkbox]')){
          const n=input.value;
          input.checked=selected.has(n);
          input.disabled=!input.checked&&selected.size>=4;
          const current=all.find(r=>r.name===n);
          input.parentNode.querySelector('span').textContent=note(n,current.point);
        }
      }
      function empty(q){
        const s=byTerm(q,year);
        if(s&&s.year===year&&s.names.every(n=>names.has(n)))return '<button class="coBatch" data-batch="'+s.names.join('.')+'">选用 '+s.names.join('、')+'　→</button>';
        const n=references.normalize(q);
        if(n&&references.count(n))return n+'尚无可标的地点。<button data-hero="'+n+'" class="coBatch">沿原著读'+n+'　↗</button>';
        return '未找到可标地点的人物。可回到人物名录查原文。';
      }
      root.AtlasChoices.mount(list,{items:all,key,row:option,size:4,format:cn,search:true,placeholder:'查姓名、字或别称',empty,
        groups:[{label:year+' 年',items:now},{label:'历年',items:all}],onRows:check});
      const field=list.querySelector('input[type=search]');
      function paint(focusName){
        const missing=[...selected].filter(n=>!home.has(n));
        const initial=model.compose([...selected],year,co,preferred,place);
        state=initial;
        if(initial&&!initial.count&&initial.years.size){
          const sorted=[...initial.years].sort(([a,n],[b,m])=>m-n||Math.abs(year-a)-Math.abs(year-b)||a-b);
          state=model.compose([...selected],sorted[0][0],null);
        }
        rack.innerHTML=selected.size?[...selected].map(n=>{
          const point=state?.rows.find(r=>r.name===n)?.point;
          const where=state?'<small>'+(point?.id?point.where:'未标')+'</small>':'';
          return '<button type="button" data-unpick="'+n+'" aria-label="移出'+n+'"><span>'+n+where+'</span><i aria-hidden="true">×</i></button>';
        }).join(''):'<span>选两至四人，在同一张年图上读。</span>';
        check();
        const limits=selected.size===4?'已选四人，可点姓名移出。':'';
        status.textContent=missing.length?missing.join('、')+'在 '+year+' 年未标地点。':
          limits||(!selected.size?'只列有史事相关地或演义在场依据的人。':selected.size===1?'再选一人即可同图。':
          place&&state?.rows.some(r=>r.point?.id===place)?'优先读此地，入图后可换。':'优先选同段，入图后可换。');
        submit.disabled=!state?.count;
        submit.textContent=state?.count?'看 '+state.year+' 年图 · 标出 '+state.count+' 人　→':'在年图上看　→';
        if(focusName)rack.querySelector('button')?.focus({preventScroll:true});
      }
      const wrapper=list.querySelector('.choiceList'),base=wrapper.choiceState;
      wrapper.choiceState={
        save:()=>({...base.save(),selected:[...selected]}),
        restore(s){
          if(Array.isArray(s.selected)&&s.selected.length<=4&&s.selected.every(n=>names.has(n)||initial.includes(n))){
            selected.clear();s.selected.forEach(n=>selected.add(n));
          }
          base.restore(s);paint();
        }
      };
      function update(keepTyping=false){
        if(keepTyping&&field.value){
          field.value='';field.dispatchEvent(new Event('input'));field.focus({preventScroll:true});
        }
        paint();trail.savePosition();
      }
      rack.onclick=e=>{
        const name=e.target.closest('[data-unpick]')?.dataset.unpick;
        if(!name)return;
        const keyboard=e.detail===0;
        selected.delete(name);paint(keyboard);
        if(keyboard&&!selected.size)field.focus();
        trail.savePosition();
      };
      list.onchange=e=>{
        const input=e.target;
        if(input.type!=='checkbox')return;
        if(input.checked&&selected.size<4)selected.add(input.value);else selected.delete(input.value);
        update(true);
      };
      list.addEventListener('click',e=>{
        const batch=e.target.closest('[data-batch]')?.dataset.batch;
        if(!batch)return;
        selected.clear();batch.split('.').forEach(n=>selected.add(n));update(true);
      });
      field.onkeydown=e=>{
        if(e.key!=='Enter'||e.isComposing)return;
        e.preventDefault();
        const batch=list.querySelector('[data-batch]');
        if(batch)return batch.click();
        if(!field.value.trim())return;
        const rows=[...list.querySelectorAll('input[type=checkbox]:enabled')];
        const exact=rows.find(el=>byName(el.value).includes(cn(field.value.trim())));
        if(exact||rows.length===1)(exact||rows[0]).click();
      };
      submit.onclick=()=>{if(state?.count)open(state)};
      paint();return true;
    }
    return {launch,suggestion};
  }
  root.YearGroupPicker={create};
})(globalThis);
