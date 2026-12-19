/* An explicit breadcrumb survives overview → full story → original → side story. */
(() => {
  const p = new URLSearchParams((window.AtlasNavigation?.initialHash || location.hash).slice(1));
  const step = Number(p.get('js'));
  const caller=AtlasAddress.read(p.get('fromMap'));
  const origin=caller&&(
    p.get('j')==='stars'&&caller.p.has('stars')||
    p.get('j')==='world'&&caller.p.get('world')===String(step)&&!caller.p.has('stars')
  )?caller:null;
  // Use a single return control in the reader. Its local history may carry
  // more than the link, for example the scroll position in a search list.
  if(origin){
    const cite=AtlasAddress.citation.test(p.get('cite'))?p.get('cite'):null;
    window.AtlasJourneyReturn={origin,cite,writeHash(params){
      if(cite)params.set('cite',cite);
      for(const key of ['j','js','ja','jl','jv','jc','jq','fromMap']){
        if(p.has(key))params.set(key,p.get(key));
      }
    }};
    return;
  }
  const hasJourney = p.get('j') === 'chibi' && p.has('js') && Number.isInteger(step) && step >= 0 && step <= 8;
  const picks=hasJourney&&/^[012]{9}$/.test(p.get('jd'))?p.get('jd'):null;
  const before=hasJourney&&p.get('jp')==='before';
  const hasLetter = p.get('j') === 'jingzhou' && /^[0-4]$/.test(p.get('js'));
  const atlasMode=p.get('j');
  const atlasLimit={quest:2,world:280,life:16,river:5,letter:3,oldfriend:3};
  const readingOrder=atlasMode==='river'&&p.get('jo')==='book';
  const person=p.get('jp')||'';
  const hasPerson=atlasMode==='people'&&person.length<=1200&&/^people=[^&]+&item=e[0-9]+(?:&peer=[^&]+)?(?:&back=[^&]+)?$/.test(person);
  const home=atlasMode==='homes'&&/^(market|register|now)(?:\.([05]b?))?$/.exec(person);
  const hasRiddle=atlasMode==='riddle'&&/^(?:[1-9]|1[0-2])\.[0-8]\.\d{1,2}\.\d{1,2}\.[0-3]$/.test(person);
  const hasVisits=atlasMode==='visits'&&/^[0-4]\.[0-3]\.\d{1,3}\.[0-7]\.[01]\.[0-2]\.[0-2]$/.test(person);
  const hasAtlas=home||hasRiddle||hasVisits||hasPerson||Object.hasOwn(atlasLimit,atlasMode) && p.has('js') && Number.isInteger(step)
    && step>=(atlasMode==='world'?184:0) && step<=atlasLimit[atlasMode];
  const at=atlasMode==='world'&&window.SANGUO_DATA.locations.find(x=>x.id===p.get('ja'));
  const vs=atlasMode==='world'&&p.has('jv')&&Number.isInteger(+p.get('jv'))&&+p.get('jv')>=184&&+p.get('jv')<=280?+p.get('jv'):null;
  const lens=vs&&window.SANGUO_DATA.locations.find(x=>x.id===p.get('jc'));
  const layer=['near','realm','relief','events'].includes(p.get('jl'))?p.get('jl'):'near';
  const run=/^[012]$/.test(p.get('jq'))?p.get('jq'):null;
  const q = new URLSearchParams(location.search);
  const fromReflection = q.get('from') === 'reflection' && q.get('game') === 'letter';
  if (!hasJourney && !hasLetter && !fromReflection && !hasAtlas) return;
  if (hasJourney || hasLetter || hasAtlas) window.AtlasJourneyReturn = { writeHash(params) { params.set('j',p.get('j')); params.set('js',String(step)); if(at)params.set('ja',at.id);
    if(picks)params.set('jd',picks);
    if(hasJourney&&caller)params.set('fromMap',caller.value);
    if(before)params.set('jp','before');
    if(readingOrder)params.set('jo','book');
    if(home||hasRiddle||hasVisits||hasPerson)params.set('jp',person);
    if(vs){params.set('jv',String(vs));if(lens)params.set('jc',lens.id)}
    else if(at)params.set('jl',layer);
    if(run!==null)params.set('jq',run) } };
  document.addEventListener(document.currentScript?.dataset.paper ? "paper-ready" : "DOMContentLoaded", () => {
    const link = () => {
      const a = document.createElement('a'); a.className = 'journey-return';
      if (hasAtlas && !fromReflection) {
        if(home){a.href='atlas.html#homes='+home[1]+(home[2]?'&bank='+home[2]:'');a.textContent='← 回到江上人家';return a}
        if(hasRiddle){a.href='atlas.html#riddle='+person;a.textContent='← 回到无名图';return a}
        if(hasVisits){a.href='atlas.html#visits='+person;a.textContent='← 回到三顾草庐';return a}
        if(hasPerson){a.href='atlas.html#'+person;a.textContent='← 回到人物纪事';return a}
        a.href = 'atlas.html#'+(['world','life','river','quest'].includes(atlasMode)?atlasMode+'='+step:'stories='+atlasMode+'&step='+step);
        if(readingOrder)a.href+='&order=book';
        if(at)a.href+='&at='+at.id;
        if(vs)a.href+='&vs='+vs+(lens?'&lens='+lens.id:'');
        else if(at)a.href+='&layer='+layer;
        if(run!==null)a.href+='&fromRun='+run;
        a.textContent = vs?'← 回到'+(lens?lens.name:'')+'两图对读':'← 回到'+(at?at.name+' · ':'')+(atlasMode==='quest'?'山河寻踪 · 卷'+(step+1):atlasMode==='world'?step+' 年地图':atlasMode==='river'?readingOrder?'大江东去 · 按回读':'大江东去 · 第 '+(step+1)+' 站':atlasMode==='life'?'刘备行迹 · 第 '+(step+1)+' 站':'关羽三篇 · 第 '+(step+1)+' 幕');
        return a;
      }
      if (hasLetter && !fromReflection) {
        a.href = 'jingzhou.html?resume=1#at=' + ['city','letter','camp','outside','road'][step];
        a.textContent = '← 回到《荆州，谁的家？》';
        return a;
      }
      a.href = fromReflection ? 'games/letter/?resume=1' : 'journey.html#step=' + step+(before?'&phase=before':'')+(picks?'&picks='+picks:'')+(hasJourney&&caller?AtlasAddress.append(caller.value):'');
      a.textContent = fromReflection ? '← 返回《一封军报》' : `← 回到赤壁九幕 · 第 ${step + 1} 幕`;
      return a;
    };
    document.querySelector('#topbar')?.after(link());
    document.querySelector('.reader-header')?.after(link());
  });
})();
