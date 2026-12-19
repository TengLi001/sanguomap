// Pair reading stays on the world map. The chapter and both single-person
// readings lead back to the same stop. Dates are the atlas's editorial years.
(function(root){
  'use strict';
  function create({cn,text,references,historyByYear,panel,row}){
    const kind=p=>PairReading.labels[p.kind];
    const scope=p=>p.scene?'演义 · '+kind(p):kind(p);
    function link(s){
      return 'data-read-pair="'+s.code+'" data-when="'+s.point.key+'"';
    }
    function launch(s){
      const {point:p,meetings,items,years,scenes}=s;
      const parts=[meetings.length?'同场 '+meetings.length+' 幕':'',
        scenes.length>meetings.length?'同幕分读 '+(scenes.length-meetings.length)+' 幕':'',
        years.length?'史事 '+years.length+' 年':''].filter(Boolean);
      const to=p.scene?p.title:p.sites.map(a=>a.where).join('、');
      return '<button class="pairLead" '+link(s)+'><small>'+parts.join('　')+'</small>'+
        '<strong>'+p.year+' 年　'+text(to)+'</strong><span>沿图读'+(items.length>1?'两人':'这一处')+'　→</span></button>';
    }
    function results(s,answer){
      const {names,point:p}=s;
      const head='<div class="queryHead"><small>两人合读</small><strong>'+names.join(' · ')+'</strong></div>';
      const common=answer?.common||[];
      const entries=common.length?row('data-who="'+names[0]+'" data-with-person="'+names[1]+'" data-item="'+common[0].id+'"','共同纪事',common.length+' 件 · 从 '+common[0].year+' 年读起'):'';
      const original=references.entry(names,row);
      const notes=p.scene?p.scene.note.replace('点两颗星，各读一岸。',''):p.title+'。';
      const person=answer?.people.map(a=>row('data-who="'+a.name+'" data-item="'+a.events[0].id+'"',a.name,'个人纪事 · '+a.events.length+' 件')).join('')||'';
      const others=person?'<details class="yearRoute"><summary>分开读两人</summary>'+person+'</details>':'';
      return head+launch(s)+'<p class="pairHint">'+text(notes)+'</p>'+original+entries+others+
        (common.length?'<p class="localNote">同段或同列纪事，可能只是提及，不能据此判作见面。</p>':'');
    }
    function original(s,answer){
      const {names,shared,part,corpus}=s;
      const action='<button class="pairLead" data-twin="'+names.join('.')+'" data-twin-part="'+part.id+'">'+
        '<small>同篇提及 '+corpus.length+' 处 · 按回次排列</small><strong>第 '+part.ch+' 回</strong><span>沿图读两人　→</span></button>';
      const common=answer?.common||[];
      const entries=common.length?row('data-who="'+names[0]+'" data-with-person="'+names[1]+'" data-item="'+common[0].id+'"','共同纪事',common.length+' 件 · 从 '+common[0].year+' 年读起'):'';
      const separate=names.map(n=>row('data-hero="'+n+'"',n,'沿原著单读')).join('');
      return '<div class="queryHead"><small>原著合读</small><strong>'+names.join(' · ')+'</strong></div>'+action+
        '<p class="pairHint">'+text(cn(part.title))+'</p>'+references.entry(names,row)+entries+
        '<details class="yearRoute"><summary>分开读两人</summary>'+separate+'</details>'+
        '<p class="localNote">同篇'+(shared?'和同段':'')+'收录书信或回忆里的姓名，未必同场。</p>';
    }
    function quote(p,g,i){
      const [ch,n]=g.ref.split('.');
      const id=p.proofs.length>1?p.sides.find(x=>x.g===g):null;
      const label=id?id.name+' · '+(g.place||StarBook.kinds[g.kind]):'第 '+ch+' 回 · 第 '+n+' 段';
      return '<button class="pairLine" data-pair-read="'+i+'"><small>'+text(label)+'　↗</small><span>'+text(cn(g.quote))+'</span></button>';
    }
    function draw(s,from){
      const {names,items,point:p}=s;
      const {year,scene}=p;
      const back=from||year+' 年 · '+historyByYear.get(year).title;
      const lead='<button class="actorBack" data-pair-back>← '+text(back)+'</button>';
      const title='<h1 tabindex="-1" class="actorHeading pairNames">'+names.map((name,i)=>'<button data-pair-eye="'+i+'" aria-label="单读'+name+'">'+name+'</button>').join('<small>与</small>')+'</h1>';
      const at='<button class="pairDate" data-world="'+year+'">'+year+' 年 ↗</button>';
      const stamp='<div class="pairMeta">'+at+' · '+scope(p)+'</div>';
      const next=items[s.index+1]||items[s.index-1],forward=next?.index>s.index;
      const tip=next?'<button class="actorNext" data-person-stop="'+next.index+'">'+(forward?'下一处':'上一处')+'　'+next.year+' · '+text(next.scene?next.title:next.where)+(forward?' →':' ↖')+'</button>':'';
      const refs=s.count?'<button data-refs="'+references.token(names)+'">同段提及 '+s.count+' 段　⌄</button>':'';
      if(!scene){
        const actions=p.actors.map((a,i)=>'<button class="pairAction" data-pair-eye="'+i+'"><span>'+a.placeLabel+'　·　'+a.name+'</span>'+text(a.action)+' ↗</button>').join('');
        return lead+title+stamp+actions+'<p class="anchorNote">同一年不同人物的行动所涉地点，未必同时或同场。</p>'+
          '<div class="actorChoices"><button data-act="events">纪事与出处　⌄</button>'+refs+'</div>'+tip;
      }
      const site=p.fallback?'图钉指向「'+p.sides[0].context.title+'」的纪事地点，不能据此确定两人所在。':
        p.sides.some(a=>!a.city)?'图中只标有地点与在场依据的'+p.sides.find(a=>a.city).name+'。':'';
      const caution=site?'<p class="anchorNote">'+text(site)+'</p>':'';
      const proof=p.proofs.map((g,i)=>quote(p,g,i)).join('');
      const story='<button class="starBridge" data-pair-stars>✦ 英雄如星 · '+text(scene.title)+' ↗</button>';
      const note=text(scene.note.replace('点两颗星，各读一岸。',''));
      return lead+title+stamp+'<p>'+note+'</p>'+proof+caution+'<div class="actorChoices">'+story+refs+'</div>'+tip;
    }
    function list(s){
      const {name,items,point,meetings,years}=s;
      const opts=[{label:'全部',items},{label:'同场',items:meetings},{label:'史事',items:years}].filter(g=>g.items.length);
      panel(name+' · 合读','<div id="personStops"></div><p class="referenceScope">只把相同场景中有同场依据的角色算作见面。书信、提及、追述与同年史事分别列出。年尺按选段顺序排列。</p>');
      AtlasChoices.mount(document.getElementById('personStops'),{items,active:point,size:5,format:cn,search:items.length>5,
        groups:opts.length>1&&opts.every((g,i)=>!i||g.items.length<items.length)?opts:[],
        placeholder:'查年份、地点或情节',key:p=>[scope(p),p.year,p.title,p.tick,p.where,p.scene?.note,...p.proofs.map(g=>cn(g.quote)),...p.sites.map(a=>a.where)].join(' '),
        row:p=>'<button class="indexEntry stopRow" data-person-stop="'+p.index+'" '+(p===point?'aria-current="true"':'')+'>'+
          '<strong>'+p.year+' · '+kind(p)+'</strong><span>'+text(p.title)+'</span><i>'+(p===point?'●':'›')+'</i></button>'});
    }
    function partners(set,part){
      const {name,items,groups,anchor}=set;
      const key=v=>[v.name,...references.terms.get(v.name)||[],...v.selection?.items.map(p=>[p.year,p.title,p.where].join(' '))||[]].join(' ');
      const row=item=>{
        const {names,selection:dated,same,refs,parts}=item;
        const here=part&&parts.includes(part);
        const scene=dated?.point.scene;
        const exact=scene&&here&&dated.ids.every(id=>part.proofs[id]?.[scene.id]);
        let attrs,label;
        if(dated&&(!here||exact)){
          const p=dated.point;
          const more=same>1?'　同场 '+same+' 幕':'';
          label=p.year+' · '+(p.scene?p.title:'同年史事')+more;
          attrs=link(dated);
        }else if(parts.length){
          const origin=here?part:anchor?parts[0]:null;
          const id=origin?' data-twin-part="'+origin.id+'"':'';
          attrs='data-twin="'+names.join('.')+'"'+id;
          label=(here?'留在这篇 · ':'')+'同篇 '+parts.length+' 处';
        }else{
          attrs='data-refs="'+references.token(names,anchor?.ch)+'"';
          label='仅同段提及 '+refs.length+' 处';
        }
        return '<button class="indexEntry" '+attrs+'><strong>'+item.name+'</strong><span>'+text(label)+'</span><i>›</i></button>';
      };
      panel(name+'与谁合读'+(anchor?' · '+anchor.label:''),'<div id="partners"></div><p class="referenceScope">有年份的条目回到年图。同篇和同段按原文排列，可能写的是信中人或旧事。</p>');
      AtlasChoices.mount(document.getElementById('partners'),{
        items,groups,key,row,format:cn,placeholder:'找另一人的姓名、字或别称',size:5,search:items.length>5
      });
    }
    return {link,launch,draw,list,partners,original,results};
  }
  root.PairView={create};
})(globalThis);
