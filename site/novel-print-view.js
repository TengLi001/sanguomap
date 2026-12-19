// One on-demand, local full-book search. We never infer identities here.
(function(root){
  'use strict';
  function create({print,book,cn,text,off,panel,trail,drawer}){
    let job,ready,progress=0;
    const word=print.word;
    const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
    const entry=q=>{
      const w=word(q);
      return w?'<button class="printEntry" data-whole="'+w+'">查原著原字「'+w+'」　→</button>':'';
    };
    const report=n=>{
      progress=n;
      const el=drawer.querySelector('#printCount');
      if(el)el.textContent=n+' / 120 回';
    };
    async function prepare(){
      let lines;
      if(off)lines=print.portable(off);
      else{
        const res=await fetch('data/reading/source.txt');
        if(!res.ok)throw Error('Unavailable source');
        lines=print.unpack(await res.text());
      }
      ready=await print.index(lines,report,pause);
      return ready;
    }
    const ensure=()=>job??=prepare().catch(error=>{job=null;progress=0;throw error});
    const cached=span=>ready?.series(span);
    const series=async span=>(await ensure()).series(span);
    const clip=s=>text(cn(s));
    function draw(host,list){
      const parts=book().byId;
      const follow=ready.series(list.find(r=>r.part))?' data-repeat':'';
      const row=r=>{
        const p=parts.get(r.part);
        const jump=p?'<button data-sample="'+r.key+'"'+follow+' aria-label="看'+p.points[0].name+'和同篇人物">'+p.points[0].name+' · 看图 ↗</button>':'';
        const q=BookStars.excerpt(r.raw,r,innerWidth<500?36:51);
        return '<section class="referenceRow"><div><span>第 '+r.ch+' 回 · 第 '+r.n+' 段</span>'+jump+'</div>'+
          '<button class="citation" data-ref="'+r.ref+'" data-literal><span>'+clip(q.before)+'<mark>'+clip(q.word)+'</mark>'+clip(q.after)+'</span><i>›</i></button></section>';
      };
      const key=r=>{
        const p=parts.get(r.part);
        return [r.ref,'第'+r.ch+'回',p?.title,...p?.points.map(x=>x.name)||[],r.simple].join(' ');
      };
      host.innerHTML='<p class="referenceScope">全书 '+list.length+' 段含这些字。书信、传闻和同名也会列入。</p><div></div>';
      AtlasChoices.mount(host.lastElementChild,{items:list,size:4,row,key,format:cn,search:list.length>4,placeholder:'按回次、地点或段中文字筛选'});
      const at=history.state?.atlasPoint;
      if(at&&host.isConnected){
        host.querySelector('.choiceList').choiceState.restore(at.lists?.[0]);
        host.querySelectorAll('input,button,a,select')[at.index]?.focus({preventScroll:true});
        drawer.scrollTop=at.top;
      }
    }
    async function run(host,q){
      host.innerHTML='<p role="status">正在查原著　<span id="printCount">'+(progress?progress+' / 120 回':'')+'</span></p>';
      let find;
      try{
        find=await ensure();
      }catch{
        host.innerHTML='<p>暂时读不到这版原著。<button class="printEntry" data-print-retry>重新载入</button></p>';
        return;
      }
      if(!host.isConnected)return;
      const list=find(q);
      if(!list.length){host.innerHTML='<p role="status">通查 120 回，没有找到这串字。可以回去试试更短的写法。</p>';return}
      draw(host,list);
    }
    function open(value,last=true){
      const q=word(value);
      if(!q)return false;
      trail.enter('fullText');
      panel('查原著 · '+q,'<div id="printLedger" data-word="'+q+'"></div>');
      if(last)run(drawer.querySelector('#printLedger'),q);
      return true;
    }
    function reload(){
      const host=drawer.querySelector('#printLedger');
      if(host)run(host,host.dataset.word);
    }
    return {entry,word,open,reload,cached,series};
  }
  root.NovelPrintView={create};
})(globalThis);
