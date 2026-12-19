// An index starts close to the passage being read. Typing immediately
// searches the complete index, even when a small section was open.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AtlasChoices=api;
})(globalThis,function(){
  'use strict';
  const normalize=q=>String(q).normalize('NFKC').trim().toLowerCase();
  function select({items,groups=[],group=0,query='',key,active,page,size=5}){
    const words=normalize(query).split(/\s+/).filter(Boolean);
    const list=words.length?items.filter(item=>{
      const term=normalize(key(item));
      return words.every(part=>term.includes(part));
    }):groups[group]?.items||items;
    const pages=Math.max(1,Math.ceil(list.length/size));
    const current=Math.min(pages-1,Math.max(0,page??Math.floor(list.indexOf(active)/size)));
    return {current,pages,count:list.length,visible:list.slice(current*size,(current+1)*size)};
  }
  function mount(host,{items,groups=[],key,active,row,placeholder='查找',size=5,empty='没有找到，试试别的字。',extra='',search=true,query='',format=String,onRows,initialGroup=0}){
    const scopes=groups.filter(g=>g.items.length);
    let group=scopes[initialGroup]?initialGroup:0,page;
    host.innerHTML='<div class="choiceList">'+(search?'<input type="search" class="choiceQuery" aria-label="'+placeholder+'" placeholder="'+placeholder+'" autocomplete="off">':'')+
      '<div class="choiceGroups" role="group" aria-label="选择范围">'+scopes.map(({label,items,count},i)=>'<button data-scope="'+i+'">'+label+'<small>'+(count??items.length)+'</small></button>').join('')+'</div>'+
      '<div class="choiceHint"></div><div class="choiceRows"></div><div class="choicePager"></div>'+extra+'</div>';
    const pick=s=>host.querySelector(s),queryBox=pick('.choiceQuery');
    if(queryBox)queryBox.value=query;
    const bar=pick('.choicePager'),switches=pick('.choiceGroups'),hint=pick('.choiceHint'),rows=pick('.choiceRows');
    function render(){
      const term=format(queryBox?.value||'').trim();
      const {visible,count,pages,current}=select({items,groups:scopes,group,query:term,key,page,active,size});
      page=current;
      switches.hidden=!!term||scopes.length<2;
      switches.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===group?'true':'false'));
      hint.hidden=!term;hint.textContent=term?'全部结果 · '+count+' 项':'';
      const renderRow=(!term&&scopes[group]?.row)||row;
      rows.innerHTML=count?visible.map(renderRow).join(''):'<p class="nothing">'+(typeof empty==='function'?empty(term):empty)+'</p>';
      if(onRows&&count)onRows(visible,rows);
      bar.hidden=pages<2;
      bar.innerHTML=pages<2?'':'<button data-page="-1" '+(!page?'disabled':'')+'>‹　上一页</button>'+
        '<span role="status">'+(current*size+1)+'–'+Math.min(count,(current+1)*size)+' / '+count+'</span>'+
        '<button data-page="1" '+(page+1===pages?'disabled':'')+'>下一页　›</button>';
    }
    host.firstElementChild.choiceState={
      save:()=>({group,page,query:queryBox?.value||''}),
      restore:state=>{
        if(!state)return;
        if(queryBox&&typeof state.query==='string')queryBox.value=state.query.slice(0,80);
        group=Number.isInteger(state.group)&&scopes[state.group]?state.group:0;
        page=Number.isInteger(state.page)?state.page:undefined;
        render();
      }
    };
    if(queryBox)queryBox.oninput=()=>{page=0;render()};
    switches.onclick=e=>{
      const button=e.target.closest('button');if(!button)return;
      e.stopPropagation();group=Number(button.dataset.scope);page=undefined;render();
    };
    bar.onclick=e=>{
      const button=e.target.closest('button');if(!button)return;
      e.stopPropagation();const step=button.dataset.page;
      page+=Number(step);render();
      const restore=bar.querySelector('[data-page="'+step+'"]:enabled')||bar.querySelector('button:enabled');
      restore?.focus({preventScroll:true});
      if(rows.getBoundingClientRect().top<0)rows.scrollIntoView({block:'nearest'});
    };
    render();
  }
  return {select,mount};
});
