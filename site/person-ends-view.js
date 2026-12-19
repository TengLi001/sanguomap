(function(root){
  'use strict';
  function create({get,cn,text,load,print,panel,trail,row}){
    const clip=(s,n)=>s.length>n?s.slice(0,n)+'…':s;
    const label=a=>'第 '+a.ch+' 回 · 第 '+a.n+' 段';
    function toggle(s){
      const title=s.side==='last'?'最后':'最早';
      return '<div class="endTitle"><strong>'+text(s.name)+(s.context?.label?' · '+text(s.context.label):'')+'</strong>'+
        '<div aria-label="切换首尾">'+['first','last'].map(side=>{
          const code=get().entry(s.name,side,s.context?.id)?.token;
          const current=s.side===side;
          return '<button data-edge="'+code+'" aria-pressed="'+current+'" '+(current?'disabled':'')+'>'+(current?title:side==='first'?'最早':'最后')+'</button>';
        }).join('')+'</div></div>';
    }
    function markup(s){
      const title=toggle(s),last=s.side==='last';
      if(!s.context){
        return title+'<p class="localNote">同名分读。先选要查的身份。</p>'+
          s.contexts.map(g=>row('data-edge="'+get().entry(s.name,s.side,g.id).token+'"',
            '第 '+g.mentions.at(last?-1:0).ch+' 回',g.label)).join('');
      }
      const {scene:a,mention:b,context:c,report:r}=s;
      const scope=(last?'最后':'最早');
      const story=a?'<section class="endScene"><p>在场选段 · '+scope+'一幕</p>'+
        '<button data-edge-map="'+s.token+'"><small>'+a.scene.year+' 年　／　演义 · '+label(a)+'</small>'+
        '<strong>'+text(a.scene.title)+'</strong><span>'+(a.approx?'纪事相关地 · '+a.city.name:'在场地点 · '+a.city.name)+' ↗</span></button>'+
        '<button class="endRead" data-edge-read="'+s.token+'" data-edge-ref="'+a.ref+'"><span>'+text(clip(cn(a.g.quote),81))+'</span><i>›</i></button></section>':'';
      const report=r?'<section class="endMention"><p>身后消息 · '+label(r)+'</p>'+
        '<button class="endRead" data-edge-read="'+s.token+'" data-edge-ref="'+r.ref+'"><span>'+text(cn(r.g.quote))+'</span><i>›</i></button></section>':'';
      const same=a&&b&&a.ref===b.ref;
      const place=b?'<section class="endMention"><p>'+(s.context.label?'这个身份':'姓名索引')+' · '+scope+'一段</p>'+
        '<button class="endRead" data-edge-read="'+s.token+'" data-edge-ref="'+b.ref+'"><div><small>'+label(b)+(same?'　与上面同段':'')+'</small>'+
        '<span class="endExcerpt">'+text(cn(b.words[0]))+'</span></div><i>›</i></button><div class="endGround"></div></section>':'';
      const caveat=!a?'现有选幕没有收录可确认的在场场景。书中提名不能确定本人地点。':
        '在场只看已选的 '+c.scenes.length+' 幕。'+(a.approx?'图上标的是相关纪事地点。':'')+
          (b?'姓名与别称还会出现在谈话、书信和追忆中。':'这里只收录能核实身份的选段。');
      const single=s.contexts.length===1?row('data-hero="'+s.name+'"','英雄如星','沿原著读'+s.name):
        row('data-edge="'+get().entry(s.name,s.side).token+'"','同名分读','换一个身份');
      return title+story+report+place+'<p class="referenceScope">'+caveat+'</p>'+single;
    }
    async function excerpt(host,s){
      const mark=host.querySelector('.endExcerpt'),b=s.mention;
      if(!mark||!b)return;
      try{
        const ch=await load('reading/'+String(b.ch).padStart(3,'0'));
        if(!mark.isConnected)return;
        const raw=ch.paragraphs[b.n-1].text;
        const pieces=root.NovelReferences.extract(raw,b.words,innerWidth<500?47:65);
        mark.innerHTML=pieces.map(([a,match])=>match?'<mark>'+text(cn(a))+'</mark>':text(cn(a))).join('');
        const span=print.describe(b.ch,b.n,raw.indexOf(b.words[0]),b.words[0].length);
        if(span?.part)host.querySelector('.endGround').innerHTML='<button data-sample="'+span.key+'">查这段的地名与年份 ↗</button>';
      }catch{mark.textContent='读原段核对「'+cn(b.words[0])+'」'}
    }
    function draw(host,s){
      host.innerHTML='<div class="personEnds" data-end-token="'+s.token+'">'+markup(s)+'</div>';
      excerpt(host,s);
    }
    function open(s){
      if(!s)return false;
      trail.enter(s.token);
      panel('首尾对读','<div id="endReading"></div>');
      draw(document.getElementById('endReading'),s);
      return true;
    }
    function link(name,id){
      const s=get().entry(name,'last',id);
      return s?'<button class="readEnds" data-edge="'+s.token+'">在场与提名 · 首尾对读　›</button>':'';
    }
    function cite(previous,ref){
      const token=previous||document.querySelector('#results [data-end-token]')?.dataset.endToken;
      return /^(?:last|first)-/.test(token||'')?get().quote(get().decode(token),ref):undefined;
    }
    return {open,draw,cite,link};
  }
  root.PersonEndsView={create};
})(globalThis);
