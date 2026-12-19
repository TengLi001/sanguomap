// Use the guide's own paragraph anchors for the three frontispieces.
// Event titles extend search by chapter only. A title cannot locate a scene.
(function(root,factory){
  if(typeof module==='object')module.exports=factory(require('./atlas-choices'),require('./interlude-catalog'),require('./leaf')());
  else root.StoryShelf=factory(root.AtlasChoices,root.InterludeCatalog,root.Leaf);
})(globalThis,function(Choices,games,leaf){
  'use strict';
  const take=4;
  const number=s=>Number(s?.match(/-p(\d+)$/)?.[1]);
  function create({cards,groups,events,links={},chapters:titles=[],aliases,normalize,references}){
    const fold=t=>normalize(String(t).normalize('NFKC')).toLowerCase().trim();
    const glossary=new Map();
    for(const [name,forms] of Object.entries(aliases)){
      const keys=[name,...forms].map(fold);
      for(const k of keys)glossary.set(k,keys);
    }
    const byId=new Map(groups.map(g=>[g.id,g]));
    const chapters=new Map();
    for(const e of events)for(const ch of links[e.id]?.chapters||[]){
      if(!chapters.has(ch))chapters.set(ch,[]);
      chapters.get(ch).push({...e,terms:fold(e.title)});
    }
    const all=cards.map(card=>{
      const g=byId.get(card.group),ch=g?.chapter||card.chapter;
      const title=fold([card.title,card.context,card.place,card.tag,'第'+ch+'回',card.year+'年'].join(' '));
      const details=fold([card.summary,titles[ch-1]?.title].join(' '));
      const units=g?.units||[];
      const steps=(g?.guide?.steps||[]).map(step=>{
        const anchors=units.filter(u=>u.id===step.unit||step.relatedUnits?.includes(u.id));
        return {id:step.unit,title:step.title,terms:fold([step.title,step.text,step.placeLabel,...anchors.map(u=>u.anchor.quote)].join(' ')),
          from:Math.min(...anchors.map(u=>number(u.anchor.paragraph)))};
      });
      const records=chapters.get(ch)||[];
      return {card,steps,ch,from:number(units[0]?.anchor.paragraph)||1,title,details,records,
        fields:[title,details,...steps.map(s=>s.terms)].join(' ')};
    });
    const byChapter=new Map();
    for(const row of all){
      if(!byChapter.has(row.ch))byChapter.set(row.ch,[]);
      byChapter.get(row.ch).push(row);
    }
    for(const rows of byChapter.values())rows.sort((a,b)=>b.from-a.from);
    function locate(ch,n){
      const row=byChapter.get(ch)?.find(r=>r.from<=n);
      if(!row)return null;
      const step=row.steps.filter(s=>s.from<=n).sort((a,b)=>b.from-a.from)[0];
      return {row,step};
    }
    const numerals=new Map([...byChapter.keys()].map(ch=>[leaf.ordinal(ch),ch]));
    function read({q='',era='',year,ref,index,place,page}){
      const query=fold(q);
      const [ch,n]=String(ref||'').split('.').map(Number);
      const local=!query&&!era;
      const game=games.find(query)[0];
      const from=local?locate(ch,n):game?locate(game.chapter,game.paragraphs[1]):null;
      const numeral=query.replace(/\s/g,'').match(/^(?:第)?(\d{1,3}|[一二三四五六七八九十百零〇]+)(?:年|回)?$/);
      const numberQuery=numeral?Number(numeral[1])||numerals.get(numeral[1].replace('〇','零')):0;
      const terms=query.split(/\s+/u).filter(Boolean).map(q=>glossary.get(q)||[q]);
      const matches=(words,forms)=>forms.some(t=>words.includes(t));
      const person=query&&references?.normalize(query);
      const mentions=new Map();
      if(person)for(const {ch,n} of references.lookup([person])){
        const at=locate(ch,n);
        if(at&&!mentions.has(at.row))mentions.set(at.row,at.step);
      }
      const results=[];
      // A year can cover several stories. Only a known passage or story gets a bookmark.
      const selected=from?.row||all.find(r=>r.card.index===index)||
        (place&&all.find(r=>r.card.year===year&&r.card.loc===place));
      for(const row of all){
        const {card,steps,title,records}=row;
        if(era&&card.era!==era)continue;
        const current=local&&selected===row;
        let rank=0,step,record;
        if(numberQuery){
          if(numberQuery>=184){
            record=records.find(e=>e.year===numberQuery);
            if(card.year!==numberQuery&&!record)continue;
            rank=card.year===numberQuery?2:1;
          }else if(row.ch!==numberQuery)continue;
        }else if(query){
          const include=from?.row===row;
          const literal=mentions.has(row);
          const event=records.find(e=>e.terms===query)||records.find(e=>query.length>1&&e.terms.includes(query));
          if(event?.terms===query)record=event;
          if(!include&&!event&&!literal&&!terms.every(keys=>matches(row.fields,keys)))continue;
          step=steps.find(s=>terms.every(keys=>matches(s.terms,keys)));
          const source=number(event?.sourceParagraph);
          const at=source&&locate(row.ch,source);
          if(at?.row===row)step=at.step;
          if(literal&&!step)step=mentions.get(row);
          // A linked event may cover multiple sections. A matching place can sort
          // them, but cannot by itself select a quoted passage.
          rank=include?6:event?.terms===query?5:terms.every(keys=>matches(title,keys))?4:step?3:event?2:1;
          if(record&&record.locationId===card.loc)rank+=0.5;
          if(person)rank=(literal?12:0)+(card.year===year?6:0)+rank;
        }
        if(from?.row===row)step=from.step;
        results.push({row,step,current,rank,record});
      }
      if(query)results.sort((a,b)=>b.rank-a.rank);
      const active=results.find(a=>a.current)||local&&results.find(a=>a.row.card.year===year);
      const view=Choices.select({items:results,active,page,size:take});
      return {...view,query,game,active,person,separate:person&&references.contexts(person).length>1};
    }
    return {all,locate,read};
  }
  return {create,take};
});
