const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../site');const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const editorial=require('../site/editorial.js');const journey=require('../site/journey-data.js');const scenes=require('../site/story-scenes.js');
function data(){const c={window:{}};vm.runInNewContext(read('data.js'),c);return JSON.parse(JSON.stringify(c.window.SANGUO_DATA));}
test('校订层保留旧 ID 映射，限制改动范围并核实校订段落',()=>{const original=data(),d=editorial.correct(data());assert.equal(d.events.length,424);assert.equal(d.eventAliases.e365,'e363');assert.equal(d.events.find(e=>e.id==='e363').year,231);assert.equal(d.events.find(e=>e.id==='e363').sourceParagraph,'c101-p029');assert.ok(!d.events.some(e=>e.id==='e365'));for(const e of d.events.filter(e=>e.id!=='e363')){
    const src=original.events.find(x=>x.id===e.id);
    if(e.id==='e247'){
      assert.deepEqual(e,{...src,locationId:'hanzhong',sourceParagraph:'c073-p005',
        summary:'建安二十四年秋七月，刘备在沔阳登坛，受贺为汉中王，立刘禅为王世子，封赏群臣。图上借汉中示意沔阳一带。',
        editorialNote:'底本第七十三回第五段写「築壇於沔陽」。本站旧索引作成都，现改用汉中示意。'});
      assert.ok(JSON.parse(read('data/reading/073.json')).paragraphs.find(p=>p.id===e.sourceParagraph).text.includes('築壇於沔陽'));
    }else if(/^e3(1[4-79]|2[0-2])$/.test(e.id)){
      const [id,loc,term]={
        e314:['c088-p005','lushui','半夜渡水'],e315:['c088-p008','lushui','將孟獲執縛已定'],
        e316:['c088-p012','lushui','駕一小舟'],e317:['c089-p005','xierhe','慌忙回西洱河'],
        e319:['c089-p020','tulongdong','已被楊鋒擒了'],e320:['c090-p009','yinkengdong','乃妻祝融夫人也'],
        e321:['c090-p016','yinkengdong','木鹿大王引本洞帶猛獸而出'],e322:['c090-p020','yinkengdong','兩廊壯兵齊出']
      }[e.id];
      const c=id.slice(1,4),ch=JSON.parse(read('data/reading/'+c+'.json'));
      assert(ch.paragraphs.find(p=>p.id===id).text.includes(term));
      assert.deepEqual(JSON.parse(read('data/reading/event-links.json'))[e.id].chapters,[+c]);
      assert(e.editorialNote&&e.summary!==src.summary);
      assert.deepEqual(e,{...src,title:e.title,summary:e.summary,figures:e.figures,
        chapters:e.id==='e320'?['第九十回 驱巨兽六破蛮兵 烧藤甲七擒孟获']:src.chapters,
        locationId:loc,editorialNote:e.editorialNote,sourceParagraph:id});
    }else if(e.id==='e328'){
      assert.deepEqual(e,{...src,year:228,yearLabel:'建兴六年 · 读图参照',sourceParagraph:'c092-p001',
        chapters:['第九十二回 赵子龙力斩五将 诸葛亮智取三城'],editorialNote:e.editorialNote,
        summary:'魏延请领五千精兵，循秦岭向东，转出子午谷，十日内赶到长安。诸葛亮担心山中有人截击，不肯用此计。'});
      assert.match(e.editorialNote,/没有写议兵日期/);
      assert.deepEqual(JSON.parse(read('data/reading/event-links.json')).e328.chapters,[92]);
      const p=JSON.parse(read('data/reading/092.json')).paragraphs[0];
      assert.equal(p.id,e.sourceParagraph);
      assert.match(p.text,/魏延上帳獻策.*當子午谷而投北.*此非萬全之計/);
    }else if(['e075','e076','e226'].includes(e.id)){
      const [year,yearLabel,sourceParagraph,quote]={
        e075:[199,'建安四年','c021-p008','今天下英雄，惟使君與操耳'],
        e076:[199,'建安四年','c021-p028','雲長趕來，手起一刀'],
        e226:[214,'建安十九年','c066-p030','建安十九年十一月']
      }[e.id];
      const line=JSON.parse(read('data/reading/'+sourceParagraph.slice(1,4)+'.json')).paragraphs.find(p=>p.id===sourceParagraph);
      assert(line.text.includes(quote));
      assert(e.editorialNote);
      assert.deepEqual(e,{...src,year,yearLabel,sourceParagraph,editorialNote:e.editorialNote,
        ...(e.id==='e226'?{summary:'华歆押伏皇后至外殿，献帝下殿相抱而哭。甲士带走伏后，曹操下令杀后与二子。献帝一连数日不能进食。'}:{})});
    }else if(['e087','e157','e176','e229','e241','e242','e341','e343'].includes(e.id)){
      const [id,loc,quote]={
        e087:['c025-p002','xiapi','引三千人馬出城'],
        e157:['c046-p010','sanjiangkou','頭東尾西，逼近水寨受箭'],
        e176:['c053-p022','hefei','救了孫權'],
        e241:['c071-p023','hanshui','雲救出黃忠'],
        e242:['c071-p026','hanshui','趙雲把槍一招'],
        e343:['c095-p010','xicheng','只剩二千五百軍在城中'],
        e341:['c095-p006','jieting','申耽、申儀引兩路兵圍山，先斷了汲水道路'],
        e229:['c067-p030','xiaoyaojin','那馬一跳飛過橋南']
      }[e.id];
      assert.equal(e.sourceParagraph,id);
      assert.equal(e.locationId,loc);
      assert.ok(JSON.parse(read('data/reading/'+id.slice(1,4)+'.json')).paragraphs.find(p=>p.id===id).text.includes(quote));
      assert.ok(e.editorialNote&&e.summary!==src.summary);
      if(e.id==='e157'||e.id==='e341'||e.id==='e343')assert.equal(e.title,src.title);
      else assert.notEqual(e.title,src.title);
      assert.deepEqual(e,{...src,title:e.title,summary:e.summary,editorialNote:e.editorialNote,locationId:loc,sourceParagraph:id});
    }else assert.deepEqual(e,src);
  }assert.equal(editorial.correct(d).events.length,424);assert.equal(Object.values(d.stats.byImportance).reduce((a,b)=>a+b,0),424);assert.equal(d.locations.reduce((a,l)=>a+l.eventCount,0),424);});
