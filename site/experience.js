/* Three ways into the same atlas. Keep original text, maps and games as the source of truth. */
(() => {
  const el = (id) => document.getElementById(id);
  const welcome = el("welcome");
  if (!welcome.children.length) Frontispiece(welcome);
  let home = false;
  addEventListener('pageshow', event => {
    if (event.persisted && home) window.refreshResume();
  });
  function leaveHome() {
    if (!home) return;
    home = false;
    welcome.hidden = true;
    document.body.classList.remove("home-active");
    el("map-wrap").inert = false;
    el("sidebar").inert = false;
    requestAnimationFrame(() => { map.invalidateSize(); window.AtlasGuide?.queueFocus(); });
  }
  function showHome({ focus = true } = {}) {
    window.AtlasReader?.close({ navigate: false });
    library.close();
    exitStory();
    stopPlay();
    home = true;
    welcome.hidden = false;
    document.body.classList.add("home-active");
    el("map-wrap").inert = true;
    el("sidebar").inert = true;
    AtlasNavigation.write(Frontispiece.coverHash(welcome.dataset.year,false));
    window.refreshResume();
    requestAnimationFrame(() => { map.invalidateSize(); if (focus) el("welcome-title").focus({ preventScroll: true }); });
  }
  function explore() {
    if (home && welcome.dataset.year) {
      state.year = Number(welcome.dataset.year);
      state.mode = "upto";
      state.activeEra = null;
      el("year-slider").value = state.year;
      document.querySelector('input[name="tmode"][value="upto"]').checked = true;
    }
    leaveHome();
    window.AtlasReader?.close({ navigate: false });
    showEraOverview();
    updateAll();
    if (mqMobile.matches) sheetOpen(false);
    el("search-input").focus({ preventScroll: true });
  }
  let storyCards, shelf, openedAt, currentPage, initialShelf, references;
  let shelfBase;
  // Keep page and filters in a link, but focus, scroll and the live return
  // target belong to this tab only. Typing must not add history entries.
  function writeShelf(q,era,page) {
    if(!shelfBase)return;
    const p=home?new URLSearchParams({view:'library',season:welcome.dataset.year}):new URLSearchParams(shelfBase.slice(1));
    if(!home)p.set('library','1');
    if(q)p.set('q',q.slice(0,80));
    if(era)p.set('era',era);
    if(page>0)p.set('page',page+1);
    const hash='#'+p;
    if(location.hash!==hash)history.replaceState(history.state,'',hash);
  }
  library.addEventListener('close',()=>{
    if(library.open)return;
    const p=new URLSearchParams(location.hash.slice(1));
    // A book can take a frame to open. Its readerReturn must still see
    // the directory until the first paragraph has entered history.
    const transfer=history.state?.libraryReturn;
    if(shelfBase&&!transfer?.book&&!transfer?.story&&!p.has('r')&&(p.get('view')==='library'||p.has('library'))){
      history.replaceState({...history.state,libraryReturn:null},'',shelfBase);
    }
    shelfBase=null;
  });
  function indexStories(cards,index) {
    shelfBase=home?Frontispiece.coverHash(welcome.dataset.year,false):location.hash||'#view=atlas';
    storyCards=cards;
    openedAt=home?{year:+welcome.dataset.year,ref:welcome.dataset.passage}:
      {year:state.year,index,place:state.selectedLoc?.id||state.selectedLoc};
    shelf=StoryShelf.create({cards,groups:SANGUO_STORY_SCENES.groups,events:DATA.events,aliases:AtlasSearch.aliases,normalize:AtlasScript.simplified});
    currentPage=initialShelf?.page;
    filterLibrary();
    Promise.allSettled([AtlasScript.ready(), AtlasReader.storyLinks()]).then(([,links])=>{
      if(!library.open||cards!==storyCards)return;
      // Normalize the book once, not again for every keypress.
      references??=NovelReferences.create(NovelPostings,AtlasScript.simplified);
      shelf=StoryShelf.create({cards,groups:SANGUO_STORY_SCENES.groups,events:DATA.events,aliases:AtlasSearch.aliases,normalize:AtlasScript.simplified,...links.value,references});
      filterLibrary();
      if(initialShelf&&el('library-search').value===initialShelf.q)restoreShelf(initialShelf);
      initialShelf=null;
    });
  }
  function restoreShelf(saved) {
    if(saved.focus){
      const target=[...library.querySelectorAll('a,button')].find(item=>marker(item)===saved.focus);
      if(target){const details=target.closest('details');if(details)details.open=true;target.focus({preventScroll:true})}
    }
    library.scrollTop=Number(saved.top)||0;
  }
  function marker(item){
    return item.getAttribute('href')||('libraryStory'in item.dataset?'s'+item.dataset.libraryStory:
      'libraryBook'in item.dataset?'book':'libraryResume'in item.dataset?'resume':'');
  }
  function filterLibrary() {
    if(!shelf)return;
    const era=el('library-era').value;
    const result=shelf.read({...openedAt,q:el('library-search').value,era,page:currentPage});
    const {query:q,game,count,pages,current,visible,person,separate}=result;
    const mapLink=el('library-map');
    mapLink.href='atlas.html#world='+openedAt.year+(q?'&find='+encodeURIComponent(q):'')+'&shelf=1';
    mapLink.textContent=q?'去地图查 ↗':openedAt.year+' 年地图 ↗';
    el('story-library-resume').hidden=!!(q||era);
    library.querySelector('.library-short-route').hidden=!!(q||era||openedAt.year!==208);
    const parent=el('story-library-items');
    parent.innerHTML=visible.map(({row,step,current:active,record})=>{
      const {card,ch}=row;
      const lead=step?.title||(record&&record.year!==card.year?record.year+' 年纪事 · '+record.title:card.place);
      const scene=step?' data-library-unit="'+esc(step.id)+'"':'';
      const badge=active?'此处':card.year+' 年起';
      return '<button class="story-library-card" data-library-story="'+card.index+'" data-library-group="'+esc(card.group)+
        '" data-library-era="'+esc(card.era)+'"'+scene+(active?' aria-current="step"':'')+'>'+
        '<span class="library-card-meta">第 '+ch+' 回<em>'+badge+'</em></span>'+
        '<span class="library-card-line"><b>'+esc(card.title)+'</b><small>'+esc(lead)+'</small></span><i aria-hidden="true">›</i></button>';
    }).join('');
    const nav=el('library-pages');
    nav.hidden=pages<2;
    nav.children[0].disabled=current===0;
    nav.children[2].disabled=current+1===pages;
    nav.children[1].textContent=(current+1)+' / '+pages;
    nav.dataset.page=current;
    writeShelf(el('library-search').value,era,current);
    const topics=el('library-topics');
    topics.replaceChildren();
    const routes=new Set();
    function topic(title,detail,href,id){
      if(routes.has(href))return;
      routes.add(href);
      const a=document.createElement('a'),small=document.createElement('small');
      a.href=href;
      if(id)a.dataset.starhit=id;
      small.textContent=detail;
      a.append(title+' ↗',small);topics.append(a);
    }
    if(q){
      const {stars,stories}=Frontispiece.discover(q);
      if(game)topic('玩一局 · '+game.name,game.year+' 年 · '+game.town+'　'+game.description,'atlas.html#'+InterludeCatalog.route(game)+'&shelf=1');
      if(person){
        const path='atlas.html#world='+openedAt.year+'&hero='+encodeURIComponent(person);
        topic('英雄如星 · '+person,separate?'按原书回次分读同名人物':'原著提及 '+references.count(person)+' 段　从人物选篇、看地图',path+'&open='+(separate?'bookNames':'bookParts')+'&shelf=1');
      }
      for(const hit of StarIndex.get(AtlasScript.simplified).find(q))topic('英雄如星 · '+hit.title,hit.detail,'atlas.html#'+hit.route+'&via=library',hit.id);
      for(const [key,title,detail] of stars)topic(title,detail,'atlas.html#'+Frontispiece.starRoutes[key]+'&via=library');
      for(const [title,detail,to] of stories)topic(title,detail,to==='stories=city'?'jingzhou.html':to.includes('=')?'atlas.html#'+to:to);
    }
    topics.hidden=!routes.size;
    if(routes.size>1){
      const extra=document.createElement('details'),summary=document.createElement('summary');
      summary.textContent='其他相关入口 · '+(routes.size-1);
      extra.append(summary,...Array.from(topics.children).slice(1));topics.append(extra);
    }
    const first=current*StoryShelf.take+1;
    const lead=visible.some(s=>s.current)?(home?'卷首所在':'当前所读')+'　·　':'';
    el('library-count').textContent=count?lead+'导读 '+first+'–'+(first+visible.length-1)+' / '+count+' 篇':
      era?'这一阶段未找到，试试全部阶段。':routes.size?'另见上方人物与游历。':'未找到这篇导读。可以换个词，或去地图查原文。';
  }
  el('library-pages').addEventListener('click',event=>{
    const b=event.target.closest('[data-library-page]');
    if(!b)return;
    currentPage=+el('library-pages').dataset.page+Number(b.dataset.libraryPage);
    initialShelf=null;
    filterLibrary();
    const first=el('story-library-items').firstElementChild;
    if(b.disabled)first?.focus({preventScroll:true});
    if(first&&first.getBoundingClientRect().top<library.getBoundingClientRect().top)first.scrollIntoView({block:'nearest'});
  });
  function syncGuideMap() {
    const expanded = document.body.classList.contains("guide-map-expanded");
    for (const button of document.querySelectorAll(".guide-map-toggle")) {
      button.textContent = expanded ? "收起地图，继续读" : "展开地图";
      button.setAttribute("aria-expanded", String(expanded));
    }
  }
  window.AtlasExperience = { leaveHome, showHome, explore, indexStories, filterLibrary, syncGuideMap, isHome: () => home };
  el("btn-welcome").addEventListener("click", (event) => { event.preventDefault(); showHome(); });
  el("btn-atlas").addEventListener("click", explore);
  welcome.addEventListener("click", (event) => {
    if (event.target.closest("[data-explore-atlas]")) explore();
    if (event.target.closest("[data-open-stories]")) openStoryLibrary();
    if (event.target.closest("[data-start-chibi]")) location.href = "journey.html";
    if (event.target.closest("[data-open-book]")) AtlasReader.open({ chapter: 1, full: true, fromHome: true });
  });
  el("library-era").innerHTML = '<option value="">全部阶段</option>' + ERAS.map((era) => `<option value="${era.id}">${era.name}</option>`).join("");
  function lookUpStory() {
    currentPage=undefined;initialShelf=null;filterLibrary();
    library.scrollTop=0;
  }
  el("library-era").addEventListener("change",lookUpStory);
  el("library-search").addEventListener("input",lookUpStory);
  // Native result buttons support Tab/Enter; arrows also allow fast search selection.
  const searchInput = el("search-input"), searchResults = el("search-results");
  searchInput.addEventListener("keydown", (event) => {
    const buttons = [...searchResults.querySelectorAll("button[data-kind]")];
    if (!searchResults.hidden && buttons.length && ["ArrowDown", "Enter"].includes(event.key)) {
      event.preventDefault(); buttons[0].focus();
      if (event.key === "Enter") buttons[0].click();
    }
  });
  searchResults.addEventListener("keydown", (event) => {
    const buttons = [...searchResults.querySelectorAll("button[data-kind]")];
    const index = buttons.indexOf(document.activeElement);
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      (next < 0 ? searchInput : buttons[Math.min(next, buttons.length - 1)])?.focus();
    }
    if (event.key === "Escape") { searchResults.hidden = true; searchInput.focus(); }
  });
  el("fig-filter").addEventListener("input", async () => {
    try { await AtlasScript.ready(); searchIndex = null; renderFigList(el("fig-filter").value); } catch {}
  });
  el("story-view").addEventListener("click", (event) => {
    if (!event.target.closest(".guide-map-toggle")) return;
    document.body.classList.toggle("guide-map-expanded");
    syncGuideMap();
    requestAnimationFrame(() => { map.invalidateSize(); AtlasGuide.queueFocus(); });
  });
  // The directory is a dialog, so its filters and scroll position are not in the map URL.
  library.addEventListener("click", event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const item = event.target.closest("a[href], [data-library-story], [data-library-resume], [data-library-book]");
    if (!item) return;
    const libraryReturn = {
      q: el("library-search").value, era: el("library-era").value, top: library.scrollTop,
      page:+el("library-pages").dataset.page,focus:marker(item),
      book: item.hasAttribute("data-library-book"),
      story: item.matches("[data-library-story], [data-library-resume]"),
    };
    history.replaceState({ ...history.state, libraryReturn }, "");
  }, true);
  const startup = new URLSearchParams(initialHash.slice(1));
  // The paper map may have replaced the hash while the lazy scripts loaded.
  if(['home','library'].includes(startup.get('view')))welcome.showSeason(initialHash);
  const inbound = new URLSearchParams(location.search).has("from");
  if ((!initialHash && !inbound) || (startup.get("view") === "home" && !startup.has("r"))) showHome({ focus: false });
  const savedLibrary = history.state?.libraryReturn;
  if (!startup.has("r") && (savedLibrary || startup.get("view") === "library" || startup.get("library")==="1")) {
    history.replaceState({ ...history.state, libraryReturn: null }, "");
    if (startup.get("view") === "library") showHome({ focus: false });
    el("library-search").value = (savedLibrary?.q ?? startup.get("q") ?? "").slice(0,80);
    const era=savedLibrary?.era??startup.get('era');
    el('library-era').value=ERAS.some(r=>r.id===era)?era:'';
    const rawPage=startup.get('page');
    initialShelf=savedLibrary||{q:el('library-search').value,page:/^[1-9]\d?$/.test(rawPage)?+rawPage-1:undefined};
    openStoryLibrary();
    if(savedLibrary)restoreShelf(savedLibrary);
  }
  // Warm the small local conversion component only when search or the directory is used.
  for (const input of [searchInput, el("fig-filter"), el("library-search")]) {
    input.addEventListener("focus", () => AtlasScript.ready().catch(() => {}), { once: true });
  }
})();
