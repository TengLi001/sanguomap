// Read a location against dated map samples and separately dated novel entries.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.Duet=api;
})(globalThis,function(){
  const readings=[
    {id:'jingzhou',a:208,b:219,title:'城里的家书',event:'e258',art:'city',ref:'76.15',
      quote:'有附家書者，有口傳音信者，皆言家門無恙，衣食不缺。',
      lead:'城里报来的平安，为什么让关羽身边的将士更想离开？',
      note:'跟着使者进城。吕蒙让他走访各家，消息传回营中，家眷安好，军士惦念的便是回去团聚。'},
    {id:'yecheng',a:200,b:204,title:'谁开了城门',event:'e113',art:'plums',ref:'33.3',
      quote:'阿瞞，汝不得我，安得入此門？',
      lead:'官渡之后又过四年，许攸指着城门，向曹操讨一句功劳。',
      note:'许攸在城门前喊的是曹操的小名。看曹操和众将的反应，同一句话，笑的人和不平的人各是谁？'},
    {id:'chengdu',a:211,b:214,title:'迎门与闭门',event:'e223',art:'spring',ref:'65.26',
      quote:'惟黃權，劉巴，閉門不出。',
      lead:'刘备进成都，百姓迎门，黄权、刘巴却闭了门。',
      note:'这一段有三道门。读过迎门的百姓和闭门的二人，再看谁亲自登门。'},
    {id:'hanzhong',a:211,b:219,title:'封好的府库',event:'e227',art:'king',ref:'67.17',
      quote:'見魯封閉庫藏，心甚憐之',
      lead:'两幅图之间，汉中还曾有过另一种颜色。看一看 215 年。',
      note:'图上「群雄」把许多人合成了一色。翻到南郑，张鲁离城时留下的府库，改变了曹操看他的眼光。'},
    {id:'chengdu',a:254,b:263,title:'屏风后的一声',event:'e412',art:'dusk',ref:'118.3',
      quote:'先帝非容易創立基業；今一旦棄之，吾寧死不辱也！',
      lead:'同是成都，这一回城里争的是降书该不该写。',
      note:'刘谌想的是先帝创业，后主问的是满城百姓。把父子的两段话连起来读，再回头看刘备入成都的那扇门。'},
    {id:'jianye',a:279,b:280,title:'又一封降书',event:'e424',art:'crossing',ref:'120.41',
      quote:'陛下何不效安樂公劉禪乎？',
      lead:'晋兵进建业，吴臣劝孙皓效仿的，竟是十七年前的刘禅。',
      note:'当年成都的降书到了这里，成了吴臣劝降的先例。再往下读，王濬又怎样迎接孙皓？'}
  ];
  function create(samples,local,owner){
    const first=samples[0].year,last=samples.at(-1).year;
    const byYear=Array.from({length:last-first+1},(_,i)=>samples.filter(s=>s.year<=i+first).at(-1));
    const snap=y=>byYear[y-first];
    const labels=new Map();
    function point(id,t){
      const key=id+'-'+t.year;
      if(!labels.has(key))labels.set(key,{sample:t.year,...owner(t,id)});
      return labels.get(key);
    }
    function read(id,a,b){
      const start=Math.min(a,b),end=Math.max(a,b),{p,list}=local.read(id);
      const left=point(id,snap(a)),right=point(id,snap(b));
      const events=list.filter(e=>e.year>=start&&e.year<=end);
      const path=[point(id,snap(start))];
      for(const t of samples){
        if(t.year<=start||t.year>end)continue;
        const current=point(id,t);
        if(path.at(-1).name!==current.name||path.at(-1).group!==current.group)path.push(current);
      }
      const next=samples.find(t=>t.year>end&&point(id,t).group!==path.at(-1).group);
      const story=readings.find(r=>r.id===id&&r.a===start&&r.b===end)||
        readings.find(r=>r.id===id&&events.some(e=>e.id===r.event)&&r.id!=='hanzhong');
      const same=left.sample===right.sample;
      const caution=id==='jingzhou'&&events.some(e=>e.id==='e258')&&end<=220;
      let lead;
      if(same)lead=a===b?'两侧选了同一年。拨动下方年尺，换一换右图。':
        '两年沿用同一幅 '+left.sample+' 年版图。'+(events.length?'这段时间，此地仍有 '+events.length+' 件纪事可读。':'这段时间本站未收录此地纪事。');
      else if(caution)lead='219 年图上仍标刘备，演义已写吕蒙入城。可对照 221 年图。';
      else if(story)lead=story.lead;
      else if(!left.group||!right.group)lead='有一侧缺少此地的色块记录。可另查这段时间的纪事。';
      else if(path.length>2)lead='中间还出现过「'+path[1].name+'」的标注。展开逐年看一看。';
      else if(events.length)lead=events[0].year+' 年，'+events[0].title+'。'+(events.length>1?'再读这段时间的另外 '+(events.length-1)+' 件纪事。':'');
      else lead=next?'下一次图上分组变化在 '+next.year+' 年。':'这段时间本站未收录此地纪事。试着点图上的另一座城。';
      return {p,id,a,b,start,end,left,right,events,path,story,same,caution,lead,next:next?.year};
    }
    return {snap,read};
  }
  return {create,readings};
});
