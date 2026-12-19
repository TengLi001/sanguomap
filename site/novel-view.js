(function(root){
  'use strict';
  function create({index,library,events,links,cn,text,load,panel,trail,model,book,ends}){
    const title=n=>cn(library.chapters[n-1].title);
    const eventIndex=new Map(events.map(e=>['passages-'+e.id,e]));
    const passages=e=>index.passages(e,links[e.id].chapters);
    function line(value,ref){
      const event=eventIndex.get(value);
      if(event)return passages(event).find(p=>p.ref===ref)?.words;
      return index.line(value,ref);
    }
    function open(value,year){
      const event=eventIndex.get(value);
      const decoded=!event&&index.read(value),anchor=decoded?.anchor;
      const names=event?event.figures:decoded?.names;
      if(!names)return false;
      const list=event?passages(event):index.lookup(names,anchor?.ch);
      if(!list.length)return false;
      trail.enter(value);
      const chapters=new Set(events.filter(e=>e.year===year).flatMap(e=>links[e.id].chapters));
      const near=event?list.filter(r=>r.names.length>1):list.filter(r=>chapters.has(r.ch));
      const group=near.length&&near.length<list.length?[{label:event?'多人同段':year+' 年相关回目',items:near},{label:event?'全部':'全书',items:list}]:[];
      const dates=group.length&&!event?'按本年纪事所涉回目筛选，同一回可能跨年。':'';
      const instructions=event?'按这件事里的人名查找相关回目，也可能读到前因后果。':
        names.length>1?'同段可能写到书信、谈话或追忆。':'按原文姓名与别称查找，同名须结合上下文分辨。';
      const different=names.filter(n=>index.contexts(n).length);
      const scope=anchor?'这里只列'+anchor.label+'所涉段落。':different.length?different.join('、')+'有同名用例，按各段所述情节分辨。':'';
      const note='<p class="referenceScope">'+scope+instructions+dates+'</p>';
      const lines=new Map(),atlas=model();
      for(const s of atlas?.scenes||[]){
        if(s.recalled||event&&s.event!==event.id)continue;
        for(const g of s.groups){
          if(!['meet','solo','death'].includes(g.kind))continue;
          if(event?names.some(n=>g.ids.includes(atlas.byName.get(n))):names.every(n=>g.ids.includes(atlas.byName.get(n))))lines.set(g.ref,s.id);
        }
      }
      const heading=event?event.title+' · 原著':names.join('与')+(anchor?' · '+anchor.label:'')+' · '+(names.length>1?'同段 ':'原著 ')+list.length+' 段';
      const initial=anchor&&book().byName.get(names[0])?.find(p=>p.ch===anchor.ch);
      const launch=names.length===1&&!event&&new URLSearchParams(location.hash.slice(1)).get('hero')!==names[0]?
        '<button class="bookLaunch" data-hero="'+names[0]+'"'+(initial?' data-hero-part="'+initial.id+'"':'')+'>✦ 英雄如星　<span>沿原著读'+names[0]+'　→</span></button>':'';
      const paired=!event&&names.length===2&&!new URLSearchParams(location.hash.slice(1)).has('with')&&
        book().byName.get(names[0])?.filter(p=>p.spans.has(names[1])&&(!anchor||anchor.accepts(p.ch)));
      const together=paired?.length?'<button class="bookLaunch" data-twin="'+names.join('.')+'"'+(anchor?' data-twin-part="'+(paired.find(p=>p.ch===anchor.ch)||paired[0]).id+'"':'')+'>✦ 两人合读　<span>按回次看 '+paired.length+' 篇所涉地点　→</span></button>':'';
      const bookends=!event&&names.length===1?ends.link(names[0],anchor?.entries[0].id):'';
      panel(heading,launch+together+bookends+'<div id="concordance"></div>'+note);
      const host=document.getElementById('concordance');
      const key=r=>[r.ch,'第'+r.ch+'回',r.ref,title(r.ch),...index.around(r.key).flatMap(n=>index.terms.get(n))].join(' ');
      const row=r=>{
        const group=different.map(n=>index.context(n,r.ch)).filter(Boolean).join(' · ');
        const id=lines.get(r.ref);
        const scene=id?'<button data-starscene="'+id+'" data-direct>✦ '+(!event&&names.length>1?'同场选读':'星图选读')+' ↗</button>':'';
        return '<section class="referenceRow"><div><span>第 '+r.ch+' 回 · 第 '+r.n+' 段'+(group?' · '+group:'')+'</span>'+scene+'</div>'+
          '<button class="citation" data-ref="'+r.ref+'" data-with-names="'+value+'"><span>'+text(title(r.ch))+'</span><i>›</i></button></section>';
      };
      const match=async(slot,r)=>{
        try{
          const data=await load('reading/'+String(r.ch).padStart(3,'0'));
          const raw=data.paragraphs[r.n-1].text;
          if(!host.contains(slot)||slot.dataset.ref!==r.ref)return;
          const parts=NovelReferences.extract(raw,r.words,innerWidth<500?34:48);
          if(parts.length)slot.firstElementChild.innerHTML=parts.map(([word,hot])=>hot?'<mark>'+text(cn(word))+'</mark>':text(cn(word))).join('');
        }catch{
          if(host.contains(slot))slot.firstElementChild.textContent=title(r.ch)+' · 点此重试';
        }
      };
      const onRows=(visible,rows)=>{
        const slots=rows.querySelectorAll('.citation');
        visible.forEach((r,i)=>match(slots[i],r));
      };
      AtlasChoices.mount(host,{items:list,groups:group,search:list.length>4,key,size:4,format:cn,row,onRows,
        placeholder:names.length===1?'再找同段的人，或输入回次':'查回次、回目或同段的人'});
      return true;
    }
    return {open,line,passages};
  }
  root.NovelView={create};
})(globalThis);
