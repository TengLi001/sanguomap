// Keep the cover independent of Leaflet and the full story corpus.
(() => {
  const el = id => document.getElementById(id), welcome = el('welcome');
  function refreshResume() {
    const host = el("welcome-resume");
    host.replaceChildren();
    const recent = window.AtlasActivity?.list() || [];
    const stars=welcome.querySelector('.stars-entry small');
    if (stars) stars.textContent=recent.some(x=>x.key==='journey:stars')?'从桃园重看':'看百年聚散';
    if (recent.length) {
      const make = (item) => {
        const a = document.createElement('a'); a.className = 'welcome-resume';
        const url = new URL(AtlasActivity.url(item.href));
        if (item.kind === "reader" && !url.search) {
          const params = new URLSearchParams(url.hash.slice(1));
          if (params.has("r") && !params.has("s") && !params.has("j")) {
            params.set("via", "home");
            url.hash = params;
          }
        }
        a.href = url.href;
        const title = document.createElement('strong'); title.textContent = item.title + ' →';
        const detail = document.createElement('span'); detail.textContent = item.detail;
        a.append(title,detail); return a;
      };
      host.append(make(recent[0]));
      if (recent.length > 1) {
        const details = document.createElement('details'); details.className = 'recent-activities';
        const summary = document.createElement('summary'); summary.textContent = '最近读过与走过的几程';
        details.append(summary, ...recent.slice(1,5).map(make)); host.append(details);
      }
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem("sanguo-story-guide-progress-v1") || "null");
      const group = window.SANGUO_STORY_SCENES?.groups.find((g) => g.id === saved?.group);
      const step = group?.guide?.steps.find((s) => s.unit === saved?.unit);
      const index = Number.isInteger(group?.guide?.storyIndex) ? group.guide.storyIndex : Number(group?.passage?.split("-")[1]) - 1;
      if (!step || !STORY_ENTRIES[index]) return;
      const button = document.createElement("button");
      button.className = "welcome-resume";
      const title = document.createElement("strong");
      title.textContent = "继续上次阅读 →";
      const detail = document.createElement("span");
      detail.textContent = group.guide.title + " · " + step.title;
      button.append(title, detail);
      button.addEventListener("click", () => { startStory(index); window.AtlasGuide?.select(saved.unit); });
      host.append(button);
    } catch {}
  }
  window.refreshResume = refreshResume;
  const controls = '[data-open-book], [data-open-stories], [data-explore-atlas]';
  let loading = false;
  async function openPaper(button) {
    if (loading) return;
    loading = true;
    if (button) {
      button.setAttribute('aria-busy','true');
      button.textContent = '开卷中…';
    }
    // Classic scripts download concurrently, execute in dependency order, then
    // share one ready signal even when DOMContentLoaded has already fired.
    try {
      await Promise.all([...el('paperResources').content.querySelectorAll('script')].map(tag =>
        new Promise((resolve,reject) => {
          const script = document.createElement('script');
          script.async = false;
          script.dataset.paper = '1';
          script.src = tag.getAttribute('src');
          script.onload = resolve;
          script.onerror = reject;
          document.body.append(script);
        })));
      document.dispatchEvent(new Event('paper-ready'));
      welcome.removeEventListener('click', activate);
      removeEventListener('hashchange', reload);
      if (button) {
        button.removeAttribute('aria-busy');
        button.textContent = button.dataset.caption;
        button.click();
      }
    } catch {
      const notice = document.createElement('p');
      notice.setAttribute('role','alert');
      notice.append('纸本图志未能载入。');
      const retry = document.createElement('button');
      retry.textContent = '重新打开';
      retry.onclick = reload;
      notice.append(retry);
      if (button) button.replaceWith(notice);
      else { document.body.classList.add('home-active'); welcome.hidden = false; welcome.replaceChildren(notice); }
    }
  }
  function reload() { location.reload(); }
  function activate(event) {
    if (event.target.closest('[data-start-chibi]')) { location.href = 'journey.html'; return; }
    const button = event.target.closest(controls);
    if (button && !loading) {
      button.dataset.caption = button.textContent;
      openPaper(button);
    }
  }
  let legacy = false;
  try { legacy = !AtlasActivity.list().length && !!localStorage.getItem('sanguo-story-guide-progress-v1'); } catch {}
  if (legacy || history.state?.libraryReturn || location.search || (location.hash && location.hash !== '#view=home')) {
    openPaper();
    return;
  }
  Frontispiece(welcome);
  welcome.hidden = false;
  document.body.classList.add('home-active');
  el('map-wrap').inert = el('sidebar').inert = true;
  refreshResume();
  if (!location.hash) history.replaceState(history.state, '', '#view=home');
  welcome.addEventListener('click', activate);
  addEventListener('hashchange', reload);
  addEventListener('pageshow', event => {
    if (event.persisted && !loading) refreshResume();
  });
})();
