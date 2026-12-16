// Pick a place, then a witness. Map positions use the same locations as the atlas.
window.StarViews=function({model,modal,popup,text}){
 const places=new Map(Object.values(window.SANGUO_DATA.locations).map(p=>[p.id,p]));
 const chapters={
  jing:['荆州 · 一封降书',[
   ['xiangyang','cong','writeletter','写信的人','给曹操的降书，在这里落笔。'],
   ['wancheng','cao','receipt','收信的人','宋忠把信交到曹操手里，听到给刘琮的许诺。'],
   ['xinye','guan','news','带来消息的人','先在渡口认出宋忠，再带他到新野。'],
   ['xinye','liu','news','最后听见的人','叔父才知道侄子已经交出了荆州。'],
   ['fancheng','liang','crowd','出主意的人','离开樊城时，谁愿意一同过江？'],
   ['fancheng','', 'ferrycry','渡口百姓','把孩子带上，把老人扶好。船开了，两岸都在哭。']
  ]],
 };
 function open(key='jing',index=0){
  const [title,rows]=chapters[key],row=rows[index];
  const [place,person,id,role,copy]=row,s=model.byId.get(id);
  const city=places.get(place);
  const locations=[...new Set(rows.map(r=>r[0]))].map(id=>places.get(id));
  const axis=(k,v)=>{const a=locations.map(p=>p[k]);return (v-Math.min(...a))/(Math.max(...a)-Math.min(...a)||1)};
  const dots=locations.map(p=>[24+axis('lng',p.lng)*154,24+(1-axis('lat',p.lat))*146]);
  const map='<svg viewBox="0 0 278 204" aria-label="荆州纪事地点，北向上"><g fill="none" stroke="#809d9c55">'+
   '<path d="M0 145 Q60 178 130 158T278 162" stroke="#88cce3" stroke-width="4"/>'+
   '<path d="M0 27H278M0 99H278M32 0V204M138 0V204M240 0V204" stroke-dasharray="2 4"/>'+
   '</g><text x="240" y="25" fill="#bde7ef">北 ↑</text>'+
   dots.map(([x,y],i)=>{
    const p=locations[i],on=p===city,color=on?'#ffdb9b':'#b4cee0';
    return '<g><circle cx="'+x+'" cy="'+y+'" r="'+(on?6:3)+'" fill="'+color+'"/><text fill="'+color+'" x="'+(x+13)+'" y="'+(y+(p.id==='fancheng'?-6:p.id==='xiangyang'?19:6))+'">'+p.name+'</text></g>';
   }).join('')+'</svg>';
  popup(title,'<div class="starLens"><div>'+map+'</div><section><small>'+s.year+' 年 · '+city.name+' · '+role+'</small><h4>'+text(s.title)+'</h4><p>'+text(copy)+'</p><a target="_blank" rel="noopener" href="#world='+s.year+'&at='+place+'">查看图志中的'+city.name+' ↗</a></section></div>'+
   '<div class="lensChoices">'+rows.map(([l,k],i)=>'<button data-chooseview="'+i+'" aria-pressed="'+(i===index)+'">'+places.get(l).name+' · '+(k?model.people.get(k).name:'百姓')+'</button>').join('')+'</div>'+
   '<button class="starRow" data-skyto="'+id+'">读这一幕<span>第 '+s.groups[0].ref.split('.')[0]+' 回 ↗</span></button>');
  modal.querySelectorAll('[data-chooseview]').forEach(b=>b.onclick=()=>open(key,Number(b.dataset.chooseview)));
 }
 return {open};
};
