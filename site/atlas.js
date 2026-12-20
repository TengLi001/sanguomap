(async function(){
'use strict';
const $=id=>document.getElementById(id), intro=$('intro'), film=$('film'), track=$('track'), drawer=$('drawer');
const {life,river,stories,eras}=Annals, {locations,events}=window.SANGUO_DATA;
const places=Object.fromEntries(locations.map(p=>[p.id,p]));
const local=Localities.create(locations,events);
const off=window.Folio;
const cn=AtlasOpenCC.Converter({from:'t',to:'cn'});
const print=NovelPrint.create(NovelSegments,cn);
const references=NovelReferences.create(NovelPostings,cn);
const text=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const pad=n=>('0'+n).slice(-2), clamp=(n,min,max)=>Math.max(min,Math.min(max,Math.round(Number(n)||0)));
const chapters=new Map();
async function load(key){
  if(key==='atlas'&&geo)return geo;
  if(off)return off[key];
  if(!/^reading\/\d{3}$/.test(key))return request(key);
  if(chapters.has(key)){
    const hit=chapters.get(key);
    chapters.delete(key);chapters.set(key,hit);
    return hit;
  }
  const pending=request(key);
  chapters.set(key,pending);
  if(chapters.size>6)chapters.delete(chapters.keys().next().value);
  try{return await pending}
  catch(error){
    if(chapters.get(key)===pending)chapters.delete(key);
    throw error;
  }
}
async function request(key){
  const res=await fetch('data/'+key+'.json');
  if(!res.ok)throw Error(key);
  return res.json();
}
let geo,territory,links,library,annual;
try{[geo,territory,links,library,annual]=await Promise.all(['atlas','territory_gis','reading/event-links','reading/index','annual'].map(load))}
catch{$('opening').dispatchEvent(new Event('unavailable'));return}
const chart=PaintedMap.create(geo,territory,locations,(id,ids)=>{
  if(mode==='river'&&id!==river[station][1]){
    stop();change(river.findIndex(r=>r[1]===id));return;
  }
  if(compare)return id===lens?chronicle():showPair(id,compare,year);
  if(!ids)return place(id);
  const rows=records(year).filter(e=>ids.includes(e.locationId));
  panel(year+' 年 · '+(ids.length>1?'邻近 '+ids.length+' 地':places[id].name),
    '<div id="spotEvents"></div>'+row('data-city="'+id+'"','往事',places[id].name+'历年纪事'));
  directory.entries($('spotEvents'),rows,{year,actor,eventRow});
});
let layer='realm';
document.documentElement.style.setProperty('--river','url("'+Mountains.source('river')+'")');
function setLayer(value){
  layer=value;
  for(const b of document.querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',b.dataset.layer===value);
}
const framesByYear=Duet.annualFrames(territory.snapshots,annual);
const duet=Duet.create(framesByYear,local,chart.ownership),snap=duet.snap;
const historyByYear=new Map(annual.map(([y,name,title,summary])=>
  [y,{title,summary,id:locations.find(p=>p.name===name)?.id}]));
const course=Chronicle.create(locations),landQuestions=GeographicReading.create(places);
const findTurn=key=>course.find(key)||landQuestions.find(key);
const stepsOf=t=>t?.topic?.steps||course.steps;
const annualPeople=YearPeople.create(annual,locations);
let worldThread,yearSky,storyPages;
const pages=()=>storyPages??=StoryMap.create(Annals,places,cast.stars.library(),thread(),Voyage.leads);
const selectedPage=()=>story?story.id+'-'+step+'-'+view:mode+'-'+station+(byBook?'b':'');
const thread=()=>worldThread??=AtlasThread.create(cast.stars.library(),events,locations,annualPeople);
const annualReader=YearReading.create(annualPeople,course,thread,historyByYear,references,cn,text,a=>calendar().regional(byAuthor(),a));
let turn=null,actor=null,moment=null,hero=null;
let originalIndex,readingCalendar,starter;
const selections=()=>starter??=BookSelection.create({book:byAuthor(),model:cast.stars.library(),references,thread:thread(),annual:annualPeople});
const calendar=()=>readingCalendar??=BookCalendar.create(cast.stars.library());
function riverReading(s=hero){
  if(!s&&!moment?.scene)return null;
  return RiverPlate.select(s,moment,ChronicleVoices,cast.stars.library().pairs);
}
function alignReading(s,choice){
  s.period=calendar().resolve(s,choice);
  const echo=calendar().afterword(s,s.period.year);
  s.echo=echo&&thread().moment(echo.scene.id,echo.who);
  s.staging=byAuthor().staging(s);
  s.witnesses=byAuthor().witnesses(s,s.staging);
  year=s.period.year;
  if(s.partner){
    s.pairStage=byAuthor().pairStage(s,s.staging);
    s.preferSetting=!!(s.pairStage?.exact&&(s.witnesses||riverReading({...s,geography:null})));
    const pair=pairIndex().choose(s.names,year,s.scene?.id);
    s.mapPair=pair||pairIndex().choose(s.names,year);
  }
}
async function resumeSeries(reader){
  try{
    const series=await printView.series(reader.span);
    if(hero!==reader)return;
    const next=byAuthor().consecutive(reader,series);
    if(!next){
      reader.repeat=false;
      if($('bookParts')?.hasAttribute('data-resume'))$('bookParts').textContent='当前只读这一段。';
      return;
    }
    hero=Object.assign(next,{geography:reader.geography});
    alignReading(hero,reader.period.year);
    render();
    if($('bookParts')?.hasAttribute('data-resume')){
      heroView.repeats(hero,$('bookParts'));
      const at=history.state?.atlasPoint;
      if(at&&drawer.open){
        $('bookParts').querySelector('.choiceList')?.choiceState?.restore(at.lists?.[0]);
        drawer.scrollTop=at.top;
      }
    }
  }catch{
    if(hero===reader&&$('bookParts')?.hasAttribute('data-resume'))$('bookParts').textContent='暂时无法载入全书，仍可读当前段。';
  }
}
function readingAddress(s,choice){
  const period=choice===undefined&&s.period?s.period:calendar().resolve(s,choice);
  return BookCalendar.address(byAuthor().address(s),period);
}
const byAuthor=()=>originalIndex??=BookStars.create(NovelSegments,{
  events,links,places,references,annual:annualPeople,stars:cast.stars.library,thread
});
const cities=CityBook.create({local,annual:annualPeople,course,history:historyByYear,evidence:Duet.evidence,book:byAuthor});
let riverAtlas,along=null,banks=[];
const waters=()=>riverAtlas??=WaterAtlas.create({geo,places,cities,thread,channel:Voyage.channel,
  channels:ReadingRegion.channels,course:Voyage.course});
const waterPage=()=>along&&focus&&layer==='near'?waters().view(along,focus,year,banks):null;
const hereCalendar=()=>along?waters().route(along):cities.read(focus);
const cityReader=CityBookView.create({model:cities,cn,text,thread,links,references,row:(...args)=>row(...args),owner:(id,y)=>duet.read(id,y,y).left.name});
const heroView=BookStarsView.create({host:$('nameSky'),intro,track,load,selections,calendar,cn,text,panel,references,places,book:byAuthor,row:(...args)=>row(...args)});
let pairedReadings,together=null,partners;
const pairIndex=()=>pairedReadings??=PairReading.create({annual:annualPeople,model:cast.stars.library(),thread:thread(),references,places});
function partnerIndex(){
  return partners??=ReadingPartners.create({references,book:byAuthor(),pairs:pairIndex()});
}
function openPartners(name){
  const part=hero?.name===name?hero.part:null;
  const scene=moment?.name===name?moment.scene:null;
  const list=partnerIndex().list(name,{part,scene,year});
  if(!list.items.length)return false;
  stop();trail.enter(ReadingPartners.token(name));pairView.partners(list,part);return true;
}
const pairView=PairView.create({cn,text,references,historyByYear,panel,row:(...args)=>row(...args)});
let traces,personal=null,followScene=false,trackScope='';
const tracks=()=>traces??=PersonTrack.create(annualPeople,cast.stars.library(),thread());
let groupModel,co=null;
const groups=()=>groupModel??=YearGroup.create(tracks(),name=>annualPeople.people.has(name)||
  cast.stars.library().byName.has(name)||cast.index.names.has(name)||references.normalize(name)===name);
let lens=null;
const era=y=>eras.filter(a=>a[0]<=y).at(-1);
const records=y=>events.filter(e=>e.year===y).sort((a,b)=>b.importance-a.importance);
let mode,year,station,story,step,compare,focus,timer,view=0,stack=[],returnLeaf=null;
const readColumn=AtlasTrail.column(intro);
const trail=AtlasTrail.create(drawer,()=>({world:mode==='world',depth:drawer.open?stack.length+1:0}));
const groupView=YearGroupView.create({model:groups,historyByYear,cn,panel,text,trail,references});
const groupPicker=YearGroupPicker.create({groups,annual:annualPeople,stars:{library:()=>cast.stars.library()},panel,trail,cn,references,view:groupView,
  open:state=>go(YearGroup.address(state,co?layer:'relief'),false,{coFrom:'多人同图 · 选人'})});
const waterView=WaterView.create({waters,places,panel,trail,cn,text,row:(...args)=>row(...args)});
let remembered=0;
try{remembered=clamp(localStorage.getItem('atlas-life'),0,life.length-1)}catch{}
if(off){$('brand').href='#cover=';$('brand').title='回到卷首'}
const picture=id=>off?off.pics[id]:'images/'+(['city','camp','road','outside'].includes(id)?'jingzhou/':'atlas/')+id+'.webp';
const itinerary=()=>mode==='river'?river:mode==='life'?life:null;
let volume=-1,fromRun=null,fromChibi=null,chibiOrigin=null,returnPlace=null,readerOrigin=null;
function go(hash,replace=false,state=null){
  trail.savePosition();close(true);history[replace?'replaceState':'pushState'](state,'','#'+hash);parse();window.scrollTo(0,0);
}
const interludes=Interludes.create({host:$('interlude'),picture,go,off});
const riddle=RiddleGame({places,cn,go,book,geo,picture});
const sailing=RiverView({chart,go,book,cn,places,picture,stop,change,panel});
let byBook=false,port=null;
const railIndex=()=>mode==='river'?Voyage.order(byBook).indexOf(station):station;
const datesFor=n=>Leaf.mapDates(events,links,n,year);
const study=Study({datesFor,places,chapters:library.chapters,cn,load,book,go,readingRow,picture});
const homes=Households({go,book,picture,cn,panel,close,setYear:y=>{year=y}});
const game=TraceGame({riddle,places,cn,picture,go,book,chart,snap});
const visits=ThreeVisits({picture,book,cn,places,geo,go,panel,close,row:(...args)=>row(...args)});
const screenTitle=()=>co?co.names.join('、')+' · '+year+' 年':together?together.name+' · '+year+' 年':focus?places[focus].name+' · '+year+' 年':hero?.sample?'原著摘读 · '+hero.name:hero?'英雄如星 · '+hero.name+(hero.partner?'与'+hero.partner:'')+' · 第 '+hero.part.ch+' 回':moment?moment.title+' · '+moment.name:actor?actor.name+' · '+actor.year+' 年':turn?'天下大势 · '+turn.title:mode==='homes'?'江上人家':mode==='riddle'?'无名图':mode==='visits'?'三顾草庐':mode==='people'?cast.title():mode==='quest'?'山河寻踪':mode==='cover'?'卷首':mode==='river'?'大江东去':mode==='life'?'刘备一生':mode==='stories'?story?.title||'关羽三篇':'天下大势';
function suggestedPlace(a,b){
  const start=Math.min(a,b),end=Math.max(a,b);
  const match=Duet.readings.find(r=>r.a===start&&r.b===end);
  if(match)return match.id;
  const chosen=records(b)[0]?.locationId;
  return [chosen,'jingzhou','yecheng','hanzhong','chengdu','jianye','luoyang'].filter(Boolean).find(id=>{
    const {left,right}=duet.read(id,a,b);
    return left.group&&right.group&&left.group!==right.group;
  })||chosen||era(b)[2];
}
function parse(){
  const lastMoment=moment?.page||moment?.scene;
  const lastYear=mode==='world'&&!compare&&!focus&&!turn?year:null;
  const a=new URLSearchParams(location.hash.slice(1));
  if(a.has('shelf')){
    const nav=window.navigation;
    const prior=nav?.currentEntry?nav.entries().find(item=>item.index===nav.currentEntry.index-1)?.url:document.referrer;
    const real=!off&&history.length>1&&AtlasAddress.fromLibrary(prior,location.href);
    a.delete('shelf');
    const state=real?{...history.state,shelfRoot:true,
      ...(a.has('hero')?{heroFrom:'故事目录'}:{}),...(a.has('play')?{playFrom:'故事目录'}:{})}:history.state;
    history.replaceState(state,'','#'+(a.toString()||'world=208'));
  }
  returnLeaf=Leaf.check(a.get('leaf'),library.chapters)?a.get('leaf'):null;
  readerOrigin=returnLeaf?AtlasAddress.read(a.get('fromMap')):null;
  fromRun=/^[012]$/.test(a.get('fromRun'))?a.get('fromRun'):null;
  fromChibi=!off&&/^[0-8]b?(?:x[012]{9})?$/.test(a.get('fromChibi'))?a.get('fromChibi'):null;
  chibiOrigin=fromChibi!==null?AtlasAddress.read(a.get('fromMap')):null;
  year=clamp(a.get('world')||208,184,280);
  station=clamp(a.get('life'),0,life.length-1);
  story=null;
  step=clamp(a.get('step'),0,3);
  mode=a.has('river')?'river':a.has('life')?'life':a.has('stories')?'stories':'world';
  if(a.has('homes')){mode='homes';year=a.get('homes')==='register'?280:223}
  if(a.has('visits')){mode='visits';year=207}
  if(a.has('quest'))mode='quest';
  if(a.has('riddle'))mode='riddle';
  if(a.has('people')){mode='people';year=cast.parse(a)}
  if(a.has('cover')||(!location.hash&&document.body.hasAttribute('data-portable')))mode='cover';
  volume=/^[012]$/.test(a.get('quest'))?+a.get('quest'):-1;
  if(mode==='stories')story=stories.find(s=>s.id===a.get('stories'));
  compare=mode==='world'&&a.has('vs')?clamp(a.get('vs'),184,280):0;
  returnPlace=compare&&Object.hasOwn(places,a.get('at'))?a.get('at'):null;
  lens=compare?(Object.hasOwn(places,a.get('lens'))?a.get('lens'):returnPlace||suggestedPlace(compare,year)):null;
  setLayer(['relief','events'].includes(a.get('layer'))&&mode==='world'&&!compare?a.get('layer'):'realm');
  focus=mode==='world'&&!compare&&Object.hasOwn(places,a.get('at'))?a.get('at'):null;
  if(focus&&!['relief','realm','events'].includes(a.get('layer')))setLayer('near');
  if(a.get('along')==='han'){
    focus=Localities.canonical(focus);
    returnPlace=Localities.canonical(returnPlace);
  }
  along=a.has('along')&&(returnPlace||layer==='near'&&focus)&&waters().route(a.get('along'))?.ids.includes(focus||returnPlace)?a.get('along'):null;
  banks=along?waters().choices(along,focus||returnPlace,a.get('banks')):[];
  turn=mode==='world'&&!focus&&!compare&&fromChibi===null&&fromRun===null?findTurn(a.get('turn'))||null:null;
  if(turn){year=turn.year;setLayer('realm')}
  const free=mode==='world'&&!focus&&!compare&&!turn;
  moment=free&&a.has('episode')?pages().at(a.get('episode')):
    free&&a.has('scene')?thread().moment(a.get('scene'),a.get('role')):null;
  if(moment){
    year=moment.year;
    if(moment.page){
      if(a.get('world')!==String(year)||a.has('role')||a.has('scene')){
        a.set('world',String(year));a.delete('role');a.delete('scene');
        history.replaceState(history.state,'','#'+a);
      }
    }else if(a.get('world')!==String(year)||a.get('role')!==moment.who){
      a.set('world',String(year));a.set('role',moment.who);
      history.replaceState(history.state,'','#'+a);
    }
  }
  actor=free&&!moment?annualPeople.find(year,a.get('actor'),a.get('site')):null;
  const sourceYear=BookCalendar.from(a,year);
  hero=free&&!moment&&!actor&&a.has('hero')?
    a.has('with')?byAuthor().both(a.get('hero'),a.get('with'),a.get('part'),sourceYear.origin,
      a.has('part')?a.get('within'):a.get('within')||undefined):
      byAuthor().choose(a.get('hero'),a.get('part'),sourceYear.origin,a.get('land')==='1',a.get('within'),null,null,a.get('witness')):null;
  if(free&&!moment&&!actor&&!hero&&a.has('sample')){
    const span=print.parse(a.get('sample'));
    if(span?.part)hero=byAuthor().sample(span,sourceYear.origin,a.get('names')!=='1');
  }
  if(hero?.sample&&a.get('repeat')==='1'){
    hero.repeat=true;
    const series=printView.cached(hero.span);
    if(series)hero=byAuthor().consecutive(hero,series)||hero;
    else if(series===undefined)resumeSeries(hero);
    else hero.repeat=false;
  }
  if(hero){
    const nav=window.navigation;
    if(!off&&!history.state?.heroFrom&&nav?.currentEntry){
      const prev=nav.entries().find(e=>e.index===nav.currentEntry.index-1);
      const origin=AtlasAddress.guideLabel(prev?.url,location.href,hero.part);
      if(origin)history.replaceState({...history.state,heroFrom:origin},'');
    }
    if(a.get('brief')==='1')hero=selections().read(hero,hero.part.id,true)||hero;
    if(a.has('near'))hero=byAuthor().beside(hero,a.get('near'));
    else if(a.has('hit')&&a.has('part')&&a.get('within')===hero.span.ref)
      hero=byAuthor().mention(hero,a.get('hit'));
    if(a.get('inYear')==='1')hero=calendar().withinYear(byAuthor(),hero,year)||hero;
    alignReading(hero,sourceYear.choice);
    hero.geography=BookStars.geography(hero,a.get('marks'));
    const before=a.toString();
    if(!hero.brief)a.delete('brief');
    if(!hero.inYear)a.delete('inYear');
    if(!hero.near)a.delete('near');
    if(!hero.hit)a.delete('hit');
    if(!hero.sample&&!a.has('part'))a.set('part',hero.part.id);
    if(hero.within)a.set('within',hero.within);else a.delete('within');
    if(hero.witness)a.set('witness',hero.witness);else a.delete('witness');
    BookCalendar.sync(a,hero.period);
    if(a.toString()!==before)history.replaceState(history.state,'','#'+a);
  }
  together=free&&!moment&&!actor&&!hero&&a.has('pair')?pairIndex().read(a.get('pair'),year,a.get('when')):null;
  if(together){
    year=together.point.year;
    if(a.get('world')!==String(year)||!a.has('when')){
      a.set('world',String(year));a.set('when',together.point.key);
      history.replaceState(history.state,'','#'+a);
    }
    if(!['relief','realm','events'].includes(a.get('layer')))setLayer('relief');
  }
  co=free&&!moment&&!actor&&!hero&&!together&&a.has('co')?
    groups().choose(a.get('co').split('.'),year,a.get('pick')):null;
  if(co&&!['relief','realm','events'].includes(a.get('layer')))setLayer('relief');
  followScene=!!(moment&&!moment.page&&a.get('trace')==='1'&&tracks().locate(null,moment));
  trackScope=(actor||followScene)&&a.has('track')?tracks().locate(actor,moment,a.get('track'))?.scope||'':'';
  if((followScene||RiverPlate.plates[moment?.scene?.id])&&!['relief','realm','events'].includes(a.get('layer')))setLayer('relief');
  byBook=mode==='river'&&a.get('order')==='book';
  port=mode==='world'&&/^[0-5]b?$/.test(a.get('port'))?a.get('port'):null;
  if(mode==='river')station=clamp(a.get('river'),0,river.length-1);
  if(itinerary())year=itinerary()[station][0];
  view=story&&a.get('view')==='1'?1:0;
  if(story)year=pages().pages.get(selectedPage()).year;
  stop();render(lastMoment!==(moment?.page||moment?.scene)||lastYear!==year||mode!=='world'||!!compare||!!focus||!!turn);document.title=screenTitle()+' · 三国图志';
  if(mode==='world'&&focus&&a.has('play')&&interludes.restore(a))return;
  // Restore an explicit map visit as well as slider changes. An open
  // reading, performance or game owns the last activity until it closes.
  if(mode==='world'&&(a.has('world')||turn||actor||moment||hero||together||co||focus)&&
      !['open','read','stars','find','desk','play'].some(key=>a.has(key)))rememberPage(routeHash());
  if((mode==='cover'||mode==='river')&&a.has('dream'))Frontispiece.restoreDream();
  // Restore the caller after navigating to a full chapter or reloading a star.
  // A shared link may have a result list under a panel and a star above it.
  const parent=new URLSearchParams(a);
  parent.delete('stars');
  if(a.has('find')&&!a.has('desk')&&!a.has('read'))search(a.get('find').slice(0,80),false);
  trail.restore(parent,restoreStep);
  if(a.has('desk'))desk();
  if(a.has('stars')&&(mode==='world'||mode==='life')){
    const ctx=history.state?.starContext;
    const q=ctx?.q||a.get('find');
    if(q&&!drawer.open)search(q.slice(0,80),false);
    if(ctx?.event&&!a.has('open')&&events.some(e=>e.id===ctx.event))eventInfo(ctx.event);
    const origin=drawer.open?drawer:intro;
    cast.stars.fromAtlas(origin.querySelector('[data-actor-scenes],[data-voices],[data-starscene],[data-act=events]'),a.get('stars'),
      mode==='life'?'行迹':drawer.open?'纪事':together?together.name:hero?'原著 · '+hero.name:turn?turn.year+' · '+turn.title:moment?year+' · '+moment.name:actor?year+' · '+actor.name:year+' 年地图',{push:false});
  }
  if(mode==='river'&&a.get('read')===river[station][4]){book(river[station][4],river[station][5]);return}
  if(!drawer.open&&Leaf.check(a.get('read'),library.chapters)&&mode==='world'){book(a.get('read'),null,true);return}
  if(mode==='stories'&&a.get('stories')==='city')openFilm('city');
}
function restoreStep(token,last,previous){
  const [type,id,n]=token.split('-');
  const leaf=Collation.leaves.find(x=>x.id===id);
  if(token==='chapters')chaptersPanel();
  else if(type==='first'||type==='last')return endReader.open(ends().decode(token));
  else if(token==='fullText')return printView.open(new URLSearchParams(location.hash.slice(1)).get('find'),last);
  else if(token==='coNames')actions.coNames();
  else if(token==='coYears'&&co)return groupView.dates(co);
  else if(/^coPick-[0-3]$/.test(token)&&co)return groupView.select(co,+id);
  else if(token==='people')actions.castShelf();
  else if(type==='localPeople'&&previous==='people'&&token==='localPeople-'+id)return directory.localPeople(year,id);
  else if(type==='links')return openPartners(partnerIndex().decode(token));
  else if(token==='bookDates'&&hero)actions.bookDates();
  else if(token==='bookParts'&&(hero||actor))actions.bookParts();
  else if(token==='bookNames'&&hero?.branch)actions.bookNames();
  else if(token==='bookPeers'&&hero)actions.bookPeers();
  else if(token==='personList'&&personal)actions.personList();
  else if(token==='outings')actions.outings();
  else if(type==='choice')return showChoice(token);
  else if(token==='games')actions.gameShelf();
  else if(token==='novel')actions.contents();
  else if(type==='refs'||type==='passages')return originals.open(token,year);
  else if(token==='basis'&&turn)sourcePanel();
  else if(token==='waterIndex')return waterView.open(waterPage());
  else if(token==='gazetteer'&&focus)actions.gazetteer();
  else if(token==='neighbors'&&focus)actions.neighbors();
  else if(token==='year')nearby();
  else if(token==='years'&&compare)chronicle();
  else if(token==='timeline')timeline();
  else if(type==='sketch'&&GeoSketch.get(token))sketches.open(GeoSketch.get(token));
  else if(type==='study'&&leaf)collate(leaf);
  else if(type==='names'&&PlaceReadings.get(id))nameReading(PlaceReadings.get(id));
  else if(type==='case'&&Proofs.state(id,n))openCase(Proofs.state(id,n));
  else if(type==='city'&&Object.hasOwn(places,id))place(id);
  else if(type==='proof'&&Object.hasOwn(places,id)&&historyByYear.has(+n))evidencePanel(id,+n);
  else if(type==='event'&&events.some(e=>e.id===id))eventInfo(id);
  else if(type==='read'&&last&&Leaf.check(id+'.'+n,library.chapters)){
    const ref=id+'.'+n;
    const match=Collation.leaves.find(x=>previous==='study-'+x.id&&x.ref===ref);
    const placeLine=previous?.startsWith('names-')&&PlaceReadings.line(previous.slice(6),ref);
    const source=actor&&thread().fromActor(actor);
    const actorQuote=source?.kind==='passage'&&source.ref===ref?source.quote:null;
    if(previous==='fullText'){book(ref,null,true);return true}
    const stamp=previous==='bookDates'&&hero?.period.current.stamp;
    book(ref,(stamp&&stamp.ref===ref&&stamp.literal)||DecisionMap.citation(previous,ref)||endReader.cite(previous,ref)||GeoSketch.citation(previous,ref)||originals.line(previous||'',ref)||match?.quote||placeLine?.quote||(!previous&&GamePath.quote(year,focus,ref))||actorQuote||YearGroup.quotes(co,ref)||PairReading.quotes(together?.point,ref)||(moment?.ref===ref?riverReading()?.line||moment.g.quote:null),true);
  }else return false;
  return true;
}
function outingPlace(){
  return focus||moment?.city.id||actor?.id||together?.point.id||turn?.outing||turn?.pins[0]?.id;
}
function routeHash(){
  if(co)return YearGroup.address(co,layer);
  if(hero)return readingAddress(hero);
  if(together)return together.point.hash+(layer==='relief'?'':'&layer='+layer);
  let hash=mode==='world'?'world='+year+(compare?'&vs='+compare:'')+(focus||returnPlace?'&at='+(focus||returnPlace):''):
    itinerary()?mode+'='+station:'stories='+(story?story.id+'&step='+step+(view?'&view=1':''):'');
  if(along&&(focus||returnPlace))hash+='&along='+along+(banks.length?'&banks='+banks.join('.'):'');
  if(turn)hash+='&turn='+turn.key;
  if(moment&&mode==='world'&&!compare&&!focus&&!turn)hash+=moment.page?'&episode='+moment.key:'&scene='+moment.scene.id+'&role='+moment.who;
  if(actor&&mode==='world'&&!compare&&!focus&&!turn)hash+='&actor='+encodeURIComponent(actor.name)+(actor.station?'&site='+actor.station:'');
  if(moment&&followScene&&mode==='world'&&!compare&&!focus&&!turn)hash+='&trace=1';
  if(trackScope&&(actor||followScene&&moment)&&mode==='world'&&!compare&&!focus&&!turn)hash+='&track='+trackScope;
  if(mode==='river'&&byBook)hash+='&order=book';
  if(mode==='world'&&port!==null)hash+='&port='+port;
  if(returnLeaf&&mode==='world')hash+='&leaf='+returnLeaf+(readerOrigin?AtlasAddress.append(readerOrigin.value):'');
  if(compare&&lens)hash+='&lens='+lens;
  if(mode==='world'&&fromChibi!==null)hash+='&fromChibi='+fromChibi+(chibiOrigin&&!readerOrigin?AtlasAddress.append(chibiOrigin.value):'');
  if(mode==='world'&&fromRun!==null)hash+='&fromRun='+fromRun;
  if(mode==='world'&&!compare&&layer!==(focus?'near':moment&&(followScene||RiverPlate.plates[moment.scene?.id])?'relief':'realm'))hash+='&layer='+layer;
  return hash;
}
function rememberGroup(){
  window.AtlasActivity?.record({key:'journey:atlas-group',kind:'journey',title:screenTitle(),
    detail:'同图看人 · '+co.sites.map(s=>s.where).join('、'),href:'atlas.html#'+routeHash()});
}
function rememberPair(){
  window.AtlasActivity?.record({key:'journey:atlas-pair',kind:'journey',title:screenTitle(),
    detail:PairReading.labels[together.point.kind]+' · '+together.point.title,href:'atlas.html#'+routeHash()});
}
function rememberHero(){
  window.AtlasActivity?.record({key:'journey:atlas-book',kind:'journey',title:screenTitle(),
    detail:hero.part.title,href:'atlas.html#'+routeHash()});
}
// A stop changes in place while the reader scrubs between chronicle and
// novel. Only an explicit drill-down should change the return destination.
function personOrigin(){
  const s=history.state;
  return s?.personFrom||s?.actorFrom||s?.sceneFrom||'';
}
function save(push=false){
  const hash=routeHash();
  if(location.hash!=='#'+hash){
    const old=!push&&history.state;
    let state=null;
    if(turn?.topic&&old?.questionFrom)state={questionFrom:old.questionFrom,fromSubject:old.fromSubject};
    else if(co&&old)state={coFrom:old.coFrom,coYears:old.coYears};
    else if(hero&&old?.heroFrom)state={heroFrom:old.heroFrom,heroTopic:old.heroTopic};
    else if((actor||moment||together)&&old&&personOrigin())state={personFrom:personOrigin(),fromQuestion:old.fromQuestion};
    else if(actor&&push)state={actorBase:year};
    else if((actor||moment)&&old?.actorBase)state={actorBase:old.actorBase};
    else if(mode==='world'&&old?.returnStar)state={returnStar:old.returnStar};
    history[push?'pushState':'replaceState'](state,'','#'+hash);
  }
  rememberPage(hash);
}
function rememberPage(hash){
  if(turn)return rememberCourse();
  const title=screenTitle();
  document.title=title+' · 三国图志';
  if(hero)return rememberHero();
  if(co)return rememberGroup();
  if(together)return rememberPair();
  if(mode==='life'){
    remembered=station;
    try{localStorage.setItem('atlas-life',station)}catch{}
  }
  window.AtlasActivity?.record({key:'journey:atlas-'+mode,kind:'journey',title,
    detail:moment?year+' 年 · 演义 · '+(moment.certainty==='scene'||moment.page?moment.city.name:moment.title):actor?[actor.where,actor.action].filter(Boolean).join(' · '):compare?places[lens].name+' · '+compare+' 与 '+year+' 年':focus?(along?waters().route(along).name+'沿线 · ':'')+(historyByYear.get(year)?.title||era(year)[1]):itinerary()?places[itinerary()[station][1]].name+' · '+itinerary()[station][2]:mode==='stories'?story?.steps[step][1]||'三次传信':year+' 年 · '+(historyByYear.get(year)?.title||era(year)[1]),href:'atlas.html#'+hash});
}
function transition(next,options={}){
  if(next==='quest')return go('quest=');
  trail.savePosition();close(true);stop();compare=0;focus=returnPlace=null;story=null;step=0;view=0;
  if(next!=='world'||mode!=='world')fromChibi=null;
  fromRun=options.fromRun??(mode==='world'&&next==='world'?fromRun:null);
  port=next==='world'?(mode==='river'?String(station)+(byBook?'b':''):mode==='world'?port:null):null;
  byBook=false;
  along=null;mode=next;turn=null;actor=null;moment=null;hero=null;together=null;co=null;followScene=false;setLayer('realm');
  if(next==='river'){station=options.i??0;year=river[station][0]}
  if(next==='life'){station=options.i??remembered;year=life[station][0]}
  if(next==='world'){year=options.y??year;focus=options.id||null;if(focus)setLayer(options.layer||'near')}
  if(next==='stories'){
    story=stories.find(s=>s.id===options.id);
    if(story)year=pages().pages.get(selectedPage()).year;
  }
  save(true);render(true);window.scrollTo(0,0);
  if(focus){
    const heading=intro.querySelector('.townTitle h1');
    heading.tabIndex=-1;heading.focus({preventScroll:true});
  }
}
function stop(){
  sailing.pause();
  clearInterval(timer);timer=null;
  const p=$('play');if(p){p.innerHTML='▶';p.setAttribute('aria-label','自动播放')}
}
const yearLabel=y=>'<b>'+y+'</b> 年';
const years=Array.from({length:97},(_,i)=>184+i);
function chooser(y,label,id){
  return '<label>'+label+' <select aria-label="'+label+'" id="'+id+'">'+years.map(t=>'<option '+(t===y?'selected':'')+' value="'+t+'">'+t+' 年</option>').join('')+'</select><small>版图 '+snap(y).base+'</small></label>';
}
function rail(){
  if(personal)return PersonTrack.mount(track,personal,index=>{stop();movePerson(index)});
  if(turn){
    if(turn.topic)GeographicReading.rail(turn,track);else courseView.rail(track);
    $('time').oninput=e=>{stop();change(+e.target.value)};
    return;
  }
  const biog=itinerary(),max=biog?biog.length-1:96;
  const ticks=mode==='river'?[0,1,2,3,4,5]:biog?[0,3,5,8,11,13,16]:[184,200,208,219,234,249,263,280];
  const pos=i=>(biog?i:i-184)/max*100+'%';
  track.innerHTML='<div class="playback"><button data-act="prev" aria-label="上一站">‹</button><button id="play" data-act="play" aria-label="自动播放">▶</button><button data-act="next" aria-label="下一站">›</button></div>'+
    '<div class="rail"><div class="line"></div><div class="ticks">'+(biog||territory.snapshots).map((a,i)=>'<i style="left:'+pos(biog?i:a.year)+'"></i>').join('')+'</div>'+
    '<input type="range" id="time" aria-label="'+(biog?screenTitle():'选择年份')+'" min="'+(biog?0:184)+'" max="'+(biog?max:280)+'"><div class="ticks names">'+(mode==='river'?sailing.ticks():ticks.map(i=>'<button data-time="'+i+'" style="left:'+pos(i)+'">'+(biog?places[biog[i][1]].name:i)+'</button>').join(''))+'</div></div>'+
    '<button class="compareBtn" data-act="'+(mode==='river'?'ports':biog?'list':'compare')+'">'+(mode==='river'?'沿江六站':biog?'全部行迹':compare?'退出对比':'<svg viewBox="0 0 24 24"><path d="M12 1v22M8 4H3v16h5M16 4h5v16h-5"/></svg>对比年份')+'</button>';
  if(co)groupView.rail(co,track);
  $('time').oninput=e=>{stop();change(mode==='river'?sailing.list()[+e.target.value]:+e.target.value)};
}
function render(full=false){
  endScan();
  readColumn(mode==='world'&&!compare?routeHash():'');
  $('brand').href=(off?'':'./')+Frontispiece.coverHash(year,!!off);
  document.body.classList.toggle('readingCourse',!!turn);
  document.body.classList.toggle('readingQuestion',!!turn?.topic);
  if(!turn)$('courseMap').hidden=true;
  if(mode!=='world'||compare||focus||turn){actor=null;moment=null;together=null;co=null;$('yearMarks').hidden=true}
  const prior=personal?.name,priorScope=personal?.scope,priorHero=track.dataset.hero,priorCo=track.dataset.co;
  if(co)track.dataset.co=co.names.join('.');
  else delete track.dataset.co;
  if(hero)track.dataset.hero=hero.series?'series-'+hero.series.rows[0].key:hero.partner?hero.names.join('.'):hero.name;
  else {delete track.dataset.hero;delete track.dataset.branch}
  document.body.classList.toggle('readingNames',!!hero);
  document.body.classList.toggle('bookLand',!!hero?.land);
  const plate=mode==='world'&&!focus&&!compare&&!turn?riverReading():null;
  RiverPlate.draw($('riverPlate'),plate,picture);
  $('yearMarks').setAttribute('aria-label',hero?'篇中地名与出处':'本年要事涉及的人与地点');
  $('nameSky').hidden=!hero||hero.land;
  if(!hero&&priorHero)$('nameSky').replaceChildren();
  const available=actor||moment&&!moment.page?tracks().locate(actor,moment,trackScope):null;
  personal=together||(actor||followScene?available:null);
  trackScope=personal?.scope||'';
  track.classList.toggle('personRail',!!(personal||hero));
  document.body.classList.toggle('tracing',!!personal);
  document.body.classList.toggle('readingRegion',!!(together||moment||actor?.id||hero?.land||co?.sites.length));
  document.body.classList.toggle('readingActor',!!(actor||moment||together));
  document.body.classList.toggle('groupOfFour',co?.names.length===4);
  document.body.classList.toggle('pairReading',!!together);
  if((actor||moment||hero||together)&&!yearSky)yearSky=StarSky($('yearSky'));
  const paper=$('paper-switch');
  paper.hidden=!!off||mode!=='world'||!!compare;
  const backShelf=history.state?.shelfRoot&&!hero&&!history.state?.playFrom;
  paper.textContent=backShelf?'← 故事目录':'纸本地图 ↗';
  paper.title=backShelf?'回到故事目录':'纸本地图 · 查地名与原文';
  paper.onclick=backShelf?ev=>{
    if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
    ev.preventDefault();history.back();
  }:null;
  if(backShelf)paper.href='./#view=library';
  else if(!paper.hidden){
    const city=focus||actor?.id||moment?.city.id||together?.point.id||co?.sites[0]?.id||(hero?.land&&(hero.geography.visible[0]?.id||hero.witnesses?.city.id))||hero?.part.points[0]?.id;
    paper.href='./#view=atlas&y='+year+(city?'&l='+city:'')+
      (actor||turn||moment||hero||together||co||layer!==(focus?'near':'realm')||returnLeaf||port!==null||fromChibi!==null||fromRun!==null?AtlasAddress.append(routeHash()):'');
  }
  const biog=itinerary(),reading=mode==='stories';
  $('wake').hidden=mode!=='river';
  if(mode==='river')sailing.set(station,byBook);
  else {$('wake').replaceChildren();$('arrival').textContent=''}
  document.body.dataset.mode=mode;
  document.body.classList.toggle('comparing',!!compare);
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode&&!hero);
  const cover=mode==='cover';
  $('cover').hidden=!cover;$('stage').hidden=document.querySelector('header').hidden=cover;
  document.body.classList.toggle('visiting',!!focus);
  document.body.classList.toggle('near-map',!!focus&&layer==='near');
  document.querySelector('[data-layer="near"]').hidden=!focus;
  $('duet').hidden=!compare;
  $('vicinity').hidden=true;
  if(!focus||layer!=='near')$('vicinity').replaceChildren();
  $('chart').setAttribute('aria-label',plate?plate.item.caption+'。上图查地名，下图点人物切换视角，点当前姓名读原句。':focus&&layer==='near'?'四邻图，可点地名或菱形标记移步。':'拖动平移，滚轮缩放。天下全图按 G 浏览地点，方向键换地点，回车查看。');
  $('targets').hidden=true;
  $('riddle').hidden=mode!=='riddle';
  if(mode!=='riddle')$('riddle').replaceChildren();
  document.querySelector('nav [data-act=outings]').setAttribute('aria-pressed',!['world','people','cover'].includes(mode));
  const readingPeople=mode==='people';
  document.querySelector('nav [data-act=castShelf]').setAttribute('aria-pressed',readingPeople||!!hero);
  $('cast').hidden=$('castMarkers').hidden=$('castMapTitle').hidden=!readingPeople;
  $('homes').hidden=mode!=='homes';
  if(mode!=='homes')$('homes').replaceChildren();
  $('visits').hidden=mode!=='visits';
  if(mode!=='visits')$('visits').replaceChildren();
  if(readingPeople){
    film.hidden=intro.hidden=true;intro.replaceChildren();film.replaceChildren();
    cast.render();return;
  }
  $('cast').replaceChildren();
  if(mode==='riddle'||mode==='visits'||mode==='homes'){
    $('map').hidden=film.hidden=track.hidden=intro.hidden=true;
    film.replaceChildren();intro.replaceChildren();
    if(mode==='homes')return homes.start(new URLSearchParams(location.hash.slice(1)));
    if(mode==='riddle')return riddle.start(new URLSearchParams(location.hash.slice(1)).get('riddle'));
    visits.start(new URLSearchParams(location.hash.slice(1)).get('visits'));return;
  }
  if(cover){
    track.hidden=true;
    Frontispiece($('cover'),true);
    if(!Frontispiece.resume($('cover')))game.resume($('welcome-resume'));
    return;
  }
  if(mode==='quest'){game.draw(volume);return}
  $('map').hidden=track.hidden=reading;intro.hidden=!!compare||reading;film.hidden=!reading;
  if(reading){drawFilm();return}
  film.replaceChildren();
  if(hero){
    $('compare').hidden=true;
    heroView.layers(hero,$('layers'),plate||hero.geography.page&&riverReading({...hero,geography:null}));
    if(!plate)$('chart').setAttribute('aria-label',hero.land?(hero.geography.page?'原文提到的地名，点段号读原文。':hero.witnesses?'选段在场人物。点姓名读原句，点地名查看当地纪事。':'导读中的山川与地点，点地名查阅。'):'同篇人物背景');
    track.hidden=hero.items.length===1;
    const scope=(hero.inYear?'year/'+hero.inYear+'/':hero.brief?'brief/':'')+(hero.branch?.label||'');
    if(priorHero!==track.dataset.hero||track.dataset.branch!==scope)heroView.rail(hero,i=>{stop();moveHero(i)});
    track.dataset.branch=scope;
    heroView.progress(hero);
    heroView.draw(hero,history.state?.heroFrom,plate);
    chart.display({year,snap:snap(year),layer:'relief',subjects:RiverPlate.map(plate,places)||heroView.map(hero)},plate?undefined:null);
    return;
  }
  if(full||priorHero||prior!==personal?.name||priorScope!==personal?.scope||priorCo!==track.dataset.co)rail();
  if(turn){
    $('layers').hidden=$('compare').hidden=true;
    $('chart').setAttribute('aria-label','局势示意图，可平移、缩放。点地名读前后事。');
    if(turn.topic){
      GeographicReading.draw(turn,track,intro,annualPeople,history.state?.questionFrom?text(history.state.questionFrom):'');
      const card=DecisionMap.match({year,turn});
      if(card)intro.querySelector('.geoTheme').innerHTML=DecisionMap.link(card);
      chart.display({snap:snap(year),layer:'relief',year,course:turn},full?null:undefined);
    }else{
      courseView.draw(turn,track,intro);
      intro.querySelector('p').innerHTML=GeographicReading.phrase(turn.key,annualReader.withNames(year,turn.body));
      chart.display({snap:snap(year),layer:'realm',year,course:turn},null);
    }
    return;
  }
  if(personal){track.hidden=personal.items.length===1&&!trackScope;PersonTrack.draw(track,personal)}
  else{
    const ordinal=railIndex();
    $('time').value=biog?ordinal:year;
    track.querySelector('[data-act=prev]').disabled=biog?ordinal===0:year===184;
    track.querySelector('[data-act=next]').disabled=biog?ordinal===biog.length-1:year===280;
    $('time').setAttribute('aria-valuetext',biog?places[biog[station][1]].name:year+'年');
    track.style.setProperty('--pos',(biog?ordinal/(biog.length-1):(year-184)/96)*100+'%');
  }
  const current=records(year),activity={};
  for(const e of current)(activity[e.locationId]??=[]).push(e);
  const data={snap:snap(year),other:compare?snap(compare):null,year,layer:compare?'realm':layer,count:current.length,activity};
  $('layers').hidden=!!compare||biog;
  $('compare').hidden=!compare;
  if(compare){
    if(full)intro.replaceChildren();
    data.lens=lens;
    renderDuet();
  }else if(mode==='river'){
    sailing.render(data);return;
  }else if(biog){
    const [y,id,title,lead,ref,q]=life[station];
    const stars=pages().at(selectedPage()).scene;
    data.active=id;data.route=life.slice(0,station+1).map(a=>a[1]);
    intro.innerHTML='<div class="portrait" style="background-image:url('+picture(station===3?'plums':station<5?'spring':station===5?'scroll':station<12?'crossing':station<15?'king':'dusk')+')"></div>'+
      '<div class="meta">刘备行迹　'+pad(station+1)+' / '+life.length+'　·　'+yearLabel(y)+'</div>'+
      '<h1>'+places[id].name+'</h1><h2>'+title+'</h2><p>'+lead+'</p>'+
      '<button class="quote" data-ref="'+ref+'">「'+cn(q)+'」<small>第 '+ref.split('.')[0]+' 回　↗</small></button>'+
      '<div class="actions"><button class="primary" data-act="'+(station===life.length-1?'echo':'next')+'">'+(station===life.length-1?'首尾对读':'下一站')+'　→</button>'+
      '<button data-episode>看 '+y+' 年图 ↗</button></div>'+
      (stars&&![6,13].includes(station)?'<button class="related" data-starscene="'+stars.id+'">英雄如星　·　'+text(stars.title)+' ↗</button>':'')+
      (station===5?'<button class="related" data-v="open">入画　·　三顾草庐 ↗</button>':'')+
      ([6,13].includes(station)?'<button class="related" data-film="'+(station===6?'letter':'city')+'">另一个人的视角　·　'+(station===6?'宋忠':'荆州使者')+' ↗</button>':'');
  }else if(focus){
    cityReader.calendar(track,focus,year,along&&waters().route(along));
    data.active=focus;data.local=vicinity(focus);
  }else if(co){
    groupView.progress(co,track);
    data.active=co.sites[0]?.id;
    data.subjects={year,sites:co.sites,regional:!!co.sites.length,focusSite:data.active,sourceLabel:groupView.caption(co)};
    $('chart').setAttribute('aria-label',screenTitle()+'。各人选段有先后。点人名查看该条记录。');
    $('yearMarks').setAttribute('aria-label','同图看人 · 各人选段与史事的相关地');
    intro.innerHTML=groupView.draw(co,history.state?.coFrom);
  }else if(together){
    const {point}=together;
    data.active=point.id;
    data.subjects={year,sites:point.sites,regional:true,pair:true};
    $('chart').setAttribute('aria-label',together.name+' · '+PairReading.labels[point.kind]+'。点地名读当地纪事。');
    intro.innerHTML=pairView.draw(together,personOrigin());
  }else{
    const sites=moment?.sites||(actor?annualPeople.focus(actor):annualPeople.get(year).sites);
    data.active=moment?.city.id||actor?.id||historyByYear.get(year).id;
    data.subjects={year,sites,actor:moment?sites[0].actors[0].name:actor?.name,
      regional:!!(moment||actor?.id),focusSite:moment?.city.id||actor?.id};
    const order=actor&&PersonTrack.sequence(personal);
    if(order||actor?.regional&&actor.id){
      Object.assign(data.subjects,ReadingRegion.surroundings(actor,order,sites,annualPeople.get(year).sites,places));
      $('chart').setAttribute('aria-label',actor.name+' · '+year+' 年。'+(order?'点地名换读前后史事。':'')+'缩小可看同年其他人物。');
    }else if(actor?.id){
      data.subjects.portrait=true;
      $('chart').setAttribute('aria-label',actor.name+' · '+actor.where+'附近。缩小地图可看同年各地的人物。');
    }
    if(personal&&moment)Object.assign(data.subjects,ReadingRegion.subjects(personal,sites[0],places));
    const from=text(personOrigin());
    if(plate)data.subjects=RiverPlate.map(plate,places);
    intro.innerHTML=moment?annualReader.scenePage(moment,history.state?.returnStar,personal,available,from,plate):
      actor?annualReader.actorPage(actor,from,personal):annualReader.overview(year,current.length);
    if(data.subjects.note){
      const note=document.createElement('p');note.className='geoRelation';note.textContent=data.subjects.note;
      intro.querySelector('.actorNext').before(note);
    }
    if(fromRun!==null)intro.insertAdjacentHTML('beforeend','<button class="related" data-run="'+fromRun+'">← 回到寻踪 · '+Traces[fromRun].title+'</button>');
  }
  if(mode==='world'&&fromChibi!==null&&!compare){
    const back=document.createElement('button');
    back.className='related returnChibi';
    back.textContent='← 回到赤壁九幕 · 第 '+(+fromChibi[0]+1)+' 幕';
    back.onclick=()=>location.href='journey.html#step='+fromChibi[0]+(fromChibi[1]==='b'?'&phase=before':'')+'&part=map'+
      (fromChibi.includes('x')?'&picks='+fromChibi.split('x')[1]:'')+(chibiOrigin?AtlasAddress.append(chibiOrigin.value):'');
    intro.prepend(back);
  }
  if(history.state?.fromBook&&mode==='world'&&!moment&&!compare&&!focus){
    const back=document.createElement('button');
    back.className='related';back.textContent='← 同回纪事 · '+history.state.fromBook;
    back.onclick=()=>history.back();
    intro.prepend(back);
  }
  if(history.state?.returnStar&&mode==='world'&&!moment&&!compare){
    const back=document.createElement('button');
    back.className='related returnStar';back.textContent='← 回到英雄如星 · '+history.state.returnStar;
    back.onclick=()=>history.back();
    intro.prepend(back);
  }
  const closeup=biog&&station>=5&&station<=10;
  chart.display(data,biog?(closeup?data.active:null):full?focus:undefined);
  if(full&&compare)chart.locate(lens);
  if(biog&&closeup)chart.zoom('in');
}
function personReading(){
  if(hero||!actor)return hero;
  return calendar().fromActor(byAuthor(),actor,thread().fromActor(actor));
}
function moveHero(index){
  const part=hero?.items[index];
  if(!part||hero.index===index)return;
  const marks=hero.geography.max?Math.min(1,hero.geography.page):null;
  const selected=hero.period.custom&&hero.part.ch===part.ch?hero.period.year:undefined;
  hero=hero.series?byAuthor().consecutive(hero,hero.series,index):hero.inYear?calendar().withinYear(byAuthor(),hero,hero.inYear,part.id):
    hero.brief?selections().read(hero,part.id):
    hero.partner?byAuthor().both(hero.name,hero.partner,part.id,hero.year):byAuthor().choose(hero.name,part.id,hero.year,hero.land);
  alignReading(hero,selected);
  hero.geography=BookStars.geography(hero,marks);
  save();render();
}
function change(t){
  if(hero)return moveHero(t);
  if(together)return movePerson(t);
  if(turn){
    const steps=stepsOf(turn);
    const target=steps[clamp(t,0,steps.length-1)];
    if(turn===target)return;
    turn=target;year=turn.year;save();render();
    return;
  }
  if(itinerary()){station=clamp(t,0,itinerary().length-1);year=itinerary()[station][0]}
  else{
    const y=clamp(t,184,280);
    if(along&&y!==year&&focus){
      focus=waters().changeYear(along,focus,y);banks=[];
    }
    if(co&&y!==year){
      const coYears={...history.state?.coYears,[co.year]:YearGroup.picks(co)};
      history.replaceState({...history.state,coYears},'');
      co=groups().choose(co.names,y,coYears[y]);
    }
    year=y;
    if(actor&&actor.year!==year)actor=annualPeople.find(year,actor.name);
    if(moment?.year!==year)moment=null;
  }
  save();render();
}
function movePerson(index,scene,scope){
  const item=scope===undefined?personal?.items[index]:personal?.corpus?.[index];
  if(!item)return;
  if(together){
    if(drawer.open)return go(item.hash,false,{personFrom:together.name+' · 合读目录'});
    together={...together,index,point:item};
    year=item.year;
    save();render();chart.zoom('reset');
    return;
  }
  if(drawer.open){
    const variant=scene&&item.scenes?.find(s=>s.id===scene);
    const hash=variant?item.hash.replace('&scene='+item.scene.id+'&','&scene='+variant.id+'&'):item.hash;
    return go(hash+(scope?'&track='+scope:''),false,{personFrom:personal.name+' · 年表'});
  }
  if(item.actor&&followScene&&layer==='relief')setLayer('realm');
  else if(!item.actor&&!followScene&&layer==='realm')setLayer('relief');
  actor=item.actor||null;followScene=!actor;
  moment=actor?null:thread().moment(item.scene.id,item.who);
  year=item.year;
  save();render();chart.zoom('reset');
}
function advance(d){
  if(co){
    const next=d===1?co.after:co.before;
    if(next)change(next);
    return;
  }
  if(hero)return moveHero(hero.index+d);
  if(personal)return movePerson(personal.index+d);
  if(turn)return change(turn.page+d);
  if(mode==='river')return change(sailing.list()[clamp(railIndex()+d,0,5)]);
  if(itinerary())return change(station+d);
  if(focus){
    const {prev,next}=hereCalendar().between(year);
    const to=d===1?next:prev;
    if(to)change(to);
    return;
  }
  const frames=territory.snapshots.map(a=>a.year);
  change(d===1?frames.find(n=>n>year)??280:frames.reverse().find(n=>n<year)??184);
}
function drawFilm(){
  if(!story){
    film.innerHTML='<div class="shelf"><div class="meta">三国图志　／　首卷</div><h1>关羽与三次传信</h1><p>一封降书，一句旧令，一城家书。消息经过关羽，最后到了谁手中？</p><div class="covers">'+
      [...stories,{id:'city',title:'荆州，谁的家？',ch:76}].map((a,i)=>'<button data-film="'+a.id+'" style="background-image:linear-gradient(0deg,#04151df7,transparent 77%),url('+picture(a.id)+')"><small>其'+['一','二','三'][i]+'　·　第 '+a.ch+' 回</small><strong>'+a.title+'</strong><span>展开画卷　→</span></button>').join('')+
      '</div></div>';return;
  }
  const frame=(story.id==='letter'?['delivery','letter','news','news']:['depart','mist','oldfriend','oldfriend'])[step];
  const [where,title,lead,ref,q,first,second,next]=story.steps[step],pair=[first,second].map(a=>a.split('|'));
  film.innerHTML='<div class="painting" style="background-image:url('+picture(frame)+')"></div><article class="script">'+
    '<button class="meta" data-mode="stories">←　首卷　/　第 '+ref.split('.')[0]+' 回　·　'+where+'</button>'+
    '<h1>'+title+'</h1><p>'+lead+'</p><button class="quote" data-ref="'+ref+'">「'+cn(q)+'」 <small>展开原段 ↗</small></button>'+
    '<div class="eyes">'+pair.map(([n],i)=>'<button data-view="'+i+'" aria-pressed="'+(i===view)+'">'+n+'</button>').join('')+'<small>换个视角</small></div>'+
    '<p id="aside">'+pair[view][1]+'</p>'+
    '<div class="actions">'+(step?'<button data-act="back">← 上一幕</button>':'')+'<button class="primary" data-act="forward">'+next+'　→</button></div>'+
    '<div class="steps"><span class="beads" aria-hidden="true">'+story.steps.map((_,i)=>'<i class="'+(i<=step?'past':'')+'"></i>').join('')+'</span>第 '+(step+1)+' / 4 幕　 · 　<button data-episode>看 '+year+' 年 · '+pair[view][0]+' ↗</button></div></article>';
}
function openFilm(id){
  if(id!=='city')return transition('stories',{id});
  if(!off){location.href='jingzhou.html?from=atlas';return}
  close();stop();drawer.className='embedded';
  drawer.innerHTML='<button data-act="close" class="leave">← 收卷</button><iframe title="荆州，谁的家？"></iframe>';
  storyUrl=URL.createObjectURL(new Blob([off.jz],{type:'text/html;charset=utf-8'}));
  drawer.showModal();
  const frame=drawer.querySelector('iframe');
  frame.src=storyUrl;
}
function close(keepRoute=false){
  interludes.dispose();
  if(storyUrl){URL.revokeObjectURL(storyUrl);storyUrl=null}
  endRoom(keepRoute);
  if(!keepRoute){
    const params=new URLSearchParams(location.hash.slice(1));
    if(params.has('desk')||params.has('read')){params.delete('desk');params.delete('read');history.replaceState(null,'','#'+(params.toString()||'world=208'))}
  }
  drawer.close();drawer.className='';drawer.innerHTML='';stack=[];
}
function panel(title,body){
  stop();if(drawer.open)stack.push({title:$('drawerTitle').textContent,body:$('body').querySelector('.choiceList')?$('body'):$('body').innerHTML,top:drawer.scrollTop,q:$('query')?.value,active:[...$('body').querySelectorAll('input,button,a,select')].indexOf(document.activeElement)});
  displayPanel(title,body);
}
function displayPanel(title,body){
  drawer.innerHTML='<div class="bar">'+(stack.length?'<button data-act="pop" aria-label="上一级">←</button>':'')+'<h2 id="drawerTitle">'+title+'</h2><button data-act="close" aria-label="关闭">×</button></div><div id="body">'+(typeof body==='string'?body:'')+'</div>';
  if(!stack.length&&history.state?.shelfRoot&&!history.state?.atlasSteps){
    const back=document.createElement('button');
    back.className='toLibrary';back.textContent='← 故事目录';back.onclick=()=>history.back();
    drawer.querySelector('.bar').prepend(back);
  }
  if(body instanceof Element)$('body').replaceWith(body);
  if(location.hash==='#desk='){
    const back=drawer.querySelector('[data-act=close]');
    back.title='返回首页';back.setAttribute('aria-label',back.title);
  }
  if(!drawer.open)drawer.showModal();
  else drawer.querySelector('.bar button').focus({preventScroll:true});
  drawer.scrollTop=0;
  if($('inkQuery'))study.mount();
  if($('query')){
    const field=$('query');
    const commit=()=>{
      if(!field.isConnected)return;
      const params=new URLSearchParams(location.hash.slice(1));
      if(params.has('stars')||!params.has('find')||params.has('open')||params.get('find')===field.value)return;
      params.set('find',field.value.slice(0,80));
      history.replaceState({...history.state,atlasPoint:null},'','#'+params);
    };
    let pending;
    field.oninput=()=>{
      results(field.value);clearTimeout(pending);
      pending=setTimeout(commit,200);
    };
    field.onchange=commit;
    field.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){
        e.preventDefault();commit();
        $('results').querySelector('button,a,summary')?.focus();
      }
    };
  }
}
function dismissDrawer(){
  if(room&&!stack.length&&Frontispiece.fromDream()&&new URLSearchParams(location.hash.slice(1)).has('read'))return Frontispiece.returnDream();
  if(trail.leave(true))return;
  if(location.hash==='#desk=')return Frontispiece.backHome();
  const args=new URLSearchParams(location.hash.slice(1));
  if(args.has('find')){
    args.delete('find');history.replaceState(history.state,'','#'+args);
  }
  close();
}
drawer.oncancel=e=>{e.preventDefault();if(!room?.dismiss())dismissDrawer()};
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)dismissDrawer()};
const row=(attrs,note,title)=>'<button class="row" '+attrs+'><small>'+note+'</small><strong>'+text(title)+'</strong><span>›</span></button>';
const eventRow=e=>row('data-event="'+e.id+'"',e.year+' · '+places[e.locationId].name,e.title);
const filmRow=id=>row('data-film="'+id+'"','入画',stories.find(s=>s.id===id)?.title||'荆州，谁的家？');
function lifeRows(filter){
  return life.map(([y,id,t],i)=>filter(y,id)?row('data-life="'+i+'"',y+' · '+places[id].name,t):'').join('');
}
function caseEntry(id){
  const item=Proofs.cases.find(x=>x.id===id);
  return item?row('data-case="'+id+'"','两句相证',item.title+' · 选原句推理'):'';
}
function openCase(s){
  trail.enter('case-'+s.item.id);
  panel('两句相证',Proofs.render(s,picture,cn));
}
function playCase(d){
  const sheet=drawer.querySelector('.proofGame');
  if(!sheet)return;
  const s=Proofs.state(sheet.dataset.sheet,sheet.dataset.code);
  const next=d.sheetNext?Proofs.state(d.sheetNext):Proofs.move(s,d.fragment);
  const current=AtlasTrail.tokens(new URLSearchParams(location.hash.slice(1))).at(-1);
  if(current?.split('-')[1]===s.item.id&&current.startsWith('case-')){
    trail.replaceStep(current,'case-'+next.item.id+'-'+Proofs.code(next));
  }
  $('body').innerHTML=Proofs.render(next,picture,cn);
  if(next.checked){
    const finding=drawer.querySelector('.finding');
    finding.focus({preventScroll:true});
    finding.scrollIntoView({block:'nearest'});
  }else if(d.sheetNext||d.fragment==='again'){
    drawer.scrollTop=0;
    drawer.querySelector('.fragment').focus({preventScroll:true});
  }else drawer.querySelector('[data-fragment="'+d.fragment+'"]').focus({preventScroll:true});
}
function nameLink(topic){
  return topic?row('data-place-study="'+topic.id+'"','地名小考',topic.title):'';
}
function nameReading(topic){
  trail.enter('names-'+topic.id);
  window.AtlasActivity?.record({key:'journey:names',kind:'journey',title:'地名小考',detail:topic.title,
    href:'atlas.html#world='+topic.year+'&open=names-'+topic.id});
  const river=topic.id==='han'?row('data-along="han" data-visit="hanshui" data-along-year="219"','两地同图','沿汉水看汉中与樊城'):'';
  const chapters=topic.entries.map((e,i)=>{
    const [chapter,paragraph]=e.ref.split('.');
    const date=e.year||topic.year;
    const record=e.record?'<div class="sourceLeaf"><small>史传　·　'+(e.recordLabel||date+' 年')+'</small><blockquote>'+e.record+'</blockquote>'+
      Collation.source('三國志/卷'+e.volume,'《三国志》卷 '+Number(e.volume)+' · '+e.book,e.record)+'</div>':'';
    const sources=(e.links||[]).map(([label,url])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>').join('');
    return '<section class="collation placeReading"><h3><b>'+('一二三'[i])+'</b>'+e.title+'</h3>'+
      '<button class="novelLeaf" data-place-line="'+topic.id+'" data-line-ref="'+e.ref+'"><small>演义　·　'+e.context+'</small>'+
      '<span>'+e.quote+'</span><strong>第 '+chapter+' 回 · 第 '+paragraph+' 段　读上下文 ›</strong></button>'+
      record+'<p>'+e.note+'</p>'+(sources?'<div class="nameSources">'+sources+'</div>':'')+
      (e.place?row('data-world="'+date+'" data-place="'+e.place+'" data-realm="1"','看山河',date+' 年 · '+places[e.place].name):'')+
      (e.study?pairedReading(Collation.leaves.find(l=>l.id===e.study)):'')+'</section>';
  }).join('');
  panel('地名小考','<div class="collation"><h3>'+topic.title+'</h3><p>'+topic.lead+'</p></div>'+river+chapters);
}
function pairedReading(leaf){
  return leaf?row('data-collate="'+leaf.id+'"','史传对读',leaf.title):'';
}
function collate(leaf){
  trail.enter('study-'+leaf.id);
  window.AtlasActivity?.record({key:'journey:collation',kind:'journey',title:'史传对读 · '+leaf.year+' 年',
    detail:leaf.title,href:'atlas.html#world='+leaf.year+'&at='+leaf.place+'&open=study-'+leaf.id});
  const e=events.find(item=>item.id===leaf.event);
  const [chapter,paragraph]=leaf.ref.split('.');
  const records=leaf.sources.map(([vol,title,quote])=>
    '<blockquote>'+quote+'</blockquote>'+Collation.source('三國志/卷'+vol,'《三国志》卷 '+Number(vol)+' · '+title,quote)).join('');
  const linked=leaf.novelPlace&&places[leaf.novelPlace];
  panel(linked?'史传与演义 · 江上受箭':('史传与演义 · '+leaf.year+' 年'),
    '<section class="collation"><h3>'+leaf.title+'</h3><div class="sourceLeaf"><small>史传　·　'+(linked?leaf.year+' 年 · ':'')+places[leaf.place].name+'</small>'+
    records+'</div><button class="novelLeaf" data-literal="'+leaf.id+'"><small>演义　·　本站系年 '+e.year+' 年'+(linked?' · '+linked.name+'一带':'')+'</small>'+
    '<span>'+leaf.quote+'</span><strong>第 '+chapter+' 回 · 第 '+paragraph+' 段　读上下文 ›</strong></button></section>'+
    '<p>'+leaf.note+'</p>'+
    (off?'':'<button class="copyStudy" data-copy-study="'+leaf.id+'">复制这页对读的链接</button><span role="status" class="copyResult"></span>')+
    (leaf.id==='bridge'?row('data-ref="53.22"','前次交锋','第 53 回 · 程普救孙权'):'')+
    row('data-world="'+leaf.year+'" data-place="'+leaf.place+'" data-realm="1"','看山河',leaf.year+' 年 · '+places[leaf.place].name)+
    (linked?row('data-world="'+e.year+'" data-place="'+linked.id+'"','看演义',e.year+' 年 · '+linked.name):'')+
    row('data-event="'+e.id+'"','演义纪事',e.title)+caseEntry(leaf.id)+
    Collation.bibliography(annual[leaf.year-184])+
    '<p class="localNote">引文保留底本字形。史传卷名联网打开维基文库，可在卷内查找原句。</p>');
}
function rulingLink(id,y){
  const point=duet.read(id,y,y).left;
  const {shared}=Duet.evidence(id,y);
  if(!point.city&&places[id].type==='region'){
    return '<button class="rulingLink" data-evidence="'+id+'" data-date="'+y+'">区域示意　<span>查看底图 ›</span></button>';
  }
  const label=point.city?(shared?'江陵城':'地点考订'):point.group?'底色推测':'底图';
  return '<button class="rulingLink" data-evidence="'+id+'" data-date="'+y+'">'+label+'　'+caption(point)+'　<span>依据 ›</span></button>';
}
function evidencePanel(id,y){
  trail.enter('proof-'+id+'-'+y);
  const {current,stages,shared}=Duet.evidence(id,y);
  const point=duet.read(id,y,y).left;
  const entry=historyByYear.get(y);
  const scope=shared?'荆州、南郡、江陵三处以江陵城为共同参照，不代表全州或全郡。':'';
  const caution=current?'每年只取一个阶段。年份区间表示图志的取法，期间仍可能有争夺。':
    (point.group?'这里按 '+point.base+' 年区域底色推测。色块只能说明大势，不能证明此地有哪一方驻军。':'此处没有单独裁定，也没有可用的区域底色。');
  const stagesHtml=stages.map(({start,end,source})=>{
    const at=duet.read(id,start,start).left;
    return '<button class="rulingStage" data-world="'+start+'" data-place="'+id+'" data-realm="1"'+
      (start<=y&&y<=end?' aria-current="true"':'')+'><span>'+start+(end===start?'':'–'+end)+'</span><strong>'+at.name+
      '</strong><span>↗</span><small>'+source+'</small></button>';
  }).join('');
  panel(places[id].name+' · '+y+' 年',
    '<section class="rulingHead"><span>'+(current?'地点考订':'区域底图')+'</span>'+caption(point)+
    '<p>'+(current?current.source:caution)+'</p></section>'+
    (y===219&&(shared||id==='gongan')?'<div class="sampleWarning">图取冬季。关羽北攻樊城在先，孙军取公安、江陵在后。</div>':'')+
    '<p class="localNote">'+scope+(current?caution:'')+'</p>'+
    (entry.id===id||shared&&entry.id==='jiangling'?'<h3>史事 · '+entry.title+'</h3><p>'+entry.summary+'</p>':'')+
    pairedReading(Collation.find(y,id))+
    (stages.length?'<h3>地点考订时段</h3><p class="localNote">点一行看该段首年的势力图。分组沿用首年称谓。</p>'+stagesHtml:'')+
    row('data-world="'+y+'" data-place="'+id+'" data-realm="1"','看势力',y+' 年 · '+places[id].name)+
    row('data-world="'+y+'"','天下大势',entry.title));
}
function followWater(key,id,at=year){
  id=Localities.canonical(id);
  if(!waters().route(key)?.ids.includes(id))return;
  if(at===year&&focus===id&&along===key&&layer==='near'){if(drawer.open)dismissDrawer();return}
  const next=new URLSearchParams(mode==='world'&&focus?routeHash():'world='+year);
  if(at!==year)next.set('world',String(at));
  const pinned=at===year&&along===key&&focus?waters().choices(key,id,[focus,...banks].join('.')):[];
  if(pinned.length)next.set('banks',pinned.join('.'));
  else next.delete('banks');
  next.set('at',id);next.set('along',key);next.delete('layer');
  go(next.toString());
}
function vicinity(id){
  Notebook.remember({place:id,year});
  const {region}=cities.read(id),{p,pair,nearby,close:adjacent,type}=region;
  const water=waterPage();
  const page=cityReader.page(id,year,water?.here.current);
  const chapter=Traces.flatMap(v=>v.stops).find(s=>s[5]===id||s[5]===pair?.id);
  const near=layer==='near';
  $('vicinity').hidden=!near;
  if(near)waterView.controls(id,water,$('modernKey'),$('vicinity'));
  document.querySelector('[data-layer=near]').setAttribute('aria-pressed',near&&!water);
  if(water)$('chart').setAttribute('aria-label',water.water.name+'沿线各地，亮线按现代河道示意');
  if(near&&!water){
    const pins=[{p},...nearby];
    $('vicinity').innerHTML=pins.map(({p:loc,direction,km},i)=>{
      const art=Mountains.mini[loc.id]??({capital:0,city:1,pass:4,battle:7}[loc.type]??6);
      const name=loc.name.split('（')[0];
      const distance=i?direction+' · 约 '+Math.max(10,Math.round(km/10)*10)+' km':page.names;
      return '<button class="neighbor '+(!i?'origin':'')+'" '+(i?'data-visit':'data-city')+'="'+loc.id+'" title="'+loc.modern+'" aria-label="'+(i?'前往':'展开')+name+' '+distance+'">'+
        '<img src="'+Mountains.source(art)+'" alt=""><b>'+name+'</b>'+(distance?'<small>'+distance+'</small>':'')+'</button>';
    }).join('');
  }
  const related=pair?'<button class="twins" data-visit="'+pair.id+'">同地 · '+pair.name+' ⇄</button>':'';
  const jump=adjacent.length?'<button data-act="neighbors">近处 '+adjacent.length+' 地 ↗</button>':'';
  const pier=river.findIndex(r=>r[1]===id);
  const returnShip=port!==null?'<button data-river="'+port[0]+'" data-path="'+(port.endsWith('b')?'book':'water')+'">回到'+places[river[+port[0]][1]].name+' · 行舟</button>':pier>=0&&fromRun===null&&!returnLeaf?'<button data-river="'+pier+'">大江东去 · 登舟 ↗</button>':'';
  const story=chapter&&!returnLeaf?'<button data-local-quote="'+chapter[5]+'">第 '+chapter[3].split('.')[0]+' 回原文 ↗</button>':'';
  const localGame=Interludes.select({year,place:id});
  const studyPair=Collation.find(year,id);
  const compareWords=studyPair?.novelPlace?'<button data-collate="'+studyPair.id+'">江上受箭 · 对读 ↗</button>':'';
  const play=localGame?'<button data-play-story="'+localGame.id+'">入局 · '+localGame.name+' ↗</button>':'';
  intro.innerHTML='<div class="returnStrip"><button data-act="whole">← 天下全图</button>'+
    (returnShip&&!returnLeaf&&fromRun===null?returnShip:'')+(id==='longzhong'&&!returnLeaf&&fromRun===null?'<button data-v="open">入画 · 三顾草庐 ↗</button>':'')+
    (returnLeaf?'<button data-continue="'+returnLeaf+'">续读第 '+returnLeaf.split('.')[0]+' 回 →</button>':fromRun!==null?'<button data-run="'+fromRun+'">回到寻踪 · '+Traces[fromRun].title+'</button>':'')+'</div>'+
    (water?waterView.band(water):'')+
    '<div class="townTitle"><h1>'+p.name.split('（')[0]+'</h1><span>'+type+'</span>'+related+study.pin(id,year)+'</div>'+
    (near&&!waters().at(id).length?'<div class="modern">今地参考　'+p.modern.replace(/^今/,'')+'</div>':
      '<button class="modern" data-act="gazetteer">今地参考　'+p.modern.replace(/^今/,'')+' ↗</button>')+
    '<div class="placeClock" aria-live="polite"><div class="townDate"><strong>'+year+' 年</strong>'+rulingLink(id,year)+'</div>'+
    GeoSketch.phrase(year,id,page.summary)+
    (id==='jingzhou'&&year===219&&!history.state?.returnStar?'<button class="related" data-starscene="homemail" data-direct data-letterpair>荆州家书 · 随使者回营 ↗</button>':'')+
    (page.today?.chapters.length?courseView.placeContext(id,pair,year,null,true):'')+'</div>'+
    '<div class="townActs"><button class="primary" data-city="'+id+'">'+page.action+'　→</button>'+play+compareWords+story+
      (id==='longzhong'&&(returnLeaf||fromRun!==null)?'<button data-v="open">三顾草庐 ↗</button>':jump)+study.related(id)+'</div>';
  return water?{...region,water}:region;
}
function shortDistance(item){
  return item.direction+' · '+(item.km<1?'不足 1':Math.round(item.km))+' km';
}
function nearRows(id){
  const item=local.read(id);
  return (item.close.length?'<h3>近处地名</h3><p class="localNote">这些点在小比例尺下容易重叠。单独定位，分别查阅。</p>'+
    item.close.map(x=>row('data-visit="'+x.p.id+'"',shortDistance(x),x.p.name)).join(''):'')+
    '<h3>换个方向看</h3>'+item.nearby.map(x=>row('data-visit="'+x.p.id+'"',x.direction+' · 约 '+Math.round(x.km/10)*10+' km',x.p.name)).join('')+
    '<p class="localNote">方位与直线距离按本站参考坐标估算。地名可指区域，连线只供比读，不表示行军或通行路线。</p>';
}
function place(id){
  trail.enter('city-'+id);
  const {p,pair,list}=local.read(id),art=Mountains.mini[id];
  const exact=focus===id&&layer==='near';
  const chapter=Traces.flatMap(v=>v.stops).find(s=>s[5]===id||s[5]===pair?.id);
  const side={xinye:'letter',jingzhou:'city',huarong:'oldfriend',chibi:'oldfriend'}[id];
  const names=pair?'<p class="localNote">'+(Localities.canonical(id)==='hanjin'?
    '汉津与汉津口合读。两条纪事都写这次接应，标在同一河段。':
    '许昌与许都按同一地点合读，共 '+list.length+' 件。每条保留本站原地名，两个地图点位略有偏移。')+'</p>':'';
  const alias=p.alias?.length?'<p class="localNote">站内也可查找　'+p.alias.join('、')+'</p>':'';
  const extras=(id==='longzhong'?visits.shelf():'')+(chapter?row('data-local-quote="'+chapter[5]+'"','第 '+chapter[3].split('.')[0]+' 回',chapter[1]+' · 读原段'):'')+
    (id==='baidicheng'||id==='jianye'?row('data-household="'+(id==='jianye'?'register':'market')+'"','虚构番外','江上人家 · '+(id==='jianye'?'归家名簿':'白帝小集')):'')+
    (side?filmRow(side):'')+river.map(([,port,t],i)=>id===port?row('data-river="'+i+'"', '大江东去',t):'').join('')+
    lifeRows((_,x)=>id===x||x===pair?.id);
  const more=alias+names+study.pin(id,year)+study.related(id)+courseView.placeContext(id,pair,year,turn)+
    '<button data-world="'+year+'" data-place="'+id+'" data-realm="1">定位'+p.name+' · 势力 →</button>';
  const perspective=landQuestions.here(id,year);
  panel(p.name+' · '+year+' 年','<div class="localHero townCover">'+(art==null?'':'<img alt="" class="place-art" src="'+Mountains.source(art)+'">')+
    '<h3>'+p.modern+'</h3><p>'+text(Gazetteer.caption(p))+'</p>'+
    '<div class="townDoors"><button class="readTown" data-visit="'+id+'">'+(exact?(along?'返回沿河图':'返回四邻图'):'看'+p.name+'与四邻')+'　→</button>'+
    waterView.links(id,along)+'</div></div>'+
    (perspective&&!turn?.topic?GeographicReading.offer(perspective):'')+
    '<div id="cityEvents"></div>'+
    nameLink(PlaceReadings.at(id))+
    (extras?'<details class="yearRoute"><summary>此地的故事与行迹</summary>'+extras+'</details>':'')+
    '<details class="localAround"><summary>地名、形势和方位</summary>'+rulingLink(id,year)+more+nearRows(id)+'</details>');
  cityReader.index($('cityEvents'),id,year,focus===id);
}
function eventInfo(id){
  trail.enter('event-'+id);
  const e=events.find(e=>e.id===id);
  const stars=mode==='world'&&cast.stars.match({event:id,figures:e.figures});
  const lines=originals.passages(e);
  const lookup=lines.length?row('data-refs="passages-'+id+'"','按人名找','相关回目中的 '+lines.length+' 段') : '';
  const mail=id==='e258'||id==='e261';
  const companion=new Map();
  for(const {ref,scene} of thread().readersAt(e)){
    if(links[id].chapters.includes(+ref.split('.')[0])||mail&&ref==='76.15')continue;
    companion.set(ref,scene);
  }
  const extra=[...companion].map(([ref,scene])=>row('data-ref="'+ref+'"','人物选段','第 '+ref.replace('.',' 回 · 第 ')+' 段　'+scene.title)).join('');
  const corrected=e.sourceParagraph?.match(/^c(\d+)-p(\d+)$/);
  const proof=corrected?row('data-ref="'+(+corrected[1])+'.'+(+corrected[2])+'"','校读原段','第 '+(+corrected[1])+' 回 · 第 '+(+corrected[2])+' 段')+
    '<details class="yearRoute"><summary>校订说明</summary><p>'+text(e.editorialNote)+'</p></details>':'';
  panel(e.title,'<h3>演义 · '+e.year+' 年　·　'+e.yearLabel+'</h3><p>'+GeographicReading.forEvent(id,GeoSketch.phrase(e.year,e.locationId,cityReader.prose(e),e.id))+'</p>'+
    row('data-world="'+e.year+'" data-place="'+e.locationId+'"','地图',places[e.locationId].name)+
    (stars?row('data-starscene="'+stars.id+'" data-direct data-origin="'+id+'"','英雄如星',stars.title+' · 看这一幕'):'')+
    Interludes.button(Interludes.items.find(g=>g.event===id))+
    (mail&&stars?row('data-starscene="'+stars.id+'"','纵览群星','看 219 年的同代人物'):'')+
    (['e135','e145'].includes(id)?filmRow('letter'):id==='e166'?filmRow('oldfriend'):e.year===219&&e.figures.includes('关羽')?filmRow('city'):'')+
    (id==='e127'?'<p class="localNote">第三十七回末写新春再访的准备。刘备到草堂、孔明醒来，接在第三十八回。</p>':'')+
    (Visits.eventRefs[id]?visits.shelf()+row('data-vq="'+Visits.eventRefs[id]+'"','定位原句','第 '+Visits.passages[Visits.eventRefs[id]][0].replace('.',' 回第 ')+' 段　'+cn(Visits.passages[Visits.eventRefs[id]][1])):'')+
    pairedReading(Collation.leaves.find(x=>x.event===id))+
    '<h3>读《三国演义》</h3>'+proof+extra+lookup+
    (mail?row('data-ref="76.15"','城中托信','第 76 回 · 第 15 段')+row('data-ref="76.16"','营中得信','第 76 回 · 第 16 段'):'')+
    links[id].chapters.map((n,i)=>corrected&&+corrected[1]===n&&+corrected[2]===1?'':row('data-ref="'+n+'.1"',(id==='e258'?'前情 · ':'')+'第 '+n+' 回',e.chapters[i]?.split('回').slice(1).join('回')||'展开原著')).join('')+
    '<h3>从这一件看人物</h3>'+e.figures.map(f=>'<button class="tag" data-who="'+text(f)+'" data-item="'+id+'">'+text(f)+' ↗</button>').join('')+
    '<p class="localNote">点人名切换视角。纪事所列人物可能身在不同地方。</p>');
}
function search(q='',saveRoute=true){
  if(saveRoute)trail.startFind(q);
  panel('查找','<input type="search" id="query" maxlength="80" placeholder="查人物、地点、年份或原文" aria-label="搜索"><div id="results"></div>');
  $('query').value=q;$('query').focus();results(q);

}
function placeAnswer({id,dates}){
  const name=places[id].name;
  const [a,b=a]=dates;
  const info=duet.read(id,a,b);
  const evidence=y=>{
    const {current,shared}=Duet.evidence(id,y);
    const point=y===a?info.left:info.right;
    const scope=current?(shared?'以江陵城为据':'地点考订'):point.group?'底色推测':'暂无裁定';
    return '<button data-evidence="'+id+'" data-date="'+y+'"><span>'+y+' 年'+(y===219&&info.winter?'冬':'')+'</span>'+
      caption(point)+'<small>'+scope+' ›</small></button>';
  };
  const pair=a!==b,via=pair&&duet.detour(id,a,b);
  const mark=Duet.evidence(id,a);
  let note=pair?(via?'两端同色，'+via.at.sample+' 年却标作「'+via.at.name+'」。':info.lead):
    mark.current?'':(info.left.group?'此地仅有 '+info.left.base+' 年区域底色，无法据此断定城内驻军。':'此处没有可用的地点裁定或底色。');
  const brief=Gazetteer.brief(id,a);
  if(brief)note=brief+note;
  if(mark.shared)note+='此处只指江陵城，不代表整个荆州或南郡。';
  const source=!pair&&mark.current?'<small class="querySource">据　'+text(mark.current.source)+'</small>':'';
  const action=pair?row('data-compare-place="'+id+'" data-date="'+a+'" data-end="'+b+'"','两图对读',name+' · '+a+' 与 '+b+' 年'):
    row('data-world="'+a+'" data-place="'+id+'" data-realm="1"','看势力',a+' 年 · '+name);
  const collation=Collation.leaves.filter(leaf=>leaf.year>=info.start&&leaf.year<=info.end&&Collation.find(leaf.year,id)===leaf);
  return '<section class="queryPlace"><h3>'+name+'　<small>图志标注 · 点年份查依据</small></h3>'+
    evidence(a)+(pair?evidence(b):'')+(note?'<p>'+text(note)+'</p>':'')+source+'</section>'+action+
    nameLink(PlaceReadings.at(id))+collation.map(pairedReading).join('')+
    (info.events.length?'<h3>演义纪事 · '+info.events.length+'</h3>'+info.events.map(eventRow).join(''):'')+
    row('data-city="'+id+'"','历年纪事',name);
}
function searchList(title,items,render,limit){
  if(!items.length)return '';
  const lead=items.slice(0,limit).map(render).join('');
  const other=items.length>limit?'<details class="moreResults"><summary>其余 '+(items.length-limit)+' 条'+title+'</summary>'+items.slice(limit).map(render).join('')+'</details>':'';
  return '<h3>'+title+' · '+items.length+'</h3>'+lead+other;
}
let peopleFinder;
function profiles(){
  return peopleFinder??=PeopleFinder.create({index:cast.index,references,book:byAuthor,calendar,groups,load,cn,text,places,row,eventRow});
}
const findName=word=>cast.index.normalize(word)||references.normalize(word)||
  (annualPeople.people.has(word)||cast.stars.library().byName.has(word)?word:null);
function results(q){
  const out=$('results');
  const question=landQuestions.search(cn(q));
  if(question){out.innerHTML=GeographicReading.answer(question);return}
  const requested=PersonEnds.query(cn(q),findName);
  const answer=requested&&ends().entry(requested.name,requested.side);
  if(answer)return endReader.draw(out,answer);
  const query=Inquiry.parse(q,cast.index,cn,year);
  const words=query||Inquiry.parse(q,{normalize:findName},cn,year);
  const duo=words?.who||references.parse(q);
  const combined=duo?.length===2&&pairIndex().choose(duo,words?.year||year);
  if(duo?.length===2&&!words?.year){
    const answer=query&&Inquiry.answer(query,cast.index,StarIndex.get(cn));
    const both=!combined&&byAuthor().both(...duo,null,year);
    out.innerHTML=combined?pairView.results(combined,answer):both?pairView.original(both,answer):
      Inquiry.separate(duo,answer?.common,row);
    return;
  }
  if(words?.year&&words.who.length>1){
    const state=groups().choose(words.who,words.year);
    if(state){out.innerHTML=groupView.results(state,combined,row);return}
  }
  const spot=Inquiry.locate(q,locations,cn);
  if(spot?.dates.length){out.innerHTML=placeAnswer(spot);return}
  const raw=cn(q.normalize('NFKC').trim()).replace(/\s+/g,'');
  if(!raw){
    const priority=co?.names||together?.names||hero?.names||[hero?.name,actor?.name,moment?.name];
    const samples=Inquiry.examples({year,priority,place:focus||moment?.city.id||actor?.id||hero?.geography?.visible?.[0]?.id,
      annual:annualPeople,model:cast.stars.library(),groups:groups(),ends:ends(),duet:Duet,locations,normalize:findName,cn});
    const perspective=landQuestions.related(year,focus||actor?.id||moment?.city.id);
    if(perspective&&!turn?.topic&&samples.length===3)samples[2]=['读图',perspective.question];
    out.innerHTML='<div class="findExamples"><p>从这张图问起</p>'+samples.map(([label,q])=>
      '<button data-find="'+text(q)+'"><small>'+label+'</small><span>'+text(q)+'</span><i>›</i></button>').join('')+
      '</div>'+row('data-act="contents"','原著','《三国演义》全 120 回');
    return;
  }
  const term=raw.replace(/^(?:公元)?(\d{3})年?$/,'$1');
  const single=words?.year&&words.who.length===1?words.who[0]:findName(term);
  const word=single||term;
  const loc=local.search(word);
  const twins=loc.find(p=>p.name===word&&local.read(p.id).pair);
  const list=events.filter(e=>(twins&&[twins.id,local.read(twins.id).pair.id].includes(e.locationId))||
    [e.title,e.year,e.yearLabel,places[e.locationId].name,...e.figures].join(' ').includes(word));
  const matches=Frontispiece.discover(term,!!off);
  const modes=matches.stars.map(([key,title,detail])=>row('data-skyroute="'+key+'"',title,detail));
  const stars=modes.length<3?modes.join(''):modes[0]+
    '<details class="skyChoices"><summary>更多看法 · 找人、对读、看时代</summary>'+modes.slice(1).join('')+'</details>';
  const visitsMatch=['三顾','三顾茅庐','三顾草庐','隆中','隆中对','卧龙','诸葛亮'].includes(word);
  const topics=matches.stories.filter(([, ,to])=>!(to==='visits='&&visitsMatch||
    to==='life=0'&&['刘备','刘备一生'].includes(word)||to==='stories='&&['关羽','关羽三篇'].includes(word)))
    .map(([title,detail,to])=>row('data-topic="'+to+'"',title,detail)).join('');
  const hits=term?StarIndex.get(cn).find(single||term):[];
  const scenes=hits.length?'<h3>英雄如星 · 选幕</h3>'+hits.map(h=>
    '<button class="row" data-starhit="'+h.id+'"><small>'+(h.main?'长卷':'单幕')+'</small><strong>'+text(h.title)+
    '<em>'+text(h.detail)+'</em></strong><span>›</span></button>').join(''):'';
  const annualHits=term?annual.filter(([y,,t,n])=>String(y)===term||t.includes(single||term)||n.includes(single||term)):[];
  const paired=term?Collation.leaves.filter(leaf=>leaf.title.includes(term)||leaf.year+''===term||places[leaf.place].name===term||term==='史传对读'||term==='史料').map(pairedReading).join(''):'';
  const puzzles=term?Proofs.cases.filter(x=>['推理','两句相证','解谜'].includes(term)||x.title.includes(term)).map(x=>caseEntry(x.id)).join(''):'';
  const chapters=annualHits.slice(0,5).map(([y,,t])=>row('data-world="'+y+'"',y+' 年',t)).join('')+
    (annualHits.length>5?row('data-act="timeline"','全表','按年代查看'):'');
  const annals=!chapters?'':annualHits.length>2?'<details class="moreResults"><summary>相关编年 · '+annualHits.length+' 年</summary>'+chapters+'</details>':'<h3>编年</h3>'+chapters;
  const portrait=(word==='刘备一生'?row('data-life="0"','行迹','刘备一生'):'')+
    (word==='关羽三篇'?row('data-mode="stories"','画卷','关羽三篇'):'');
  const quick=id=>'<button class="quickLocal" data-visit="'+id+'">'+year+' 年 · '+places[id].name+'与四邻　→</button>';
  const guide=spot&&landQuestions.here(spot.id,year);
  const town=spot?quick(spot.id)+(guide&&!turn?.topic?GeographicReading.offer(guide):'')+row('data-city="'+spot.id+'"','历年纪事',places[spot.id].name+' · '+places[spot.id].modern):'';
  const featured=PlaceReadings.search(term,spot?.id).map(nameLink).join('')+puzzles+paired+(topics?'<h3>相关专题</h3>'+topics:'')+(stars?'<h3>英雄如星</h3>'+stars:'')+
    (visitsMatch?visits.shelf():'');
  if(single&&profiles().show(out,{name:single,year:words?.year||year,explicit:!!words?.year,place:focus||moment?.city.id,
    hits,featured:featured+town,dates:annualHits,list,literal:references.normalize(q)?printView.entry(q):''}))return;
  const direct=landQuestions.suggest(term)+GeoSketch.search(term,row)+Interludes.search(term)+waterView.search(term,year)+portrait+town+references.entry(references.parse(q),row);
  const selected=single&&scenes?'<details class="skyChoices"><summary>星图选幕 · '+hits.length+' 幕</summary>'+scenes+'</details>':scenes;
  const rest=loc.filter(p=>p.id!==spot?.id);
  out.innerHTML=direct+(/^\d{3}$/.test(term)?annals:'')+
    (hits[0]?.score===0?selected+featured:featured+selected)+(!/^\d{3}$/.test(term)?annals:'')+
    (twins?'<p class="localNote">'+(Localities.canonical(twins.id)==='hanjin'?'汉津、汉津口':'许昌、许都')+'同地合读。下列纪事也包括标题提及此名的其他地点。</p>':'')+
    (!spot&&loc.length?quick(loc[0].id):'')+
    searchList('地点',rest,p=>row('data-city="'+p.id+'"',p.name,p.modern),6)+searchList('纪事',list,eventRow,10)+
    (!direct&&!featured&&!annals&&!scenes&&!loc.length&&!list.length?'<p>当前地图里没有找到。可以试试人物姓名、地名或 184 至 280 年的年份。</p>'+
      (off||print.word(q)?'':'<a class="tag" href="./#view=library&q='+encodeURIComponent(q)+'">去故事目录查这个词 ↗</a>'):'')+
    (!references.normalize(q)?printView.entry(q):'');
}
let room,storyUrl;
function endRoom(keepRoute=false){
  const ref=room?.destroy();room=null;
  if(ref)study.updatePins();
  if(!keepRoute&&returnLeaf&&ref&&mode==='world'&&focus&&ref!==returnLeaf){
    const link=intro.querySelector('[data-continue]');
    if(!link)return;
    link.dataset.continue=returnLeaf=ref;readerOrigin=null;
    link.textContent='续读第 '+ref.split('.')[0]+' 回 →';
    const params=new URLSearchParams(location.hash.slice(1));
    if(params.get('at')===focus&&params.has('leaf')){
      params.set('leaf',ref);params.delete('ink');params.delete('fromMap');history.replaceState(null,'','#'+params);
    }
  }
}
function book(ref,highlight,readOn=false,offset){
  if(!Leaf.check(ref,library.chapters))return;
  const current=itinerary()?itinerary()[station].slice(4):story?story.steps[step].slice(3,5):null;
  const plate=drawer.open?null:riverReading();
  const quote=highlight||(!hero?.partner&&plate?.active.ref===ref?plate.line:null)||(!readOn&&current?.[0]===ref?current[1]:null);
  let back=mode==='quest'?'&j=quest&js='+volume:'&j='+(story?.id||mode)+'&js='+(story?step:itinerary()?station:year);
  if(mode==='river'&&byBook)back+='&jo=book';
  if(mode==='riddle')back='&j=riddle&js=0&jp='+riddle.code();
  if(mode==='homes')back='&j=homes&js=0&jp='+homes.code();
  if(mode==='visits')back='&j=visits&js=0&jp='+visits.code();
  if(mode==='people')back+='&jp='+encodeURIComponent(location.hash.slice(1));
  if(compare)back+='&jv='+compare+'&jc='+lens+(returnPlace?'&ja='+returnPlace:'')+(fromRun!==null?'&jq='+fromRun:'');
  if(focus)back+='&ja='+focus+'&jl='+layer+(fromRun!==null?'&jq='+fromRun:'');
  const saved=Leaf.last(library.chapters);
  const depth=readOn&&saved?.ref===ref?saved.depth:0;
  if(drawer.open||(actor||moment||hero||together||co)&&!readOn)trail.enter('read-'+ref.replace('.','-'));
  panel('读原著','');
  // Keep the original map and its public panels, never a search term or notebook text.
  const origin=mode==='world'?routeHash()+'&':'';
  const path=origin?AtlasTrail.tokens(new URLSearchParams(location.hash.slice(1))):[];
  const resume=ref=>'atlas.html#'+origin+(path.at(-1)?.startsWith('read-')?
    'open='+[...path.slice(0,-1),'read-'+ref.replace('.','-')].join('.'):'read='+ref);
  const args=new URLSearchParams(location.hash.slice(1));
  const film=!stack.length&&args.has('read')&&Frontispiece.fromDream();
  const readerRoute=ref=>resume(ref).split('#')[1];
  const paperBack=ref=>back+(mode==='world'?AtlasAddress.append(readerRoute(ref)):'');
  const literal=path.at(-2)==='fullText'?raw=>print.match(raw,args.get('find')):null;
  const bounds=!literal&&!quote?BookStars.bounds(hero,ref):null;
  const heroClip=bounds?.length?[ref,...bounds[0]].join('.'):
    !literal&&!quote&&hero?.span.ref===ref?[ref,hero.span.index,hero.span.length].join('.'):null;
  room=ReadingRoom({resume,film,literal,bounds,clip:film?args.get('clip'):heroClip,onPosition:trail.trackReader(),drawer,chapters:library.chapters,load,cn,text,locations,entry:ref,depth,quote,offset,back:paperBack,pop:stack.length,readOn,
    datesFor,
    visit:(y,id,leaf)=>{
      const route=mode==='world'?AtlasAddress.append(readerRoute(leaf)):'';
      go('world='+y+'&at='+id+'&leaf='+leaf+route,false,route?{fromReader:location.hash}:null);
    }});
}
function readingRow(){
  const saved=Leaf.last(library.chapters);
  if(!saved)return '';
  const [n,p]=saved.ref.split('.').map(Number);
  return '<button class="leafResume" data-continue="'+saved.ref+'"><small>续读　·　第 '+n+' 回　第 '+p+' 段'+
    (Leaf.temporary()?'　仅本页':'')+'</small><strong>'+text(cn(library.chapters[n-1].title))+'</strong></button>';
}
const courseView=ChronicleView.create(course,annual,row,places);
function rememberCourse(){
  const title=screenTitle();
  document.title=turn.heading+' · '+title+' · 三国图志';
  window.AtlasActivity?.record({key:'journey:course',kind:'journey',title,
    detail:year+' 年 · '+turn.heading,href:'atlas.html#world='+year+'&turn='+turn.key});
}
function chaptersPanel(){
  trail.enter('chapters');
  panel('天下大势 · 十二章',courseView.index(turn||course.nearest(year)));
  {
    const item=drawer.querySelector('.courseChapter[open]');
    if(item&&item.offsetTop>drawer.clientHeight*.63)drawer.scrollTop=Math.max(0,item.offsetTop-100);
  }
}
function sourcePanel(){
  if(!turn)return;
  trail.enter('basis');
  panel(year+' 年 · 史料与读图',courseView.sources(turn));
}
function openTurn(key){
  const target=findTurn(key);
  if(!target)return;
  if(turn&&!drawer.open&&turn.topic===target.topic){stop();change(target.page);return}
  if(!drawer.open&&actor&&target.topic&&history.state?.fromQuestion===target.key)return history.back();
  if(!drawer.open&&hero&&target.topic&&history.state?.heroTopic===target.key)return history.back();
  const from=drawer.open?$('drawerTitle').textContent:actor?screenTitle():hero?'第 '+hero.part.ch+' 回 · '+(hero.sample?'原著摘读':hero.name):turn?.title||places[focus]?.name||year+' 年图';
  const fromSubject=actor&&!drawer.open?actor.year+'/'+actor.name:null;
  go('world='+target.year+'&turn='+target.key,false,target.topic?{questionFrom:from,fromSubject}:null);
}
function timeline(){
  trail.enter('timeline');
  const phases=course.parts.map(p=>[p.start,p.title]);
  panel('三国编年 · 184—280',
    '<p class="localNote">选一年回到山河地图。◆ 表示这一年有独立底图，其余年份沿用前图。史事按史书系年，演义另读。</p>'+
    row('data-act="chapters"','走一遍','天下大势 · 十二章')+
    phases.map(([start,title],i)=>{
      const end=(phases[i+1]?.[0]??281)-1;
      return '<details class="yearRoute" '+(start<=year&&year<=end?'open':'')+'><summary>'+start+'–'+end+'　'+title+'</summary>'+
        annual.filter(([y])=>start<=y&&y<=end).map(([y,,heading])=>
          row('data-world="'+y+'"',y+(snap(y).base===y?' ◆':''),(y===year?'当前 · ':'')+heading)).join('')+'</details>';
    }).join('')+row('data-act="about"','读图','版图、城池与纪事'));
}
function nearby(){
  trail.enter('year');
  const entry=historyByYear.get(year),base=snap(year).base;
  const own=actor?.source&&actor.note!==actor.entry[3];
  const subjectLinks=annualPeople.get(year).subjects.filter(p=>p.source&&(!own||p!==actor)&&
    (p.regional?actor?.id===p.id||focus===p.id:p.source!==annual[year-184][5]));
  const notes=subjectLinks.length?'<details class="yearRoute"><summary>'+(own?'其他':'图中')+'人物的史传依据</summary>'+
    subjectLinks.map(p=>Collation.source(p.source,p.name+' · '+p.action)).join('')+'</details>':'';
  let personalNote='';
  if(own){
    const [work,volume]=actor.source.split('/卷');
    personalNote='<section class="yearEvidence"><h3>'+actor.name+' · '+actor.placeLabel+'</h3><p>'+text(actor.note)+'</p>'+
      Collation.source(actor.source,'查《'+cn(work)+'》卷 '+Number(volume))+'</section>';
  }
  const support=notes+Collation.bibliography(annual[year-184])+
    '<p class="localNote">'+(base===year?'本年有独立底图。':'沿用 '+base+' 年底图。')+'菱形表示考订地点，周边底色仅示大势。</p>';
  const general=own?'<details class="yearRoute"><summary>同年 · '+entry.title+'</summary><p>'+annualReader.narrative(year)+'</p></details>':
    '<h3>史事 · '+entry.title+'</h3><p>'+annualReader.narrative(year)+'</p>';
  const historyNote=personalNote+general+
    pairedReading(Collation.find(year))+(year===221?nameLink(PlaceReadings.get('chang')):'')+support;
  const studyMore=caseEntry(Collation.find(year)?.id)+(year===219?row('data-pair="0"','荆州','对读 208 与 219 年'):'');
  const list=records(year);
  const selected=actor||annualPeople.get(year).actors.find(a=>a.id===entry.id)||annualPeople.get(year).actors[0];
  const stars=thread().fromActor(selected)?.scene||(!own&&cast.stars.library()?.years.get(year)?.find(s=>!s.recalled));
  const pair=!own&&ChronicleVoices.yearly(course,year,turn);
  const sky=pair?row('data-voices="'+pair.key+'"','演义对读',pair.names+' · '+pair.title):
    stars?row('data-starscene="'+stars.id+'"','英雄如星',stars.title+' · '+year+' 年'):'';
  const timeline=row('data-act="timeline"','184–280','打开编年表');
  if(!list.length){
    const prev=events.filter(e=>e.year<year).sort((a,b)=>b.year-a.year)[0],next=events.filter(e=>e.year>year).sort((a,b)=>a.year-b.year)[0];
    panel(year+' 年',historyNote+sky+studyMore+timeline+'<h3>演义 · 邻年纪事</h3><p>这一年没有单列的小说纪事。</p>'+[prev,next].filter(Boolean).map(eventRow).join(''));return;
  }
  const films=year===208?filmRow('letter')+filmRow('oldfriend'):year===219?filmRow('city'):'';
  const related=films+lifeRows(y=>y===year)+studyMore+
    (pair&&stars?row('data-starscene="'+stars.id+'"','英雄如星','看 '+year+' 年的群星'):'');
  const extra=related?'<details class="yearRoute"><summary>本年的故事与游历</summary>'+related+'</details>':'';
  panel(year+' 年 · '+list.length+' 件纪事',historyNote+sky+'<h3>演义 · 本年纪事</h3><div id="yearEvents"></div>'+extra+timeline);
  directory.entries($('yearEvents'),list,{year,actor,eventRow});
}
function about(){
  const guide=off?'':'<p>在<b>山河地图</b>看各方势力怎样消长。想查一座城在原著中出现在哪几回，选中地点，再点顶部的<b>纸本地图</b>。切换时会保留年份和地点。</p>';
  panel('怎样读这张图',guide+'<h3>读时间</h3><p>滑动年尺逐年看史事，在「编年表」按阶段跳转。彩色菱形为单独考订的地点，优先于底色。其余地点由色块推测。左右箭头及播放依次停靠 38 幅版图。对比时，左图固定，年尺控制右图。拖动金线，或点看左图、看右图。点另一座城切换对读地点，点当前城名读纪事。「逐年读」按时间顺序排列，交换左右也能循年阅读。</p><h3>读一座城</h3><p>天下全图点地名或按 G 键，从北往南浏览图上的地点。左右键换地点，回车读纪事，Esc 收起。缩放、拖动后可选范围随图而变。</p><p>点地名查看此地人物与往事，选择「展开四邻图」到周围地名移步。点中心可查原段与纪事。移动年尺时保留地点，按 Esc 或「天下全图」离开。方位与直线距离由站内参考坐标估算，虚线不表示古道。近处地名可分别定位。许昌、许都在查阅时合读，原始点位和事件归属保留。</p><h3>读人物</h3><p>点图上的人名，读他这一年的事，再从原文切到英雄如星。金色星点标示行动所涉的地点，年图会并列不同时节的史事。人物页按本站纪事人物索引聚合。地图标记故事地点，同列的人可能远隔两地。收录原段时可点引文核对。图片为故事意象，不能据此判断人物容貌。</p><h3>读山河</h3><p>点地名查往事，拖动平移，双指或滚轮缩放。朱红标记指向当前地点。势力色取自所选年或更早的最近一幅底图，无法反映一年内所有变化。</p><p>以《三国演义》为线索，沿用本站纪事系年，有别于史实。刘备行迹只连接选读地点，弧线不表示真实路径。涪城、沔阳等按本站相邻区域标记。山地明暗来自现代高程数据，阴影经夸张处理。建筑、舟船为地点意象。切到纪事可查看当年事件，近邻数字会合并，放大后可分开。</p><h3>大江东去</h3><p>沿长江由西向东读六段往事。可选顺江读或按回读。拖动进度条试航，停靠处取现代水系的最近江段。点江边的城池可换站，点当前站读本地纪事。</p><h3>江上人家</h3><p>白帝与建业的虚构番外。人物、物价、交易与门牌均为创作。两章可连读，旧事簿单独保存最近十二次收摊或落笔。</p><h3>底本与资料</h3><p>《三国演义》Project Gutenberg #23950。引文可在原段核对，简体转换使用 OpenCC。场景插画由 AI 辅助绘制。</p><p>河道与地理为现代示意，底图 Natural Earth。高程来自 Mapzen Terrain Tiles，由 USGS 提供 GMTED2010 和 SRTM、NOAA 提供 ETOPO1。编年提要与城池归属由《三国图志》团队考订。势力轮廓仅示大势。本版供本地研究与体验。</p>');
}
function forward(d){
  if(step===3&&d>0)return openFilm(story.id==='letter'?'oldfriend':'city');
  step=clamp(step+d,0,3);view=0;year=pages().pages.get(selectedPage()).year;save();drawFilm();window.scrollTo(0,0);
}
function desk(at){
  panel('我的书斋',study.html('<h3>重读原著</h3>'+row('data-act="contents"','目录','《三国演义》全 120 回')+game.seals()+row('data-rid="start"','无名图',riddle.label())+
    '<h3>重回山河</h3>'+visits.shelf()+row('data-life="'+remembered+'"','刘备一生',life[remembered][2])+
    row('data-act="castShelf"','人物','从 '+year+' 年的人物读起')+
    row('data-pair="0"','两图对读','荆州 · 208 与 219 年')+
    sailing.shelf(row)+row('data-home="open"','江上人家',homes.label())+'<p>手记、进度与最近八处足迹仅存于本浏览器。清除网站数据后会丢失。</p>',at));
}
function caption(point){
  return '<span class="inkKey" style="--ink-color:'+point.color+'">'+point.name+'</span>';
}
function renderDuet(){
  const info=duet.read(lens,compare,year);
  const {p,left,right,lead}=info;
  const art=Mountains.mini[p.id]??({capital:0,city:1,pass:4,battle:7}[p.type]??6);
  $('duetCity').innerHTML='<img src="'+Mountains.source(art)+'" alt=""><strong>'+p.name.split('（')[0]+'</strong>';
  $('duetCity').setAttribute('aria-label','重新定位到'+p.name);
  const turn=duet.detour(lens,compare,year);
  const insight=turn?'两端同色，'+turn.at.sample+' 年却标作「'+turn.at.name+'」。'+(info.winter?'219 年取冬季。':'')+'点「逐年读」查看中间变化。':lead;
  $('duetText').innerHTML='<div class="sideKeys"><button data-peek="left" title="铺开左图">看左图 '+compare+caption(left)+'</button><i></i><button data-peek="right" title="铺开右图">看右图 '+year+caption(right)+'</button></div><p>'+insight+'</p>';
  for(const [id,y,label,field] of [['leftYear',compare,'左图','vs'],['rightYear',year,'右图','current']]){
    if(!$(field))$(id).innerHTML=chooser(y,label,field);
    $(field).value=y;
    $(id).querySelector('small').textContent=(y!==snap(y).base?'沿用 ':'版图 ')+snap(y).base;
    $(field).onchange=e=>{stop();if(field==='vs'){compare=+e.target.value;save();render()}else change(+e.target.value)};
  }
  $('time').setAttribute('aria-label','调整右图年份');
  $('time').setAttribute('aria-valuetext',year+' 年，版图 '+right.base+' 年');
  track.style.setProperty('--left-pos',100*(compare-184)/96+'%');
  track.style.setProperty('--range-start',100*(info.start-184)/96+'%');
  track.style.setProperty('--range-length',100*(info.end-info.start)/96+'%');
  $('chart').setAttribute('aria-label','点地图上的城名切换对读，点当前城名读纪事。也可点两图有何不同选择地点。');
}
function showPair(id,a,b){
  if(mode!=='world'||turn)return go('world='+b+'&vs='+a+'&lens='+id);
  stop();trail.savePosition();close(true);
  if(!compare){returnPlace=focus;focus=null;setLayer('realm')}
  lens=id;compare=a;year=b;save(true);render(true);window.scrollTo(0,0);
  if(focus){
    const heading=intro.querySelector('.townTitle h1');
    heading.tabIndex=-1;heading.focus({preventScroll:true});
  }
}
function pairs(){
  panel('六处对读','<p class="localNote">选一组年份，拖动分界线看同一座城。点「逐年读」，循着图上的色块读回书里。</p><div class="pairShelf">'+Duet.readings.map((r,i)=>
    '<button data-pair="'+i+'" style="background-image:linear-gradient(85deg,#04191ff7, #051920a8 49%, transparent),url('+picture(r.art)+')"><small>'+places[r.id].name+'　'+r.a+' — '+r.b+'</small><strong>'+r.title+'</strong></button>').join('')+'</div>');
}
function intervalStrip(id,start,end){
  if(start===end)return '';
  const spans=duet.spans(id,start,end);
  const stripe=spans.map(s=>'<i style="flex:'+ (s.end-s.start+1)+';background:'+s.color+'"></i>').join('');
  const legends=spans.map(s=>'<button data-evidence="'+id+'" data-date="'+s.start+'"><small>'+s.start+
    (s.end>s.start?'–'+s.end:'')+'</small>'+caption(s)+'</button>').join('');
  return '<section class="intervalStrip"><div class="spanDates">'+start+' <span>每年等宽 · 点时段查首年依据</span> '+end+
    '</div><div class="spanBand" aria-hidden="true">'+stripe+'</div><div class="spanKeys">'+legends+'</div></section>';
}
function chronicle(){
  trail.enter('years');
  const info=duet.read(lens,compare,year);
  const {p,start,end,story,events:list,path,same,winter,next}=info;
  const stages=Duet.evidence(lens).stages;
  const boundaries=stages.flatMap(s=>[s.start,s.end+1]).filter(y=>y>start&&y<end);
  const years=[...new Set([start,...boundaries,...path.slice(1).map(x=>x.sample),...list.map(e=>e.year),end])].sort((a,b)=>a-b);
  const passage=story?'<section class="duetRead"><small>演义对读　·　第 '+story.ref.split('.')[0]+' 回</small><h3>'+story.title+'</h3><button data-passage="'+Duet.readings.indexOf(story)+'">「'+text(cn(story.quote))+'」 ↗</button><p>'+story.note+'</p></section>':'';
  const rows=years.map(y=>{
    const point=duet.read(lens,y,y).left;
    const tag=path.find(x=>x.sample===y);
    const notes=list.filter(e=>e.year===y);
    const index=y===start||y===end||tag||boundaries.includes(y);
    const entry=historyByYear.get(y);
    const {current,shared}=Duet.evidence(lens,y);
    const related=entry.id===lens||(shared&&entry.id==='jiangling')||entry.summary.includes(p.name);
    const note=related?'史事 · '+entry.summary:current&&index?'依据 · '+current.source:'';
    return '<li><div><b>'+y+' 年</b>'+(index?'<button class="pointProof" data-evidence="'+lens+'" data-date="'+y+'">'+
      (point.city?'考订':point.group?'推测':'底图')+'　'+caption(point)+' ›</button>':'')+
      (y!==start&&y!==end?'<button data-until="'+y+'">对照此年 ↗</button>':'')+'</div>'+
      (note?'<p class="mapNote">'+note+'</p>':'')+
      pairedReading(Collation.find(y,lens))+
      notes.map(e=>'<button data-event="'+e.id+'">'+e.title+' <span>›</span></button>').join('')+'</li>';
  }).join('');
  panel(p.name+' · '+(start===end?start:start+' — '+end),
    intervalStrip(lens,start,end)+(winter?'<div class="sampleWarning">219 年取冬季，孙军已入公安、江陵。关羽北攻樊城发生在此前。</div>':'')+
    passage+'<h3>依年读图'+(list.length?'　·　演义 '+list.length+' 件':'')+'</h3><p class="localNote">'+(compare>year?'右图在先，以下按时间从早到晚排列。':'')+
    (same?'左右沿用同一幅版图。':'')+'考订优先，其余依底色推测。分组、称谓或依据变化都列在下方。纪事按演义系年。</p>'+
    '<ol class="yearList">'+rows+'</ol>'+
    (!list.length?'<p class="localNote">此时段未单列这里的演义纪事。</p>':'')+
    (next?row('data-until="'+next+'"','下一次变色','对照 '+start+' 与 '+next+' 年'):'')+
    row('data-visit="'+lens+'"','看四邻',p.name+' · '+year+' 年')+row('data-act="pairs"','六处选读','换一组对读'));
}

const actions={
  bookDates(){if(hero){stop();trail.enter('bookDates');heroView.dates(hero)}},
  bookParts(){
    const s=personReading();
    if(!s)return;
    stop();trail.enter('bookParts');heroView.parts(s);
    if(!s.partner&&!s.sample)$('bookParts').insertAdjacentHTML('beforebegin',endReader.link(s.name,references.scope([s.name],s.part.ch)?.entries[0].id));
  },
  bookNames(){if(hero?.branch){stop();trail.enter('bookNames');heroView.parts(hero,true)}},
  bookPeers(){if(hero){stop();trail.enter('bookPeers');heroView.peers(hero)}},
  coYears(){if(co){stop();groupView.dates(co)}},
  personList(){
    if(!personal)return;
    stop();trail.enter('personList');
    if(together)return pairView.list(together);
    PersonTrack.list(personal,panel,cn);
  },
  coNames(){groupPicker.launch({year,actor,moment,co,pair:together,place:focus||moment?.city.id||actor?.id})},
  castShelf(){trail.enter('people');directory.people(year,focus||moment?.city.id||actor?.id,moment,actor,hero,co,groupPicker)},
  gameShelf(){
    trail.enter('games');
    directory.games(year,routeHash(),outingPlace());
  },
  outings(){
    trail.enter('outings');
    const id=outingPlace();
    const choice=mode==='world'&&!hero?pages().suggest({year,id,name:moment?.name||actor?.name,ref:moment?.ref,key:moment?.key}):null;
    const local=mode==='world'&&!compare&&!off&&GamePath.near(year,id,hero);
    const game=mode==='world'&&!compare&&Interludes.select({year,place:id,book:hero,actor:actor?.name,scene:moment?.scene?.id||together?.point.scene?.id});
    directory.outings({year,turn,world:mode==='world'&&!compare,place:id,suggested:choice,local,origin:routeHash(),hero,actor,moment,pair:together,game});
  },
  pairs,chronicle,timeline,
  swap(){stop();[compare,year]=[year,compare];save(true);render()},
  recenter(){chart.locate(lens);$('map').scrollIntoView({block:'nearest'})},
  whole(){transition('world',{y:year});$('chart').focus({preventScroll:true})},
  openWater(){
    const w=waters().at(focus)[0];
    if(w)followWater(w.id,focus);
  },
  waterIndex(){waterView.open(waterPage())},
  gazetteer(){
    trail.enter('gazetteer');
    const {p,nearby,close:adjacent}=local.read(focus);
    const entry=loc=>row('data-visit="'+loc.id+'"',loc.name,loc.modern);
    panel('古今地名','<h3>'+p.name+'与图中三地</h3>'+entry(p)+nearby.map(n=>entry(n.p)).join('')+
      (adjacent.length?'<h3>近处另有</h3>'+adjacent.map(n=>entry(n.p)).join(''):'')+
      '<p class="localNote">点一行，移步到该地。今地仅供参照，古地名有时指一片区域。图中距离按本站坐标直线估算，连线不代表古道。</p>');
  },
  neighbors(){trail.enter('neighbors');panel(places[focus].name+'周围',nearRows(focus))},
  about,desk,search:()=>search(),close:dismissDrawer,events:nearby,
  contents(){
    trail.enter('novel');
    const chapters=library.chapters;
    const numbers=new Set(records(year).flatMap(e=>links[e.id].chapters));
    panel('《三国演义》全书','<div id="novelContents"></div>');
    AtlasChoices.mount($('novelContents'),{items:chapters,size:6,format:cn,placeholder:'找回次或回目',
      groups:[{label:year+' 年',items:chapters.filter(a=>numbers.has(a.number))},{label:'全书',items:chapters}],
      key:a=>a.number+' 第'+a.number+'回 '+cn(a.title),row:a=>row('data-full data-ref="'+a.number+'.1"','第 '+a.number+' 回',cn(a.title))});
  },
  changes(){
    const changes=chart.changes(),a=snap(compare),b=snap(year);
    const sharedInterval=Math.min(year,compare)>=208&&Math.max(year,compare)<=279;
    const returns=locations.flatMap(p=>{
      if(sharedInterval&&['jingzhou','nanjun'].includes(p.id))return [];
      const turn=duet.detour(p.id,compare,year);
      if(!turn)return [];
      const {first,at,last}=turn;
      return [row('data-locate="'+p.id+'"',p.name,first.name+' → '+at.sample+' 年 '+at.name+' → '+last.name)];
    });
    panel('左右图对照 · '+changes.length+' 处标记不同',
      '<div class="compareHead"><div>左图 '+compare+' 年<small>版图 '+a.base+'</small></div><div>右图 '+year+' 年<small>版图 '+b.base+'</small></div></div>'+
      row('data-act="chronicle"','正在看',places[lens].name+' · 逐年读')+
      (returns.length?'<details class="yearRoute"><summary>两端同色，中途变过 · '+returns.length+' 处</summary><p class="localNote">左图 → 中间一次不同标注 → 右图。点地名后选「逐年读」查看全程。同一时段共用江陵城考订的三处合列为江陵。</p>'+returns.join('')+'</details>':'')+
      '<p class="localNote">按图上标记计数，荆州、南郡、江陵共用江陵城考订时仍各计一处。下列两端分组不同，未考订处依底色推测。</p>'+
      (changes.length?'<h3>点地名，回图上对照</h3>'+changes.map(x=>row('data-locate="'+x.id+'"',x.name,x.left+'　／　'+x.right)).join(''):
      '<p>'+(a.base===b.base?'这两年沿用同一幅版图。':'两图均有标注的地点中，没有发现跨分组变化。')+'</p>')+
      row('data-act="pairs"','六处选读','换一组对读'));
  },
  pop(){
    if(trail.leave())return;
    endRoom();const item=stack.pop();displayPanel(item.title,item.body);
    if($('continueRow'))$('continueRow').innerHTML=readingRow();
    if($('query'))$('query').value=item.q||'';
    if($('printLedger')&&!$('printLedger').children.length)printView.reload();
    $('body').querySelectorAll('input,button,a,select')[item.active]?.focus({preventScroll:true});
    drawer.scrollTop=item.top;
  },
  chapters:chaptersPanel,sources:sourcePanel,
  questionBack(){if(turn?.topic&&history.state?.questionFrom)history.back()},
  freeMap(){if(turn)transition('world',{y:year})},
  prev(){stop();advance(-1)},next(){stop();advance(1)},
  play(){
    if(timer)return stop();
    const town=co?co.stops:focus?hereCalendar().keys:null;
    if(town&&(!town.length||town.length===1&&year===town[0]))return;
    if(town?.length===1)return change(town[0]);
    const last=()=>town?year>=town.at(-1):hero?hero.index===hero.items.length-1:personal?personal.index===personal.items.length-1:turn?turn.page===stepsOf(turn).length-1:itinerary()?railIndex()===itinerary().length-1:year===280;
    if(hero&&hero.items.length===1||personal?.items.length===1)return;
    if(last())hero?moveHero(0):personal?movePerson(0):change(town?town[0]:turn?0:mode==='river'?sailing.list()[0]:itinerary()?0:184);
    $('play').innerHTML='Ⅱ';$('play').setAttribute('aria-label','暂停播放');
    if(mode==='river')sailing.play(true);
    timer=setInterval(()=>{
      advance(1);if(last())stop();else if(mode==='river')sailing.play(true);
    },turn?13700:personal||hero?8700:town?6800:itinerary()?8200:2000);
  },
  compare(){
    stop();
    if(compare){
      compare=0;lens=null;focus=returnPlace;returnPlace=null;
      setLayer(focus?'near':'realm');
    }else{
      returnPlace=focus;focus=null;setLayer('realm');
      compare=year===208?219:year>208?208:year===184?208:184;
      lens=returnPlace||suggestedPlace(compare,year);
    }
    save(true);render(true);window.scrollTo(0,0);
  if(focus){
    const heading=intro.querySelector('.townTitle h1');
    heading.tabIndex=-1;heading.focus({preventScroll:true});
  }
  },
  ports(){sailing.ports()},
  list(){panel('刘备 · 十七站','<p>依演义次序选读，系年随本站纪事。连线只表示叙事先后。</p>'+lifeRows(()=>true))},
  echo(){panel('桃园与白帝城','<h3>最初，三个人一起说</h3><p>「上报国家，下安黎庶。」</p>'+row('data-ref="1.14"','第一回','重读桃园誓言')+'<h3>最后，只剩一个人说</h3><p>「若嗣子可辅，则辅之。」</p>'+row('data-ref="85.14"','第八十五回','重读白帝托孤')+'<p>从桃园到白帝，他最初答应要照顾的人，和最后放不下的人，你在沿途都见过了吗？</p>'+row('data-life="0"','回到起点','涿郡')+row('data-world="223"','地图','此后的天下'))},
  forward:()=>forward(1),back:()=>forward(-1)
};
const starReadings=StarReadings.create({segments:NovelSegments,book:byAuthor,calendar});
const cast=CastView({starReadings,readingAddress,events,references,load,places,chart,cn,text,picture,snap,book,go,panel,row,close,links});
let edgeIndex;
const ends=()=>edgeIndex??=PersonEnds.create({model:cast.stars.library(),thread:thread(),references,book:byAuthor()});
const endReader=PersonEndsView.create({get:ends,cn,text,load,print,panel,trail,row});
const originals=NovelView.create({index:references,book:byAuthor,ends:endReader,library,events,links,cn,text,load,panel,trail,model:cast.stars.library});
const printView=NovelPrintView.create({print,book:byAuthor,cn,text,off,panel,trail,drawer});
const sketches=GeoSketchView.create({cn,row,panel,trail,source:Collation.source,linkedPair:item=>{
  const s=pairIndex().choose(item.pair,item.year,item.when);
  return s?pairView.link(s):null;
}});
function showChoice(token){
  const card=DecisionMap.get(token);
  if(!card||year!==208||mode!=='world')return false;
  const prev=drawer.querySelector('[data-choice="'+card.token+'"]');
  trail.enter(token);
  const {title,body}=DecisionMap.draw(card,{cn,text,row,off,origin:routeHash(),back:!!prev});
  panel(title,body);
  // A fresh copy of the map can reopen either decision directly and still
  // go back to the two alternatives. Never include search text or a drawer
  // unrelated to the decision in this local bookmark.
  const path=AtlasTrail.tokens(new URLSearchParams(location.hash.slice(1)));
  if(path.at(-1)===token){
    const {step,pick,d}=card;
    const open='choice-'+step+(pick?'.'+token:'');
    window.AtlasActivity?.record({key:'journey:map-choice',kind:'journey',
      title:'赤壁第 '+(step+1)+' 幕 · '+d.role,detail:pick?'你的选择 · '+d.options[pick-1][0]:d.title,
      href:'atlas.html#'+routeHash()+'&open='+open});
  }
  return true;
}
const directory=AtlasDirectory.create({book:byAuthor,starReadings,cn,text,picture,references,printView,index:cast.index,panel,row,places,events,annual:annualPeople,thread,stars:cast.stars,links,life,river,off});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.plateRole){
    const plate=riverReading();
    const next=plate?.item.roles.find(r=>r.id===d.plateRole);
    if(!next)return;
    stop();
    if(plate.readers?.includes(next))return book(next.ref);
    if(next===plate.active)return book(next.ref,plate.line);
    if(hero){
      const s=byAuthor().choose(next.name,hero.part.id,hero.year,true,next.ref,null,null,plate.item.id);
      if(!s)return;
      s.geography=BookStars.geography(s,0);
      if(hero.partner)return go(readingAddress(s),false,{heroFrom:hero.names.join('与')+' · 合读'});
      hero=s;alignReading(hero);
    }else moment=thread().moment(plate.item.id,next.id);
    save();render();
    return;
  }
  if(d.choice)return showChoice(d.choice);
  if(d.choiceRead){
    const card=DecisionMap.get(d.choiceRead);
    if(card&&year===208)return book(card.ref,card.quote);
    return;
  }
  if(d.edge){
    const next=ends().decode(d.edge);
    if(!next)return;
    const previous=b.closest('[data-end-token]')?.dataset.endToken;
    if(previous&&b.closest('#results')&&next.contexts.length===1){
      const question=next.name+(next.side==='first'?'第一次出场':'最后一次出场');
      $('query').value=question;$('query').dispatchEvent(new Event('change'));
      results(question);return;
    }
    if(previous&&b.closest('#endReading')){
      trail.replaceStep(previous,next.token);
      endReader.draw($('endReading'),next);
      drawer.scrollTop=0;return;
    }
    return endReader.open(next);
  }
  if(d.edgeMap){
    const found=ends().decode(d.edgeMap),a=found?.scene;
    if(!a)return;
    return go('world='+a.scene.year+'&scene='+a.scene.id+'&role='+a.who+
      (!a.approx&&tracks().items(found.name).length>1?'&trace=1':''),false,{personFrom:'首尾对读'});
  }
  if(d.edgeRead){
    const proof=ends().quote(ends().decode(d.edgeRead),d.edgeRef);
    if(proof)return book(d.edgeRef,proof);
    return;
  }
  if(d.findPerson){
    const point=groups().index(d.findPerson).get(+d.atYear)?.find(a=>a.key===d.readingKey);
    if(point)return go(point.hash,false,{personFrom:'查找结果'});
    return;
  }
  if(d.co){
    const state=groups().choose(d.co.split('.'),+d.coYear,d.coPick);
    if(!state)return;
    const from=drawer.open?$('drawerTitle').textContent:screenTitle();
    return go(YearGroup.address(state),false,{coFrom:from});
  }
  if(co){
    if('coBack'in d)return history.state?.coFrom?history.back():go('world='+year);
    if('coSelect'in d){stop();return groupView.select(co,+d.coSelect)}
    if('coRead'in d){
      const a=co.rows[+d.coRead]?.point;
      if(a)return go(a.hash,false,{personFrom:year+' 年 · 同图看人'});
      return;
    }
    if(d.coQuote)return book(d.coQuote,YearGroup.quotes(co,d.coQuote));
    if('coSet'in d||d.coJump){
      const r=co.rows[+d.coSet],a=r?.items.find(item=>item.key===d.coKey);
      const coYears={...history.state?.coYears,[co.year]:YearGroup.picks(co)};
      const next=d.coJump?groups().choose(co.names,+d.coJump,coYears[d.coJump]):co;
      if(!next||!d.coJump&&!a)return;
      if(d.coJump?next.year===year:r.point===a)return dismissDrawer();
      return go(YearGroup.address(next,layer,r,a),true,{coYears,coFrom:history.state?.atlasSteps===1?year+' 年 · 上一组':null});
    }
  }
  if(d.sketch){
    const s=GeoSketch.get(d.sketch);
    if(!s)return;
    if(room){
      const prior=AtlasTrail.tokens(new URLSearchParams(location.hash.slice(1))).at(-2);
      if(GeoSketch.get(prior)?.item===s.item)return actions.pop();
      return go('world='+s.item.year+'&at='+(s.view.site||s.item.id)+'&open='+s.token,false,{atlasSteps:1});
    }
    return sketches.open(s);
  }
  if(d.seeSketch)return sketches.change(+d.seeSketch);
  if(d.sketchCite){
    const s=GeoSketch.get(d.sketchCite);
    if(s)return book(s.view.ref,s.view.quote);
    return;
  }
  if(d.playStory)return interludes.launch(d.playStory,room?'原著选读':drawer.open?$('drawerTitle').textContent:screenTitle());
  if('printRetry'in d)return printView.reload();
  if(d.whole){
    const q=print.word(d.whole);
    if(!q)return;
    if($('query'))$('query').dispatchEvent(new Event('change'));
    const a=new URLSearchParams(location.hash.slice(1));
    if(a.has('find')&&!a.has('open')&&print.word(a.get('find'))===q)return printView.open(q);
    const base=mode==='world'?routeHash():'world='+year;
    return go(base+'&find='+encodeURIComponent(q)+'&open=fullText');
  }
  if(d.partners)return openPartners(d.partners);
  if(d.twin){
    const names=d.twin.split('.');
    if(names.length!==2)return;
    const same=hero&&hero.part.id===d.twinPart&&hero.name===names[0];
    const s=byAuthor().both(names[0],names[1],d.twinPart,same?hero.year:year,d.twinRef||(same?hero.span.ref:undefined));
    if(!s)return;
    return go(readingAddress(s,same?year:undefined),false,{heroFrom:drawer.open?$('drawerTitle').textContent:screenTitle()});
  }
  if(d.readPair){
    const selected=pairIndex().read(d.readPair,year,d.when);
    if(!selected)return;
    const from=drawer.open?$('drawerTitle').textContent:screenTitle();
    return go(selected.point.hash,false,{personFrom:from});
  }
  if(together){
    const {point,names}=together;
    if('pairBack'in d)return personOrigin()?history.back():go('world='+year);
    if('pairRead'in d){
      const g=point.proofs[+d.pairRead];
      if(g)return book(g.ref,PairReading.quotes(point,g.ref));
      return;
    }
    if('pairEye'in d){
      const i=+d.pairEye,side=point.sides?.[i];
      const value=side?'scene='+point.scene.id+'&role='+side.who:'actor='+encodeURIComponent(names[i]);
      return go('world='+year+'&'+value,false,{personFrom:together.name+' · '+year+' 年'});
    }
    if(point.scene&&('pairStars'in d||d.storyStar)){
      stop();
      const s=point.scene;
      const who=d.storyStar||point.sides[0].who;
      return cast.stars.fromAtlas(b,s.id,together.name,{route:new URLSearchParams({stars:s.id,follow:who})});
    }
  }
  if(d.sample){
    const s=byAuthor().sample(print.parse(d.sample),year);
    if(s&&'repeat' in d)s.repeat=true;
    const from=b.closest('#cityEvents')?$('drawerTitle').textContent:'原著查找';
    if(s)return go(readingAddress(s),false,{heroFrom:from});
    return;
  }
  if(!hero&&actor&&d.bookPart&&b.closest('#bookParts')){
    const current=personReading();
    if(!current)return;
    const start=current?.originCue&&current.part.id===d.bookPart;
    const next=d.inYear?calendar().withinYear(byAuthor(),current,year,start?null:d.bookPart):
      d.brief?selections().read(current,d.bookPart):start?current:byAuthor().choose(actor.name,d.bookPart,year);
    if(next)return go(readingAddress(next),false,{heroFrom:$('drawerTitle').textContent});
    return;
  }
  if(d.localPeople){
    if(!places[d.localPeople])return;
    trail.enter('localPeople-'+d.localPeople);
    return directory.localPeople(year,d.localPeople);
  }
  if(d.starReading){
    const s=starReadings.read(d.starReading,year);
    if(s)return go(readingAddress(s)+(s.groups.length>1?'&open=bookNames':''),false,{heroFrom:$('drawerTitle').textContent});
    return;
  }
  if(d.hero){
    const ref=d.heroRef||moment?.ref;
    const event=d.heroEvent&&events.find(e=>e.id===d.heroEvent);
    let s=byAuthor().choose(d.hero,d.heroPart||null,+d.heroYear||year,'yearReading' in d&& !('heroSky' in d),ref,event?.locationId||focus||moment?.city.id,event?.id);
    if(!s)return;
    if('yearReading'in d)s=calendar().withinYear(byAuthor(),s,+d.heroYear)||s;
    const from=drawer.open?$('drawerTitle').textContent:actor?year+' 年 · '+actor.name:screenTitle();
    return go(readingAddress(s),false,{heroFrom:from,heroTopic:!drawer.open&&turn?.topic?turn.key:null});
  }
  if(hero){
    if('heroBack'in d)return history.state?.heroFrom?history.back():go('world='+hero.year);
    if(d.bookContext&&hero.period.options.some(o=>o.year===+d.bookContext)){
      if(year===+d.bookContext)return dismissDrawer();
      return go(readingAddress({...hero,inYear:null},+d.bookContext),true,history.state?.atlasSteps===1?{heroFrom:year+' 年 · 上一张图'}:null);
    }
    if('yearSource'in d&&hero.period.current.source){
      const s=calendar().follow(hero,byAuthor(),print);
      if(s)return go(readingAddress(s,hero.period.year),false,{heroFrom:$('drawerTitle').textContent});
      return;
    }
    if('bookStamp'in d&&hero.period.current.stamp?.ref){
      const {ref,literal}=hero.period.current.stamp;
      stop();return book(ref,literal);
    }
    if(d.mentionMove){
      const step=byAuthor().mentions(hero);
      const span=step?.spans[step.index+Number(d.mentionMove)];
      if(!span)return;
      stop();
      const selected=hero.period.custom?year:undefined;
      hero=byAuthor().mention(hero,span.index);
      alignReading(hero,selected);
      hero.geography=BookStars.geography(hero,hero.geography.page);
      save();render();
      const moved=intro.querySelector('[data-mention-move="'+d.mentionMove+'"]:enabled')||intro.querySelector('[data-mention-move]:enabled');
      moved?.focus({preventScroll:true});
      return;
    }
    if('bookRead'in d){
      stop();return book(hero.spans?.find(p=>p.ref===d.bookRead)?.ref||hero.span.ref);
    }
    if(d.bookMarks&&hero.land){
      const {page,max}=hero.geography;
      const target=d.bookMarks==='next'?page%max+1:+d.bookMarks;
      if(!max||target===page||page&&d.bookMarks==='1')return;
      stop();hero.geography=BookStars.geography(hero,target);
      save();render();return;
    }
    if('bookLand'in d){
      stop();hero.land=!hero.land;save();render();
      window.scrollTo(0,0);return;
    }
    if(hero.series&&'repeatStep'in d){
      const i=+d.repeatStep;
      if(!drawer.open){stop();return moveHero(i)}
      const next=byAuthor().consecutive(hero,hero.series,i);
      if(next)return go(readingAddress(next),false,{heroFrom:$('drawerTitle').textContent});
      return;
    }
    if(d.bookPeer||d.bookPart){
      const current=d.bookPart===hero.part.id;
      if(current&&drawer.open&&!!d.inYear===!!hero.inYear&&!!d.brief===!!hero.brief)return dismissDrawer();
      const ref=d.bookPeer?(hero.partner?hero.spans[hero.names.indexOf(d.bookPeer)]?.ref:d.peerRef||hero.span.ref):
        current&&!d.brief?hero.span.ref:null;
      if(!drawer.open&&d.bookPart){stop();return moveHero(hero.items.findIndex(p=>p.id===d.bookPart))}
      let s=d.inYear?calendar().withinYear(byAuthor(),hero,year,d.bookPart):
        d.brief?selections().read(hero,d.bookPart):hero.partner&&d.bookPart?byAuthor().both(hero.name,hero.partner,d.bookPart,hero.year):
        byAuthor().choose(d.bookPeer||hero.name,d.bookPart||hero.part.id,hero.year,hero.land&&!hero.partner,ref,null,null,current?hero.witness:d.peerScene);
      if(!s)return;
      if(d.bookPeer&&!hero.partner&&!hero.sample&&!hero.aside&&s.within===hero.span.ref)
        s=byAuthor().beside(s,hero.name+'.'+hero.span.index);
      if(d.bookPeer&&hero.inYear)s=calendar().withinYear(byAuthor(),s,year)||s;
      if(!s.brief&&(d.bookPart||s.within)&&hero.geography.max){
        s.geography=BookStars.geography(s,Math.min(1,hero.geography.page));
      }
      const choice=!s.brief&&!s.inYear&&hero.period.custom&&hero.part.ch===s.part.ch?year:undefined;
      return go(readingAddress(s,choice),false,{heroFrom:drawer.open?$('drawerTitle').textContent:hero.sample?hero.name+' · 原著摘读':'同篇 · '+hero.name});
    }
    if(d.witness&&hero.land&&!hero.geography.page){
      const w=hero.witnesses;
      if(w?.scene.id!==d.witness||!w.people.some(p=>p.role===d.role))return;
      stop();
      return go('world='+year+'&scene='+d.witness+'&role='+d.role,false,
        {personFrom:'第 '+hero.part.ch+' 回 · '+(hero.names||[hero.name]).join('与')});
    }
    if(d.bookScene){
      stop();return cast.stars.fromAtlas(b,d.bookScene,'原著 · '+hero.name,
        {route:new URLSearchParams({stars:d.bookScene,follow:hero.who})});
    }
    if(d.bookYear&&hero.period.options.some(o=>o.year===+d.bookYear)){
      const selected=hero.part.points.map(p=>annualPeople.find(+d.bookYear,hero.name,p.id)).find(Boolean)||annualPeople.find(+d.bookYear,hero.name);
      const role=selected&&hero.context.some(e=>e.year===selected.year&&e.figures.includes(hero.name));
      return go(role?selected.hash:'world='+d.bookYear,false,
        role?{personFrom:'同回纪事'}:{fromBook:hero.name});
    }
  }
  if('beginTrace'in d&&moment&&tracks().locate(null,moment)){
    return go(routeHash()+'&trace=1',false,{personFrom:moment.year+' 年 · '+moment.title});
  }
  if('endTrace'in d&&personal)return history.state?.actorBase===year?history.back():go('world='+year);
  if('personStop'in d&&personal){
    stop();
    movePerson(+d.personStop,d.stopScene,d.stopScope);
    if(b.classList.contains('actorNext'))intro.querySelector('h1')?.focus({preventScroll:true});
    return;
  }
  if(d.readEpisode&&pages().pages.has(d.readEpisode))return go(pages().pages.get(d.readEpisode).href);
  if(moment&&d.nearScene){
    const route=new URLSearchParams({stars:d.nearScene,follow:d.role});
    return cast.stars.fromAtlas(b,d.nearScene,year+' · '+moment.name,{route});
  }
  if(moment?.page&&d.episodePoint&&pages().route(d.episodePoint)){
    return go(pages().route(d.episodePoint));
  }
  if('episode'in d&&(story||itinerary())){
    const key=selectedPage();
    return go(pages().route(key),false,{fromEpisode:key});
  }
  if(moment?.page&&'episodeReturn'in d){
    if(history.state?.fromEpisode===moment.key&&history.length>1)return history.back();
    return go(moment.page.href,true);
  }
  if(moment?.page&&d.episodeEye&&moment.page.other===d.episodeEye){
    return go(pages().route(d.episodeEye),!drawer.open);
  }
  if(moment&&'storyReturn'in d&&(history.state?.returnStar||personOrigin()))return history.back();
  if(moment?.scene&&d.storyStar){
    if(history.state?.returnStar&&d.storyStar===moment.who)return history.back();
    const same=moment.page&&annualPeople.find(moment.year,moment.name,moment.city.id);
    const selection=same&&thread().fromActor(same);
    const route=selection?.scene===moment.scene&&selection.voice?thread().route(selection):
      new URLSearchParams({stars:moment.scene.id,follow:moment.who});
    return cast.stars.fromAtlas(b,moment.scene.id,moment.year+' · '+moment.name,{route});
  }
  if(moment?.scene&&d.storyPerson){
    moment=thread().moment(moment.scene.id,d.storyPerson);
    followScene=!!(followScene&&tracks().locate(null,moment));
    save();render();return;
  }
  if(moment&&'storyProof'in d)return book(moment.ref,riverReading()?.line||moment.g.quote);
  if(moment&&'storyHistory'in d){
    const match=d.storyHistory&&(annualPeople.find(year,d.storyHistory,moment.city.id)||annualPeople.find(year,d.storyHistory));
    return go(match?match.hash:'world='+year);
  }
  if(d.refs){
    if(!references.decode(d.refs)&&!/^passages-e[0-9]{3}$/.test(d.refs))return;
    if(mode!=='world')return go('world='+year+'&open='+d.refs,false,{atlasSteps:1});
    return originals.open(d.refs,year);
  }
  if(d.personScene){
    const target=thread().moment(d.personScene,d.role);
    if(target)return go('world='+target.year+'&scene='+target.scene.id+'&role='+target.who,false,
      drawer.open?{personFrom:$('drawerTitle').textContent}:
      hero?.echo&&d.personScene===hero.echo.scene.id?{personFrom:year+' 年 · '+hero.name+'身后'}:
      along&&focus?{personFrom:year+' 年 · '+waters().route(along).name+'沿线'}:
      focus?{personFrom:year+' 年 · '+places[focus].name}:null);
    return cast.stars.fromAtlas(b,d.personScene,'人物',{route:new URLSearchParams({stars:d.personScene,follow:d.role})});
  }
  if(d.actor||d.yearLead){
    const subject=annualPeople.find(+d.atYear||year,d.actor||d.yearLead,d.actorSite);
    if(!subject)return;
    stop();
    if(drawer.open||mode!=='world'||focus||turn||compare||moment||hero||together||co||subject.year!==year){
      const from=drawer.open?$('drawerTitle')?.textContent:along?year+' 年 · '+waters().route(along).name+'沿线':turn?turn.title:moment?.title||places[focus]?.name||screenTitle();
      const fromQuestion=turn?.topic&&!drawer.open?turn.key:null;
      if(fromQuestion&&history.state?.fromSubject===subject.year+'/'+subject.name)return history.back();
      return go(subject.hash,false,{personFrom:from,fromQuestion});
    }
    const enter=!actor;if(enter)trackScope='';actor=subject;save(enter);render();
    if($('map').getBoundingClientRect().bottom<100)window.scrollTo(0,0);
    intro.querySelector('h1')?.focus({preventScroll:true});
    return;
  }
  if('actorBack'in d){
    if(history.state?.actorBase===year||personOrigin())return history.back();
    actor=null;trackScope='';stop();save();render();
    return;
  }
  if('actorScenes'in d&&actor){
    stop();
    const result=thread().fromActor(actor);
    if(!result)return;
    if(result.kind==='event')return eventInfo(result.event.id);
    if(result.kind==='passage')return book(result.ref,result.quote);
    return cast.stars.fromAtlas(b,result.scene.id,year+' · '+actor.name,{route:thread().route(result)});
  }
  if(d.turn)return openTurn(d.turn);
  if(d.voices){
    const item=ChronicleVoices.byPage.get(d.voices);
    if(!item)return;
    trail.savePosition();stop();
    const route=new URLSearchParams({stars:item.sides[0][0],voices:item.key+'-0'});
    return cast.stars.fromAtlas(b,route.get('stars'),drawer.open?'纪事':year+' · '+turn.title,{route});
  }
  if(turn&&b.closest('#intro')&&d.act==='next'){
    stop();advance(1);
    if($('map').getBoundingClientRect().top<0)window.scrollTo(0,0);
    intro.querySelector('h1')?.focus({preventScroll:true});
    return;
  }
  if('resumeStars' in d){
    const item=window.AtlasActivity?.list().find(x=>x.key==='journey:stars');
    if(!item)return;
    const route=new URLSearchParams(new URL(AtlasActivity.url(item.href)).hash.slice(1));
    return cast.stars.fromAtlas(b,route.get('stars'),'书斋',{route});
  }
  if(d.starhit||d.starscene||d.skyroute)trail.savePosition();
  if(d.starhit){
    const hit=StarIndex.get(cn).byId.get(d.starhit);
    if(!hit)return;
    if(mode!=='world'&&mode!=='life')return go(hit.route);
    stop();
    return cast.stars.fromAtlas(b,hit.id,'查找',{route:new URLSearchParams(hit.route)});
  }
  if(d.starscene){
    trail.savePosition();stop();
    const hit='direct' in d&&StarIndex.get(cn).byId.get(d.starscene);
    const route=hit?new URLSearchParams(hit.route):null;
    if(route&&'letterpair' in d){route.set('through','lettersback');route.set('flow','1')}
    return cast.stars.fromAtlas(b,d.starscene,drawer.open?'纪事':'行迹',{route});
  }
  if(d.topic){
    if(d.topic==='games/'||d.topic==='journey.html')return location.assign(d.topic);
    return go(d.topic);
  }
  if(d.skyroute&&Object.hasOwn(Frontispiece.starRoutes,d.skyroute)){
    const hash=Frontispiece.starRoutes[d.skyroute];
    if(mode!=='world'&&mode!=='life')return go(hash);
    const route=new URLSearchParams(hash);
    return cast.stars.fromAtlas(b,route.get('look'),'查找',{route});
  }
  if(d.inkHere)return desk(d.inkHere);
  if(d.inkTown)return study.record(d.inkTown,+d.inkYear);
  if(d.home)return homes.act(d.home);
  if(d.household)return go('homes='+d.household+(mode==='river'?'&bank='+station+(byBook?'b':''):''));
  if(sailing.click(d))return;
  if(d.rid)return riddle.act(d.rid);
  if(d.v||d.vq)return visits.click(d);
  if(cast.click(d,year,mode==='people'))return;
  if(b.matches('[data-run],[data-replay],[data-pick],[data-hint],[data-onward],[data-reread]')){
    if(d.run!==undefined)close();
    return game.click(b);
  }
  if(d.localQuote){
    const s=Traces.flatMap(v=>v.stops).find(x=>x[5]===d.localQuote);
    return book(s[3],s[4]);
  }
  if(d.case){
    const s=Proofs.state(d.case);
    if(!s)return;
    if(mode==='quest')return go('world='+s.item.year+'&fromRun='+volume+'&open=case-'+s.item.id);
    return openCase(s);
  }
  if(d.fragment||d.sheetNext)return playCase(d);
  if(d.placeLine){
    const e=PlaceReadings.line(d.placeLine,d.lineRef);
    if(e)return book(e.ref,e.quote);
    return;
  }
  if(d.placeStudy||d.chapterNames){
    const topic=PlaceReadings.get(d.placeStudy||d.chapterNames);
    if(!topic)return;
    if(d.placeStudy)return nameReading(topic);
    if(AtlasTrail.tokens(new URLSearchParams(location.hash.slice(1))).at(-2)==='names-'+topic.id)return actions.pop();
    return go('world='+topic.year+'&open=names-'+topic.id);
  }
  if(d.chapterStudy){
    const leaf=Collation.leaves.find(x=>x.id===d.chapterStudy);
    if(!leaf)return;
    if(new URLSearchParams(location.hash.slice(1)).get('open')?.split('.').at(-2)==='study-'+leaf.id)return actions.pop();
    return go('world='+leaf.year+'&at='+leaf.place+'&open=study-'+leaf.id);
  }
  if(d.copyStudy){
    const leaf=Collation.leaves.find(x=>x.id===d.copyStudy);
    if(!leaf)return;
    const url=new URL('atlas.html',location.href);
    url.hash='world='+leaf.year+'&at='+leaf.place+'&open=study-'+leaf.id;
    const status=b.nextElementSibling;
    Promise.resolve().then(()=>navigator.clipboard.writeText(url.href)).then(()=>{
      status.textContent='已复制';
    }).catch(()=>{
      const copy=document.createElement('input');
      copy.value=url.href;copy.readOnly=true;copy.setAttribute('aria-label','对读链接');
      status.replaceChildren(copy);copy.focus();copy.select();
    });
    return;
  }
  if(d.collate||d.event){
    const params=new URLSearchParams(location.hash.slice(1));
    const prev=AtlasTrail.tokens(params);
    const target=d.collate?'study-'+d.collate:'event-'+d.event;
    if(stack.length&&prev.length+Number(params.has('find'))===stack.length+1&&prev.at(-2)===target)return actions.pop();
  }
  if(d.collate||d.literal){
    const leaf=Collation.leaves.find(x=>x.id===(d.collate||d.literal));
    if(leaf)return d.literal?book(leaf.ref,leaf.quote):collate(leaf);
    return;
  }
  if(d.evidence)return evidencePanel(d.evidence,+d.date);
  if(d.along&&d.visit)return followWater(d.along,d.visit,+d.alongYear||year);
  if(d.visit){
    if(focus===d.visit&&layer==='near'){dismissDrawer();window.scrollTo(0,0);return}
    return transition('world',{y:year,id:d.visit});
  }
  if(d.yearHere){
    stop();change(+d.yearHere);
    $('time')?.focus({preventScroll:true});
    return;
  }
  if(d.layer){
    stop();along=null;setLayer(d.layer);
    if(focus)render(true);else chart.switchLayer(layer);
    save();return;
  }
  if(d.mode)return transition(d.mode);
  if(d.film)return openFilm(d.film);
  if(d.world)return transition('world',{y:+d.world,id:d.place,fromRun:d.fromRun,layer:d.realm?'realm':undefined});
  if(d.river)return transition('river',{i:+d.river});
  if(d.life)return transition('life',{i:+d.life});
  if(d.comparePlace)return showPair(d.comparePlace,+d.date,+d.end);
  if(d.locate)return showPair(d.locate,compare,year);
  if(d.peek){
    stop();chart.peek(d.peek,lens);$('map').scrollIntoView({block:'nearest'});
    return;
  }
  if(d.pair){
    const r=Duet.readings[d.pair],explain=b.closest('#intro');
    showPair(r.id,r.a,r.b);
    if(explain)chronicle();
    return;
  }
  if(d.passage){const r=Duet.readings[d.passage];return book(r.ref,r.quote)}
  if(d.until)return showPair(lens,Math.min(year,compare),+d.until);
  if(d.city)return place(d.city);
  if(d.event)return eventInfo(d.event);
  if(d.continue){
    if(b.closest('#intro')&&readerOrigin&&returnLeaf===d.continue){
      const saved=history.state?.fromReader;
      if(saved&&history.length>1&&AtlasAddress.capture(saved)===readerOrigin.value)return history.back();
      return go(readerOrigin.value,true);
    }
    const offset=new URLSearchParams(location.hash.slice(1)).get('ink');
    const entry=offset&&b.closest('#intro')&&Notebook.list().find(x=>x.ref===d.continue&&x.place===focus&&x.start+'.'+x.quote.length===offset);
    return entry?book(entry.ref,entry.quote,true,entry.start):book(d.continue,null,true);
  }
  if(d.ref)return book(d.ref,d.withNames?originals.line(d.withNames,d.ref):null,b.hasAttribute('data-full'));
  if(d.find){
    if(!$('query'))return search(d.find);
    $('query').value=d.find;$('query').dispatchEvent(new Event('change'));
    return results(d.find);
  }
  if(d.view&&story){
    view=+d.view;
    film.querySelector('[data-episode]').textContent='看 '+year+' 年 · '+story.steps[step][5+view].split('|')[0]+' ↗';
    save();
    for(const el of film.querySelectorAll('[data-view]'))el.setAttribute('aria-pressed',+el.dataset.view===view);
    $('aside').textContent=story.steps[step][5+view].split('|')[1];return;
  }
  if(d.time){stop();change(+d.time);return}
  if(d.act==='next'&&b.closest('#intro')&&mode==='river'&&$('map').getBoundingClientRect().top<0){
    $('map').scrollIntoView({block:'start'});
  }
  if(['in','out','reset'].includes(d.act))return chart.zoom(d.act);
  actions[d.act]?.();
});
// Use the same targets as the painted map. North-to-south order stays
// predictable while panning, even when place names are too dense to print.
const locator=$('locator'),sight=$('sight'),pointName=$('pointName');
let point=null;
function endScan(restore=false){
  if(locator.hidden)return;
  locator.hidden=sight.hidden=true;
  $('layers').classList.remove('scanning');
  if(restore)$('chart').focus({preventScroll:true});
}
function showPoint(step=0){
  if(locator.hidden)return;
  const points=chart.visiblePlaces();
  let index=points.findIndex(p=>p.id===point?.id);
  if(index<0)index=Math.max(0,points.findIndex(p=>p.id===(actor?.id||moment?.city.id||historyByYear.get(year)?.id)));
  index=points.length?(index+step+points.length)%points.length:0;
  point=points[index];
  sight.hidden=!point;
  let caption='复位地图',detail='此处无地点';
  if(point){
    sight.style.left=point.x+'px';sight.style.top=point.y+'px';
    caption=places[point.id].name.split('（')[0]+(point.group?.length>1?'一带':'')+' ↗';
    detail=(index+1)+'/'+points.length+'　'+(point.group?'本年纪事':chart.ownership(snap(year),point.id).name);
  }
  const html='<strong>'+caption+'</strong><small>'+detail+'</small>';
  if(pointName.innerHTML!==html)pointName.innerHTML=html;
}
chart.onPaint(()=>showPoint());
function scanMap(){
  stop();locator.hidden=false;$('layers').classList.add('scanning');
  showPoint();pointName.focus({preventScroll:true});
}
$('stopScan').onclick=()=>endScan(true);
$('northward').onclick=()=>showPoint(-1);
$('southward').onclick=()=>showPoint(1);
pointName.onclick=()=>point?chart.choose(point):chart.zoom('reset');
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.target.isContentEditable||e.target.matches('input,select,textarea,#split')||e.altKey||e.metaKey||e.ctrlKey)return;
  if(!locator.hidden){
    if(e.key==='Escape'){e.preventDefault();return endScan(true)}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();showPoint(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);
      return pointName.focus({preventScroll:true});
    }
  }
  if(mode==='world'&&!compare&&!focus&&!turn&&!hero&&e.key.toLowerCase()==='g'){e.preventDefault();return scanMap()}
  if(mode==='homes'&&e.key==='Escape')return homes.act('leave');
  if(mode==='riddle'){
    if(e.key==='Escape')return go('quest=');
    if(!e.repeat&&/^[1234]$/.test(e.key))return riddle.act('pick'+(+e.key-1));
  }
  if(mode==='visits'){
    if(e.key==='Escape')visits.click({v:'exit'});
    if(/^[123]$/.test(e.key)&&+$('visits').dataset.part<3)visits.click({v:'spot'+e.key});
    return;
  }
  if(mode==='people'){
    if(e.key==='Escape')return cast.click({cast:'return'},year,true);
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();return cast.step(e.key==='ArrowLeft'?-1:1)}
  }
  if(e.key==='Escape'&&turn)return actions.freeMap();
  if(e.key==='Escape'&&compare)return actions.compare();
  if(e.key==='Escape'&&focus)return actions.whole();
  if(mode==='quest'&&/^[123]$/.test(e.key))return game.indexKey(Number(e.key)-1);
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    const d=e.key==='ArrowLeft'?-1:1;
    if(story)forward(d);else if(itinerary()||mode==='world'){stop();advance(d)}
  }
  if(e.key==='/'){e.preventDefault();search()}
});
addEventListener('popstate',()=>{
  // The star reader closes itself on return. Keep the underlying drawer and map camera.
  if(document.querySelector('.starBook[open]')?.onAtlasBack?.())return;
  close(true);parse();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
addEventListener('resize',()=>{if(personal)PersonTrack.draw(track,personal);if(hero)heroView.progress(hero);if(focus)cityReader.calendar(track,focus,year,along&&waters().route(along))});
const previousRoom=history.state?.roomReturn;
function clearRoomReturn(){
  if(!history.state?.roomReturn)return;
  const {roomReturn,...state}=history.state;
  history.replaceState(state,'');
}
addEventListener('pageshow',e=>{if(e.persisted)clearRoomReturn()});
clearRoomReturn();
$('opening').dispatchEvent(new Event('mounted'));
parse();
if(previousRoom?.hash===location.hash&&!room&&Leaf.check(previousRoom.ref,library.chapters)){
  book(previousRoom.ref,null,true);
}
})();
