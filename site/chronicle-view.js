(function(root){
  'use strict';
  const number=n=>String(n).padStart(2,'0');
  const numerals='一二三四五六七八九十'.split('').concat(['十一','十二']);
  function create(path,annual,row,places){
    const base=Object.fromEntries(Object.entries(places).map(([key,p])=>[key,p.name]));
    const {steps,parts}=path;
    function index(current){
      const currentIndex=current?.page;
      return '<p class="localNote">沿着地图读完十二章，或选一个想知道的问题。地图上的箭头表示方向，虚线表示对照或关联，均非具体行军路线。</p>'+
        parts.map(part=>{
          const {number:n,start,stop,title,question,first,count}=part;
          const open=current?.number===n;
          return '<details class="courseChapter" '+(open?'open':'')+'><summary>'+
            '<small>'+start+'—'+stop+'　'+title+'</small><b>'+question+'</b></summary>'+
            steps.slice(first,first+count).map(t=>row('data-turn="'+t.key+'"'+(currentIndex===t.page?' aria-current="step"':''),t.year+' 年',t.heading)).join('')+'</details>';
        }).join('');
    }
    function sources(t){
      return '<h3>'+t.heading+'</h3><p>'+t.body+'</p>'+
        (t.topic?'<p>'+t.detail+'</p><p class="localNote">'+t.topic.scope+'</p>'+
          (t.course?row('data-turn="'+t.course+'"','天下大势','读这一年的前后事'):''):
          '<p class="localNote">本页按史事串讲，问题与地理对照为编者解读。引及《三国演义》处另标。点地图上的地名可读当地前后事。</p>')+
        (t.references.length?'<h3>追到史传</h3>'+t.references.map(([slug,label,quote])=>
          Collation.source(slug,'《'+(slug.startsWith('資')?'资治通鉴':slug.startsWith('晉')?'晋书':'三国志')+'》卷 '+Number(slug.split('卷')[1])+'　'+label,quote)).join(''):'')+
        '<h3>对照编年</h3>'+[...t.years].sort((a,b)=>a-b).map(y=>{
          const entry=annual[y-184];
          return '<h4>'+y+' 年　'+entry[2]+'</h4><p>'+entry[3]+'</p>'+Collation.bibliography(entry);
        }).join('')+
        '<h3>图上的地方</h3>'+t.pins.map(p=>row('data-city="'+p.id+'"',p.name,p.note+' · 查看历年纪事')).join('')+
        '<p class="localNote">地图按年展示选定时点，不能代替同年各月的形势。古地名与水系为示意。箭头表示行动方向，虚线表示联系，不复原道路。</p>'+
        row('data-act="events"','编年',t.year+' 年史事与演义');
    }
    function rail(track){
      track.innerHTML='<div class="playback"><button data-act="prev" aria-label="上一页">‹</button>'+
        '<button id="play" data-act="play" aria-label="自动播放">▶</button><button data-act="next" aria-label="下一页">›</button></div>'+
        '<div class="rail"><div class="line"></div><div class="ticks">'+steps.map(t=>
          '<i style="left:'+100*t.page/(steps.length-1)+'%"></i>').join('')+'</div>'+
        '<input type="range" id="time" aria-label="天下大势 · 按页翻阅" min="0" max="'+(steps.length-1)+'">'+
        '<div class="ticks names">'+parts.map(p=>'<button data-turn="'+steps[p.first].key+'" title="'+p.title+' · '+p.question+
          '" style="left:'+100*p.first/(steps.length-1)+'%">'+p.start+'</button>').join('')+'</div></div>'+
        '<button class="compareBtn" data-act="chapters">全卷目录　<span></span></button>';
    }
    function placeContext(id,pair,year,active,compact=false){
      const ids=[id,pair?.id].filter(Boolean);
      const [y,loc,title,summary]=annual[year-184];
      const group=path.steps.filter(t=>t.pins.some(p=>ids.includes(p.id)));
      const match=group.filter(t=>t.year===year);
      const current=match.find(t=>active?.key===t.key)||match[0];
      const exact=ids.some(name=>base[name]===loc);
      const inBook=exact||current;
      if(compact)return current?'<button class="hereCourse" data-turn="'+current.key+'">读大势 · '+current.heading+'　→</button>':
        exact?'<button class="hereCourse" data-act="events">史事 · '+title+'　→</button>':'';
      const note=inBook?'<h3>'+y+' 年 · '+(exact?'史事':'大势中的这处地方')+'</h3>'+
        '<p>'+(exact?summary:current.body)+'</p>'+
        (current?(active===current?row('data-act="sources"','史料','对照史传与编年'):
          row('data-turn="'+current.key+'"','回到图上',current.heading)):Collation.bibliography(annual[y-184])):'';
      const others=group.filter(t=>t!==current);
      return note+(others.length?'<details class="yearRoute"><summary>从天下大势看'+base[id]+' · '+others.length+' 页</summary>'+
        others.map(t=>row('data-turn="'+t.key+'"',t.year+' 年',t.heading)).join('')+'</details>':'');
    }
    function draw(t,track,intro){
      const prev=steps[t.page-1],next=steps[t.page+1];
      document.getElementById('courseKey').textContent=t.arrows.some(a=>a.water)?'亮线 · 现代长江水系参照':
        t.arrows.some(a=>a.directed)?'箭头示方向 · 非实走路线':t.arrows.length?'虚线 · 两地对照':'聚焦 · '+t.pins[0].name;
      const time=document.getElementById('time');
      time.value=t.page;time.setAttribute('aria-valuetext',t.year+'年 · '+t.heading+'，全卷第'+(t.page+1)+'页');
      track.style.setProperty('--pos',100*t.page/(steps.length-1)+'%');
      track.querySelector('[data-act=prev]').disabled=!prev;
      track.querySelector('[data-act=next]').disabled=!next;
      track.querySelector('.compareBtn span').textContent=number(t.page+1)+' / '+steps.length;
      track.querySelectorAll('[data-turn]').forEach((b,i)=>b.setAttribute('aria-current',i===t.i?'step':'false'));
      const pair=ChronicleVoices.byPage.get(t.key);
      const reading=pair?'<button class="courseNext" data-voices="'+t.key+'"><small>演义 · '+pair.names+'</small><span>'+pair.title+' ↗</span></button>':'';
      const main=next?'<button class="primary" data-act="next">下一页　→</button>':'<button class="primary" data-turn="'+steps[0].key+'">回到开篇　↺</button>';
      intro.innerHTML='<div class="courseTop"><button data-act="chapters">天下大势　卷'+numerals[t.i]+' · '+t.title+'　⌄</button>'+
        '<button data-act="freeMap">自由看图</button></div>'+
        '<div class="meta"><i></i>公元 <b>'+t.year+'</b> 年</div><h1 tabindex="-1">'+t.heading+'</h1>'+
        '<p>'+t.body+'</p>'+
        '<div class="actions">'+main+reading+'<span class="courseLinks"><button data-act="sources">据何而说？</button><button data-act="events">本年纪事</button></span></div>'+
        (reading&&next?'':next?'<button class="courseNext" data-turn="'+next.key+'"><small>'+(next.number===t.number?'接着看':'下一章')+
          '</small><span>'+(next.number===t.number?next.heading:next.question)+'</span></button>':
          '<button class="courseNext" data-full data-ref="120.47">读《三国演义》末诗　↗</button>');
    }
    return {draw,index,sources,rail,placeContext};
  }
  root.ChronicleView={create};
})(globalThis);
