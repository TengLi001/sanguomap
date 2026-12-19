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
  // A place is narrower than a polygon. Inclusive year ranges describe the
  // selected stage of a year. The same facts feed captions, markers and comparisons.
  const rulings=[
    ['xiapi',198,198,'wei','武帝纪·建安三年'],
    ['xiapi',199,199,'shu','先主传·车胄'],
    ['wancheng',199,199,'wei','武帝纪·建安四年十一月'],
    ['hefei',200,220,'wei','刘馥传、张辽传；通鉴卷63、卷67'],
    ['xinye',201,207,'guest','先主传·屯新野；刘表辖下驻地'],
    ['xiangyang fancheng',190,207,'biao','通鉴卷59·刘表治襄阳；樊城按邻近防区推定'],
    ['xiangyang fancheng',208,264,'wei','武帝纪、关羽传、曹仁传；按魏方守备阶段。陈邵短据襄阳未另拆年'],
    ['xiangyang fancheng',265,280,'jin','晋书·武帝纪、羊祜传'],
    ['jingzhou nanjun jiangling',208,208,'wei','周瑜传·曹仁留守'],
    ['jingzhou nanjun jiangling',209,209,'wu','周瑜传·屯据江陵'],
    ['jingzhou nanjun jiangling',210,218,'shu','鲁肃传、先主传；通鉴卷66、67'],
    ['jingzhou nanjun jiangling gongan yidu',219,279,'wu','吕蒙传、陆逊传；通鉴卷68'],
    ['changsha guiyang lingling wuling',208,214,'shu','先主传；通鉴卷65，赤壁后南徇'],
    ['changsha guiyang',215,218,'wu','先主传·建安二十年'],
    ['gongan',209,214,'shu','通鉴卷66·油口改公安，刘备驻营'],
    ['lingling wuling gongan',215,218,'shu','先主传·建安二十年'],
    ['shangyong',209,218,'shen','刘封传注引魏略·申氏地方势力，曾受曹操授职'],
    ['shangyong',219,219,'shu','刘封传·申耽降'],
    ['shangyong',220,226,'wei','刘封传、文帝纪；通鉴卷69'],
    ['shangyong',227,227,'meng','通鉴卷70、71；孟达谋反，年际过渡'],
    ['shangyong',228,262,'wei','通鉴卷71；司马懿破新城'],
    ['zigui',221,221,'shu','先主传·军次秭归'],
    ['yiling',221,221,'wu','先主传、陆逊传·次年春进至夷陵']
  ];
  // Keep the limits of each ruling visible, especially for years outside its interval.
  const byPlace=new Map();
  for(const [ids,start,end,group,source] of rulings){
    for(const id of ids.split(' ')){
      if(!byPlace.has(id))byPlace.set(id,[]);
      byPlace.get(id).push({start,end,group,source});
    }
  }
  function evidence(id,year){
    const stages=byPlace.get(id)||[];
    const current=stages.find(s=>s.start<=year&&year<=s.end);
    const shared=['jingzhou','nanjun','jiangling'].includes(id);
    return {current,stages,shared};
  }
  function landmarks(id,events){
    const years=events.map(e=>e.year);
    for(const stage of evidence(id).stages)years.push(stage.start);
    return [...new Set(years)].sort((a,b)=>a-b);
  }
  function annualFrames(samples,annual){
    return annual.map(([year])=>{
      const base=samples.findLast(t=>t.year<=year);
      const cities={};
      for(const [ids,start,end,group] of rulings){
        if(year>=start&&year<=end)for(const id of ids.split(' '))cities[id]=group;
      }
      return {...base,year,base:base.year,cities};
    });
  }
  function create(samples,local,owner){
    const first=samples[0].year,last=samples.at(-1).year;
    const byYear=Array.from({length:last-first+1},(_,i)=>samples.filter(s=>s.year<=i+first).at(-1));
    const snap=y=>byYear[y-first];
    const labels=new Map();
    function point(id,t){
      const key=id+'-'+t.year;
      if(!labels.has(key))labels.set(key,{sample:t.year,base:t.base??t.year,...owner(t,id)});
      return labels.get(key);
    }
    // Inclusive intervals, sorted by time even when the divider has been reversed.
    function spans(id,a,b){
      const out=[];
      for(let y=Math.min(a,b);y<=Math.max(a,b);y++){
        const at=point(id,snap(y)),previous=out.at(-1);
        if(previous&&previous.group===at.group&&previous.name===at.name&&previous.city===at.city)previous.end=y;
        else out.push({...at,start:y,end:y});
      }
      return out;
    }
    function detour(id,a,b){
      const first=point(id,snap(a)),last=point(id,snap(b));
      if(!first.group||first.group!==last.group)return null;
      for(let y=Math.min(a,b)+1;y<Math.max(a,b);y++){
        const at=point(id,snap(y));
        if(at.group&&at.group!==first.group)return {first,at,last};
      }
      return null;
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
      const same=left.base===right.base;
      const winter=['jingzhou','nanjun','jiangling','gongan'].includes(id)&&start<=219&&end>=219;
      let lead;
      if(same&&path.length===1)lead=a===b?'两侧选了同一年。拨动下方年尺，换一换右图。':
        '两年沿用同一幅 '+left.base+' 年版图。'+(events.length?'这段时间，此地仍有 '+events.length+' 件纪事可读。':'这段时间本站未收录此地纪事。');
      else if(winter)lead='219 年取冬季。关羽北攻樊城时，江陵还在刘备一方。吕蒙袭取公安、江陵后，两城转归孙权。';
      else if(story)lead=story.lead;
      else if(!left.group||!right.group)lead='有一侧缺少此地的色块记录。可另查这段时间的纪事。';
      else if(path.length>2)lead='中间还出现过「'+path[1].name+'」的标注。展开逐年看一看。';
      else if(events.length)lead=events[0].year+' 年，'+events[0].title+'。'+(events.length>1?'再读这段时间的另外 '+(events.length-1)+' 件纪事。':'');
      else lead=next?'下一次图上分组变化在 '+next.year+' 年。':'这段时间本站未收录此地纪事。试着点图上的另一座城。';
      return {p,id,a,b,start,end,left,right,events,path,story,same,winter,lead,next:next?.year};
    }
    return {snap,read,spans,detour};
  }
  return {create,readings,annualFrames,rulings,evidence,landmarks};
});
