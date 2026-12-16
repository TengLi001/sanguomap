(() => {
  'use strict';
  const { scenes, sources, options, echoes } = Jingzhou;
  const byId = id => document.getElementById(id);
  const sheet = byId('sheet'), story = byId('story'), paper = byId('paper');
  const icons = {
    arrow: 'M2 12h19m-7-7 7 7-7 7',
    book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3V6Zm7-3v15m6-12v15',
    pen: 'M4 4h16v16H4zM8 8h8m-8 4h8m-8 4h5',
    share: 'M14 5l4-3 4 3-4 4-4-4ZM2 12l3-3 3 3-3 3-3-3Zm12 7 4-4 4 4-4 3-4-3ZM8 11l6-5M8 13l6 5',
    close: 'M5 5l14 14M5 19 19 5',
    compare: 'M4 5h15l-4-3m4 17H4l4 3M4 9v6m15-6v6',
    film: 'M2 4h20v16H2zM10 9l5 3-5 3z',
    back: 'M21 12H3m7-7-7 7 7 7'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[name] + '"/></svg>';
  const pad = n => String(n).padStart(2,'0');
  const mainButton = (attrs, text) => `<button class="primary" ${attrs}>${text}${icon('arrow')}</button>`;
  const linkButton = (panel, label, symbol) => `<button class="link" data-panel="${panel}">${icon(symbol)}${label}</button>`;
  const jump = i => 'data-go="' + i + '"';
  const panels = ['source','route','reply','echo','share','origin'];
  let index, plain, panel, choice, returnFocus, toast, simplified = false;
  const savedKey = 'sanguo-jingzhou-choice-v1';
  const validChoice = value => Object.hasOwn(options, value) ? value : '';
  const sky = byId('sky');
  const offline = window.JingzhouBundle;
  if (offline) {
    byId('share').hidden = true;
    byId('city').src = offline.pictures.city;
    const brand = document.querySelector('.brand');
    brand.href = '#at=city';
    brand.setAttribute('aria-label','从头读荆州篇');
  }
  if (!offline && new URLSearchParams(location.search).get('from')==='atlas') {
    const brand = document.querySelector('.brand');
    brand.href='atlas.html#stories=';
    brand.setAttribute('aria-label','回到关羽三篇');
  }
  const query=new URLSearchParams(location.search);
  const fromStars=!offline&&(history.state?.fromStars||
    (query.get('from')==='stars'&&['homemail','lettersback'].includes(query.get('scene'))&&query.get('scene')));
  if(fromStars){
    const brand=document.querySelector('.brand');
    brand.href='atlas.html#world=219&stars='+fromStars+'&journey='+fromStars+'&flow=0';
    brand.textContent='← 英雄如星';brand.setAttribute('aria-label','回到英雄如星');
    brand.onclick=e=>{
      const steps=1+(history.state?.starSteps||0);
      if(history.length>steps&&document.referrer.startsWith(new URL('atlas.html',location.href).href)){
        e.preventDefault();history.go(-steps);
      }
    };
  }
  const endLink = offline ? '<a class="finish" href="#at=city">从头再读</a>' : '<a class="finish" href="./#view=home">收卷，回到图志</a>　<a class="finish" href="atlas.html#world=219&at=jingzhou">在地图上看荆州 ↗</a>';
  const art = new Map([[0,byId('city')]]);
  const selectArt = n => {
    if (!art.has(n)) {
      const img = new Image();
      img.alt = '';
      img.src = offline?.pictures[scenes[n].id] || 'images/jingzhou/' + scenes[n].id + '.webp';
      sky.prepend(img);
      art.set(n,img);
    }
    return art.get(n);
  };
  for(let i=0;i<24;i++) {
    const light = document.createElement('i');
    light.style.cssText = `left:${30+Math.random()*69}%;top:${52+Math.random()*42}%;animation-delay:-${Math.random()*16}s;animation-duration:${6+Math.random()*8}s`;
    byId('lights').append(light);
  }
  byId('share').innerHTML = icon('share');
  function notify(text) {
    clearTimeout(toast);
    byId('notice').textContent = text;
    toast = setTimeout(() => byId('notice').textContent = '', 3000);
  }
  const hash = (n, read, view) => '#at=' + scenes[n].id + (read?'&mode=text':'') + (view?'&panel='+view:'');
  function parse() {
    const q = new URLSearchParams(location.hash.slice(1));
    const n = Math.max(0, scenes.findIndex(s => s.id === q.get('at')));
    const v = q.get('panel');
    const allowed = !(offline && v==='share') && panels.includes(v) && (v !== 'reply' || n >= 3) && (v !== 'echo' || n === 4);
    return { n, read:q.get('mode') === 'text', view:allowed ? v : '' };
  }
  function navigate(n, read = plain, view = '', answer = choice) {
    if (!scenes[n]) return;
    const state = { answer:n ? validChoice(answer) : '', overlay:!!view };
    if(fromStars)Object.assign(state,{fromStars,starSteps:(history.state?.starSteps||0)+1});
    history.pushState(state,'',hash(n,read,view));
    render(true);
  }
  function dismiss() {
    if (history.state?.overlay) history.back();
    else {
      history.replaceState({...history.state,overlay:false,answer:choice},'',hash(index,plain,''));
      render(true);
    }
  }
  function remember() {
    const s = scenes[index];
    try { localStorage.setItem(savedKey,choice); } catch {}
    window.AtlasActivity?.record({key:'journey:jingzhou',kind:'journey',
      title:(index===4?'回看':'继续')+'《荆州，谁的家？》 · '+s.place,
      detail:s.resume,href:'jingzhou.html?resume=1'+hash(index,plain,'')});
  }
  function render(focus = false) {
    const { n, read, view } = parse();
    const changed = index !== n || plain !== read;
    const sameArticle = plain && read;
    index=n; plain=read; panel=view; choice=validChoice(history.state?.answer);
    if (!panel && sheet.open) {
      sheet.close();
      paper.replaceChildren();
      if (!changed) returnFocus?.focus({preventScroll:true});
    }
    const s = scenes[index];
    if (changed && !sameArticle) {
      document.body.classList.toggle('plain',plain);
      document.body.dataset.scene = s.id;
      document.title = s.label + ' · 荆州，谁的家？ · 三国图志';
      if (!plain) {
        selectArt(index);
        if (scenes[index+1]) selectArt(index+1);
      }
      art.forEach((img,i)=>img.classList.toggle('show',i===index));
      byId('mode').innerHTML = plain ? icon('film')+'画卷模式' : icon('pen')+'文字顺读';
      byId('mode').setAttribute('aria-label',plain?'切换到画卷模式':'切换到文字顺读');
      story.innerHTML = plain ? reading() : scene(s);
      byId('progress').innerHTML = plain ? '' : progress();
      if (focus) {
        const target = plain ? byId('part-'+index) : byId('scene-title');
        target.focus({preventScroll:true});
        if (plain && index>0) target.scrollIntoView({block:'start'});
        else scrollTo(0,0);
      }
    }
    if (panel) {
      if (!sheet.open) returnFocus = document.activeElement;
      renderPanel();
      if (!sheet.open) sheet.showModal();
      paper.scrollTop = 0;
      byId('sheet-title').focus({preventScroll:true});
    }
    if (changed && !panel) remember();
  }
  // Save the actual visible section, without changing the history stack on every scroll.
  let readingTimer;
  addEventListener('scroll', () => {
    clearTimeout(readingTimer);
    if (!plain || panel) return;
    readingTimer = setTimeout(() => {
      if (!plain || panel) return;
      const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
      const current = bottom ? scenes.length-1 : Math.max(0,
        scenes.findLastIndex((s,i) => byId('part-'+i).getBoundingClientRect().top < innerHeight*.35));
      if (current===index) return;
      index=current;
      history.replaceState({...history.state,overlay:false,answer:choice},'',hash(index,true,''));
      remember();
    },180);
  },{passive:true});
  function scene(s) {
    const choosing = index===1, end = index===4;
    const result = choice && index>=3 ? `<p class="reflection">${options[choice][2]}</p>` : '';
    const quote = s.line ? `<p class="line">${end?s.line:'「'+s.line+'」'}</p>` : '';
    return `<article class="scene">
      <div class="eyebrow"><i></i>第七十六回 <em></em> ${s.label}</div>
      <h1 id="scene-title" tabindex="-1">${s.title}</h1>
      ${choosing?`<details class="missive"><summary><i>家</i> 展开家书 <small>第七十六回</small></summary>
        <div><b>家门无恙，衣食不缺。</b><p>原书只留下这八个字，概括各家捎来的消息。</p></div></details>`:''}
      <div class="prose">${s.text.map(t=>'<p>'+t+'</p>').join('')}${quote}</div>
      ${choosing ? `<div class="choices">${Object.entries(options).map(([k,v])=>`<button data-choice="${k}"><strong>${v[0]}</strong>${v[1]}</button>`).join('')}</div>` : ''}
      ${index===3?result:''}
      <div class="actions">
        ${choosing ? `<button class="skip" data-choice="">${s.next}${icon('arrow')}</button>` :
          mainButton(end?'data-panel="echo"':jump(index+1),s.next)}
        ${linkButton('source','读原文','book')}
        ${index===3?linkButton('reply','两处对读','compare'):''}
      </div>
      ${end?`<div class="lastword">${choice?options[choice][0]+'，是你出城时的答案。':''} 回头再读那句“家门无恙”，你听见的是谁的声音？</div>${endLink}`:''}
    </article>
    ${index===0?'<button class="pin" data-panel="origin" aria-label="荆州城，回看城中托信"><span>荆州城</span><b></b></button>':''}`;
  }
  function progress() {
    return `<span class="fraction"><strong>${pad(index+1)}</strong> /　05</span>
      <nav class="trail" aria-label="家书行迹">${scenes.map((s,i)=>`<button ${jump(i)} class="${i<index?'past':''}" aria-current="${i===index?'step':'false'}"><i></i>${s.place}</button>`).join('')}</nav>
      <button class="route" data-panel="route">${icon('map')}<span>行迹图</span></button>`;
  }
  function reading() {
    return `<article class="reading"><div class="eyebrow">第七十六回 · 文字顺读</div><h1>荆州，谁的家？</h1>
    ${scenes.map((s,i)=>`<section><h2 id="part-${i}" tabindex="-1">${pad(i+1)}　${s.label}</h2>
      <p>${s.text.join('')}</p>${s.line?'<blockquote>'+s.line+'</blockquote>':''}
      <button class="link" data-quote="${i}">${icon('book')}读原文</button>
      <button class="link" data-film="${i}">从这里看画卷 ${icon('arrow')}</button></section>`).join('')}
      ${mainButton('data-echo','重读三个“家”')}${endLink}</article>`;
  }
  const original = key => {
    const [id,str] = sources[key];
    const ch = Number(id.slice(1,4)), num = Number(id.slice(6));
    return `<section class="source" data-ref="${key}">
      <div class="meta">《三国演义》第 ${ch} 回 · 第 ${num} 段</div>
      <blockquote data-original="${key}">${str}</blockquote>
      <details><summary>读全段，含后文</summary><div class="paragraph"></div>
      ${offline ? '' : `<a href="./#r=${ch}&p=${id}&rf=1&j=jingzhou&js=${index}">从此段继续读全书 ↗</a>`}</details></section>`;
  };
  function route() {
    const places = [
      ['荆州城里','吕蒙答复关羽的质问。城中家属也托使者带信。'],
      ['归途中','使者带着吕蒙的回话，还有将士家属的书信与口信。'],
      ['关羽帐中','使者向关羽复命，关羽听完大怒。'],
      ['营寨外','众将听到家中平安，欣喜之余已无战心。'],
      ['向荆州去','关羽与离队的将士，都往荆州去。']
    ];
    const recipient = ['家属托信','使者携信','关羽听信','众将问家','同向荆州'][index];
    const x = [42,134,236,190,94][index];
    const y = [49,29,49,89,90][index];
    return `<figure class="path-sketch">
      <svg viewBox="0 0 280 122" role="img" aria-label="荆州城与营寨的消息往返示意，当前${recipient}">
        <g stroke="#816b48" stroke-width="1.2">
          <path d="M55 47 Q138 7 224 47" stroke-dasharray="3 5"/>
          <path d="M217 39l7 8-11 1"/>
          <path d="M20 55h44M23 55V40h38v15M27 39V28h30v11M22 28q15 0 20-11 5 11 20 11M34 55v-7a8 8 0 0116 0v7M32 32v4m6-4v4m8-4v4m6-4v4"/>
          <path d="M212 55h48l-24-28zM227 55l9-16 9 16M236 27V12l15 4-15 5"/>
          ${index>=3?'<path d="M230 81Q150 107 48 81" stroke-dasharray="3 5"/>':''}
          ${index===4?'<path d="M55 90l-7-9 11-3"/>':''}
        </g>
        <g fill="#384d47" stroke="none" font-size="12" text-anchor="middle">
          <text x="42" y="73">荆州城</text><text x="236" y="73">营寨</text>
          <text x="140" y="62" fill="#99432c" font-size="14">${recipient}</text>
          <text x="140" y="115" font-size="10">情节关系示意 · 非实际路线</text>
        </g>
        <circle cx="${x}" cy="${y}" r="7" fill="#ae4b2e" stroke="#f9e0bf" stroke-width="3"/>
      </svg></figure>
      <div class="itinerary">${places.map(([place,text],i)=>`<button ${jump(i)} aria-current="${i===index?'step':'false'}"><b>${pad(i+1)}</b><span>${place}<small>${i<=index?text:'尚未读到 · 跳至此处'}</small></span>${icon('arrow')}</button>`).join('')}</div>
      <p class="credit">依小说先后示意，营寨位置未详。画面为 AI 艺术想象，时辰、服饰与地貌仅作氛围参考。</p>`;
  }
  function renderPanel() {
    const titles = {source:'原文在此',origin:'使者进城时',route:'一程家书',reply:'同一句平安',echo:'三个“家”',share:'把这一页寄给朋友'};
    let content;
    if (panel==='source') content = original(scenes[index].source);
    if (panel==='origin') content = `<p>关羽在去荆州的路上进退两难。吕蒙原与他有约，如今却取了荆州。关羽写信质问，派使者入城。</p>
      ${original('question')}<p>吕蒙说自己奉命行事。城中军属受了照料，听说使者来了，便来问信，也捎上自家的消息。</p>${original('care')}${original('letter')}`;
    if (panel==='reply') content = `<p>使者先复命，出寨才遇见众将。同一句平安，落在了两种牵挂上。</p>
      <div class="pair"><div>帐中 · 关羽<b>大怒</b>他在想吕蒙为何待家眷这样好。</div><div>寨外 · 众将<b>欣喜</b>他们先想知道，家里还好吗？</div></div>
      <h3>帐中 · 关羽听出了计谋</h3>${original('camp')}<h3>寨外 · 众将先问家中</h3>${original('outside')}`;
    if (panel==='echo') content = `<p>第三十八回，孔明说起一个“家”字。再读到这里，这个字变了吗？</p>
      ${echoes.map(([key,heading,body])=>`<h3>${heading}</h3><p>${body}</p>${original(key)}`).join('')}
      <h3>人跟着谁走？</h3><p>第四十一回，众将担心带着百姓赶不到江陵，刘备不肯丢下他们。</p>${original('people')}
      <p>到了第七十六回，却有人离开关羽的队伍，回荆州去。</p>${original('road')}
      <p class="credit">以上是编者对读。两回没有说这是同一批人。战况、援兵和沿途遭遇也影响了军心。</p>
      <button class="back" ${jump(3)}>${icon('back')}回到使者出寨</button>`;
    if (panel==='route') content = route();
    if (panel==='share') content = `<p>从荆州城外开始，把答案留给对方。链接不会带上你的选择和阅读记录。</p>
      <button class="copy" data-copy="start">复制开篇链接 ${icon('share')}</button>
      ${index>0?`<button class="copy" data-copy="now">复制此刻链接 · 含当前情节 ${icon('share')}</button>`:''}
      ${index===4?'<button class="copy" data-copy="echo">复制三个“家”的对读链接 · 含结局</button>':''}
      <div id="copy-result" role="status"></div>`;
    const hasSource = content.includes('data-ref');
    paper.innerHTML = `<div class="sheet-top"><div class="meta">三国图志　／　荆州篇</div><button aria-label="关闭" data-close>${icon('close')}</button></div>
      <h2 tabindex="-1" id="sheet-title">${titles[panel]}</h2>
      ${hasSource?'<div class="script"><span>引文 · 底本原字</span><button id="convert">转为简体</button></div>':''}
      ${content}${hasSource?'<p class="credit">引文据 Project Gutenberg #23950。其他文字为本站导读。展开全段不改变阅读书签。</p>':''}
      <button class="back" data-close>${icon('back')}返回${plain?'顺读':scenes[index].place}</button>`;
    applyScript();
  }
  function applyScript() {
    const btn = byId('convert');
    if (!btn) return;
    btn.textContent = simplified?'查看底本':'转为简体';
    btn.previousElementSibling.textContent = simplified?'引文 · 简体转换':'引文 · 底本原字';
    paper.querySelectorAll('[data-original]').forEach(el => {
      const text = el.dataset.full || sources[el.dataset.original][1];
      el.textContent = simplified ? AtlasScript.simplified(text) : text;
    });
  }
  paper.addEventListener('toggle',async e => {
    if (!e.target.matches('details[open]')) return;
    const box = e.target.querySelector('.paragraph');
    if(box.dataset.full) return;
    const key = box.closest('[data-ref]').dataset.ref;
    const [id,excerpt] = sources[key];
    box.textContent = '正在翻到这一段…';
    try {
      const chapter = id.slice(1,4);
      const ch = offline?.books[chapter] || await fetch('data/reading/'+chapter+'.json').then(r=>r.json());
      const text = ch.paragraphs.find(p => p.id===id)?.text;
      if (ch.edition!=='pg23950-v1'||!text?.includes(excerpt)) throw Error();
      box.dataset.original=key;
      box.dataset.full=text;
      applyScript();
    } catch { box.textContent='暂时读不到全段。可收起后重新展开。'; }
  },true);

  async function share(type) {
    const link = new URL('jingzhou.html',location.href);
    if(type!=='start') link.hash = hash(index,plain,type==='echo'?'echo':'');
    const status = byId('copy-result');
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = '链接已复制';
    } catch {
      const field = document.createElement('input');
      field.value = link.href;
      field.readOnly = true;
      field.setAttribute('aria-label','可手动复制的链接');
      status.textContent = '请复制下面的链接';
      status.append(field);
      field.select();
    }
  }
  // Ambient sound is synthesized locally and never starts until requested.
  let audio;
  async function toggleAudio() {
    try {
      if (!audio) {
        audio = new AudioContext();
        const noise = audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate);
        const samples = noise.getChannelData(0);
        let sum = 0;
        for (let i=0;i<samples.length;i++) {
          sum = (sum + .02*(Math.random()*2-1))/1.022;
          samples[i] = sum*.6;
        }
        const river = audio.createBufferSource(), swell=audio.createGain();
        river.buffer=noise; river.loop=true;
        swell.gain.value=.42;
        const wave=audio.createOscillator(), depth=audio.createGain();
        wave.frequency.value=.12;depth.gain.value=.17;
        wave.connect(depth).connect(swell.gain);wave.start();
        river.connect(swell).connect(audio.destination);river.start();
        const tune = audio.createBuffer(1, audio.sampleRate*36,audio.sampleRate);
        const out = tune.getChannelData(0);
        for (const [start,f] of [[.1,196],[1.7,293.66],[3,329.63],[6,246.94],[10,146.83],[12,196],[16,293.66],[18,392],[19,329.63],[23,246.94],[24,220],[28,196]]) {
          for(let i=0;i<6*audio.sampleRate;i++) {
            const t=i/audio.sampleRate, a=2*Math.PI*f*t;
            out[Math.floor(start*audio.sampleRate)+i]+=.037*Math.min(1,t*28)*Math.exp(-1.04*t)*(Math.sin(a)+.42*Math.sin(2.003*a)+.16*Math.sin(3.02*a));
          }
        }
        const melody=audio.createBufferSource();
        melody.buffer=tune;melody.loop=true;melody.connect(audio.destination);melody.start();
      }
      const on = byId('sound').getAttribute('aria-pressed')!=='true';
      if(on) await audio.resume(); else await audio.suspend();
      byId('sound').setAttribute('aria-pressed',String(on));
      byId('sound').lastElementChild.textContent=on?'静音':'听江声';
    } catch { notify('此浏览器暂不支持环境音'); }
  }
  addEventListener('pagehide',()=>{ if(audio?.state==='running') toggleAudio(); });
  document.addEventListener('click',async e=>{
    const b = e.target.closest('button');
    if (!b) return;
    const d=b.dataset;
    if ('close' in d) return dismiss();
    if (d.panel) return navigate(index,plain,d.panel);
    if ('go' in d && (Number(d.go)!==index || panel)) return navigate(Number(d.go),false);
    if ('choice' in d) return navigate(2,false,'',d.choice);
    if ('film' in d) return navigate(Number(d.film),false);
    if ('quote' in d) return navigate(Number(d.quote),true,'source');
    if ('echo' in d) return navigate(4,true,'echo');
    if (d.copy) return share(d.copy);
    if (b.id==='mode') return navigate(index,!plain);
    if (b.id==='sound') return toggleAudio();
    if (b.id==='convert') {
      try { await AtlasScript.ready();simplified=!simplified;applyScript(); }
      catch { b.textContent='加载失败，重试'; }
    }
  });
  sheet.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  sheet.addEventListener('click',e=>{if(e.target===sheet)dismiss();});
  document.addEventListener('keydown',e=>{
    if(panel || plain || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if(e.key==='ArrowLeft') navigate(index-1);
    if(e.key==='ArrowRight') navigate(index+1);
  });
  addEventListener('popstate',()=>render(true));
  const start = parse();
  let answer = history.state?.answer || '';
  if(new URLSearchParams(location.search).get('resume')==='1') {
    try { answer = validChoice(localStorage.getItem(savedKey)); } catch {}
  }
  history.replaceState({...history.state,fromStars,answer},'',(offline?'':location.pathname)+hash(start.n,start.read,start.view));
  render(start.read && start.n>0);
})();
