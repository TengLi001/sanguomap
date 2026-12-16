(function(root,stories){'use strict';
  const KEY='sanguomap-side-return-v1:',LIMIT=8,AGES=86400000;
  function get(id){return stories.find(s=>s.id===id)||null;}
  function hash(s,reader=false){const h=new URLSearchParams({m:'era',e:s.era,y:String(s.year),l:s.location});if(reader){h.set('r',s.chapter);h.set('p',s.anchor);}return '#'+h;}
  function url(s,view='story',back=null){const q=new URLSearchParams({from:'side',sid:s.id,view});if(back&&/^[a-z0-9-]{8,80}$/.test(back))q.set('back',back);return '?'+q+hash(s,view==='reader');}
  function safeHash(value){if(typeof value!=='string'||value.length>2048||value&&value[0]!=='#')return null;const h=new URLSearchParams(value.slice(1));const keys=['m','e','y','i','t','l','f','b','s','su','v','labels','r','rp','p','rf','ru','view','j','js'];for(const [k,v]of h){if(!keys.includes(k)||v.length>160||!/^[\p{L}\p{N}_.:,-]*$/u.test(v))return null;}return h.size?'#'+h:'';}
  function context(token,id){if(typeof token!=='string'||!/^[a-z0-9-]{8,80}$/.test(token))return null;try{const raw=root.sessionStorage.getItem(KEY+token);if(!raw||raw.length>16000)return null;const c=JSON.parse(raw);if(c.version!==1||c.id!==id||!get(c.id)||!Number.isFinite(c.created)||c.created>Date.now()+60000||Date.now()-c.created>AGES||safeHash(c.hash)===null)return null;if(c.map&&(!Array.isArray(c.map.center)||c.map.center.length!==2||!c.map.center.every(Number.isFinite)||Math.abs(c.map.center[0])>90||Math.abs(c.map.center[1])>180||!Number.isFinite(c.map.zoom)||c.map.zoom<2||c.map.zoom>18))return null;if(c.reader){const r=c.reader;if(!Number.isInteger(r.chapter)||r.chapter<1||r.chapter>120||r.paragraph&&!/^c\d{3}-p\d{3}$/.test(r.paragraph)||r.anchor&&(!/^c\d{3}-p\d{3}$/.test(r.anchor.id)||!Number.isFinite(r.anchor.offset)||Math.abs(r.anchor.offset)>100000))return null;}return {...c,hash:safeHash(c.hash)};}catch{return null;}}
  function remember(id,c){if(!get(id))return null;try{const token=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,13),old=[];for(let i=0;i<root.sessionStorage.length;i++){const k=root.sessionStorage.key(i);if(k?.startsWith(KEY))old.push(k);}old.sort();while(old.length>=LIMIT)root.sessionStorage.removeItem(old.shift());root.sessionStorage.setItem(KEY+token,JSON.stringify({...c,version:1,id,created:Date.now()}));return token;}catch{return null;}}
  const api={version:1,stories,get,hash,url,safeHash,context,remember,KEY};if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasSideData=api;
})(typeof globalThis==='object'?globalThis:this,[
  {
    "id": "cart",
    "title": "榜文经过的村庄",
    "marker": "涿郡人家",
    "originTitle": "榜文行到涿县之后",
    "anchor": "c001-p009",
    "next": "c001-p015",
    "quote": "隨即出榜招募義兵。榜文行到涿縣",
    "display": "随即出榜招募义兵。榜文行到涿县",
    "bridge": "第一回由榜文引出刘备，也写到贩屦织席的生计和因战乱折返的商旅。这则番外把目光留在榜文经过的乡里，想象一户普通人怎样决定出门时带些什么。",
    "intro": [
      "榜文贴上墙的那日，村口比往常安静。你替阿娘把织到一半的席子收进屋，听见阿爹在院外试推小车。路上来了几个折返的商人，说前头不安稳。",
      "你是家里的长女。阿娘指着米袋、水罐、旧被和一双草鞋，问你先装哪件。每一样都有用处，可那辆小车实在太小。",
      "这一路要去哪里，家里还说不准。眼前能做的，是让一家人走出门后有水喝、有饭吃，脚下还能接着赶路。你蹲下身，把车厢重新量了一遍。"
    ],
    "invite": "替这户人家装好一车行李，再陪他们走过三程。",
    "echo": "小车装下的，是这户虚构人家的取舍。回到第一回，还能读到招募、谋生和商旅折返如何交错出现：乱世的大事，也沿着这些普通日子传来。",
    "question": "若只写英雄起事，我们会漏掉榜文旁边哪些人的生活？",
    "era": "huangjin",
    "eraName": "黄巾之乱",
    "year": 184,
    "chapter": 1,
    "location": "zhuojun",
    "locationName": "涿郡",
    "role": "农户长女",
    "mechanic": "车厢收纳 · 途中取舍",
    "gameTitle": "一车家当",
    "startLabel": "替这户人家装车",
    "paragraphs": [
      "c001-p009",
      "c001-p015",
      "c001-p010"
    ]
  },
  {
    "id": "alleys",
    "title": "巷口还有人在等",
    "marker": "洛阳布坊",
    "originTitle": "迁都的人流里，一扇未关的后门",
    "anchor": "c006-p006",
    "next": "c006-p007",
    "quote": "盡驅洛陽之民數百萬口，前赴長安。",
    "display": "尽驱洛阳之民数百万口，前赴长安。",
    "bridge": "第六回写洛阳百姓被驱迁往长安，随后写到焚城。这则番外从宏大叙事旁分出一条虚构巷道：一名布坊学徒在离开前，还想接上两个熟悉的邻人。",
    "intro": [
      "布坊里最后一卷布已经搬走，门槛上却还留着一截线头。师傅临走，把后门钥匙塞进你手里：别等大路了，认清后巷，早点出来。",
      "你是才进布坊不久的学徒。秦婶常给你留一碗热水，小满替你找回过掉在街上的针包。现在巷口没人应声，你还不知道他们走了没有。",
      "桌上压着一页旧账。上面写着欠布的人，也写着已经付过钱的人。你把钥匙攥紧，摊开记在纸上的巷道，决定先往哪边走。"
    ],
    "invite": "替学徒走这一程：看清通路，决定先接谁。",
    "echo": "巷里的回应和旧账属于本站想象。原著接着写董卓临行焚城，目光重新回到一整座城的变故；学徒的一条路线，是读这段巨变时多留的一次回望。",
    "question": "一座城的日常被打断时，值得带走的除了物件，还有什么？",
    "era": "zhuhou",
    "eraName": "群雄逐鹿",
    "year": 190,
    "chapter": 6,
    "location": "luoyang",
    "locationName": "洛阳",
    "role": "布坊学徒",
    "mechanic": "街巷地图 · 回合撤离",
    "gameTitle": "洛阳最后一夜",
    "startLabel": "替学徒走这一程",
    "paragraphs": [
      "c006-p006",
      "c006-p007",
      "c006-p004"
    ]
  },
  {
    "id": "ferry",
    "title": "军粮之外的一班船",
    "marker": "官渡候船",
    "originTitle": "粮草不继，落到河岸上的一天",
    "anchor": "c030-p008",
    "next": "c030-p010",
    "quote": "軍力漸乏，糧草不繼",
    "display": "军力渐乏，粮草不继",
    "bridge": "第三十回把粮草接济写进官渡战局，也写到运粮前先行探路。番外借此想象运输链旁的一名普通渡夫；河道、托付和船班为虚构，不指认真实古渡口。",
    "intro": [
      "河上的雾散开时，第一批候船的人已经到了。有人把粮袋放在岸边，有人护着一包针线，还有个老人，一再问你能不能赶上早班。",
      "你撑这条船很多年了，记得水边哪户添过孩子，哪家的车常坏。近来粮袋多了，人也多了，可船还是那一条。",
      "你在木片上排下今日的六班。木作匠要赶活，归人要赶回村里，豆粮却可以晚一点。先听清每个人的约定，再决定这一篙什么时候落水。"
    ],
    "invite": "替渡夫打开今日渡簿，把八件托付安排进六班船。",
    "echo": "这一日的渡簿是虚构的，粮草的缓急却在原著里反复出现。接着读运粮与探路的情节，可以把岸边的一次排班放回官渡更大的供给问题里。",
    "question": "大军口中的“粮到了”，背后经过了多少人的一日安排？",
    "era": "guandu",
    "eraName": "官渡之战",
    "year": 200,
    "chapter": 30,
    "location": "guandu",
    "locationName": "官渡",
    "role": "运粮渡夫",
    "mechanic": "船次安排 · 载量与期限",
    "gameTitle": "渡口排班",
    "startLabel": "替渡夫排这一日",
    "paragraphs": [
      "c030-p008",
      "c030-p010",
      "c030-p002"
    ]
  },
  {
    "id": "letter",
    "title": "号令将下的江岸",
    "marker": "赤壁传信",
    "originTitle": "军帐里的号令，怎样走到江岸",
    "anchor": "c049-p009",
    "next": "c049-p012",
    "quote": "只等帳上號令下來。",
    "display": "只等帐上号令下来。",
    "bridge": "第四十九回写周瑜诸军等待东南风与帐上号令，还写到关报孙权接应。番外由这些联络与等待，引出一名虚构传令兵的一夜；旧柳渡、灯号和军报内容均为本站创作。",
    "intro": [
      "江边的船已经备好，帐里却还没有放下帘子。你站在帐外，听见远处有人试着敲了两下舷板，又很快停住。所有人都在等一个确实的消息。",
      "轮到你接过军报时，交代的话并不多：天亮前，送到旧柳渡；认两盏低灯，别把途中听来的话当成新令。你重复了一遍，才把信贴身收好。",
      "这封信没有写你的名字。可它经过谁的手、在哪一处停留、被什么话动摇，都会影响最后抵达江岸的那个人。你把衣领扣紧，往营外走去。"
    ],
    "invite": "接过这封虚构军报，替传令兵走完天亮前的一夜。",
    "echo": "你的军报不属于原著情节。回到第四十九回，号令、风向与军中判断仍在推进赤壁的叙事；这一夜的辨令取舍，是从那些等待与联络中生出的一段想象。",
    "question": "当人人都在等待号令时，一个传递消息的普通人需要守住什么？",
    "relatedParagraphs": [
      "c049-p030"
    ],
    "era": "chibi",
    "eraName": "赤壁鏖兵",
    "year": 208,
    "chapter": 49,
    "location": "chibi",
    "locationName": "赤壁",
    "role": "传令兵",
    "mechanic": "短篇冒险 · 辨令与赶路",
    "gameTitle": "一封军报",
    "startLabel": "接过军报，走进这一夜",
    "paragraphs": [
      "c049-p009",
      "c049-p012",
      "c049-p030"
    ]
  },
  {
    "id": "market",
    "title": "白帝城外，重新开集",
    "marker": "白帝小集",
    "originTitle": "“勿以善小而不为”旁的一担货",
    "anchor": "c085-p017",
    "next": "c085-p030",
    "quote": "勿以惡小而為之，勿以善小而不為。",
    "display": "勿以恶小而为之，勿以善小而不为。",
    "bridge": "第八十五回写白帝托孤与遗诏，也写民心未安和往后的谋划。番外从遗诏中的“小善”引申，想象几户人家如何把眼前的生活接续起来；小集与货郎不是原著中的场景和人物。",
    "intro": [
      "这天小集重新摆出几张竹席。挑担走来的你，发现叫卖声比从前轻了些；摊主们先问一声平安，才低头理手边的东西。",
      "你的担子里只有两包盐、一束针。编篮的阿嫂缺盐，木作叔缺针，渔户的旧鞋又坏了。几样不值钱的东西，在不同人手里各有用处。",
      "街边还有三件小事没着落：一包草药、一只让孩子安心的木鸟、一份给粥添味的鱼干。你把扁担靠在墙边，想先听清每一摊的缺与余。"
    ],
    "invite": "替货郎挑起这一担，把物件的去向串成几声招呼。",
    "echo": "小集的交换链属于番外。原著由遗诏走向新主与国事，普通人的生活也要继续；这一担货借“小善”二字，留意几件可以亲手接住的日常。",
    "question": "安定一方生活，会不会也从这些不起眼的互相照应开始？",
    "era": "sanfen",
    "eraName": "三分鼎立",
    "year": 223,
    "chapter": 85,
    "location": "baidicheng",
    "locationName": "白帝城",
    "role": "货郎",
    "mechanic": "需求交换 · 小小人情",
    "gameTitle": "白帝小集",
    "startLabel": "替货郎挑担进小集",
    "paragraphs": [
      "c085-p017",
      "c085-p030",
      "c085-p001"
    ]
  },
  {
    "id": "planks",
    "title": "匠作营里的一段夜工",
    "marker": "祁山匠作",
    "originTitle": "木牛流马背后，匠作的双手",
    "anchor": "c102-p032",
    "next": "c102-p033",
    "quote": "令喚集隨軍匠作一千餘人",
    "display": "令唤集随军匠作一千余人",
    "bridge": "第一百零二回写召集匠作制造木牛流马，随后提出粮米搬运不便。番外把视线放在虚构的随军木匠身上，借拼路体验运输的条件；板路不是小说机械结构或真实栈道工程的复原。",
    "intro": [
      "营里的木屑扫过一遍，又落了一层。你跟着匠作队做了一天活，晚饭后，师傅把几块直板和角板推到你面前。",
      "运粮的人明日要来，纸上那一段断路还没接妥。路要经过检查点，工具棚里也有一份明日要用的家什；板材有限，能走的方向却不止一边。",
      "你把板一块块摆开，先看接头，再看转角。今晚不用你讲什么奇谋，只要反复确认：这一段接上后，下一段还能不能接得下去。"
    ],
    "invite": "替木匠铺开这张抽象断路图，选板、转角，再推粮车试走。",
    "echo": "板路的通法是游戏规则。回到原著，匠作、木料和搬运的描述一起构成木牛流马的奇巧叙事；留意这些双手，也能让运粮故事多一层可感的劳动。",
    "question": "读“搬运便利”几个字时，我们还能看见哪些具体的手艺与协作？",
    "era": "beifa",
    "eraName": "北伐中原",
    "year": 234,
    "chapter": 102,
    "location": "qishan",
    "locationName": "祁山",
    "role": "随军木匠",
    "mechanic": "路径拼接 · 材料取舍",
    "gameTitle": "栈道夜工",
    "startLabel": "替木匠接起这段路",
    "paragraphs": [
      "c102-p032",
      "c102-p033",
      "c102-p037"
    ]
  },
  {
    "id": "register",
    "title": "出榜安民之后",
    "marker": "建业里巷",
    "originTitle": "归晋的篇章里，给名字找一扇门",
    "anchor": "c120-p042",
    "next": "c120-p045",
    "quote": "開倉賑濟吳民，於是吳民安堵。",
    "display": "开仓赈济吴民，于是吴民安堵。",
    "bridge": "第一百二十回从归降写到出榜安民、开仓赈济。“安堵”可理解为安居。番外沿着这句收束，想象一名里巷书吏怎样谨慎整理归家线索；四户人家与名簿规则均为虚构。",
    "intro": [
      "榜文贴好后，巷里来问名字的人渐渐多了。你是临时帮忙记事的书吏，案上没有战报，只有几张口述的纸片和几件送来的旧物。",
      "兰娘记得邻舍的方向，陶伯记得中间隔着一户。木梳、青绳和鱼形坠也各有一条说法。几句话单看都不够，放在一起，也许能指向同一扇门。",
      "你蘸了墨，却没有急着写进名簿。能对上的先确认，对不上的留待核实。天下的篇章将要合拢，人的名字仍值得一笔一画地认真。"
    ],
    "invite": "替书吏摊开证词和旧物，先核对，再把名字安下来。",
    "echo": "四户相认是本站续写的想象。原著在安民之后走向三国归晋的收束；读完一场百年兴亡，也可以把目光停在这些仍需继续的日常里。",
    "question": "叙事说“大事已定”之后，普通人的安定还需要哪些耐心的工作？",
    "era": "guijin",
    "eraName": "三分归晋",
    "year": 280,
    "chapter": 120,
    "location": "jianye",
    "locationName": "建业",
    "role": "里巷书吏",
    "mechanic": "线索配对 · 寻人认家",
    "gameTitle": "归家名簿",
    "startLabel": "替书吏核对名簿",
    "paragraphs": [
      "c120-p042",
      "c120-p045"
    ]
  }
]);
