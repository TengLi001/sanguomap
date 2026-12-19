// Use the text, step and point of view the reader chose. A stop on a
// journey can be a destination, a chapter heading or a broad region.
(function(root){
  'use strict';
  const riverNames=['刘备','刘备','关羽','曹操','鲁肃','孙皓'];
  const riverNotes={
    1:'夷陵是战事所系之地，刘备此时正向白帝城退去。',
    2:'荆州是逃兵所归之处。原段没有把关羽放在城内。',
    4:'船正驶往柴桑，地图标出目的地。',
    5:'建业是孙皓出降所系之地，篇末总叙天下。'
  };
  const lifeNotes={
    8:'这一站写刘备过襄阳而不入城。',
    9:'书中写襄阳道上，行迹取当阳一带作参考。',
    11:'行迷取涪关一带作参考。',
    13:'书中写沔阳登坛，图上只标汉中地区。',
    15:'夷陵是战事所系之地，原段正写刘备退走。'
  };
  function create(annals,places,model,thread,leads=[]){
    const pages=new Map();
    function add(p){
      if(!places[p.id]||pages.has(p.key))throw Error('Unknown reading stop '+p.key);
      pages.set(p.key,p);
    }
    annals.life.forEach(([year,id,title,lead,ref,quote],i)=>add({
      key:'life-'+i,href:'life='+i,label:'刘备一生',part:'第 '+(i+1)+' 站',
      name:'刘备',year,id,title,lead,ref,quote,note:lifeNotes[i]
    }));
    annals.river.forEach(([year,id,title,lead,ref,quote],i)=>{
      for(const book of [false,true])add({
        key:'river-'+i+(book?'b':''),href:'river='+i+(book?'&order=book':''),label:'江行六泊',
        part:(book?'按回读':'顺江读')+' · '+places[id].name,
        name:riverNames[i],year,id,title,lead:book&&leads[i]||lead,ref,quote,note:riverNotes[i]
      });
    });
    for(const story of annals.stories)story.steps.forEach(([where,title,lead,ref,quote,a,b],i)=>{
      const views=[a,b].map(s=>s.split('|'));
      const letter=story.id==='letter',past=ref==='28.4';
      const id=past?'runan':letter&&i===0?'wancheng':story.place;
      for(const [eye,[name,aside]] of views.entries()){
        const note=past?'第 28 回写向汝南进发。这里标的是去向，张辽传令的路段未详。':
          letter&&i===0&&eye?'降书送到宛城，刘备还在新野等消息。':
          letter&&i===1?'书中只说将要渡江。星点标出问话后关羽带宋忠去的新野。':'';
        add({key:story.id+'-'+i+'-'+eye,href:'stories='+story.id+'&step='+i+(eye?'&view=1':''),
          label:story.title,part:'第 '+(i+1)+' 幕',year:past?200:208,id,title,lead,ref,quote,where,
          name,aside,note,other:story.id+'-'+i+'-'+(1-eye),peer:views[1-eye][0]});
      }
    });
    function at(key){
      const p=pages.get(key);
      if(!p)return null;
      const city=places[p.id],who=model.byName.get(p.name);
      // Match all four dimensions. The same paragraph may include several
      // separate exchanges. Never borrow the first scene of an entire year.
      const candidate=who&&(model.years.get(p.year)||[]).find(s=>{
        const g=s.roles.get(who);
        if(s.recalled||g?.ref!==p.ref||!['meet','solo','death'].includes(g.kind))return false;
        const place=thread.anchor(s,g);
        if(p.peer){
          // Two consecutive lines in the same paragraph can take place at
          // different stops. Require overlap with this actual sentence.
          const overlap=Array.from(g.quote).some((_,i)=>i>=6&&p.quote.includes(g.quote.slice(i-6,i+1)));
          if(!overlap)return false;
        }
        return place.city.id===p.id||p.where==='渡口'&&place.approx;
      });
      const verified=candidate&&thread.moment(candidate.id,who);
      const physical=verified?.certainty==='scene'&&!p.note;
      const label=physical?p.name:p.key.startsWith('oldfriend-3-')?'去向':p.where==='渡口'?'下一站':p.note?'参照地':p.name+'篇';
      const sites=[{id:p.id,where:city.name,actors:[{name:label,action:p.title,
        story:physical?who:'',excerpt:!physical}]}];
      const letter=p.key.startsWith('letter-')||p.key==='life-6';
      const event=letter?'e135':candidate?.event;
      if(event)sites.push(...thread.beside(p.year,p.ref,event,city));
      if(!letter&&(p.key.startsWith('river-')||p.key.startsWith('life-'))){
        const [series,n]=p.key.split('-');
        const index=parseInt(n,10),book=p.key.endsWith('b');
        for(const d of [-1,1]){
          const other=pages.get(series+'-'+(index+d)+(book?'b':''));
          if(!other||other.year!==p.year||sites.length>=3||sites.some(s=>s.id===other.id))continue;
          const action=other.title;
          const name=series==='life'?(d<0?'上一站':'下一站'):(d<0?'上游':'下游');
          sites.push({id:other.id,where:places[other.id].name,actors:[{action,name,episode:other.key}]});
        }
      }
      const peers=p.peer?[p.name,p.peer].map(name=>({id:model.byName.get(name),name})):
        verified?.peers||[{id:who,name:p.name}];
      return {...p,page:p,city,sites,peers,letter,scene:candidate||null,who,physical,
        g:{ref:p.ref,quote:p.quote},certainty:physical?'scene':'reading'};
    }
    function route(key){
      const p=pages.get(key);return p?'world='+p.year+'&episode='+key:'';
    }
    function suggest({year,id,name,ref,key}){
      if(key&&pages.has(key))return pages.get(key);
      if(!id&&!name&&!ref)return;
      let best,score=0;
      for(const p of pages.values()){
        if(p.year!==year||p.key.endsWith('b'))continue;
        if(ref&&ref!==p.ref||name&&p.name!==name||id&&id!==p.id)continue;
        const points=Number(!!p.peer)*2+Number(!p.note)*3+1;
        if(points>score){best=p;score=points}
      }
      return best;
    }
    return {pages,at,route,suggest};
  }
  const api={create};
  if(typeof module==='object')module.exports=api;else root.StoryMap=api;
})(globalThis);