test('校订的纪年依据和新增第一回笺注逐字存在于底本',()=>{const chapter=JSON.parse(read('data/reading/101.json'));const text=id=>chapter.paragraphs.find(p=>p.id===id).text;assert.ok(text('c101-p003').includes('建興九年'));assert.ok(text('c101-p029').includes('張郃'));assert.ok(text('c101-p035').includes('不覺三年'));for(const n of editorial.notes){const c=JSON.parse(read(`data/reading/${String(n.chapter).padStart(3,'0')}.json`));assert.ok(c.paragraphs.find(p=>p.id===n.paragraphId)?.text.includes(n.quote),n.term);}});
test('本回纪事默认不受地图208年筛选影响，显式沿用地图时才筛选',()=>{const d=editorial.correct(data()),links=JSON.parse(read('data/reading/event-links.json'));const current=d.events.filter(e=>e.year===208).map(e=>e.id);assert.equal(editorial.chapterEvents(d.events,links,1,'chapter',current).length,7);assert.equal(editorial.chapterEvents(d.events,links,1,'map',current).length,0);assert.equal(editorial.chapterEvents(d.events,links,101).filter(e=>/张郃.*(死|亡)/.test(e.title)).length,1);});
test('九幕概览的引文、细读场景与地图地点均可追溯',()=>{const d=data();assert.equal(journey.stages.length,9);assert.equal(journey.stages.filter(s=>s.compare).length,3);for(const s of journey.stages){const group=scenes.groups.find(g=>g.guide.storyIndex===s.storyIndex);assert.equal(group.chapter,s.chapter);assert.ok(group.guide.steps.some(x=>x.unit===s.unit));const c=JSON.parse(read(`data/reading/${String(s.chapter).padStart(3,'0')}.json`));assert.ok(c.paragraphs.find(p=>p.id===s.quote.paragraph)?.text.includes(s.quote.text),s.title);for(const [id]of s.spots)assert.ok(d.locations.some(l=>l.id===id),id);for(const [from,to]of s.links)for(const id of [from,to])assert.ok(s.spots.some(x=>x[0]===id),id);}});
function activityHarness(storage){let now=1e6;const api=require('../site/activity.js');const m=new Map();storage=storage||{getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};return {a:api.create(storage,'https://atlas.test/book/',()=>now++),m,key:api.KEY};}
test('最近活动跨模式按时间恢复，保留同幕、段落与概览返回参数',()=>{const {a}=activityHarness();a.record({key:'guide:one',kind:'guide',title:'导读',detail:'第一幕',href:'#s=70&su=one'});a.record({key:'reader:1',kind:'reader',title:'第1回第12段',detail:'原文',href:'#r=1&p=c001-p012&j=chibi&js=2'});assert.equal(a.list()[0].kind,'reader');assert.equal(a.list()[0].href,'#r=1&p=c001-p012&j=chibi&js=2');a.game('letter',{ending:null},3,'一封军报');assert.equal(a.list()[0].href,'games/letter/?resume=1');a.game('letter',{ending:{title:'两岸灯明'}},8,'一封军报');assert.equal(a.list().filter(x=>x.kind==='game').length,1);assert.match(a.list()[0].title,/查看结局/);assert.equal(a.url(a.list()[0].href),'https://atlas.test/book/games/letter/?resume=1');});
test('最近活动拒绝外链、畸形记录，存储失败仍可在本页工作',()=>{const {a,m,key}=activityHarness();for(const href of ['javascript:alert(1)','https://evil.test/','//evil.test/','../secret','unknown.html'])a.record({key:'bad',kind:'reader',title:'bad',detail:'',href});assert.equal(a.list().length,0);m.set(key,JSON.stringify({version:1,items:[{title:'invalid',href:'#r=1'}]}));assert.equal(a.list().length,0);const broken=activityHarness({getItem(){throw Error('blocked')},setItem(){throw Error('quota')}}).a;broken.record({key:'reader:1',kind:'reader',title:'原文',detail:'第一回',href:'#r=1'});assert.equal(broken.list().length,1);});
test('两条军报路线生成与实际选择一致的不同回顾，引用确实存在',()=>{const E=require('../site/games/letter/engine.js'),R=require('../site/games/letter/reflection.js');const paths=[];function visit(s){if(paths.length>=2)return;if(s.ending){const ferry=s.path.find(x=>['repair','boards','alone'].includes(x));if(ferry&&!paths.some(x=>x.ferry===ferry))paths.push({s,ferry});return;}for(const c of E.view(s).choices.filter(c=>!c.disabled))visit(E.choose(s,c.id));}visit(E.create('wind'));assert.equal(paths.length,2);const outputs=paths.map(({s})=>R.build(s));assert.notEqual(outputs[0][0].choice,outputs[1][0].choice);for(let i=0;i<outputs.length;i++)for(const c of outputs[i]){assert.ok(paths[i].s.log.some(l=>l.choice===c.choice&&l.after===c.consequence&&l.time===c.cost));const chapter=JSON.parse(read(`data/reading/${String(c.chapter).padStart(3,'0')}.json`));assert.ok(chapter.paragraphs.find(p=>p.id===c.paragraph)?.text.includes(c.quote),c.quote);}assert.deepEqual(R.build(E.create()),[]);});

test('写入配额耗尽时，已读到的旧索引不会覆盖本页新活动',()=>{const old={version:1,items:[{key:'reader:1',kind:'reader',title:'旧阅读',detail:'',href:'#r=1',updatedAt:10}]};const {a}=activityHarness({getItem(){return JSON.stringify(old)},setItem(){throw Error('quota')}});a.record({key:'journey:chibi',kind:'journey',title:'新概览',detail:'第3幕',href:'journey.html#step=2'});assert.equal(a.list()[0].title,'新概览');assert.equal(a.list().length,2);});
