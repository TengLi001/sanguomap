// Each game starts at one year, one literary place, and an identifiable
// passage. Only the local history entry knows where the reader was before.
(function(root,factory){
  if(typeof module==='object')module.exports=factory(require('./qin'),require('./oars'));
  else root.Interludes=factory(root.Qin,root.Oars);
})(globalThis,function(Qin,Oars){
  'use strict';
  const items=[
    {id:'qin',name:'空城听琴',year:228,place:'xicheng',town:'西城',image:'xicheng',
      chapter:95,terms:['空城计','空城','古琴','听琴','城楼琴声','抚琴','弹琴'],paragraphs:[10,11,12],figures:['诸葛亮','司马懿','司马昭'],event:'e343',
      scenes:['strings','doubt'],description:'记住城楼上的琴声',model:Qin},
    {id:'oars',name:'草船借箭',year:208,place:'sanjiangkou',town:'三江口',image:'watercamp',
      chapter:46,terms:['草船','取箭','孔明借箭','借箭','雾中取箭','擂鼓','江雾'],paragraphs:[7,8,9,10],
      figures:['诸葛亮','鲁肃','曹操'],event:'e157',scenes:['fog'],description:'雾中移船，让两舷都接满箭',model:Oars}
  ];
  const get=key=>items.find(g=>g.id===key);
  function select({year,place,scene,actor,book}){
    return items.find(g=>{
      if(book)return book.part.ch===g.chapter&&(book.spans||[book.span]).some(p=>g.paragraphs.includes(p.n));
      if(scene)return g.scenes.includes(scene);
      if(year!==g.year)return false;
      return actor?g.figures.includes(actor):!place||g.place===place;
    });
  }
  function button(g){
    return g?'<button class="indexEntry gameEntry" data-play-story="'+g.id+'"><strong>'+g.town+'</strong><span>'+g.name+
      '<small>演义 · '+g.year+' 年　'+g.description+'</small></span><i aria-hidden="true">›</i></button>':'';
  }
  function search(term){
    if(!term)return '';
    return items.filter(g=>g.name===term||term.length>1&&g.name.includes(term)||g.terms.includes(term)).map(button).join('');
  }
  function hash(g,s){
    return 'world='+g.year+'&at='+g.place+'&play='+g.id+(s?'&take='+g.model.code(s):'');
  }
  function create({host,go,picture,off}){
    let session;
    function dispose(){
      if(!session)return;
      session.dispose();
      host.close();host.replaceChildren();
      session=null;
    }
    function launch(id,from){
      const g=get(id);
      if(g)go(hash(g),false,{playFrom:from});
    }
    function restore(a){
      const g=get(a.get('play'));
      if(!g||a.get('world')!==String(g.year)||a.get('at')!==g.place)return false;
      const s=g.model.read(a.get('take'))||g.model.start();
      const from=history.state?.playFrom;
      const town='world='+g.year+'&at='+g.place;
      const quit=()=>from&&history.length>1?history.back():go(town,true);
      document.title=g.name+' · 三国图志';
      host.className='playing-'+g.id;
      host.style.setProperty('--scene-paint','url("'+picture(g.image)+'")');
      host.innerHTML='<div class="playNav"><button data-play-return>← <span></span></button><div>'+
        (off?'':'<button data-play-share>邀人同玩</button>')+
        '<button data-play-sound aria-pressed="true">声音 开</button></div></div>'+
        '<div class="playNote" role="status" hidden></div><div class="playBody"></div>';
      host.querySelector('[data-play-return] span').textContent=from||g.year+' 年 · '+g.town;
      host.querySelector('[data-play-return]').onclick=quit;
      host.oncancel=e=>{e.preventDefault();quit()};
      host.showModal();host.scrollTop=0;
      function save(state,detail){
        const h=hash(g,state);
        if(location.hash!=='#'+h)history.replaceState(history.state,'','#'+h);
        window.AtlasActivity?.record({key:'game:'+g.id,kind:'game',title:g.name+' · '+g.town,detail,href:'atlas.html#'+h});
      }
      function visit(address){
        if(!address)return;
        const state=address.includes('&open=')?{atlasSteps:1}:address.includes('&hero=')?{heroFrom:g.name}:{personFrom:g.name};
        go(address,false,state);
      }
      const note=host.querySelector('.playNote');
      let timer;
      const share=host.querySelector('[data-play-share]');
      if(share)share.onclick=async()=>{
        const url=new URL(location.href);url.search='';url.hash=hash(g,session.challenge());
        clearTimeout(timer);note.hidden=false;
        try{
          await navigator.clipboard.writeText(url.href);
          note.textContent='已复制同一局的开场链接';
          timer=setTimeout(()=>note.hidden=true,2300);
        }catch{
          const field=document.createElement('input');
          field.readOnly=true;field.value=url.href;field.setAttribute('aria-label','本局开场链接');
          const done=document.createElement('button');done.textContent='收起';done.onclick=()=>note.hidden=true;
          note.replaceChildren(field,done);field.focus();field.select();
        }
      };
      const view={qin:QinView,oars:OarsView}[g.id];
      const game=view.mount({host,frame:host.querySelector('.playBody'),g,s,save,visit});
      session={challenge:game.challenge,dispose(){clearTimeout(timer);game.dispose()}};
      return true;
    }
    return {dispose,restore,launch};
  }
  return {items,get,select,hash,create,button,search};
});
