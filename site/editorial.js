/* Reviewed overlays keep the generated source intact and corrections traceable. */
(function (root, factory) {
  const api = factory(typeof module==='object'&&module.exports?require('./gazetteer'):root.Gazetteer);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.AtlasEditorial = api; api.correct(root.SANGUO_DATA); }
})(globalThis, function (gazetteer) {
  const correction = {
    canonical: 'e363', duplicate: 'e365', chapter: 101,
    paragraphs: ['c101-p003', 'c101-p025', 'c101-p029', 'c101-p035'],
    note: '纪年据本回第3段“建兴九年”；第35段才转入三年后的建兴十二年。小说称“剑阁木门道”，图上木门道为今地参考，两者不可视为精确的古道定位。',
  };
  // These are novel summaries. Keep original IDs for bookmarks and chapter links.
  const readings={
    e075:{
      year:199,yearLabel:'建安四年',sourceParagraph:'c021-p008',
      editorialNote:'《演义》第二十一回第 8–11 段写煮酒、落箸与闯园。按《三国志·先主传》所叙在刘备出许之前，参照《武帝纪》建安四年遣备邀袁术的次序读图。这里的年份是这一段的参照，未定席间月日。'
    },
    e076:{
      year:199,yearLabel:'建安四年',sourceParagraph:'c021-p028',
      editorialNote:'第二十一回第 21 段明写建安四年，后文第 28 段写关羽斩车胄。《三国志·武帝纪》将杀车胄系于刘备，图中关羽赚城依小说读。'
    },
    e226:{
      year:214,yearLabel:'建安十九年',sourceParagraph:'c066-p030',
      summary:'华歆押伏皇后至外殿，献帝下殿相抱而哭。甲士带走伏后，曹操下令杀后与二子。献帝一连数日不能进食。',
      editorialNote:'第六十六回第 29–30 段写帝后诀别与伏后遇害，明记建安十九年十一月。《后汉书·献帝纪》同年同月记此事。第 31 段改入次年，写册立曹氏。'
    },
    // The river crossing and captures were in a different order in the
    // inherited summaries. Keep all bookmark IDs and the original dataset.
    e314:{
      title:'马岱夜渡泸水',sourceParagraph:'c088-p005',
      figures:['马岱','诸葛亮','孟获'],
      summary:'马岱在沙口试渡受挫。诸葛亮请当地人指路，马岱带兵扎筏，半夜过河，直奔运粮的夹山谷。',
      editorialNote:'第八十八回第 4–6 段写渡河与断粮。这里按小说中的地名读，不能据此确定渡口。'
    },
    e315:{
      sourceParagraph:'c088-p008',figures:['诸葛亮','孟获','董荼那','阿会喃','孟优'],
      summary:'董荼那等人把孟获绑送蜀营。诸葛亮邀他看粮草军器，又放他回去。孟获回洞后便和弟弟孟优商量下一步。',
      editorialNote:'第八十八回第 8–9 段写第二次被擒和再放。孟优前来诈降在这之后。'
    },
    e316:{
      sourceParagraph:'c088-p012',figures:['诸葛亮','孟获','孟优','马岱'],
      summary:'孟优诈降，孟获想趁夜接应，却被三路军马截住。他逃到泸水边，刚上小舟，就被扮作接应人马的马岱部下绑住。',
      editorialNote:'第八十八回第 10–12 段。孟获在船上被擒，随后诸葛亮说「今已三次」。'
    },
    e317:{
      title:'西洱河四擒，孟获转投秃龙洞',locationId:'xierhe',sourceParagraph:'c089-p005',
      figures:['孟获','魏延','孟优','朵思大王','诸葛亮'],
      summary:'孟获回奔西洱河，追兵接连杀出。混乱中他落入陷坑，被魏延带走。诸葛亮再次放人，孟优提议转往秃龙洞。',
      editorialNote:'第八十九回第 5–7 段。图上取孟获退往的西洱河为参照。落入陷坑的山谷无确切位置。'
    },
    e319:{
      title:'秃龙洞设宴，五擒孟获',sourceParagraph:'c089-p020',
      figures:['孟获','杨锋','朵思大王','孟优','诸葛亮'],
      summary:'孟获设宴款待前来助战的杨锋父子。席间，杨锋的儿子绑住孟获、孟优，杨锋擒住朵思大王，把三人送到诸葛亮营中。',
      editorialNote:'第八十九回第 20–21 段写杨锋献俘、朵思获释。朵思在第九十回第 8 段才死于乱军。'
    },
    e320:{
      title:'银坑洞祝融出战',sourceParagraph:'c090-p009',
      chapters:['第九十回 驱巨兽六破蛮兵 烧藤甲七擒孟获'],
      figures:['诸葛亮','孟获','祝融夫人','张嶷','马忠','马岱'],
      summary:'孟获正为蜀兵逼近发愁，祝融夫人从屏后笑着走出来，主动请战。她连擒张嶷、马忠，随后也中了埋伏。两边拿俘虏换回了自己人。',
      editorialNote:'第九十回第 9–15 段。第 11 段孟获自述已被放回五次，祝融出战在第五次之后。'
    },
    e321:{
      locationId:'yinkengdong',sourceParagraph:'c090-p016',
      summary:'木鹿大王应孟获之请，骑白象出阵，驱使猛兽。赵云、魏延败退，回营向诸葛亮说明经过。',
      editorialNote:'第九十回第 15–18 段写木鹿来援、两军在洞口交战。银坑洞是小说叙事的方位参照。'
    },
    e322:{
      locationId:'yinkengdong',sourceParagraph:'c090-p020',
      figures:['诸葛亮','孟获','木鹿大王','带来洞主','祝融夫人'],
      summary:'木鹿大王败后，带来洞主报称已捉住孟获前来献俘。诸葛亮在两廊埋伏兵士，当场识破诈降。孟获约定，若第七次被擒，便倾心归服。',
      editorialNote:'第九十回第 18–21 段写占洞、设伏与第六次放归。地图取银坑洞作参照，未标出营帐的位置。'
    },
    e328:{
      year:228,yearLabel:'建兴六年 · 读图参照',sourceParagraph:'c092-p001',
      chapters:['第九十二回 赵子龙力斩五将 诸葛亮智取三城'],
      summary:'魏延请领五千精兵，循秦岭向东，转出子午谷，十日内赶到长安。诸葛亮担心山中有人截击，不肯用此计。',
      editorialNote:'第九十一回末写夏侯楙到长安。魏延上帐献策在第九十二回开头，原段没有写议兵日期。这里借 228 年出兵的方向作对照，图上以虚线标出设想。'
    },
    e343:{
      sourceParagraph:'c095-p010',
      summary:'诸葛亮分一半兵力运粮，城里只剩二千五百人，身边也没有大将。司马懿大军逼近，诸葛亮大开城门，登楼抚琴。司马懿疑有伏兵，下令撤军。',
      editorialNote:'第九十五回第 10–12 段写守城、抚琴和退兵。第 10 段明写城中余兵二千五百，第 12 段说城中无军是司马昭的猜测。此处依小说读图。'
    },
    e341:{
      sourceParagraph:'c095-p006',
      summary:'马谡不听王平劝告，屯兵山上。司马懿命张郃拦住王平，又令申耽、申仪围山断水。山上军心大乱，马谡带残兵下山西逃。',
      editorialNote:'第九十五回第 4 段写马谡与王平争论，第 6–7 段写魏军分兵和山上断水。《三国志·张郃传》将断汲道记在张郃名下。两种叙述对将领的分工写法不同。'
    },
    e087:{
      title:'关羽追敌，下邳失守', sourceParagraph:'c025-p002',
      summary:'夏侯惇在城下搦战，关羽出城追赶，回路被截，只得屯兵土山。诈降的兵卒偷开城门，曹操入城，关羽在山上望见火光。',
      editorialNote:'第二十五回第 2–8 段写出城追赶、归路受阻。旧摘要所说的粮尽退守，在此段没有依据。'
    },
    e157:{
      title:'草船借箭',sourceParagraph:'c046-p010',
      summary:'鲁肃备下二十只船。雾中，孔明令船头先向西，擂鼓呐喊，又掉头向东，让两边的草束都受箭。雾散时，众军齐声道谢，乘急流而还。',
      editorialNote:'第四十六回第 7–10 段。图以三江口为这段的阅读参照，书中未给出水寨与船队的确切位置。孙权观军见于另一次交战的注文，放箭与否有不同记载。'
    },
    e176:{
      title:'合肥城外，张辽追孙权',locationId:'hefei',sourceParagraph:'c053-p022',
      summary:'张辽与太史慈交锋。吴军阵乱，张辽追赶孙权，程普引军截住张辽，救下孙权。',
      editorialNote:'第五十三回第 20–22 段写合淝城外的交战。旧索引混入了第六十七回的逍遥津断桥情节，两段按演义分读。'
    },
    e241:{
      title:'汉水救援，赵云先救黄忠再救张著',sourceParagraph:'c071-p023',
      summary:'黄忠过了午时还没回来。赵云从汉水营中出迎，先救出黄忠，又转向东南，救出张著。',
      editorialNote:'第七十一回第 19、23、24 段分写约时、救黄忠和救张著。图上取汉中附近的汉水上游作参照。'
    },
    e242:{
      title:'汉水营前，赵云一身是胆',sourceParagraph:'c071-p026',
      summary:'赵云立在大开的营门外。等曹军回身，他把枪一招，壕中弓弩齐发。曹兵拥到汉水边，落水者甚多。刘备到营中问明经过，赞赵云一身都是胆。',
      editorialNote:'第七十一回第 26、27 段写招枪发弩。隔天到营和击鼓的细节可对看《赵云传》注引《云别传》。'
    },
    e229:{
      title:'逍遥津，孙权跃马过桥',locationId:'xiaoyaojin',sourceParagraph:'c067-p030',
      summary:'张辽、李典两路杀出，凌统护着孙权奔小师桥。桥板已拆，孙权退回几丈，纵马跃过断处。吴军败退，收兵回濡须。',
      editorialNote:'第六十七回第 28–31 段，逍遥津是小说中的战场标记。合肥守城与桥边追击应分开看。'
    }
  };
  function correct(data) {
    if (!data || data.editorialRevision === '2026-12-20') return data;
    data.events = data.events.filter(e => e.id !== correction.duplicate);
    const event = data.events.find(e => e.id === correction.canonical);
    if (event) {
      event.editorialNote = correction.note;
      event.sourceParagraph = 'c101-p029';
    }
    const coronation=data.events.find(e=>e.id==='e247');
    if(coronation){
      // Chapter 73, paragraph 5 explicitly names Mianyang. The atlas has only a regional anchor.
      coronation.locationId='hanzhong';
      coronation.summary='建安二十四年秋七月，刘备在沔阳登坛，受贺为汉中王，立刘禅为王世子，封赏群臣。图上借汉中示意沔阳一带。';
      coronation.editorialNote='底本第七十三回第五段写「築壇於沔陽」。本站旧索引作成都，现改用汉中示意。';
      coronation.sourceParagraph='c073-p005';
    }
    for(const e of data.events)if(Object.hasOwn(readings,e.id))Object.assign(e,readings[e.id]);
    data.events.sort((a,b)=>a.year-b.year);
    gazetteer.apply(data.locations);
    const ford=data.locations.find(p=>p.id==='xiaoyaojin');
    if(ford)ford.note='第六十七回写孙权兵败，跃马过小师桥。点位仅示合肥附近战场。';
    data.eventAliases = { ...data.eventAliases, [correction.duplicate]: correction.canonical };
    data.stats.eventCount = data.events.length;
    data.stats.locationCount=data.locations.length;
    for(const type of Object.keys(data.stats.byType||{}))data.stats.byType[type]=data.locations.filter(p=>p.type===type).length;
    for (const n of [1, 2, 3]) data.stats.byImportance[n] = data.events.filter(e => e.importance === n).length;
    for (const l of data.locations) l.eventCount = data.events.filter(e => e.locationId === l.id).length;
    data.editorialRevision = '2026-12-20';
    return data;
  }
  function chapterEvents(events, links, chapter, scope = 'chapter', currentIds = []) {
    const current = new Set(currentIds);
    return events.filter(e => links[e.id]?.chapters.includes(chapter) && (scope !== 'map' || current.has(e.id)));
  }
  const notes = [
    [5, '十常侍', '本段列出张让等十人，写他们结党与受皇帝宠信。后文的朝廷冲突，要连着这一层权力关系读。', '十常侍'],
    [8, '黄巾', '原文先写“裹黄巾”，再以“黄巾”称起事者；这里由服饰标志引出群体名称。', '裹黃巾'],
    [10, '玄德', '刘备的字。后文写“玄德”，仍指这里出场的刘备。', '姓劉，名備，字玄德'],
    [12, '翼德', '张飞的字。本段由他自报姓名；“张飞”和“翼德”指同一个人。', '名飛，字翼德'],
    [13, '雲長', '关羽后来使用的字，本段先交代其原字寿长。之后的“关公”“云长”都要联系关羽来读。', '後改雲長'],
    [30, '白身', '这里指尚无官职。董卓先问三人的官职，听到“白身”便怠慢他们，解释了张飞接下来的愤怒。', '白身'],
  ].map(([paragraph, term, body, quote], i) => ({ id: 'opening-note-' + (i + 1), chapter: 1, paragraph, paragraphId: `c001-p${String(paragraph).padStart(3, '0')}`, term, body, quote, kind: '随文理解', by: '本站编注' }));
  return { correct, correction, chapterEvents, notes };
});
