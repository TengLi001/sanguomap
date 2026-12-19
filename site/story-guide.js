/* 五步导读复用主地图；剧情先出现，原文和完整地形按需载入。 */
(() => {
  const source = window.SANGUO_STORY_SCENES;
  if (!source || !window.AtlasStoryIndex || typeof map === "undefined") return;
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  // Each illustration is an optional generated interpretation of the scene.
  const illustrations = {
    "court-corruption": "court-corruption",
    "court-remonstrance": "court-remonstrance",
    "court-liubei": "court-liubei",
    "court-succession": "court-succession",
    "court-warning": "court-warning",
    "court-enthronement": "court-enthronement",
    "court-two-empresses": "court-two-empresses",
    "court-summons": "court-summons",
    "entry-warning": "entry-warning",
    "entry-dongzhuo": "entry-dongzhuo",
    "entry-trap": "entry-trap",
    "entry-general": "entry-general",
    "entry-palace": "entry-palace",
    "entry-flight": "entry-flight",
    "entry-meeting": "entry-meeting",
    "entry-capital": "entry-capital",
    "wenming-dingyuan": "wenming-dingyuan",
    "wenming-challenge": "wenming-challenge",
    "wenming-red-hare": "wenming-red-hare",
    "wenming-betrayal": "wenming-betrayal",
    "wenming-swords": "wenming-swords",
    "depose-yuan": "depose-yuan",
    "depose-decree": "depose-decree",
    "depose-new-ruler": "depose-new-ruler",
    "depose-palace": "depose-palace",
    "depose-resistance": "depose-resistance",
    "escape-banquet": "escape-banquet",
    "escape-dagger": "escape-dagger",
    "escape-chen-gong": "escape-chen-gong",
    "escape-hospitality": "escape-hospitality",
    "escape-departure": "escape-departure",
    "alliance-chenliu": "alliance-chenliu",
    "alliance-gather": "alliance-gather",
    "alliance-brothers": "alliance-brothers",
    "alliance-sun": "alliance-sun",
    "alliance-guanyu": "alliance-guanyu",
    "hulao-dispute": "hulao-dispute",
    "hulao-divide": "hulao-divide",
    "hulao-lubu": "hulao-lubu",
    "hulao-zhangfei": "hulao-zhangfei",
    "hulao-three": "hulao-three",
    "retreat-sun": "retreat-sun",
    "retreat-court": "retreat-court",
    "retreat-people": "retreat-people",
    "retreat-fire": "retreat-fire",
    "retreat-chase": "retreat-chase",
    "xingyang-pursuit": "xingyang-pursuit",
    "xingyang-caohong": "xingyang-caohong",
    "xingyang-return": "xingyang-return",
    "luoyang-grief": "luoyang-grief",
    "luoyang-seal": "luoyang-seal",
    "seal-secret": "seal-secret",
    "seal-dispute": "seal-dispute",
    "alliance-reproach": "alliance-reproach",
    "alliance-dispersal": "alliance-dispersal",
    "seal-interception": "seal-interception",
    "jizhou-sun-return": "jizhou-sun-return",
    "jizhou-plan": "jizhou-plan",
    "jizhou-pressure": "jizhou-pressure",
    "jizhou-remonstrance": "jizhou-remonstrance",
    "jizhou-takeover": "jizhou-takeover",
    "panhe-rupture": "panhe-rupture",
    "panhe-bridge": "panhe-bridge",
    "panhe-rescue": "panhe-rescue",
    "panhe-zhaoyun": "panhe-zhaoyun",
    "panhe-battle": "panhe-battle",
    "jieqiao-counter": "jieqiao-counter",
    "jieqiao-brothers": "jieqiao-brothers",
    "jieqiao-farewell": "jieqiao-farewell",
    "nanyang-letter": "nanyang-letter",
    "jiangdong-prepares": "jiangdong-prepares",
    "sun-family": "sun-family",
    "sun-departure": "sun-departure",
    "sun-river": "sun-river",
    "sun-fancheng": "sun-fancheng",
    "xiangyang-council": "xiangyang-council",
    "xiangyang-defeat": "xiangyang-defeat",
    "xiangyang-siege": "xiangyang-siege",
    "xianshan-plan": "xianshan-plan",
    "xianshan-ambush": "xianshan-ambush",
    "sun-ce-grief": "sun-ce-grief",
    "peace-envoy": "peace-envoy",
    "sun-ce-return": "sun-ce-return",
    "dong-zhuo-changan": "dong-zhuo-changan",
    "court-fear": "court-fear",
    "diaochan-garden": "diaochan-garden",
    "chain-counsel": "chain-counsel",
    "chain-crown": "chain-crown",
    "chain-first-feast": "chain-first-feast",
    "chain-dong-feast": "chain-dong-feast",
    "chain-confrontation": "chain-confrontation",
    "fengyi-explanation": "fengyi-explanation",
    "fengyi-discovery": "fengyi-discovery",
    "fengyi-distrust": "fengyi-distrust",
    "fengyi-reconcile": "fengyi-reconcile",
    "fengyi-garden": "fengyi-garden",
    "dong-li-ru": "dong-li-ru",
    "diaochan-responds": "diaochan-responds",
    "li-ru-refused": "li-ru-refused",
    "lubu-watches": "lubu-watches",
    "wangyun-lubu-plan": "wangyun-lubu-plan",
    "plot-court": "plot-court",
    "plot-lisu": "plot-lisu",
    "plot-invitation": "plot-invitation",
    "plot-departure": "plot-departure",
    "plot-journey": "plot-journey",
    "plot-palace": "plot-palace",
    "plot-fall": "plot-fall",
    "plot-aftermath": "plot-aftermath",
    "cai-yong-grief": "cai-yong-grief",
    "cai-yong-question": "cai-yong-question",
    "cai-yong-appeal": "cai-yong-appeal",
    "li-jue-counsel": "li-jue-counsel",
    "western-march": "western-march",
    "lisu-defeat": "lisu-defeat",
    "changan-threat": "changan-threat",
    "wangyun-last": "wangyun-last",
    "emperor-demands": "emperor-demands",
    "changan-titles": "changan-titles",
    "mateng-marches": "mateng-marches",
    "jiaxu-defense": "jiaxu-defense",
    "machao-appears": "machao-appears",
    "western-supply": "western-supply",
    "chencang-mercy": "chencang-mercy",
    "fanchou-banquet": "fanchou-banquet",
    "qingzhou-troops": "qingzhou-troops",
    "xunyu-arrives": "xunyu-arrives",
    "caocao-advisers": "caocao-advisers",
    "dianwei-banner": "dianwei-banner",
    "caosong-welcome": "caosong-welcome",
    "rain-temple": "rain-temple",
    "caocao-grief": "caocao-grief",
    "chengong-appeal": "chengong-appeal",
    "mizhu-advice": "mizhu-advice",
    "xuzhou-messengers": "xuzhou-messengers",
    "kongrong-host": "kongrong-host",
    "beihai-siege": "beihai-siege",
    "taishici-arrives": "taishici-arrives",
    "taishici-breakout": "taishici-breakout",
    "taishici-liubei": "taishici-liubei",
    "beihai-rescue": "beihai-rescue",
    "beihai-promise": "beihai-promise",
    "liubei-borrows": "liubei-borrows",
    "relief-armies": "relief-armies",
    "liubei-enters": "liubei-enters",
    "taoqian-offers": "taoqian-offers",
    "letter-caocao": "letter-caocao",
    "yanzhou-alarm": "yanzhou-alarm",
    "xiaopei-remains": "xiaopei-remains",
    "puyang-return": "puyang-return",
    "chengong-ignored": "chengong-ignored",
    "taishan-road": "taishan-road",
    "puyang-lines": "puyang-lines",
    "puyang-defeat": "puyang-defeat",
    "west-camp-plan": "west-camp-plan",
    "west-camp-night": "west-camp-night",
    "dianwei-rescues": "dianwei-rescues",
    "puyang-storm": "puyang-storm",
    "tian-family-letter": "tian-family-letter",
    "puyang-fire-trap": "puyang-fire-trap",
    "puyang-misdirection": "puyang-misdirection",
    "puyang-escape": "puyang-escape",
    "locust-famine": "locust-famine",
    "taoqian-last": "taoqian-last",
    "xuzhou-acceptance": "xuzhou-acceptance",
    "xu-chu-duel": "xu-chu-duel",
    "xu-chu-joins": "xu-chu-joins",
    "yanzhou-regained": "yanzhou-regained",
    "dingtao-stratagem": "dingtao-stratagem",
    "refuge-in-xuzhou": "refuge-in-xuzhou",
    "changan-rift": "changan-rift",
    "emperor-captive": "emperor-captive",
    "jiaxu-breaks-siege": "jiaxu-breaks-siege",
    "baling-checkpoint": "baling-checkpoint",
    "huayin-rescue": "huayin-rescue",
    "hongnong-pursuit": "hongnong-pursuit",
    "yellow-river-escape": "yellow-river-escape",
    "anyi-thorn-court": "anyi-thorn-court",
    "jiguan-escape": "jiguan-escape",
    "luoyang-ruined-court": "luoyang-ruined-court",
    "cao-cao-answers-edict": "cao-cao-answers-edict",
    "dongzhao-move-capital": "dongzhao-move-capital",
    "xuhuang-chooses-master": "xuhuang-chooses-master",
    "xudu-new-center": "xudu-new-center",
    "two-tigers-letter": "two-tigers-letter",
    "tiger-wolf-expedition": "tiger-wolf-expedition",
    "zhangfei-breaks-promise": "zhangfei-breaks-promise",
    "lubu-seizes-xuzhou": "lubu-seizes-xuzhou",
    "liubei-returns-xiaopei": "liubei-returns-xiaopei",
    "sunce-pledges-seal": "sunce-pledges-seal",
    "zhouyu-two-zhangs": "zhouyu-two-zhangs",
    "niuzhu-river-gate": "niuzhu-river-gate",
    "shenting-equal-rivals": "shenting-equal-rivals",
    "qua-changes-front": "qua-changes-front",
    "moling-feigned-death": "moling-feigned-death",
    "taishici-unbound": "taishici-unbound",
    "sunce-keeps-trust": "sunce-keeps-trust",
    "kuiji-grain-strategy": "kuiji-grain-strategy",
    "zhoutai-rescues-sunquan": "zhoutai-rescues-sunquan",
    "yuan-shu-blocks-aid": "yuan-shu-blocks-aid",
    "lubu-banquet-truce": "lubu-banquet-truce",
    "arrow-through-halberd": "arrow-through-halberd",
    "marriage-as-alliance": "marriage-as-alliance",
    "chengui-stops-marriage": "chengui-stops-marriage",
    "stolen-horses-conflict": "stolen-horses-conflict",
    "liubei-flees-to-cao": "liubei-flees-to-cao",
    "wancheng-surrender": "wancheng-surrender",
    "wancheng-secret-uprising": "wancheng-secret-uprising",
    "dianwei-holds-gate": "dianwei-holds-gate",
    "yujin-builds-defense": "yujin-builds-defense",
    "chendeng-secret-accord": "chendeng-secret-accord",
    "yuan-shu-emperor": "yuan-shu-emperor",
    "chendeng-turns-allies": "chendeng-turns-allies",
    "seven-armies-collapse": "seven-armies-collapse",
    "sunce-rejects-yuan": "sunce-rejects-yuan",
    "cao-unites-three": "cao-unites-three",
    "shouchun-four-sides": "shouchun-four-sides",
    "wanghou-short-measure": "wanghou-short-measure",
    "return-and-new-threat": "return-and-new-threat",
    "cao-cuts-hair": "cao-cuts-hair",
    "nanyang-siege-feint": "nanyang-siege-feint",
    "jiaxu-sees-feint": "jiaxu-sees-feint",
    "anzhong-roadblocked": "anzhong-roadblocked",
    "pursuit-changes-command": "pursuit-changes-command",
    "cao-back-xudu": "cao-back-xudu",
    "chen-gong-intercepts-letter": "chen-gong-intercepts-letter",
    "xiaopei-asks-aid": "xiaopei-asks-aid",
    "cao-sends-vanguard": "cao-sends-vanguard",
    "xiahou-dun-arrow": "xiahou-dun-arrow",
    "xiaopei-lost-again": "xiaopei-lost-again",
    "liubei-road-to-cao": "liubei-road-to-cao",
    "chendeng-moves-family": "chendeng-moves-family",
    "lubu-shut-out": "lubu-shut-out",
    "xiapi-isolated-city": "xiapi-isolated-city",
    "chen-gong-rejected": "chen-gong-rejected",
    "daughter-for-rescue": "daughter-for-rescue",
    "xiapi-floodwaters": "xiapi-floodwaters",
    "houcheng-punished": "houcheng-punished",
    "lubu-captured-asleep": "lubu-captured-asleep",
    "baimenlou-decisions": "baimenlou-decisions",
    "zhangliao-defiance": "zhangliao-defiance",
    "zhangliao-spared": "zhangliao-spared",
    "liubei-imperial-uncle": "liubei-imperial-uncle",
    "court-fear-grows": "court-fear-grows",
    "xutian-hunting-power": "xutian-hunting-power",
    "emperor-fears-future": "emperor-fears-future",
    "belt-edict-gift": "belt-edict-gift",
    "dongcheng-finds-edict": "dongcheng-finds-edict",
    "wangzifu-shares-oath": "wangzifu-shares-oath",
    "mateng-joins-oath": "mateng-joins-oath",
    "liubei-signs-edict": "liubei-signs-edict",
    "liubei-hides-in-garden": "liubei-hides-in-garden",
    "green-plum-wine": "green-plum-wine",
    "thunder-hides-chopsticks": "thunder-hides-chopsticks",
    "gongsunzan-news": "gongsunzan-news",
    "bird-leaves-xudu": "bird-leaves-xudu",
    "yuan-shu-final-road": "yuan-shu-final-road",
    "liubei-retains-troops": "liubei-retains-troops",
    "guanyu-turns-trap": "guanyu-turns-trap",
    "xuzhou-after-chezhou": "xuzhou-after-chezhou",
    "zhengxuan-letter": "zhengxuan-letter",
    "yuan-council-divided": "yuan-council-divided",
    "chenlin-proclamation": "chenlin-proclamation",
    "cao-reads-proclamation": "cao-reads-proclamation",
    "liyang-real-xuzhou-feint": "liyang-real-xuzhou-feint",
    "guanyu-captures-wangzhong": "guanyu-captures-wangzhong",
    "zhangfei-captures-liudai": "zhangfei-captures-liudai",
    "three-cities-defense": "three-cities-defense",
    "zhangxiu-chooses-cao": "zhangxiu-chooses-cao",
    "kongrong-recommends-miheng": "kongrong-recommends-miheng",
    "miheng-drums-defiance": "miheng-drums-defiance",
    "miheng-sent-south": "miheng-sent-south",
    "hansong-and-miheng": "hansong-and-miheng",
    "dongcheng-dream": "dongcheng-dream",
    "jiping-vows-poison": "jiping-vows-poison",
    "qinqingtong-informs": "qinqingtong-informs",
    "medicine-plan-fails": "medicine-plan-fails",
    "edict-discovered": "edict-discovered",
    "edict-purge": "edict-purge",
    "consort-dong-palace": "consort-dong-palace",
    "cao-decides-east": "cao-decides-east",
    "yuan-shao-refuses-aid": "yuan-shao-refuses-aid",
    "night-raid-prepared": "night-raid-prepared",
    "zhangfei-breaks-west": "zhangfei-breaks-west",
    "liubei-to-yuan-shao": "liubei-to-yuan-shao",
    "guanyu-alone-xiapi": "guanyu-alone-xiapi",
    "tushan-lured-away": "tushan-lured-away",
    "zhangliao-on-tushan": "zhangliao-on-tushan",
    "guan-yu-three-promises": "guan-yu-three-promises",
    "candle-at-inn-door": "candle-at-inn-door",
    "old-robe-remembers-liu": "old-robe-remembers-liu",
    "red-hare-for-reunion": "red-hare-for-reunion",
    "yuan-shao-imprisons-tianfeng": "yuan-shao-imprisons-tianfeng",
    "yan-liang-threatens-baima": "yan-liang-threatens-baima",
    "guan-yu-charges-yanliang": "guan-yu-charges-yanliang",
    "liubei-first-yuan-accusation": "liubei-first-yuan-accusation",
    "yanjin-grain-bait": "yanjin-grain-bait",
    "wenchou-falls-yanjin": "wenchou-falls-yanjin",
    "liubei-second-yuan-accusation": "liubei-second-yuan-accusation",
    "sunqian-news-runan": "sunqian-news-runan",
    "wives-urge-return": "wives-urge-return",
    "chenzhen-brings-liu-letter": "chenzhen-brings-liu-letter",
    "seal-gold-left-behind": "seal-gold-left-behind",
    "cao-farewell-bridge": "cao-farewell-bridge",
    "liaohua-rescues-carriages": "liaohua-rescues-carriages",
    "huhua-letter-for-son": "huhua-letter-for-son",
    "dongling-no-pass": "dongling-no-pass",
    "luoyang-hidden-arrow": "luoyang-hidden-arrow",
    "pujing-warns-at-temple": "pujing-warns-at-temple",
    "huban-opens-gate": "huban-opens-gate",
    "huanghe-qinqi-crossing": "huanghe-qinqi-crossing",
    "sunqian-redirects-runan": "sunqian-redirects-runan",
    "zhangliao-stops-xiahoudun": "zhangliao-stops-xiahoudun",
    "guochang-host-and-son": "guochang-host-and-son",
    "peiyuanshao-and-zhoucang": "peiyuanshao-and-zhoucang",
    "zhangfei-doubts-brother": "zhangfei-doubts-brother",
    "one-drum-caiyang": "one-drum-caiyang",
    "runan-search-not-there": "runan-search-not-there",
    "guanding-border-lodging": "guanding-border-lodging",
    "liubei-leaves-yuan-again": "liubei-leaves-yuan-again",
    "brothers-at-guanding-home": "brothers-at-guanding-home",
    "zhaoyun-at-woniushan": "zhaoyun-at-woniushan",
    "gucheng-gathering": "gucheng-gathering",
    "xugong-secret-letter": "xugong-secret-letter",
    "sunce-hunt-ambush": "sunce-hunt-ambush",
    "yuji-beloved-by-crowds": "yuji-beloved-by-crowds",
    "yuji-rain-and-death": "yuji-rain-and-death",
    "sunce-haunted-mirror": "sunce-haunted-mirror",
    "sunce-passes-seal": "sunce-passes-seal",
    "sunquan-takes-charge": "sunquan-takes-charge",
    "zhouyu-recommends-lusu": "zhouyu-recommends-lusu",
    "lusu-night-strategy": "lusu-night-strategy",
    "guandu-two-tempos": "guandu-two-tempos",
    "siege-engines-and-trenches": "siege-engines-and-trenches",
    "xunyu-urges-guandu": "xunyu-urges-guandu",
    "xuhuang-intercepts-grain": "xuhuang-intercepts-grain",
    "xuyou-rejected-by-yuan": "xuyou-rejected-by-yuan",
    "xuyou-midnight-arrival": "xuyou-midnight-arrival",
    "night-march-to-wuchao": "night-march-to-wuchao",
    "wuchao-stores-burn": "wuchao-stores-burn",
    "yuan-shao-wrong-rescue": "yuan-shao-wrong-rescue",
    "zhanghe-gaolan-surrender": "zhanghe-gaolan-surrender",
    "yuan-shao-rout-guandu": "yuan-shao-rout-guandu",
    "cao-burns-letters-jushou": "cao-burns-letters-jushou",
    "tianfeng-fate-after-defeat": "tianfeng-fate-after-defeat",
    "yuan-succession-divides-court": "yuan-succession-divides-court",
    "cangting-ten-ambushes": "cangting-ten-ambushes",
    "cao-switches-to-liubei": "cao-switches-to-liubei",
    "rangshan-first-victory": "rangshan-first-victory",
    "runan-falls-divided-force": "runan-falls-divided-force",
    "zhaoyun-rescues-liu-again": "zhaoyun-rescues-liu-again",
    "han-river-counsel": "han-river-counsel",
    "liubiao-welcomes-liubei": "liubiao-welcomes-liubei",
    "yuanshang-defeat-yuanshao-dies": "yuanshang-defeat-yuanshao-dies",
    "yuan-clan-succession": "yuan-clan-succession",
    "liyang-relief-too-late": "liyang-relief-too-late",
    "guojia-waits-for-rift": "guojia-waits-for-rift",
    "brothers-fight-at-pingyuan": "brothers-fight-at-pingyuan",
    "xinpi-asks-cao-aid": "xinpi-asks-cao-aid",
    "yuan-tan-false-alliance": "yuan-tan-false-alliance",
    "cao-cuts-ye-support": "cao-cuts-ye-support",
    "shenpei-foils-tunnel": "shenpei-foils-tunnel",
    "yuanshang-relief-collapses": "yuanshang-relief-collapses",
    "zhang-river-floods-ye": "zhang-river-floods-ye",
    "shenpei-and-chenlin": "shenpei-and-chenlin",
    "cao-pi-zhen-household": "cao-pi-zhen-household",
    "xuyou-and-cuiyan": "xuyou-and-cuiyan",
    "yuan-tan-breaks-with-cao": "yuan-tan-breaks-with-cao",
    "nanpi-civilians-before-army": "nanpi-civilians-before-army",
    "wangxiu-keeps-old-loyalty": "wangxiu-keeps-old-loyalty",
    "huguan-feigned-surrender": "huguan-feigned-surrender",
    "guojia-counsels-speed": "guojia-counsels-speed",
    "tianchou-bailangshan": "tianchou-bailangshan",
    "return-thirst-guojia-death": "return-thirst-guojia-death",
    "liaodong-mutual-suspicion": "liaodong-mutual-suspicion",
    "guojia-last-letter-fulfilled": "guojia-last-letter-fulfilled",
    "cao-looks-south-from-ye": "cao-looks-south-from-ye",
    "tongquetai-south-delayed": "tongquetai-south-delayed",
    "jiangxia-captures-dilu": "jiangxia-captures-dilu",
    "caishi-suspicion-and-horse": "caishi-suspicion-and-horse",
    "xinye-and-yiji": "xinye-and-yiji",
    "liubiao-misses-chance": "liubiao-misses-chance",
    "lady-cai-behind-screen": "lady-cai-behind-screen",
    "yiji-night-warning": "yiji-night-warning",
    "xiangyang-banquet-trap": "xiangyang-banquet-trap",
    "yiji-second-warning": "yiji-second-warning",
    "dilu-leaps-tanxi": "dilu-leaps-tanxi",
    "zhaoyun-searches-tanxi": "zhaoyun-searches-tanxi",
    "cowherd-recognizes-liubei": "cowherd-recognizes-liubei",
    "shuijing-asks-missing-talent": "shuijing-asks-missing-talent",
    "hidden-dragon-night-visitor": "hidden-dragon-night-visitor",
    "return-xinye-and-liubiao": "return-xinye-and-liubiao",
    "liuqis-fear-market-song": "liuqis-fear-market-song",
    "shanfu-tests-dilu": "shanfu-tests-dilu",
    "shanfu-first-battle": "shanfu-first-battle",
    "caoren-arrives-xinye": "caoren-arrives-xinye",
    "eight-gates-broken": "eight-gates-broken",
    "caoren-loses-fancheng": "caoren-loses-fancheng",
    "liufeng-adopted": "liufeng-adopted",
    "chengyu-identifies-xushu": "chengyu-identifies-xushu",
    "xumother-refuses-false-letter": "xumother-refuses-false-letter",
    "xushu-asks-leave": "xushu-asks-leave",
    "xushu-farewell-trees": "xushu-farewell-trees",
    "xushu-recommends-kongming": "xushu-recommends-kongming",
    "xushu-visits-thatched-home": "xushu-visits-thatched-home",
    "xushu-discovers-false-letter": "xushu-discovers-false-letter",
    "shuijing-visits-xinye": "shuijing-visits-xinye",
    "first-cottage-visit-empty": "first-cottage-visit-empty",
    "cuizhou-ping-on-order": "cuizhou-ping-on-order",
    "second-visit-through-snow": "second-visit-through-snow",
    "tavern-friends-not-wolong": "tavern-friends-not-wolong",
    "zhugeliang-brother-keeps-letter": "zhugeliang-brother-keeps-letter",
    "huangchengyan-snow-bridge": "huangchengyan-snow-bridge",
    "third-visit-preparation": "third-visit-preparation",
    "third-visit-on-foot": "third-visit-on-foot",
    "waiting-beside-sleeping-scholar":
      "waiting-beside-sleeping-scholar-reviewed",
    "liubei-states-his-aspiration": "liubei-states-his-aspiration",
    "longzhong-map-strategy": "longzhong-map-strategy",
    "kongming-leaves-the-fields": "kongming-leaves-the-fields",
    "newye-discuss-southern-threat": "newye-discuss-southern-threat",
    "jiangdong-refuses-hostage": "jiangdong-refuses-hostage",
    "sunyi-murder-and-threat": "sunyi-murder-and-threat",
    "ladyxu-secret-counterplan": "ladyxu-secret-counterplan",
    "ganning-arrives-after-mourning": "ganning-arrives-after-mourning",
    "ganning-proposes-attack": "ganning-proposes-attack",
    "miankou-chain-boats-broken": "miankou-chain-boats-broken",
    "huangzu-falls-outside-gate": "huangzu-falls-outside-gate",
    "ganning-pleads-for-sufei": "ganning-pleads-for-sufei",
    "lingtong-anger-at-feast": "lingtong-anger-at-feast",
    "liubiao-offers-jingzhou-again": "liubiao-offers-jingzhou-again",
    "liuqi-removes-the-stairs": "liuqi-removes-the-stairs",
    "liuqi-appointed-to-jiangxia": "liuqi-appointed-to-jiangxia",
    "xiahou-dun-dismisses-kongming": "xiahou-dun-dismisses-kongming",
    "kongming-borrows-command-seal": "kongming-borrows-command-seal",
    "zhaoyun-lures-xiahou-dun": "zhaoyun-lures-xiahou-dun",
    "bowang-fire-and-supply-loss": "bowang-fire-and-supply-loss",
    "bowang-victory-not-an-end": "bowang-victory-not-an-end",
    "xinye-cannot-hold-long": "xinye-cannot-hold-long",
    "kongrong-dissent-and-cost": "kongrong-dissent-and-cost",
    "liubiao-final-trust": "liubiao-final-trust",
    "liuqi-turned-from-fathers-gate": "liuqi-turned-from-fathers-gate",
    "liuzong-established-in-xiangyang": "liuzong-established-in-xiangyang",
    "liubei-spares-songzhong": "liubei-spares-songzhong",
    "yiji-mourning-letter-and-refusal": "yiji-mourning-letter-and-refusal",
    "xinye-evacuation-and-trap": "xinye-evacuation-and-trap",
    "false-flags-and-hillside-watch": "false-flags-and-hillside-watch",
    "caoren-enters-empty-xinye": "caoren-enters-empty-xinye",
    "baihe-water-and-boling-ambush": "baihe-water-and-boling-ambush",
    "newye-army-crosses-to-fan": "newye-army-crosses-to-fan",
    "xushu-warns-instead-of-persuading": "xushu-warns-instead-of-persuading",
    "civilians-cross-toward-xiangyang": "civilians-cross-toward-xiangyang",
    "weiyan-opens-but-liubei-leaves": "weiyan-opens-but-liubei-leaves-reviewed",
    "liubei-at-liubiao-tomb": "liubei-at-liubiao-tomb",
    "caomao-zhangyun-gain-naval-posts": "caomao-zhangyun-gain-naval-posts",
    "liuzong-sent-away-from-jingzhou": "liuzong-sent-away-from-jingzhou",
    "cao-selects-fast-cavalry": "cao-selects-fast-cavalry",
    "zhaoyun-reaches-zhangfei-bridge": "zhaoyun-reaches-zhangfei-bridge",
    "zhaoyun-returns-adou": "zhaoyun-returns-adou",
    "zhangfei-three-shouts": "zhangfei-three-shouts",
    "broken-bridge-reveals-weakness": "broken-bridge-reveals-weakness",
    "guanyu-appears-near-hanjin": "guanyu-appears-near-hanjin",
    "liuqi-kongming-boats-arrive": "liuqi-kongming-boats-arrive",
    "xiakou-jiangxia-divided-defense": "xiakou-jiangxia-divided-defense",
    "cao-takes-jiangling-and-writes": "cao-takes-jiangling-and-writes",
    "lusu-volunteers-mourning-mission": "lusu-volunteers-mourning-mission",
    "jiangxia-meeting-lusu": "jiangxia-meeting-lusu",
    "kongming-sails-with-lusu": "kongming-sails-with-lusu",
    "chaisang-sees-caos-dispatch": "chaisang-sees-caos-dispatch",
    "lusu-alone-cannot-surrender": "lusu-alone-cannot-surrender",
    "zhangzhao-challenges-recent-defeat": "zhangzhao-challenges-recent-defeat",
    "yufan-buzhi-strength-and-persuasion":
      "yufan-buzhi-strength-and-persuasion",
    "xuezong-luji-lineage-debate": "xuezong-luji-lineage-debate",
    "yanjun-chengbing-learning-and-action":
      "yanjun-chengbing-learning-and-action",
    "huang-gai-ends-word-duel": "huang-gai-ends-word-duel",
    "kongming-provokes-sunquan": "kongming-provokes-sunquan",
    "lusu-brings-sunquan-back": "lusu-brings-sunquan-back",
    "alliance-case-strong-bow-end": "alliance-case-strong-bow-end",
    "surrender-debate-returns-guotai": "surrender-debate-returns-guotai",
    "zhouyu-returns-before-summons": "zhouyu-returns-before-summons",
    "four-parties-call-on-zhouyu": "four-parties-call-on-zhouyu",
    "zhouyu-tests-lusu-and-kongming": "zhouyu-tests-lusu-and-kongming",
    "two-qiaos-provocation": "two-qiaos-provocation",
    "zhouyu-reveals-resistance-intent": "zhouyu-reveals-resistance-intent",
    "zhouyu-four-military-risks": "zhouyu-four-military-risks",
    "sunquan-cuts-the-table": "sunquan-cuts-the-table",
    "zhouyu-night-counts-enemy": "zhouyu-night-counts-enemy",
    "zhouyu-worries-about-kongming": "zhouyu-worries-about-kongming",
    "zhouyu-command-chengpu-respects": "zhouyu-command-chengpu-respects",
    "zhuge-brothers-different-lords": "zhuge-brothers-different-lords",
    "zhouyu-camps-near-sanjiang": "zhouyu-camps-near-sanjiang",
    "grain-raid-not-carried-out": "grain-raid-not-carried-out",
    "liubei-sends-mizhu-from-fankou": "liubei-sends-mizhu-from-fankou",
    "liubei-guanyu-cross-for-meeting": "liubei-guanyu-cross-for-meeting",
    "guanyu-presence-stops-banquet-trap": "guanyu-presence-stops-banquet-trap",
    "kongming-sets-southeast-wind-meeting":
      "kongming-sets-southeast-wind-meeting",
    "sanjiang-first-naval-battle": "sanjiang-first-naval-battle",
    "cai-zhang-build-water-camp": "cai-zhang-build-water-camp",
    "jianggan-visits-old-friend": "jianggan-visits-old-friend",
    "heroes-banquet-silences-jianggan": "heroes-banquet-silences-jianggan",
    "jianggan-steals-planted-letter": "jianggan-steals-planted-letter",
    "cao-kills-naval-commanders-by-mistake":
      "cao-kills-naval-commanders-by-mistake",
    "kongming-sees-through-jianggan-ruse":
      "kongming-sees-through-jianggan-ruse",
    "three-day-arrow-order": "three-day-arrow-order",
    "lusu-lends-covered-boats": "lusu-lends-covered-boats",
    "third-night-fog-departure": "third-night-fog-departure",
    "fog-arrows-on-both-sides": "fog-arrows-on-both-sides",
    "arrows-delivered-before-deadline": "arrows-delivered-before-deadline",
    "shared-fire-plan-in-palms": "shared-fire-plan-in-palms",
    "cai-cousins-feigned-surrender": "cai-cousins-feigned-surrender",
    "huanggai-volunteers-bitter-ruse": "huanggai-volunteers-bitter-ruse",
    "huanggai-public-punishment": "huanggai-public-punishment",
    "lusu-understands-huanggai-ruse": "lusu-understands-huanggai-ruse",
    "kanze-agrees-to-deliver-letter": "kanze-agrees-to-deliver-letter",
    "kanze-fisherman-night-mission": "kanze-fisherman-night-mission",
    "kanze-defends-no-fixed-date": "kanze-defends-no-fixed-date",
    "kanze-confirmed-by-spy-message": "kanze-confirmed-by-spy-message",
    "kanze-ganning-stage-discontent": "kanze-ganning-stage-discontent",
    "blue-flag-signal-in-letter": "blue-flag-signal-in-letter",
    "jianggan-again-brings-opportunity": "jianggan-again-brings-opportunity",
    "jianggan-confined-at-west-hill": "jianggan-confined-at-west-hill",
    "jianggan-finds-pangtong": "jianggan-finds-pangtong",
    "pangtong-tours-cao-camp": "pangtong-tours-cao-camp",
    "pangtong-links-the-warships": "pangtong-links-the-warships",
    "pangtong-asks-protection-proclamation":
      "pangtong-asks-protection-proclamation",
    "xushu-recognizes-pangtong-plan": "xushu-recognizes-pangtong-plan",
    "xushu-rumor-and-departure": "xushu-rumor-and-departure",
    "cao-moonlit-river-banquet": "cao-moonlit-river-banquet",
    "cao-boasts-about-south-and-qiaos": "cao-boasts-about-south-and-qiaos",
    "cao-recites-over-the-river": "cao-recites-over-the-river",
    "liufu-killed-after-warning": "liufu-killed-after-warning",
    "linked-fleet-trains-like-flat-ground":
      "linked-fleet-trains-like-flat-ground",
    "chengyu-warns-fire-cao-trusts-wind": "chengyu-warns-fire-cao-trusts-wind",
    "han-dang-zhoutai-stop-scout-boats": "han-dang-zhoutai-stop-scout-boats",
    "zhouyu-collapses-thinking-of-wind": "zhouyu-collapses-thinking-of-wind",
    "kongming-names-the-missing-wind": "kongming-names-the-missing-wind",
    "seven-stars-altar-on-nanping": "seven-stars-altar-on-nanping",
    "huanggai-prepares-oil-ships": "huanggai-prepares-oil-ships",
    "east-wind-and-zhouyu-pursuit-order": "east-wind-and-zhouyu-pursuit-order",
    "zhaoyun-collects-kongming-from-altar":
      "zhaoyun-collects-kongming-from-altar",
    "zhouyu-deploys-for-the-fire": "zhouyu-deploys-for-the-fire",
    "kongming-returns-and-arranges-ambushes":
      "kongming-returns-and-arranges-ambushes",
    "guanyu-accepts-huarong-command": "guanyu-accepts-huarong-command",
    "cao-waits-for-huanggai-signal": "cao-waits-for-huanggai-signal",
    "caihe-executed-fireboats-depart":
      "caihe-executed-fireboats-depart-reviewed",
    "chengyu-sees-light-boats-too-late": "chengyu-sees-light-boats-too-late",
    "zhangliao-saves-cao-huanggai-falls": "zhangliao-saves-cao-huanggai-falls",
    "handang-rescues-huanggai": "handang-rescues-huanggai",
    "red-cliffs-battle-spreads": "red-cliffs-battle-spreads",
    "wulin-camp-fire-and-land-retreat": "wulin-camp-fire-and-land-retreat",
    "cao-first-laugh-zhaoyun-ambush": "cao-first-laugh-zhaoyun-ambush",
    "cold-rain-and-hungry-soldiers": "cold-rain-and-hungry-soldiers",
    "hulukou-meal-interrupted-by-zhangfei":
      "hulukou-meal-interrupted-by-zhangfei",
    "cao-chooses-smoking-huarong-path": "cao-chooses-smoking-huarong-path",
    "huarong-road-built-by-exhausted-men":
      "huarong-road-built-by-exhausted-men",
    "guanyu-confronts-cao-on-huarong": "guanyu-confronts-cao-on-huarong",
    "guanyu-lets-cao-and-zhangliao-pass": "guanyu-lets-cao-and-zhangliao-pass",
    "cao-reaches-nanjun-and-mourns-guojia":
      "cao-reaches-nanjun-and-mourns-guojia",
    "guanyu-returns-to-face-order": "guanyu-returns-to-face-order",
    "liubei-pleads-for-guanyu": "liubei-pleads-for-guanyu",
    "youjiang-agreement-over-nanjun": "youjiang-agreement-over-nanjun",
    "caoren-saves-niujin-twice": "caoren-saves-niujin-twice",
    "ganning-takes-yiling-then-surrounded":
      "ganning-takes-yiling-then-surrounded",
    "zhouyu-relieves-yiling-cuts-road": "zhouyu-relieves-yiling-cuts-road",
    "caoren-opens-caos-left-behind-plan": "caoren-opens-caos-left-behind-plan",
    "zhouyu-wounded-in-outer-gate": "zhouyu-wounded-in-outer-gate",
    "zhouyu-feigns-death-to-lure-raid": "zhouyu-feigns-death-to-lure-raid",
    "caoren-night-raid-loses-city-road": "caoren-night-raid-loses-city-road",
    "zhaoyun-takes-nanjun-seals-take-jingxiang":
      "zhaoyun-takes-nanjun-seals-take-jingxiang",
    "lusu-keeps-jingzhou-dispute-diplomatic":
      "lusu-keeps-jingzhou-dispute-diplomatic",
    "liuqi-appears-during-land-talks": "liuqi-appears-during-land-talks",
    "maliang-advises-four-southern-commandries":
      "maliang-advises-four-southern-commandries",
    "xingdaorong-chases-the-wrong-banner":
      "xingdaorong-chases-the-wrong-banner",
    "xingdaorong-false-surrender-reversed":
      "xingdaorong-false-surrender-reversed",
    "lingling-submits-zhaoyun-gets-guiyang":
      "lingling-submits-zhaoyun-gets-guiyang",
    "zhaofan-yields-after-chenying-defeat":
      "zhaofan-yields-after-chenying-defeat",
    "zhaoyun-refuses-proposed-marriage": "zhaoyun-refuses-proposed-marriage",
    "chenying-baolong-false-defection": "chenying-baolong-false-defection",
    "guiyang-secured-zhaoyun-stays-focused":
      "guiyang-secured-zhaoyun-stays-focused",
    "zhangfei-wuling-jinxuan-falls": "zhangfei-wuling-jinxuan-falls",
    "guanyu-insists-on-small-force": "guanyu-insists-on-small-force",
    "huangzhong-and-guanyu-first-duels": "huangzhong-and-guanyu-first-duels",
    "guanyu-spares-huangzhong-arrow-repays":
      "guanyu-spares-huangzhong-arrow-repays",
    "weiyan-saves-huangzhong-and-city-yields":
      "weiyan-saves-huangzhong-and-city-yields",
    "liubei-personally-invites-huangzhong":
      "liubei-personally-invites-huangzhong",
    "weiyan-suspicion-and-gongan-name": "weiyan-suspicion-and-gongan-name",
    "sunquan-honors-lusu-at-hefei": "sunquan-honors-lusu-at-hefei",
    "sunquan-nearly-taken-songqian-falls":
      "sunquan-nearly-taken-songqian-falls",
    "taishici-trusts-stablehand-revolt": "taishici-trusts-stablehand-revolt",
    "zhangliao-reverses-revolt-taishici-dies":
      "zhangliao-reverses-revolt-taishici-dies",
    "liuqi-death-reopens-jingzhou-question":
      "liuqi-death-reopens-jingzhou-question",
    "jingzhou-loan-paper-after-liuqi": "jingzhou-loan-paper-after-liuqi",
    "zhouyu-proposes-marriage-hostage-plan":
      "zhouyu-proposes-marriage-hostage-plan",
    "lufan-arranges-liubei-match": "lufan-arranges-liubei-match",
    "three-brocade-bags-for-zhaoyun": "three-brocade-bags-for-zhaoyun",
    "first-bag-makes-marriage-public": "first-bag-makes-marriage-public",
    "wuguotai-rejects-using-daughter": "wuguotai-rejects-using-daughter",
    "jiahua-prepares-hidden-temple-guards":
      "jiahua-prepares-hidden-temple-guards",
    "wuguotai-likes-liubei-at-ganlu": "wuguotai-likes-liubei-at-ganlu",
    "zhaoyun-reveals-temple-ambush": "zhaoyun-reveals-temple-ambush",
    "two-lords-rocks-riding-and-hidden-wishes":
      "two-lords-rocks-riding-and-hidden-wishes",
    "wuguotai-protects-wedding-residence":
      "wuguotai-protects-wedding-residence",
    "sunlady-clears-weapons-after-wedding":
      "sunlady-clears-weapons-after-wedding",
    "zhouyu-soft-captivity-in-luxury": "zhouyu-soft-captivity-in-luxury",
    "second-bag-false-invasion-message": "second-bag-false-invasion-message",
    "sunlady-agrees-to-go-with-liubei": "sunlady-agrees-to-go-with-liubei",
    "new-year-departure-and-chase-orders":
      "new-year-departure-and-chase-orders",
    "third-bag-explains-hostage-plot": "third-bag-explains-hostage-plot",
    "sunlady-rebukes-xusheng-dingfeng": "sunlady-rebukes-xusheng-dingfeng",
    "sunlady-holds-off-four-pursuers": "sunlady-holds-off-four-pursuers",
    "ducal-sword-renews-land-water-chase":
      "ducal-sword-renews-land-water-chase",
    "kongming-waits-with-disguised-ferries":
      "kongming-waits-with-disguised-ferries",
    "zhouyu-chases-into-huangzhou-ambush":
      "zhouyu-chases-into-huangzhou-ambush",
    "after-chase-sunquan-uses-court-mission":
      "after-chase-sunquan-uses-court-mission",
    "tongque-terrace-completed-in-ye": "tongque-terrace-completed-in-ye",
    "archery-prize-robe-contest": "archery-prize-robe-contest",
    "cao-explains-holding-military-power":
      "cao-explains-holding-military-power",
    "huaxin-news-and-caos-counterappointments":
      "huaxin-news-and-caos-counterappointments",
    "liubei-tears-delay-lusu-again": "liubei-tears-delay-lusu-again",
    "zhouyu-offers-false-expedition-to-shu":
      "zhouyu-offers-false-expedition-to-shu",
    "kongming-accepts-but-sees-borrowed-road":
      "kongming-accepts-but-sees-borrowed-road",
    "zhouyu-approaches-without-a-welcome":
      "zhouyu-approaches-without-a-welcome",
    "zhaoyun-exposes-plan-four-sides": "zhaoyun-exposes-plan-four-sides",
    "zhouyu-final-journey-to-baqiu": "zhouyu-final-journey-to-baqiu",
    "zhouyu-last-letter-recommends-lusu": "zhouyu-last-letter-recommends-lusu",
    "kongming-mourns-zhouyu-at-chaisang": "kongming-mourns-zhouyu-at-chaisang",
    "kongming-gives-pangtong-letter": "kongming-gives-pangtong-letter",
    "sunquan-declines-pangtong-lusu-recommends":
      "sunquan-declines-pangtong-lusu-recommends",
    "pangtong-sent-to-leiyang": "pangtong-sent-to-leiyang",
    "pangtong-resolves-leiyang-cases": "pangtong-resolves-leiyang-cases",
    "liubei-welcomes-pangtong-as-strategist":
      "liubei-welcomes-pangtong-as-strategist",
    "cao-summons-mateng-before-southern-war":
      "cao-summons-mateng-before-southern-war",
    "mateng-huangkui-secret-pact": "mateng-huangkui-secret-pact",
    "huangkui-household-secret-leaks": "huangkui-household-secret-leaks",
    "mateng-family-trapped-and-killed": "mateng-family-trapped-and-killed",
    "madai-escapes-as-merchant": "madai-escapes-as-merchant",
    "chenqun-southern-plan-lusu-letter": "chenqun-southern-plan-lusu-letter",
    "kongming-links-western-frontier": "kongming-links-western-frontier",
    "madai-tells-machao-fathers-death": "madai-tells-machao-fathers-death",
    "hansui-refuses-betrayal-changan-surrounded":
      "hansui-refuses-betrayal-changan-surrounded",
    "pangde-hidden-entry-takes-changan": "pangde-hidden-entry-takes-changan",
    "caohong-loses-tongguan-on-ninth-day":
      "caohong-loses-tongguan-on-ninth-day",
    "machao-charges-cao-discards-robe": "machao-charges-cao-discards-robe",
    "caohong-saves-cao-after-near-execution":
      "caohong-saves-cao-after-near-execution",
    "xuhuang-secret-crossing-plan": "xuhuang-secret-crossing-plan",
    "xuchu-protects-crossing-dingfei-distracts":
      "xuchu-protects-crossing-dingfei-distracts",
    "cao-builds-dikes-and-false-front": "cao-builds-dikes-and-false-front",
    "pangde-escapes-pit-saves-hansui": "pangde-escapes-pit-saves-hansui",
    "machao-scouts-trigger-cao-ambush": "machao-scouts-trigger-cao-ambush",
    "wei-bridges-burn-sand-walls-fail": "wei-bridges-burn-sand-walls-fail",
    "lou-zibo-freezing-earthen-wall": "lou-zibo-freezing-earthen-wall",
    "machao-recognizes-tiger-marquis": "machao-recognizes-tiger-marquis",
    "xuchu-shirtless-duel-machao": "xuchu-shirtless-duel-machao",
    "western-bank-camp-forces-peace-talk":
      "western-bank-camp-forces-peace-talk",
    "false-peace-and-old-friends-talk": "false-peace-and-old-friends-talk",
    "smeared-letter-deepens-machao-suspicion":
      "smeared-letter-deepens-machao-suspicion",
    "caohong-hint-turns-suspicion-into-break":
      "caohong-hint-turns-suspicion-into-break",
    "machao-attacks-hansui-cao-closes-in":
      "machao-attacks-hansui-cao-closes-in",
    "pangde-madai-save-machao-at-bridge": "pangde-madai-save-machao-at-bridge",
    "cao-rewards-hansui-explains-campaign":
      "cao-rewards-hansui-explains-campaign",
    "zhanglu-worries-and-eyes-yizhou": "zhanglu-worries-and-eyes-yizhou",
    "liuzhang-seeks-answer-to-zhanglu": "liuzhang-seeks-answer-to-zhanglu",
    "zhangsong-departs-with-hidden-map": "zhangsong-departs-with-hidden-map",
    "caocao-dismisses-zhangsong-first-audience":
      "caocao-dismisses-zhangsong-first-audience",
    "zhangsong-debates-yangxiu-recites-book":
      "zhangsong-debates-yangxiu-recites-book",
    "cao-burns-book-plans-military-display":
      "cao-burns-book-plans-military-display",
    "zhangsong-mocks-defeats-leaves-xu": "zhangsong-mocks-defeats-leaves-xu",
    "zhaoyun-guanyu-welcome-zhangsong": "zhaoyun-guanyu-welcome-zhangsong",
    "liubei-welcomes-lets-zhangsong-speak":
      "liubei-welcomes-lets-zhangsong-speak",
    "zhangsong-presents-map-law-meng-links":
      "zhangsong-presents-map-law-meng-links",
    "zhangsong-fazheng-mengda-plan-invite":
      "zhangsong-fazheng-mengda-plan-invite",
    "huangquan-wanglei-warn-against-invitation":
      "huangquan-wanglei-warn-against-invitation",
    "fazheng-pangtong-argue-for-yizhou": "fazheng-pangtong-argue-for-yizhou",
    "liubei-divides-command-before-shu": "liubei-divides-command-before-shu",
    "liuzhang-rejects-final-remonstrances":
      "liuzhang-rejects-final-remonstrances",
    "two-lius-meet-at-fucheng": "two-lius-meet-at-fucheng",
    "pangtong-proposes-banquet-seizure": "pangtong-proposes-banquet-seizure",
    "liubei-stops-banquet-swords": "liubei-stops-banquet-swords",
    "liubei-stays-at-jiameng": "liubei-stays-at-jiameng",
    "sunquan-secretly-sends-zhoushan": "sunquan-secretly-sends-zhoushan",
    "sunlady-boards-with-adou": "sunlady-boards-with-adou",
    "zhaoyun-leaps-from-fishing-boat": "zhaoyun-leaps-from-fishing-boat",
    "zhaoyun-holds-child-cannot-steer": "zhaoyun-holds-child-cannot-steer",
    "zhangfei-intercepts-at-youjiang": "zhangfei-intercepts-at-youjiang",
    "zhanghong-letter-and-ruxu-fort": "zhanghong-letter-and-ruxu-fort",
    "xunyu-opposes-nine-bestowments": "xunyu-opposes-nine-bestowments",
    "cao-admires-sunquan-ruxu-array": "cao-admires-sunquan-ruxu-array",
    "night-raid-and-cao-dream": "night-raid-and-cao-dream",
    "sunquan-ridge-ambush-checks-cao": "sunquan-ridge-ambush-checks-cao",
    "spring-letter-ends-ruxu-standoff": "spring-letter-ends-ruxu-standoff",
    "zhangzhao-two-letters-divide-west": "zhangzhao-two-letters-divide-west",
    "liubei-requests-troops-grain": "liubei-requests-troops-grain",
    "pangtong-three-plans-middle-chosen": "pangtong-three-plans-middle-chosen",
    "zhangsong-letter-exposed-by-brother":
      "zhangsong-letter-exposed-by-brother",
    "liuzhang-seals-passages": "liuzhang-seals-passages",
    "yanggao-farewell-conceals-blades": "yanggao-farewell-conceals-blades",
    "captured-guards-open-fuguan": "captured-guards-open-fuguan",
    "pangtong-rebukes-victory-joy": "pangtong-rebukes-victory-joy",
    "luocheng-generals-ask-hermit": "luocheng-generals-ask-hermit",
    "huangwei-rivalry-splits-targets": "huangwei-rivalry-splits-targets",
    "weiyan-changes-road-before-dawn": "weiyan-changes-road-before-dawn",
    "huangzhong-arrow-rescues-weiyan": "huangzhong-arrow-rescues-weiyan",
    "weiyan-captures-lengbao-liubei-releases":
      "weiyan-captures-lengbao-liubei-releases",
    "lengbao-plans-flood-jiameng-guarded":
      "lengbao-plans-flood-jiameng-guarded",
    "pangtong-strange-visitor-fazheng-recognizes":
      "pangtong-strange-visitor-fazheng-recognizes",
    "pengyang-warns-of-fu-river": "pengyang-warns-of-fu-river",
    "lengbao-caught-before-flood": "lengbao-caught-before-flood",
    "pangtong-dismisses-warning-as-rivalry":
      "pangtong-dismisses-warning-as-rivalry",
    "two-roads-and-white-horse-exchange": "two-roads-and-white-horse-exchange",
    "zhangren-ambushes-white-horse": "zhangren-ambushes-white-horse",
    "huangzhong-extracts-weiyan-retreat": "huangzhong-extracts-weiyan-retreat",
    "liubei-mourns-sends-guanping": "liubei-mourns-sends-guanping",
    "kongming-sees-star-then-receives-letter":
      "kongming-sees-star-then-receives-letter",
    "jingzhou-seal-north-resist-east-peace":
      "jingzhou-seal-north-resist-east-peace",
    "kongming-dispatches-water-and-land": "kongming-dispatches-water-and-land",
    "yanyan-holds-bajun-zhangfei-provokes":
      "yanyan-holds-bajun-zhangfei-provokes",
    "false-zhangfei-lures-baggage-ambush":
      "false-zhangfei-lures-baggage-ambush",
    "zhangfei-unbinds-yanyan": "zhangfei-unbinds-yanyan",
    "yanyan-opens-route-for-zhangfei": "yanyan-opens-route-for-zhangfei",
    "liubei-night-raid-then-siege": "liubei-night-raid-then-siege",
    "zhangfei-yanyan-rescue-liubei": "zhangfei-yanyan-rescue-liubei",
    "wulan-leitong-surrender-after-pincer":
      "wulan-leitong-surrender-after-pincer",
    "zhaoyun-captures-wuyi-saves-zhangfei":
      "zhaoyun-captures-wuyi-saves-zhangfei",
    "kongming-surveys-golden-goose-bridge":
      "kongming-surveys-golden-goose-bridge",
    "zhangren-crosses-bridge-trap": "zhangren-crosses-bridge-trap",
    "reeds-and-mountain-capture-zhangren":
      "reeds-and-mountain-capture-zhangren",
    "zhangren-refuses-then-zhangyi-opens":
      "zhangren-refuses-then-zhangyi-opens",
    "settle-districts-and-ask-liuzhang-submit":
      "settle-districts-and-ask-liuzhang-submit",
    "mianzhu-defence-hanzhong-appeal": "mianzhu-defence-hanzhong-appeal",
    "machao-takes-jicheng-kills-weikang": "machao-takes-jicheng-kills-weikang",
    "yangfu-allies-with-jiangxu-and-wang":
      "yangfu-allies-with-jiangxu-and-wang",
    "machao-surrounded-jicheng-closed": "machao-surrounded-jicheng-closed",
    "licheng-reprisals-yangfu-survives": "licheng-reprisals-yangfu-survives",
    "machao-refuge-hanzhong-marriage-blocked":
      "machao-refuge-hanzhong-marriage-blocked",
    "huangquan-promises-land-to-zhanglu": "huangquan-promises-land-to-zhanglu",
    "machao-accepts-jiameng-mission": "machao-accepts-jiameng-mission",
    "huangzhong-lures-liyan-mianzhu": "huangzhong-lures-liyan-mianzhu",
    "zhangfei-provoked-to-face-machao": "zhangfei-provoked-to-face-machao",
    "weiyan-mistakes-madai-gets-rescued": "weiyan-mistakes-madai-gets-rescued",
    "liubei-waits-till-machao-weary": "liubei-waits-till-machao-weary",
    "torches-light-zhangfei-machao-duel": "torches-light-zhangfei-machao-duel",
    "kongming-buys-yangsong-with-sunqian":
      "kongming-buys-yangsong-with-sunqian",
    "yangsong-closes-machao-return-road": "yangsong-closes-machao-return-road",
    "lihui-enters-camp-dispels-threat": "lihui-enters-camp-dispels-threat",
    "machao-dismisses-guards-joins-liubei":
      "machao-dismisses-guards-joins-liubei",
    "zhaoyun-victory-machao-offers-chengdu":
      "zhaoyun-victory-machao-offers-chengdu",
    "machao-at-chengdu-liuzhang-chooses-people":
      "machao-at-chengdu-liuzhang-chooses-people",
    "jian-yong-rebuked-liuzhang-yields-seals":
      "jian-yong-rebuked-liuzhang-yields-seals",
    "liubei-recruits-dissenters-sends-liuzhang":
      "liubei-recruits-dissenters-sends-liuzhang",
    "zhaoyun-returns-homes-law-debate": "zhaoyun-returns-homes-law-debate",
    "letter-keeps-guanyu-at-jingzhou": "letter-keeps-guanyu-at-jingzhou",
    "zhugejin-family-plan-and-chengdu": "zhugejin-family-plan-and-chengdu",
    "three-commandery-promise-not-transfer":
      "three-commandery-promise-not-transfer",
    "jin-returns-officials-driven-back": "jin-returns-officials-driven-back",
    "lusu-invites-at-lukou-with-ambush": "lusu-invites-at-lukou-with-ambush",
    "guanyu-promises-but-prepares-red-flag":
      "guanyu-promises-but-prepares-red-flag",
    "green-robed-guanyu-arrives-lukou": "green-robed-guanyu-arrives-lukou",
    "lusu-guanyu-debate-jingzhou-claim": "lusu-guanyu-debate-jingzhou-claim",
    "red-flag-and-held-hand-escape": "red-flag-and-held-hand-escape",
    "wu-redeploys-cao-heeds-fugan": "wu-redeploys-cao-heeds-fugan",
    "xunyou-opposes-kingship-dies": "xunyou-opposes-kingship-dies",
    "empress-fu-entrusts-mushun-letter": "empress-fu-entrusts-mushun-letter",
    "hat-betrays-letter-and-arrest": "hat-betrays-letter-and-arrest",
    "huaxin-breaks-wall-and-guan-ning-aside":
      "huaxin-breaks-wall-and-guan-ning-aside",
    "empress-fu-parting-and-cao-empress": "empress-fu-parting-and-cao-empress",
    "xuchu-blocks-caoren-hanzhong-chosen":
      "xuchu-blocks-caoren-hanzhong-chosen",
    "yangping-defenders-raid-tired-vanguard":
      "yangping-defenders-raid-tired-vanguard",
    "cao-scouting-saved-plans-false-retreat":
      "cao-scouting-saved-plans-false-retreat",
    "fog-wrong-turn-opens-yangping": "fog-wrong-turn-opens-yangping",
    "yangren-dies-pangde-called": "yangren-dies-pangde-called",
    "cao-orders-slow-duels-for-pangde": "cao-orders-slow-duels-for-pangde",
    "false-camp-win-smuggles-gold-armour":
      "false-camp-win-smuggles-gold-armour",
    "pangde-pit-capture-and-release": "pangde-pit-capture-and-release",
    "zhanglu-seals-granaries-leaves-city":
      "zhanglu-seals-granaries-leaves-city",
    "yangsong-shuts-zhanglu-out": "yangsong-shuts-zhanglu-out",
    "cao-stops-short-of-shu": "cao-stops-short-of-shu",
    "yiji-offers-three-commandries-for-hefei":
      "yiji-offers-three-commandries-for-hefei",
    "lumeng-ganning-seize-wan-city": "lumeng-ganning-seize-wan-city",
    "lumeng-stands-between-ganning-lingtong":
      "lumeng-stands-between-ganning-lingtong",
    "zhangliao-lidian-set-aside-grudge": "zhangliao-lidian-set-aside-grudge",
    "sunquan-leaps-broken-xiaoshi-bridge":
      "sunquan-leaps-broken-xiaoshi-bridge",
    "lingtong-swims-out-cao-redeploys-east":
      "lingtong-swims-out-cao-redeploys-east",
    "lingtong-probes-ganning-promises-hundred":
      "lingtong-probes-ganning-promises-hundred",
    "ganning-white-feathers-night-raid": "ganning-white-feathers-night-raid",
    "hundred-return-sunquan-rewards": "hundred-return-sunquan-rewards",
    "ganning-arrow-saves-lingtong": "ganning-arrow-saves-lingtong",
    "dongxi-stays-aboard-overturning-ship":
      "dongxi-stays-aboard-overturning-ship",
    "zhoutai-repeatedly-finds-sunquan": "zhoutai-repeatedly-finds-sunquan",
    "zhoutai-rescues-xusheng-luxun-arrives":
      "zhoutai-rescues-xusheng-luxun-arrives",
    "sunquan-mourns-and-honors-zhoutai": "sunquan-mourns-and-honors-zhoutai",
    "bu-zhi-negotiates-peace": "bu-zhi-negotiates-peace",
    "cuiyan-opposes-cao-kingship": "cuiyan-opposes-cao-kingship",
    "cao-becomes-king-heir-dispute": "cao-becomes-king-heir-dispute",
    "jiaxu-old-families-settle-heir": "jiaxu-old-families-settle-heir",
    "zuoci-carries-citrus-hollow-shells": "zuoci-carries-citrus-hollow-shells",
    "zuoci-refuses-power-captivity-fails":
      "zuoci-refuses-power-captivity-fails",
    "banquet-miracles-cup-to-dove": "banquet-miracles-cup-to-dove",
    "pursuit-sheep-and-many-zuoci": "pursuit-sheep-and-many-zuoci",
    "cao-falls-ill-xuzhi-recommends-guanlu":
      "cao-falls-ill-xuzhi-recommends-guanlu",
    "guanlu-young-debater-and-karma-tales":
      "guanlu-young-debater-and-karma-tales",
    "guanlu-covered-box-and-lost-ox-tales":
      "guanlu-covered-box-and-lost-ox-tales",
    "zhaoyan-seeks-life-from-two-stars": "zhaoyan-seeks-life-from-two-stars",
    "guanlu-at-ye-predicts-dingjun": "guanlu-at-ye-predicts-dingjun",
    "guanlu-declines-office-fire-warning":
      "guanlu-declines-office-fire-warning",
    "cao-delegates-xudu-watch-five-plot": "cao-delegates-xudu-watch-five-plot",
    "jinyi-tested-joins-two-ji-brothers": "jinyi-tested-joins-two-ji-brothers",
    "lantern-night-uprising-wangbi-hit": "lantern-night-uprising-wangbi-hit",
    "wife-question-exposes-jinyi": "wife-question-exposes-jinyi",
    "xiahou-dun-suppresses-five-families":
      "xiahou-dun-suppresses-five-families",
    "red-white-flags-punish-rescuers": "red-white-flags-punish-rescuers",
    "renkui-falls-machao-holds-cao-hong-withdraws":
      "renkui-falls-machao-holds-cao-hong-withdraws",
    "zhanghe-volunteers-against-baxi": "zhanghe-volunteers-against-baxi",
    "zhangfei-leitong-break-zhanghe-first":
      "zhangfei-leitong-break-zhanghe-first",
    "wine-appears-careless-kongming-sees-plan":
      "wine-appears-careless-kongming-sees-plan",
    "straw-zhangfei-night-camp-trap": "straw-zhangfei-night-camp-trap",
    "zhanghe-kills-leitong-fails-lure-zhangfei":
      "zhanghe-kills-leitong-fails-lure-zhangfei",
    "fire-carts-block-hidden-force": "fire-carts-block-hidden-force",
    "returning-civilians-reveal-wakou-backpath":
      "returning-civilians-reveal-wakou-backpath",
    "five-hundred-around-wakou-zhanghe-escapes":
      "five-hundred-around-wakou-zhanghe-escapes",
    "guohuai-saves-zhanghe-jiameng-threat":
      "guohuai-saves-zhanghe-jiameng-threat",
    "huangzhong-yanyan-answer-age-doubt": "huangzhong-yanyan-answer-age-doubt",
    "elder-generals-first-pincer-victory":
      "elder-generals-first-pincer-victory",
    "hanhao-xiahoushang-arrive-tiandang-plan":
      "hanhao-xiahoushang-arrive-tiandang-plan",
    "huangzhong-repeated-retreat-enemy-arrogant":
      "huangzhong-repeated-retreat-enemy-arrogant",
    "night-counterstroke-recovers-camps": "night-counterstroke-recovers-camps",
    "tiandang-front-attack-rear-fire": "tiandang-front-attack-rear-fire",
    "liubei-marches-hanzhong-huangzhong-volunteers":
      "liubei-marches-hanzhong-huangzhong-volunteers",
    "fazheng-supervises-zhaoyun-backs-up":
      "fazheng-supervises-zhaoyun-backs-up",
    "cao-marches-west-visits-caiyan": "cao-marches-west-visits-caiyan",
    "yangxiu-solves-caoe-inscription-riddle":
      "yangxiu-solves-caoe-inscription-riddle",
    "cao-letter-urges-xiahoyuan-balance": "cao-letter-urges-xiahoyuan-balance",
    "chenshi-captured-step-camps-catch-shang":
      "chenshi-captured-step-camps-catch-shang",
    "prisoner-exchange-arrow-and-distant-flags":
      "prisoner-exchange-arrow-and-distant-flags",
    "huangzhong-takes-facing-height": "huangzhong-takes-facing-height",
    "white-wait-red-charge-xiahoyuan-falls":
      "white-wait-red-charge-xiahoyuan-falls",
    "dingjun-captured-cao-reinterprets-prophecy":
      "dingjun-captured-cao-reinterprets-prophecy",
    "cao-moves-grain-huangzhao-draw-lots":
      "cao-moves-grain-huangzhao-draw-lots",
    "huangzhong-grain-raid-surrounded": "huangzhong-grain-raid-surrounded",
    "zhaoyun-keeps-noon-promise-rescues-two":
      "zhaoyun-keeps-noon-promise-rescues-two",
    "zhaoyun-open-gate-hidden-bows": "zhaoyun-open-gate-hidden-bows",
    "grain-fire-and-tiger-might-praise": "grain-fire-and-tiger-might-praise",
    "wangping-questions-backwater-analogy":
      "wangping-questions-backwater-analogy",
    "xuhuang-defeated-wangping-switches": "xuhuang-defeated-wangping-switches",
    "night-drums-unsettle-cao-three-days":
      "night-drums-unsettle-cao-three-days",
    "liubei-backs-river-abandons-supplies":
      "liubei-backs-river-abandons-supplies",
    "ambush-pushes-cao-nanzheng-already-lost":
      "ambush-pushes-cao-nanzheng-already-lost",
    "yangping-grain-paths-cut": "yangping-grain-paths-cut",
    "xuchu-drunk-escort-loses-convoy": "xuchu-drunk-escort-loses-convoy",
    "caocao-loses-yangping-caozhang-arrives":
      "caocao-loses-yangping-caozhang-arrives",
    "caozhang-northern-deeds-and-renewed-battle":
      "caozhang-northern-deeds-and-renewed-battle",
    "chicken-ribs-password-yangxiu-packs":
      "chicken-ribs-password-yangxiu-packs",
    "yangxiu-condemned-old-riddles-recalled":
      "yangxiu-condemned-old-riddles-recalled",
    "yangxiu-succession-intrigue-retrospective":
      "yangxiu-succession-intrigue-retrospective",
    "cao-orders-advance-weiyan-pangde-fight":
      "cao-orders-advance-weiyan-pangde-fight",
    "weiyan-arrow-cao-hurt-pangde-guards":
      "weiyan-arrow-cao-hurt-pangde-guards",
    "cao-retrieves-yangxiu-orders-retreat":
      "cao-retrieves-yangxiu-orders-retreat",
    "cao-escapes-xiegu-to-capital-region":
      "cao-escapes-xiegu-to-capital-region",
    "shangyong-yields-liubei-refuses-emperor":
      "shangyong-yields-liubei-refuses-emperor",
    "miangyang-crowning-hanzhong-king": "miangyang-crowning-hanzhong-king",
    "liubei-memorial-reaches-cao-at-ye": "liubei-memorial-reaches-cao-at-ye",
    "manchong-offers-wu-two-front-alliance":
      "manchong-offers-wu-two-front-alliance",
    "zhugejin-marriage-rejected": "zhugejin-marriage-rejected",
    "buzhi-wants-cao-first-liubei-orders-fan":
      "buzhi-wants-cao-first-liubei-orders-fan",
    "feishi-persuades-guanyu-accept-rank":
      "feishi-persuades-guanyu-accept-rank",
    "drunken-vanguard-fire-posts-mifang-fu":
      "drunken-vanguard-fire-posts-mifang-fu-reviewed",
    "liaohua-new-vanguard-dream-and-commission":
      "liaohua-new-vanguard-dream-and-commission",
    "caoren-leaves-fan-falls-for-retreat":
      "caoren-leaves-fan-falls-for-retreat",
    "xiangyang-taken-beacon-warning": "xiangyang-taken-beacon-warning",
    "wangfu-doubts-rear-appointments": "wangfu-doubts-rear-appointments",
    "luchang-fails-half-crossing-fan-seeks-help":
      "luchang-fails-half-crossing-fan-seeks-help",
    "pangde-vanguard-questioned-by-ties": "pangde-vanguard-questioned-by-ties",
    "pangde-coffin-farewell-and-caution": "pangde-coffin-farewell-and-caution",
    "guanping-fights-pangde-evenly": "guanping-fights-pangde-evenly-reviewed",
    "guanyu-pangde-hundred-rounds-respect":
      "guanyu-pangde-hundred-rounds-respect",
    "pangde-feigns-drag-blade-shoots": "pangde-feigns-drag-blade-shoots",
    "yujin-envy-blocks-pursuit-and-moves":
      "yujin-envy-blocks-pursuit-and-moves",
    "guanyu-surveys-zengkou-prepares-boats":
      "guanyu-surveys-zengkou-prepares-boats",
    "night-flood-yujin-surrenders": "night-flood-yujin-surrenders",
    "pangde-holds-dike-kills-surrenderers":
      "pangde-holds-dike-kills-surrenderers",
    "zhou-cang-captures-pangde-in-water": "zhou-cang-captures-pangde-in-water",
    "yujin-jailed-pangde-executed": "yujin-jailed-pangde-executed",
    "manchong-holds-fan-until-water-recedes":
      "manchong-holds-fan-until-water-recedes",
    "guanxing-carries-merit-guanyu-right-arm":
      "guanxing-carries-merit-guanyu-right-arm",
    "guanyu-refuses-retreat-doctor-arrives":
      "guanyu-refuses-retreat-doctor-arrives",
    "huatuo-treatment-chess-composure": "huatuo-treatment-chess-composure",
    "healed-yet-needs-care-huatuo-declines-gold":
      "healed-yet-needs-care-huatuo-declines-gold",
    "cao-rejects-capital-move-sends-xuhuang":
      "cao-rejects-capital-move-sends-xuhuang",
    "lumeng-prefers-jingzhou-to-xuzhou": "lumeng-prefers-jingzhou-to-xuzhou",
    "beacons-block-lumeng-feigns-ill-luxun-sees":
      "beacons-block-lumeng-feigns-ill-luxun-sees",
    "luxun-replaces-sends-humble-gifts": "luxun-replaces-sends-humble-gifts",
    "guanyu-accepts-praise-removes-defenders":
      "guanyu-accepts-praise-removes-defenders",
    "single-command-white-clothed-merchants":
      "single-command-white-clothed-merchants",
    "beacons-captured-old-guards-open-city":
      "beacons-captured-old-guards-open-city",
    "strict-protection-and-palm-hat-execution":
      "strict-protection-and-palm-hat-execution",
    "yu-fan-talks-fu-shiren-into-surrender":
      "yu-fan-talks-fu-shiren-into-surrender",
    "fu-shiren-sent-to-nanjun": "fu-shiren-sent-to-nanjun",
    "fu-shiren-kills-envoy-mifang-yields":
      "fu-shiren-kills-envoy-mifang-yields",
    "dongzhao-exposes-wu-letter-relieves-fan":
      "dongzhao-exposes-wu-letter-relieves-fan",
    "false-xuhuang-banner-yancheng-flanked":
      "false-xuhuang-banner-yancheng-flanked",
    "first-camp-decoy-four-mounds-lost": "first-camp-decoy-four-mounds-lost",
    "old-friends-talk-xuhuang-attacks": "old-friends-talk-xuhuang-attacks",
    "caoren-sallies-rear-loss-confirmed": "caoren-sallies-rear-loss-confirmed",
    "beacon-failure-explained-rescue-dispatched":
      "beacon-failure-explained-rescue-dispatched",
    "xuhuang-praised-at-mopi": "xuhuang-praised-at-mopi",
    "lumeng-family-welfare-letters-undercut-war":
      "lumeng-family-welfare-letters-undercut-war",
    "jiangqin-lures-and-local-families-call":
      "jiangqin-lures-and-local-families-call",
    "guanping-liaohua-rescue-enter-maicheng":
      "guanping-liaohua-rescue-enter-maicheng",
    "liaohua-breaks-out-shangyong-denied":
      "liaohua-breaks-out-shangyong-denied",
    "zhugejin-fails-maicheng-surrender": "zhugejin-fails-maicheng-surrender",
    "lumeng-leaves-north-gate-traps-linju":
      "lumeng-leaves-north-gate-traps-linju",
    "guanyu-chooses-small-road-zhaolei-falls":
      "guanyu-chooses-small-road-zhaolei-falls",
    "mazhong-captures-father-son": "mazhong-captures-father-son",
    "sunquan-heeds-zuoxian-father-son-killed":
      "sunquan-heeds-zuoxian-father-son-killed",
    "maicheng-guards-learn-death-city-falls":
      "maicheng-guards-learn-death-city-falls",
    "yuquan-pujing-asks-about-other-heads":
      "yuquan-pujing-asks-about-other-heads",
    "wu-banquet-lumeng-possessed-and-dies":
      "wu-banquet-lumeng-possessed-and-dies",
    "zhangzhao-plans-shift-blame-to-cao": "zhangzhao-plans-shift-blame-to-cao",
    "sima-yi-counters-with-honorable-burial":
      "sima-yi-counters-with-honorable-burial",
    "liubei-marries-wu-lady": "liubei-marries-wu-lady",
    "victory-news-calms-early-jingzhou-warning":
      "victory-news-calms-early-jingzhou-warning-reviewed",
    "liubei-dream-concealed-death-rumor": "liubei-dream-concealed-death-rumor",
    "rescue-messengers-arrive-too-late": "rescue-messengers-arrive-too-late",
    "liubei-mourns-kongming-delays-revenge":
      "liubei-mourns-kongming-delays-revenge",
    "cao-new-palace-pear-tree-refusal": "cao-new-palace-pear-tree-refusal",
    "tree-spirit-dream-headache-huaxin-tales":
      "tree-spirit-dream-headache-huaxin-tales",
    "huatuo-proposal-cao-suspects-revenge":
      "huatuo-proposal-cao-suspects-revenge",
    "wu-jailer-receives-qingnang-book": "wu-jailer-receives-qingnang-book",
    "qingnang-burns-wife-fears-same-fate":
      "qingnang-burns-wife-fears-same-fate",
    "sunquan-urges-emperor-cao-chooses-wenwang":
      "sunquan-urges-emperor-cao-chooses-wenwang",
    "three-horses-dream-and-dead-accusers":
      "three-horses-dream-and-dead-accusers",
    "xiahou-dun-falls-ill-cao-entrusts-cao-pi":
      "xiahou-dun-falls-ill-cao-entrusts-cao-pi",
    "cao-last-household-orders-dies": "cao-last-household-orders-dies",
    "bier-goes-ye-officials-urge-succession":
      "bier-goes-ye-officials-urge-succession",
    "huaxin-brings-forced-edict-cao-pi-king":
      "huaxin-brings-forced-edict-cao-pi-king",
    "caozhang-arrival-troubles-new-king": "caozhang-arrival-troubles-new-king",
    "jiakui-meets-caozhang-mourning-not-contest":
      "jiakui-meets-caozhang-mourning-not-contest",
    "yujin-sees-humiliating-tomb-mural": "yujin-sees-humiliating-tomb-mural",
    "caoxiong-dies-caozhi-party-seized": "caoxiong-dies-caozhi-party-seized",
    "bian-lady-pleads-huaxin-tests-talent":
      "bian-lady-pleads-huaxin-tests-talent-reviewed",
    "caozhi-seven-steps-bulls-poem": "caozhi-seven-steps-bulls-poem",
    "same-root-beans-immediate-poem-spares-zhi":
      "same-root-beans-immediate-poem-spares-zhi",
    "liubei-targets-rescue-refusal-splits-command":
      "liubei-targets-rescue-refusal-splits-command",
    "pengyang-letter-caught-machao-tests":
      "pengyang-letter-caught-machao-tests",
    "mengda-defects-with-self-justifying-memorial":
      "mengda-defects-with-self-justifying-memorial",
    "liufeng-ordered-to-fight-refuses-defection":
      "liufeng-ordered-to-fight-refuses-defection",
    "liufeng-ambushed-shangyong-fangling-close":
      "liufeng-ambushed-shangyong-fangling-close",
    "liubei-executes-liufeng-later-regrets":
      "liubei-executes-liufeng-later-regrets",
    "cao-pi-tour-xiahoudun-dies-abdication-proposed":
      "cao-pi-tour-xiahoudun-dies-abdication-proposed",
    "han-emperor-rejects-portent-abdication":
      "han-emperor-rejects-portent-abdication",
    "empress-cao-denounces-brother-usurpation":
      "empress-cao-denounces-brother-usurpation",
    "huaxin-grabs-robe-zubi-guards-seal": "huaxin-grabs-robe-zubi-guards-seal",
    "first-edict-and-staged-refusal": "first-edict-and-staged-refusal",
    "second-edict-jiaxu-demands-public-platform":
      "second-edict-jiaxu-demands-public-platform",
    "fanyang-abdication-cao-pi-emperor": "fanyang-abdication-cao-pi-emperor",
    "shanyang-duke-sent-away": "shanyang-duke-sent-away",
    "wind-interrupts-cao-pi-moves-luoyang":
      "wind-interrupts-cao-pi-moves-luoyang",
    "chengdu-believes-false-emperor-death":
      "chengdu-believes-false-emperor-death",
    "liubei-refuses-imperial-title": "liubei-refuses-imperial-title",
    "kongming-feigns-ill-gains-consent": "kongming-feigns-ill-gains-consent",
    "wudan-altar-liubei-han-emperor": "wudan-altar-liubei-han-emperor",
    "zhaoyun-objects-first-decree-war-wu":
      "zhaoyun-objects-first-decree-war-wu",
    "zhaoyun-argues-public-before-private":
      "zhaoyun-argues-public-before-private",
    "zhangfei-grief-presses-liubei-warning":
      "zhangfei-grief-presses-liubei-warning",
    "qinmi-jailed-kongming-memorial-rejected":
      "qinmi-jailed-kongming-memorial-rejected",
    "campaign-assignments-keep-rear-covered":
      "campaign-assignments-keep-rear-covered",
    "three-day-white-armour-order-backfires":
      "three-day-white-armour-order-backfires",
    "sleeping-zhangfei-killed-assassins-flee":
      "sleeping-zhangfei-killed-assassins-flee",
    "zhangbao-brings-fathers-death": "zhangbao-brings-fathers-death",
    "guanxing-arrives-liyi-cryptic-drawings":
      "guanxing-arrives-liyi-cryptic-drawings",
    "young-heirs-compete-with-bows": "young-heirs-compete-with-bows",
    "liubei-stops-duel-break-arrow-oath": "liubei-stops-duel-break-arrow-oath",
    "sunquan-accepts-killers-sends-jin": "sunquan-accepts-killers-sends-jin",
    "zhugejin-at-baidicheng-offers-peace":
      "zhugejin-at-baidicheng-offers-peace",
    "sunquan-trusts-jin-zhaozi-volunteers":
      "sunquan-trusts-jin-zhaozi-volunteers",
    "zhaozi-wu-envoy-dignity-in-wei": "zhaozi-wu-envoy-dignity-in-wei",
    "liuye-advises-strike-wu-cao-pi-waits":
      "liuye-advises-strike-wu-cao-pi-waits",
    "xingzhen-arrogance-zhangzhao-xusheng-resist":
      "xingzhen-arrogance-zhangzhao-xusheng-resist",
    "sunhuan-zhuran-deploy-yidu": "sunhuan-zhuran-deploy-yidu",
    "young-heirs-save-each-other-first-day":
      "young-heirs-save-each-other-first-day",
    "second-day-victory-tanxiong-captured":
      "second-day-victory-tanxiong-captured",
    "wuban-false-deserters-bait-zhuran": "wuban-false-deserters-bait-zhuran",
    "night-raid-cuiyu-seized-sunhuan-yiling":
      "night-raid-cuiyu-seized-sunhuan-yiling",
    "han-dang-relief-and-liubei-underestimates":
      "han-dang-relief-and-liubei-underestimates",
    "huangzhong-reported-defection-really-challenge":
      "huangzhong-reported-defection-really-challenge",
    "huangzhong-claims-not-old-wins-first":
      "huangzhong-claims-not-old-wins-first",
    "huangzhong-pursues-ambush-dies": "huangzhong-pursues-ambush-dies",
    "liubei-eight-prongs-huangquan-water":
      "liubei-eight-prongs-huangquan-water",
    "ganning-sick-falls-to-shamoke": "ganning-sick-falls-to-shamoke",
    "guanxing-lost-finds-fathers-image": "guanxing-lost-finds-fathers-image",
    "pangzhang-enters-ghost-guanxing-recovers-blade":
      "pangzhang-enters-ghost-guanxing-recovers-blade",
    "mifang-fu-kill-mazhong-fail-plea": "mifang-fu-kill-mazhong-fail-plea",
    "wu-returns-fan-zhang-liubei-still-refuses":
      "wu-returns-fan-zhang-liubei-still-refuses",
    "kanze-backs-luxun-public-command": "kanze-backs-luxun-public-command",
    "old-generals-dislike-patient-defence":
      "old-generals-dislike-patient-defence",
    "liubei-underestimates-luxun-waits-terrain":
      "liubei-underestimates-luxun-waits-terrain",
    "summer-heat-pushes-woodland-camps": "summer-heat-pushes-woodland-camps",
    "wuban-weak-camp-liubei-hidden-ma-map":
      "wuban-weak-camp-liubei-hidden-ma-map",
    "luxun-sees-wuban-decoy-waits-fatigue":
      "luxun-sees-wuban-decoy-waits-fatigue",
    "wu-ready-cao-pi-plans-three-prongs": "wu-ready-cao-pi-plans-three-prongs",
    "kongming-sees-map-predicts-fire": "kongming-sees-map-predicts-fire",
    "chunyudan-probes-and-loses-as-planned":
      "chunyudan-probes-and-loses-as-planned",
    "coordinated-fire-spreads-between-camps":
      "coordinated-fire-spreads-between-camps",
    "zhangbao-futong-guard-maanshan": "zhangbao-futong-guard-maanshan",
    "zhaoyun-from-jiangzhou-saves-white-emperor":
      "zhaoyun-from-jiangzhou-saves-white-emperor",
    "futong-chengji-zhangnan-fengxi-fall":
      "futong-chengji-zhangnan-fengxi-fall",
    "shamoke-dies-du-liu-surrender": "shamoke-dies-du-liu-surrender",
    "sunlady-hears-false-death-dies": "sunlady-hears-false-death-dies",
    "luxun-stops-at-yufupu-stone-array": "luxun-stops-at-yufupu-stone-array",
    "huangchengyan-guides-out-life-gate": "huangchengyan-guides-out-life-gate",
    "luxun-withdraws-for-wei-threat-confirmed":
      "luxun-withdraws-for-wei-threat-confirmed",
    "huangquan-cut-off-trust-between-former-allies":
      "huangquan-cut-off-trust-between-former-allies",
    "cao-pi-insists-attack-after-wu-victory":
      "cao-pi-insists-attack-after-wu-victory",
    "zhuhuan-wins-ruxu-three-wei-routes-fail":
      "zhuhuan-wins-ruxu-three-wei-routes-fail",
    "liubei-dreams-brothers-summons-ministers":
      "liubei-dreams-brothers-summons-ministers",
    "ma-su-warning-and-last-written-edict":
      "ma-su-warning-and-last-written-edict",
    "trust-children-as-father-zhaoyun-charge":
      "trust-children-as-father-zhaoyun-charge",
    "bier-returns-chengdu-liushan-jianxing":
      "bier-returns-chengdu-liushan-jianxing",
    "sima-yi-plans-five-fronts-not-single-force":
      "sima-yi-plans-five-fronts-not-single-force",
    "new-empress-border-alarm-closed-office":
      "new-empress-border-alarm-closed-office",
    "liushan-finds-kongming-thinking-by-pond":
      "liushan-finds-kongming-thinking-by-pond",
    "four-fronts-contained-wu-needs-envoy":
      "four-fronts-contained-wu-needs-envoy",
    "dengzhi-shares-alliance-plan-chosen":
      "dengzhi-shares-alliance-plan-chosen",
    "wu-delays-wei-four-fronts-fail": "wu-delays-wei-four-fronts-fail",
    "dengzhi-walks-past-oil-cauldron": "dengzhi-walks-past-oil-cauldron",
    "dengzhi-explains-mutual-danger-wu-consents":
      "dengzhi-explains-mutual-danger-wu-consents",
    "zhangwen-reciprocal-mission-chengdu":
      "zhangwen-reciprocal-mission-chengdu",
    "qinmi-heaven-debate-kongming-calms": "qinmi-heaven-debate-kongming-calms",
    "dengzhi-second-wu-mission-honest-future":
      "dengzhi-second-wu-mission-honest-future",
    "cao-pi-rejects-xinpi-builds-fleet": "cao-pi-rejects-xinpi-builds-fleet",
    "xusheng-new-command-covers-riverbank":
      "xusheng-new-command-covers-riverbank",
    "sunshao-defies-order-xusheng-sends-backup":
      "sunshao-defies-order-xusheng-sends-backup",
    "cao-pi-sees-empty-south-bank-at-night":
      "cao-pi-sees-empty-south-bank-at-night",
    "reed-men-false-walls-and-storm": "reed-men-false-walls-and-storm",
    "zhaoyun-report-prompts-retreat-sunshao-ambush":
      "zhaoyun-report-prompts-retreat-sunshao-ambush",
    "dingfeng-fireboat-strike-zhangliao-dies":
      "dingfeng-fireboat-strike-zhangliao-dies",
    "zhaoyun-recalled-for-southern-rebellion":
      "zhaoyun-recalled-for-southern-rebellion",
    "chengdu-harvest-southern-expedition-means":
      "chengdu-harvest-southern-expedition-means",
    "kongming-decides-personal-southern-command":
      "kongming-decides-personal-southern-command",
    "guansuo-joins-southern-column": "guansuo-joins-southern-column",
    "ehuan-captured-and-generously-released":
      "ehuan-captured-and-generously-released",
    "separated-captives-seed-gaoding-rumor":
      "separated-captives-seed-gaoding-rumor",
    "forged-message-turns-gaoding-against-yongkai":
      "forged-message-turns-gaoding-against-yongkai",
    "gaoding-challenged-to-prove-surrender":
      "gaoding-challenged-to-prove-surrender",
    "zhubao-falls-yongchang-welcomes-army":
      "zhubao-falls-yongchang-welcomes-army",
    "lukai-presents-southern-route-map": "lukai-presents-southern-route-map",
    "masu-advises-win-hearts-not-only-walls":
      "masu-advises-win-hearts-not-only-walls",
    "three-camps-and-veterans-provoked": "three-camps-and-veterans-provoked",
    "night-strike-three-camps-front-and-rear":
      "night-strike-three-camps-front-and-rear",
    "menghuo-first-pursuit-into-valley-trap":
      "menghuo-first-pursuit-into-valley-trap",
    "first-capture-release-and-contested-legitimacy":
      "first-capture-release-and-contested-legitimacy",
    "why-release-against-lushui-fortification":
      "why-release-against-lushui-fortification",
    "hot-riverbank-shade-camps-and-yiling-doubt":
      "hot-riverbank-shade-camps-and-yiling-doubt",
    "madai-arrives-with-supplies-and-cutoff-order":
      "madai-arrives-with-supplies-and-cutoff-order",
    "failed-day-crossing-local-night-guidance":
      "failed-day-crossing-local-night-guidance",
    "jiashan-grain-convoy-cut-menghuo-overconfidence":
      "jiashan-grain-convoy-cut-menghuo-overconfidence",
    "mangyachang-defeated-dongtuna-sent": "mangyachang-defeated-dongtuna-sent",
    "dongtuna-shamed-punished-chiefs-rebel":
      "dongtuna-shamed-punished-chiefs-rebel",
    "second-capture-not-convinced": "second-capture-not-convinced",
    "second-release-camp-tour-and-revenge":
      "second-release-camp-tour-and-revenge",
    "mengyou-gifts-and-masu-sees-through":
      "mengyou-gifts-and-masu-sees-through",
    "menghuo-plans-night-fire-raid": "menghuo-plans-night-fire-raid",
    "empty-camp-intoxicated-envoys-counterattack":
      "empty-camp-intoxicated-envoys-counterattack",
    "three-front-counterattack-boat-third-capture":
      "three-front-counterattack-boat-third-capture",
    "third-release-crossed-river-explained":
      "third-release-crossed-river-explained",
    "menghuo-summons-wider-southern-allies":
      "menghuo-summons-wider-southern-allies",
    "xierhe-bamboo-bridge-two-bank-camps":
      "xierhe-bamboo-bridge-two-bank-camps",
    "menghuo-challenges-kongming-waits-for-fatigue":
      "menghuo-challenges-kongming-waits-for-fatigue",
    "southern-camps-abandoned-bridge-moved-downstream":
      "southern-camps-abandoned-bridge-moved-downstream",
    "menghuo-misreads-abandoned-baggage": "menghuo-misreads-abandoned-baggage",
    "fourth-capture-pit-after-blocked-retreats":
      "fourth-capture-pit-after-blocked-retreats",
    "fourth-release-menghuo-rejects-stratagem-victory":
      "fourth-release-menghuo-rejects-stratagem-victory",
    "mengyou-proposes-tulong-refuge": "mengyou-proposes-tulong-refuge",
    "duosi-blocks-good-road-relies-on-poison-springs":
      "duosi-blocks-good-road-relies-on-poison-springs",
    "wangping-scouts-northwest-path-falls-silent":
      "wangping-scouts-northwest-path-falls-silent",
    "fubo-temple-old-man-spring-warning": "fubo-temple-old-man-spring-warning",
    "mountain-spirit-guides-to-wanan-recluse":
      "mountain-spirit-guides-to-wanan-recluse",
    "mengjie-heals-soldiers-refuses-office":
      "mengjie-heals-soldiers-refuses-office",
    "dry-wells-prayer-water-army-reaches-tulong":
      "dry-wells-prayer-water-army-reaches-tulong",
    "yangfeng-banquet-fifth-capture-release":
      "yangfeng-banquet-fifth-capture-release",
    "silver-cave-three-rivers-and-novel-customs":
      "silver-cave-three-rivers-and-novel-customs",
    "sanjiang-bolts-force-first-retreat": "sanjiang-bolts-force-first-retreat",
    "earth-ramp-takes-sanjiang-duosi-falls":
      "earth-ramp-takes-sanjiang-duosi-falls",
    "zhurong-captures-zhangni-and-mazhong":
      "zhurong-captures-zhangni-and-mazhong",
    "zhurong-cautious-pursuit-trapped-and-exchanged":
      "zhurong-cautious-pursuit-trapped-and-exchanged",
    "mulu-elephant-beast-assault-defeats-veterans":
      "mulu-elephant-beast-assault-defeats-veterans",
    "wooden-beasts-turn-real-beasts-silver-cave-falls":
      "wooden-beasts-turn-real-beasts-silver-cave-falls",
    "dailai-false-delivery-sixth-capture":
      "dailai-false-delivery-sixth-capture",
    "sixth-release-wutugu-rattan-aid": "sixth-release-wutugu-rattan-aid",
    "peach-river-rattan-repels-weiyan": "peach-river-rattan-repels-weiyan",
    "kongming-surveys-bare-rock-panshe-valley":
      "kongming-surveys-bare-rock-panshe-valley",
    "fifteen-defeats-seven-camps-white-flags":
      "fifteen-defeats-seven-camps-white-flags",
    "rattan-column-enters-panshe-valley": "rattan-column-enters-panshe-valley",
    "panshe-fire-victory-and-kongming-remorse":
      "panshe-fire-victory-and-kongming-remorse",
    "false-allies-lure-menghuo-seventh-capture":
      "false-allies-lure-menghuo-seventh-capture",
    "kongming-explains-ruse-admits-great-cost":
      "kongming-explains-ruse-admits-great-cost",
    "seventh-offered-release-menghuo-finally-accepts":
      "seventh-offered-release-menghuo-finally-accepts",
    "three-difficulties-no-external-garrison":
      "three-difficulties-no-external-garrison",
    "homeward-lushui-storm-stops-vanguard":
      "homeward-lushui-storm-stops-vanguard",
    "lushui-no-human-sacrifice-dough-substitute":
      "lushui-no-human-sacrifice-dough-substitute",
    "lushui-night-memorial-for-both-armies":
      "lushui-night-memorial-for-both-armies",
    "calm-crossing-yongchang-goodbye": "calm-crossing-yongchang-goodbye",
    "liushan-welcomes-return-war-families-supported":
      "liushan-welcomes-return-war-families-supported",
    "cao-rui-zhens-fate-and-fawn-story": "cao-rui-zhens-fate-and-fawn-story",
    "caopi-last-trust-four-regents-rui-succeeds":
      "caopi-last-trust-four-regents-rui-succeeds",
    "masu-forged-sima-proclamation": "masu-forged-sima-proclamation",
    "caozhen-cautions-cao-rui-sima-dismissed":
      "caozhen-cautions-cao-rui-sima-dismissed",
    "memorial-open-ears-and-equal-reward":
      "memorial-open-ears-and-equal-reward",
    "memorial-trusted-civil-and-military-advisers":
      "memorial-trusted-civil-and-military-advisers",
    "memorial-three-visits-and-last-trust":
      "memorial-three-visits-and-last-trust",
    "memorial-accepts-accountability-and-counsel":
      "memorial-accepts-accountability-and-counsel",
    "qiaozhou-stars-and-reserve-at-hanzhong":
      "qiaozhou-stars-and-reserve-at-hanzhong",
    "old-zhaoyun-insists-dengzhi-joins-vanguard":
      "old-zhaoyun-insists-dengzhi-joins-vanguard",
    "xiahoumao-volunteers-despite-wanglang-warning":
      "xiahoumao-volunteers-despite-wanglang-warning",
    "mianxian-machaos-tomb-ziwu-plan-refused":
      "mianxian-machaos-tomb-ziwu-plan-refused",
    "zhaoyun-defeats-hande-four-sons": "zhaoyun-defeats-hande-four-sons",
    "hande-falls-chengwu-plans-encirclement":
      "hande-falls-chengwu-plans-encirclement",
    "zhaoyun-surrounded-ignores-dengzhi": "zhaoyun-surrounded-ignores-dengzhi",
    "guanxing-zhangbao-rescue-turn-pursuit":
      "guanxing-zhangbao-rescue-turn-pursuit",
    "nanan-siege-risks-hanzhong-three-city-plan":
      "nanan-siege-risks-hanzhong-three-city-plan",
    "false-peixu-draws-cuiliang-out-anding":
      "false-peixu-draws-cuiliang-out-anding",
    "anding-taken-cuiliang-surrenders-new-mission":
      "anding-taken-cuiliang-surrenders-new-mission",
    "cuiliang-yangling-false-surrender-within-ruse":
      "cuiliang-yangling-false-surrender-within-ruse",
    "gate-strike-nanan-falls-xiahoumao-captured":
      "gate-strike-nanan-falls-xiahoumao-captured",
    "kongming-explains-no-true-surrender":
      "kongming-explains-no-true-surrender",
    "tianshui-officials-fear-failing-rescue":
      "tianshui-officials-fear-failing-rescue",
    "jiangwei-tests-courier-proof-and-siege-logic":
      "jiangwei-tests-courier-proof-and-siege-logic",
    "jiangwei-counterambush-defeats-zhaoyun-tianshui":
      "jiangwei-counterambush-defeats-zhaoyun-tianshui",
    "four-outside-columns-repel-kongming":
      "four-outside-columns-repel-kongming",
    "jicheng-mother-shanggui-grain-split-defenders":
      "jicheng-mother-shanggui-grain-split-defenders",
    "xiahoumao-released-through-staged-refugees":
      "xiahoumao-released-through-staged-refugees",
    "impostor-jiangwei-under-torchlight": "impostor-jiangwei-under-torchlight",
    "jicheng-grain-bait-loses-city": "jicheng-grain-bait-loses-city",
    "doors-closed-tianshui-shanggui-jiangwei-surrenders":
      "doors-closed-tianshui-shanggui-jiangwei-surrenders",
    "jiangwei-letter-tianshui-shanggui-surrender":
      "jiangwei-letter-tianshui-shanggui-surrender",
    "caozhen-guohuai-wanglang-new-command":
      "caozhen-guohuai-wanglang-new-command",
    "wanglang-claims-mandate-offers-surrender":
      "wanglang-claims-mandate-offers-surrender",
    "kongming-rebuts-wanglang-dies-in-novel":
      "kongming-rebuts-wanglang-dies-in-novel",
    "guohuai-guesses-mourning-raid": "guohuai-guesses-mourning-raid",
    "kongming-anticipates-counterraid-two-empty-camps":
      "kongming-anticipates-counterraid-two-empty-camps",
    "guohuai-seeks-qiang-aid-to-strike-rear":
      "guohuai-seeks-qiang-aid-to-strike-rear",
    "iron-chariot-ring-defeats-guanxing": "iron-chariot-ring-defeats-guanxing",
    "guanyu-apparition-rescues-guanxing-zhangbao":
      "guanyu-apparition-rescues-guanxing-zhangbao",
    "kongming-and-jiangwei-prepare-snow-ruse":
      "kongming-and-jiangwei-prepare-snow-ruse",
    "snow-hidden-ditches-iron-chariots-collapse":
      "snow-hidden-ditches-iron-chariots-collapse",
    "yueji-falls-yadan-released-with-captives":
      "yueji-falls-yadan-released-with-captives",
    "wei-pursuit-misreads-withdrawal-loses-vanguards":
      "wei-pursuit-misreads-withdrawal-loses-vanguards",
    "zhongyao-recommends-sima-recall": "zhongyao-recommends-sima-recall",
    "lifeng-brings-mengda-plan-kongming-warns":
      "lifeng-brings-mengda-plan-kongming-warns",
    "mengda-counts-month-kongming-counts-days":
      "mengda-counts-month-kongming-counts-days",
    "sima-secret-accusation-deceptive-dispatch-speed":
      "sima-secret-accusation-deceptive-dispatch-speed",
    "liangji-false-changan-route-xuhuang-arrow":
      "liangji-false-changan-route-xuhuang-arrow",
    "false-relief-betrayal-xincheng-mengda-falls":
      "false-relief-betrayal-xincheng-mengda-falls",
    "sima-reaches-changan-discretion-zhanghe-vanguard":
      "sima-reaches-changan-discretion-zhanghe-vanguard",
    "sima-targets-jieting-supply-throat": "sima-targets-jieting-supply-throat",
    "masu-volunteers-wangping-assigned": "masu-volunteers-wangping-assigned",
    "layered-support-liuliu-weiyan-two-valleys":
      "layered-support-liuliu-weiyan-two-valleys",
    "masu-high-ground-wangping-water-warning":
      "masu-high-ground-wangping-water-warning",
    "sima-zhao-scouts-sima-yi-verifies": "sima-zhao-scouts-sima-yi-verifies",
    "zhanghe-blocks-wangping-water-cut": "zhanghe-blocks-wangping-water-cut",
    "hill-collapses-weiyan-relief-trapped":
      "hill-collapses-weiyan-relief-trapped",
    "failed-night-recapture-liuliu-already-lost":
      "failed-night-recapture-liuliu-already-lost",
    "sima-splits-jigu-and-xicheng-pursuit":
      "sima-splits-jigu-and-xicheng-pursuit",
    "map-arrives-too-late-kongming-orders-retreat":
      "map-arrives-too-late-kongming-orders-retreat",
    "xicheng-swept-gates-qin-two-boys":
      "xicheng-swept-gates-qin-two-boys-reviewed",
    "sima-doubts-open-gate-retreats": "sima-doubts-open-gate-retreats",
    "xicheng-residents-leave-guan-zhang-no-pursuit":
      "xicheng-residents-leave-guan-zhang-no-pursuit",
    "jiangwei-madai-cover-main-army-retreat":
      "jiangwei-madai-cover-main-army-retreat",
    "zhaoyun-dengzhi-flags-jigu-rearguard":
      "zhaoyun-dengzhi-flags-jigu-rearguard",
    "zhaoyun-spares-wanzheng-all-baggage-safe":
      "zhaoyun-spares-wanzheng-all-baggage-safe",
    "sima-returns-finds-no-ambush-three-commandery-recovered":
      "sima-returns-finds-no-ambush-three-commandery-recovered",
    "sunzi-rejects-immediate-invasion-after-retreat":
      "sunzi-rejects-immediate-invasion-after-retreat",
    "zhaoyun-returns-refuses-reward-store-for-troops":
      "zhaoyun-returns-refuses-reward-store-for-troops",
    "wangping-reports-repeated-warning-rescues":
      "wangping-reports-repeated-warning-rescues",
    "masu-accepts-failure-family-supported":
      "masu-accepts-failure-family-supported",
    "jiangwan-pleads-law-versus-talent": "jiangwan-pleads-law-versus-talent",
    "masu-death-liubei-warning-remembered":
      "masu-death-liubei-warning-remembered",
    "burial-family-care-self-demotion": "burial-family-care-self-demotion",
    "feiyi-congratulations-kongming-asks-criticism":
      "feiyi-congratulations-kongming-asks-criticism",
    "sima-anticipates-chencang-hao-zhao-fortifies":
      "sima-anticipates-chencang-hao-zhao-fortifies",
    "zhoufang-letter-and-jia-kui-doubts": "zhoufang-letter-and-jia-kui-doubts",
    "lu-xun-appointed-rejects-jushi-block-plan":
      "lu-xun-appointed-rejects-jushi-block-plan",
    "zhoufang-cut-hair-cao-xiu-believes": "zhoufang-cut-hair-cao-xiu-believes",
    "zhoufang-leads-shiting-disappears": "zhoufang-leads-shiting-disappears",
    "cao-xiu-counterambush-flanked-at-night":
      "cao-xiu-counterambush-flanked-at-night",
    "jia-kui-rescues-jushi-road-false-flags":
      "jia-kui-rescues-jushi-road-false-flags",
    "wuchang-victory-envoy-encourages-shu-offensive":
      "wuchang-victory-envoy-encourages-shu-offensive",
    "cao-xiu-dies-sima-returns-wu-letter":
      "cao-xiu-dies-sima-returns-wu-letter",
    "zhaoyun-sons-report-death-court-mourns":
      "zhaoyun-sons-report-death-court-mourns",
    "second-memorial-not-wait-passively": "second-memorial-not-wait-passively",
    "six-doubts-victory-does-not-avoid-risk":
      "six-doubts-victory-does-not-avoid-risk",
    "six-doubts-veterans-diminish-cost-of-waiting":
      "six-doubts-veterans-diminish-cost-of-waiting",
    "second-memorial-uncertainty-commitment-departure":
      "second-memorial-uncertainty-commitment-departure",
    "caozhen-recommends-wangshuang": "caozhen-recommends-wangshuang",
    "chencang-reconnaissance-first-assault-fails":
      "chencang-reconnaissance-first-assault-fails",
    "yinqiang-old-friend-haozhao-refuses-twice":
      "yinqiang-old-friend-haozhao-refuses-twice",
    "haozhao-counters-ladders-rams-tunnels":
      "haozhao-counters-ladders-rams-tunnels",
    "wangshuang-relief-defeats-two-wounds-zhangni":
      "wangshuang-relief-defeats-two-wounds-zhangni",
    "jiangwei-detour-block-chencang": "jiangwei-detour-block-chencang",
    "jiangwei-feigned-return-letter-feiyao-doubts":
      "jiangwei-feigned-return-letter-feiyao-doubts",
    "feiyao-worn-by-three-retreats-wrong-fire-signal":
      "feiyao-worn-by-three-retreats-wrong-fire-signal",
    "feiyao-falls-jiangwei-small-use-of-large-plan":
      "feiyao-falls-jiangwei-small-use-of-large-plan",
    "caozhen-asks-help-sima-proposes-wait":
      "caozhen-asks-help-sima-proposes-wait",
    "sima-grain-month-and-eastern-reserve":
      "sima-grain-month-and-eastern-reserve",
    "caozhen-holds-wangshuang-patrols-sunli-false-grain":
      "caozhen-holds-wangshuang-patrols-sunli-false-grain",
    "kongming-knows-grain-decoy-plans-counterraid":
      "kongming-knows-grain-decoy-plans-counterraid",
    "sunli-decoy-burned-and-ambushed": "sunli-decoy-burned-and-ambushed",
    "zhanghu-yuechen-camp-taken-return-cut":
      "zhanghu-yuechen-camp-taken-return-cut",
    "victory-does-not-feed-army-retreat-with-drums":
      "victory-does-not-feed-army-retreat-with-drums",
    "zhanghe-brings-sima-win-means-retreat-warning":
      "zhanghe-brings-sima-win-means-retreat-warning",
    "wangshuang-pursues-weiyan-thirty-riders":
      "wangshuang-pursues-weiyan-thirty-riders",
    "caozhen-falls-ill-sunquan-emperor-wuchang":
      "caozhen-falls-ill-sunquan-emperor-wuchang",
    "zhugeke-childhood-wordplay-adult-tutor":
      "zhugeke-childhood-wordplay-adult-tutor",
    "shu-debates-wu-imperial-title-alliance":
      "shu-debates-wu-imperial-title-alliance",
    "haozhao-ill-three-day-decoy-secret-march":
      "haozhao-ill-three-day-decoy-secret-march",
    "haozhao-dies-infiltration-chencang-taken":
      "haozhao-dies-infiltration-chencang-taken",
    "haozhao-family-return-sanguan-before-zhanghe":
      "haozhao-family-return-sanguan-before-zhanghe",
    "third-qishan-wudu-yinping-assignments":
      "third-qishan-wudu-yinping-assignments",
    "wei-misreads-yongmei-wu-threat-sima-judges":
      "wei-misreads-yongmei-wu-threat-sima-judges",
    "caozhen-yields-seal-sima-takes-command":
      "caozhen-yields-seal-sima-takes-command",
    "sima-orders-relief-wudu-yinping": "sima-orders-relief-wudu-yinping",
    "wudu-yinping-taken-relief-trapped": "wudu-yinping-taken-relief-trapped",
    "zhangbao-falls-in-ravine-sent-chengdu":
      "zhangbao-falls-in-ravine-sent-chengdu",
    "zhanghe-dailing-night-raid-grass-carts":
      "zhanghe-dailing-night-raid-grass-carts",
    "zhanghe-breaks-out-rescues-dailing": "zhanghe-breaks-out-rescues-dailing",
    "feiyi-restores-premier-office-after-two-commandery":
      "feiyi-restores-premier-office-after-two-commandery",
    "three-thirty-li-retreats-test-sima": "three-thirty-li-retreats-test-sima",
    "wangping-zhangyi-between-two-wei-columns":
      "wangping-zhangyi-between-two-wei-columns-reviewed",
    "jiangwei-liaohua-strike-camp-to-free-two-generals":
      "jiangwei-liaohua-strike-camp-to-free-two-generals",
    "zhangbao-death-kongming-ill-return": "zhangbao-death-kongming-ill-return",
    "caozhen-proposes-invasion-liuye-secrecy":
      "caozhen-proposes-invasion-liuye-secrecy",
    "thousand-defenders-month-supplies-rain-plan":
      "thousand-defenders-month-supplies-rain-plan",
    "chencang-ruins-thirty-days-rain-wei-distress":
      "chencang-ruins-thirty-days-rain-wei-distress",
    "wei-recalled-ambush-ready-kongming-no-chase":
      "wei-recalled-ambush-ready-kongming-no-chase",
    "no-pursuit-two-valleys-qishan-reason":
      "no-pursuit-two-valleys-qishan-reason",
    "sima-predicts-two-valleys-caozhen-wagers":
      "sima-predicts-two-valleys-caozhen-wagers",
    "dengzhi-warning-chenshi-ignores-weiyan-joins-complaint":
      "dengzhi-warning-chenshi-ignores-weiyan-joins-complaint",
    "chenshi-ambushed-weiyan-rescues": "chenshi-ambushed-weiyan-rescues",
    "kongming-soothes-survivors-sends-mountain-flanks":
      "kongming-soothes-survivors-sends-mountain-flanks",
    "qinliang-drawn-out-uniforms-used": "qinliang-drawn-out-uniforms-used",
    "caozhen-camp-falls-sima-rescues": "caozhen-camp-falls-sima-rescues",
    "chenshi-executed-weiyan-spared": "chenshi-executed-weiyan-spared",
    "released-prisoners-carry-letter-caozhen-dies":
      "released-prisoners-carry-letter-caozhen-dies",
    "weibin-legitimacy-debate-array-challenge":
      "weibin-legitimacy-debate-array-challenge",
    "three-wei-generals-trapped-released":
      "three-wei-generals-trapped-released",
    "guanxing-jiangwei-three-fronts-weibin-win":
      "guanxing-jiangwei-three-fronts-weibin-win",
    "gouan-late-grain-punished-defects": "gouan-late-grain-punished-defects",
    "gouan-rumor-eunuchs-imperial-recall":
      "gouan-rumor-eunuchs-imperial-recall",
    "increasing-hearths-protect-obedient-retreat":
      "increasing-hearths-protect-obedient-retreat",
    "chengdu-recall-rumor-investigation": "chengdu-recall-rumor-investigation",
    "hundred-day-rotation-promised": "hundred-day-rotation-promised",
    "sima-zhanghe-divide-qishan-uppergui":
      "sima-zhanghe-divide-qishan-uppergui",
    "lucheng-surrenders-grain-awaits-liyan":
      "lucheng-surrenders-grain-awaits-liyan",
    "three-copy-carriages-ghost-disguise":
      "three-copy-carriages-ghost-disguise",
    "wheat-harvest-worker-reveals-disguise":
      "wheat-harvest-worker-reveals-disguise",
    "lucheng-fields-four-corner-ambush": "lucheng-fields-four-corner-ambush",
    "hundred-days-kept-soldiers-volunteer":
      "hundred-days-kept-soldiers-volunteer",
    "liyan-false-wu-alarm-prompts-withdrawal":
      "liyan-false-wu-alarm-prompts-withdrawal",
    "zhanghe-pursues-weiyan-guanxing-relays":
      "zhanghe-pursues-weiyan-guanxing-relays",
    "mumen-zhanghe-falls-sima-regrets": "mumen-zhanghe-falls-sima-regrets",
    "liyan-contradictory-reports-exposed":
      "liyan-contradictory-reports-exposed",
    "liyan-demoted-lifeng-retained-three-years-rest":
      "liyan-demoted-lifeng-retained-three-years-rest",
    "jianxing-twelve-liushan-asks-peace": "jianxing-twelve-liushan-asks-peace",
    "qiaozhou-omens-kongming-ancestral-vow":
      "qiaozhou-omens-kongming-ancestral-vow",
    "guanxing-dies-five-column-departure":
      "guanxing-dies-five-column-departure",
    "sima-four-xiahous-nine-bridges-northplain":
      "sima-four-xiahous-nine-bridges-northplain",
    "kongming-feints-beiyuan-real-bridge-and-camp":
      "kongming-feints-beiyuan-real-bridge-and-camp",
    "beiyuan-ruse-checked-wuban-dies": "beiyuan-ruse-checked-wuban-dies",
    "dry-camp-force-recalled-too-late": "dry-camp-force-recalled-too-late",
    "feiyi-alliance-wu-three-fronts": "feiyi-alliance-wu-three-fronts",
    "zhengwen-false-surrender-qinming-not-qinlang":
      "zhengwen-false-surrender-qinming-not-qinlang",
    "forged-raid-agreement-simashi-cautions":
      "forged-raid-agreement-simashi-cautions",
    "qinlang-empty-camp-falls-sima-defeated":
      "qinlang-empty-camp-falls-sima-defeated",
    "shangfang-valley-workshop-sealed": "shangfang-valley-workshop-sealed",
    "wooden-ox-transport-gaoxiang": "wooden-ox-transport-gaoxiang",
    "wei-steals-and-copies-wooden-carriers":
      "wei-steals-and-copies-wooden-carriers",
    "wangping-raid-and-mechanism-disguise-plan":
      "wangping-raid-and-mechanism-disguise-plan",
    "cenwei-ambushed-grain-carriers-locked":
      "cenwei-ambushed-grain-carriers-locked",
    "false-gods-haul-grain-guohuai-stops":
      "false-gods-haul-grain-guohuai-stops",
    "sima-relief-blocked-zhangyi-liaohua":
      "sima-relief-blocked-zhangyi-liaohua",
    "sima-discards-helmet-liaohua-misdirected":
      "sima-discards-helmet-liaohua-misdirected",
    "wu-watercamp-burned-luxun-letter-intercepted":
      "wu-watercamp-burned-luxun-letter-intercepted",
    "luxun-plants-beans-marches-feint-retreat":
      "luxun-plants-beans-marches-feint-retreat",
    "weibin-farming-and-helmet-taunt": "weibin-farming-and-helmet-taunt",
    "shangfang-false-grain-trap-prepared":
      "shangfang-false-grain-trap-prepared",
    "xiahou-brothers-win-sima-releases-captives":
      "xiahou-brothers-win-sima-releases-captives",
    "sima-sons-enter-valley-rain-extinguishes-fire":
      "sima-sons-enter-valley-rain-extinguishes-fire",
    "weinan-lost-northbank-defence-wuzhang":
      "weinan-lost-northbank-defence-wuzhang",
    "women-clothes-taunt-sima-asks-health":
      "women-clothes-taunt-sima-asks-health",
    "yangyong-division-of-duties-xinpi-ban":
      "yangyong-division-of-duties-xinpi-ban",
    "wu-retreat-news-illness-seven-night-prayer":
      "wu-retreat-news-illness-seven-night-prayer",
    "sixth-night-weiyan-hurries-lamp-out":
      "sixth-night-weiyan-hurries-lamp-out",
    "kongming-spares-weiyan-scouts-driven":
      "kongming-spares-weiyan-scouts-driven",
    "jiangwei-books-yinping-madai-yangyi":
      "jiangwei-books-yinping-madai-yangyi",
    "last-camp-inspection-memorial-and-family-property":
      "last-camp-inspection-memorial-and-family-property",
    "wooden-image-order-and-hidden-mourning":
      "wooden-image-order-and-hidden-mourning",
    "lifu-returns-jiangwan-feiyi-successors-death":
      "lifu-returns-jiangwan-feiyi-successors-death",
    "liaoli-liyan-grief-secret-retreat": "liaoli-liyan-grief-secret-retreat",
    "sima-star-doubts-xiahouba-scouts": "sima-star-doubts-xiahouba-scouts",
    "weiyan-dream-feiyi-refuses-yangyi-rearguard":
      "weiyan-dream-feiyi-refuses-yangyi-rearguard",
    "yangyi-jiangwei-withdraw-madai-follows-weiyan":
      "yangyi-jiangwei-withdraw-madai-follows-weiyan",
    "empty-camp-pursuit-wooden-image-revealed":
      "empty-camp-pursuit-wooden-image-revealed",
    "sima-finds-truth-praises-camp-layout":
      "sima-finds-truth-praises-camp-layout",
    "mourning-column-blocked-at-plank-road":
      "mourning-column-blocked-at-plank-road",
    "weiyan-burns-plank-road-yangyi-chashan":
      "weiyan-burns-plank-road-yangyi-chashan",
    "liushan-mourns-two-conflicting-memorials":
      "liushan-mourns-two-conflicting-memorials",
    "heping-appeals-families-weiyan-troops-scatter":
      "heping-appeals-families-weiyan-troops-scatter",
    "nanzheng-pouch-madai-kills-weiyan": "nanzheng-pouch-madai-kills-weiyan",
    "weiyan-buried-kongming-bier-chengdu":
      "weiyan-buried-kongming-bier-chengdu",
    "dingjun-simple-burial-zhongwu": "dingjun-simple-burial-zhongwu",
    "zongyu-wu-border-strengthening-alliance":
      "zongyu-wu-border-strengthening-alliance",
    "jiangwan-feiyi-succeed-yangyi-resentment":
      "jiangwan-feiyi-succeed-yangyi-resentment",
    "caorui-palaces-dongxun-zhangmao-remonstrate":
      "caorui-palaces-dongxun-zhangmao-remonstrate",
    "bronze-dew-plate-changan-transfer":
      "bronze-dew-plate-changan-transfer-reviewed",
    "empress-mao-dies-gongsunyuan-alarm": "empress-mao-dies-gongsunyuan-alarm",
    "gongsun-family-wu-envoys-rebellion": "gongsun-family-wu-envoys-rebellion",
    "sima-fourty-thousand-turns-from-liaosui":
      "sima-fourty-thousand-turns-from-liaosui",
    "relief-ambush-biyan-killed-city-surrounded":
      "relief-ambush-biyan-killed-city-surrounded",
    "rain-siege-ration-balance-different-mengda":
      "rain-siege-ration-balance-different-mengda",
    "clear-weather-assault-surrender-talks-rejected":
      "clear-weather-assault-surrender-talks-rejected",
    "gongsun-father-son-breakout-die-xiangping-falls":
      "gongsun-father-son-breakout-die-xiangping-falls",
    "caorui-ill-caoyu-displaced-caoshuang-selected":
      "caorui-ill-caoyu-displaced-caoshuang-selected",
    "caofang-last-trust-kongming-example":
      "caofang-last-trust-kongming-example",
    "heyan-promotes-sima-taifu-cao-family-controls":
      "heyan-promotes-sima-taifu-cao-family-controls",
    "guanlu-divination-warning-cao-hunting-risk":
      "guanlu-divination-warning-cao-hunting-risk",
    "lisheng-visits-sima-feigned-deafness":
      "lisheng-visits-sima-feigned-deafness",
    "caoshuang-all-brothers-gaoping-sima-rises":
      "caoshuang-all-brothers-gaoping-sima-rises",
    "sima-seizes-camps-dowager-armory": "sima-seizes-camps-dowager-armory",
    "xinxianying-duty-huanfan-leaves": "xinxianying-duty-huanfan-leaves",
    "caoshuang-imperial-report-huanfan-xudu-plan":
      "caoshuang-imperial-report-huanfan-xudu-plan",
    "luo-oath-caoshuang-surrenders-seal": "luo-oath-caoshuang-surrenders-seal",
    "grain-loan-does-not-prevent-prosecution":
      "grain-loan-does-not-prevent-prosecution",
    "loyal-subordinates-restored-sima-power":
      "loyal-subordinates-restored-sima-power",
    "xiahouba-resists-escapes-to-hanzhong":
      "xiahouba-resists-escapes-to-hanzhong",
    "zhonghui-dengai-youth-anecdotes-warning":
      "zhonghui-dengai-youth-anecdotes-warning",
    "jiangwei-feiyi-debate-qushan-camps": "jiangwei-feiyi-debate-qushan-camps",
    "qushan-water-cut-lixin-breaks-out": "qushan-water-cut-lixin-breaks-out",
    "niutou-diversion-predicted-taoshui-cut":
      "niutou-diversion-predicted-taoshui-cut",
    "jiangwei-breaks-through-yangping-crossbows":
      "jiangwei-breaks-through-yangping-crossbows",
    "yangping-repulse-qushan-surrenders-sima-dies":
      "yangping-repulse-qushan-surrenders-sima-dies",
    "sunquan-succession-sunliang-regency":
      "sunquan-succession-sunliang-regency",
    "wei-three-armies-dongxing-dike": "wei-three-armies-dongxing-dike",
    "dingfeng-light-short-blades-snow-surprise":
      "dingfeng-light-short-blades-snow-surprise",
    "zhugeke-writes-shu-attacks-newcity": "zhugeke-writes-shu-attacks-newcity",
    "zhangte-hundred-day-rule-delay-repairs":
      "zhangte-hundred-day-rule-delay-repairs",
    "zhugeke-wounded-sick-army-retreat-punishes":
      "zhugeke-wounded-sick-army-retreat-punishes",
    "sunjun-tengyin-sunliang-banquet-plot":
      "sunjun-tengyin-sunliang-banquet-plot",
    "zhugeke-omens-zhangyue-warns-turns-back":
      "zhugeke-omens-zhangyue-warns-turns-back",
    "banquet-assassination-zhangyue-defends":
      "banquet-assassination-zhangyue-defends",
    "sunjun-rule-old-letter-prompts-jiangwei":
      "sunjun-rule-old-letter-prompts-jiangwei",
    "jiangwei-nanan-qiang-alliance-xuzhi-first-win":
      "jiangwei-nanan-qiang-alliance-xuzhi-first-win",
    "xuzhi-grain-bait-burning-carts": "xuzhi-grain-bait-burning-carts",
    "xuzhi-falls-borrowed-armor-wei-camp":
      "xuzhi-falls-borrowed-armor-wei-camp",
    "tielong-six-thousand-spring-prayer": "tielong-six-thousand-spring-prayer",
    "chentai-false-surrender-qiang-pit": "chentai-false-surrender-qiang-pit",
    "qiang-wei-mixed-relief-jiangwei-surprised":
      "qiang-wei-mixed-relief-jiangwei-surprised",
    "jiangwei-empty-bow-returns-guohuai-arrow":
      "jiangwei-empty-bow-returns-guohuai-arrow",
    "caofang-three-ministers-secret-edict":
      "caofang-three-ministers-secret-edict",
    "sima-shi-searches-edict-kills-empress":
      "sima-shi-searches-edict-kills-empress",
    "guo-dowager-caofang-deposition-caomao-choice":
      "guo-dowager-caofang-deposition-caomao-choice",
    "caomao-enthroned-huainan-rising": "caomao-enthroned-huainan-rising",
    "guanqiu-wenqin-huainan-oath": "guanqiu-wenqin-huainan-oath",
    "simashi-ill-campaign-wangji-nandun": "simashi-ill-campaign-wangji-nandun",
    "shouchun-threat-dengai-lejia-plan": "shouchun-threat-dengai-lejia-plan",
    "wenyang-night-raid-simashi-tent": "wenyang-night-raid-simashi-tent",
    "wenyang-lejia-bridge-turns-pursuers":
      "wenyang-lejia-bridge-rigid-steel-reviewed",
    "wenqin-misses-hidden-warning-flees-wu":
      "wenqin-misses-hidden-warning-flees-wu",
    "guanqiu-falls-simashi-hands-seal": "guanqiu-falls-simashi-hands-seal",
    "simazhao-ignores-stay-returns-luoyang":
      "simazhao-ignores-stay-returns-luoyang",
    "jiangwei-opportunity-zhangyi-caution":
      "jiangwei-opportunity-zhangyi-caution",
    "taoxi-back-water-three-way-victory": "taoxi-back-water-three-way-victory",
    "didao-zhangyi-stop-dengai-relief": "didao-zhangyi-stop-dengai-relief",
    "didao-false-beacons-retreat-promotion":
      "didao-false-beacons-retreat-promotion",
    "dengai-five-reasons-shu-return": "dengai-five-reasons-shu-return",
    "jiangwei-five-victories-qishan-nine-camps":
      "jiangwei-five-victories-qishan-nine-camps",
    "dengai-tired-horses-reveal-decoy": "dengai-tired-horses-reveal-decoy",
    "wucheng-harassment-burning-cart-camp":
      "wucheng-harassment-burning-cart-camp",
    "duangu-three-sided-ambush-xiahou-rescue":
      "duangu-three-sided-ambush-xiahou-rescue",
    "zhangni-rescues-jiangwei-dies-demotion":
      "zhangni-rescues-jiangwei-dies-demotion",
    "jia-chong-tests-zhugedan-banquet": "jia-chong-tests-zhugedan-banquet",
    "zhugedan-summons-yuechen-killed": "zhugedan-summons-yuechen-killed",
    "zhugedan-son-hostage-wu-reinforcements":
      "zhugedan-son-hostage-wu-reinforcements",
    "simazhao-emperor-dowager-campaign-wu-vanguard":
      "simazhao-emperor-dowager-campaign-wu-vanguard",
    "shouchun-loot-bait-breaks-allied-field-army":
      "shouchun-loot-bait-breaks-allied-field-army",
    "south-gate-open-yuquan-enters-shouchun":
      "south-gate-open-yuquan-enters-shouchun",
    "zhu-yi-defeat-sunchen-leaves-quan-letter":
      "zhu-yi-defeat-sunchen-leaves-quan-letter",
    "shouchun-dry-winter-wenqin-killed": "shouchun-dry-winter-wenqin-killed",
    "wenyang-wenhu-surrender-turn-wall-hearts":
      "wenyang-wenhu-surrender-turn-wall-hearts",
    "shouchun-north-gate-falls-yuquan-last-fight":
      "shouchun-north-gate-falls-yuquan-last-fight",
    "zhugedan-retainers-refuse-wu-troops-released":
      "zhugedan-retainers-refuse-wu-troops-released",
    "qiaozhou-enemy-state-essay-jiangwei-rejects":
      "qiaozhou-enemy-state-essay-jiangwei-rejects",
    "fuqian-changcheng-grain-plan-two-wei-generals":
      "fuqian-changcheng-grain-plan-two-wei-generals",
    "changcheng-fire-assault-dengzhong-arrives":
      "changcheng-fire-assault-dengzhong-arrives",
    "dengai-saves-son-weishui-hold-lines":
      "dengai-saves-son-weishui-hold-lines",
    "dengai-delays-duel-shouchun-news-retreat":
      "dengai-delays-duel-shouchun-news-retreat",
    "dengai-refuses-luogu-fire-trap": "dengai-refuses-luogu-fire-trap",
    "sunliang-honey-case-powerless-palace":
      "sunliang-honey-case-powerless-palace",
    "sunliang-secret-edict-leaks-family": "sunliang-secret-edict-leaks-family",
    "sunliang-deposed-sunxiu-enthroned": "sunliang-deposed-sunxiu-enthroned",
    "sunxiu-dingfeng-banquet-plan": "sunxiu-dingfeng-banquet-plan",
    "sunchen-banquet-arrest-wu-shu-warning":
      "sunchen-banquet-arrest-wu-shu-warning",
    "qishan-predug-tunnel-left-camp": "qishan-predug-tunnel-left-camp",
    "jiangwei-calm-night-defense-no-blame":
      "jiangwei-calm-night-defense-no-blame",
    "qishan-array-long-serpent-simawang-rescue":
      "qishan-array-long-serpent-simawang-rescue",
    "simawang-array-decoy-zhenglun-ambushed":
      "simawang-array-decoy-zhenglun-ambushed",
    "dangjun-bribes-huanghao-recall-jiangwei":
      "dangjun-bribes-huanghao-recall-jiangwei",
    "jiangwei-orderly-retreat-liushan-reply":
      "jiangwei-orderly-retreat-liushan-reply",
    "caomao-hidden-dragon-poem-and-resolve":
      "caomao-hidden-dragon-poem-and-resolve",
    "wangjing-cautions-caomao-three-hundred":
      "wangjing-cautions-caomao-three-hundred",
    "jia-chong-orders-chengji-regicide": "jia-chong-orders-chengji-regicide",
    "wangjing-family-caohuan-installed": "wangjing-family-caohuan-installed",
    "jiangwei-three-valleys-wangguan-false-kin":
      "jiangwei-three-valleys-wangguan-false-kin",
    "intercepted-letter-advance-date-false-grain":
      "intercepted-letter-advance-date-false-grain",
    "tanshan-fire-signal-dengai-on-foot": "tanshan-fire-signal-dengai-on-foot",
    "wangguan-burns-real-grain-retreats-hanzhong":
      "wangguan-burns-real-grain-retreats-hanzhong",
    "victory-cost-grain-plankroads-dengai-reward":
      "victory-cost-grain-plankroads-dengai-reward",
    "liaohua-cautions-jiangwei-taoyang": "liaohua-cautions-jiangwei-taoyang",
    "dengai-taoyang-houhe-two-city-trap": "dengai-taoyang-houhe-two-city-trap",
    "xiahouba-enters-open-taoyang-falls": "xiahouba-enters-open-taoyang-falls",
    "houhe-night-defeat-zhangyi-qishan-flank":
      "houhe-night-defeat-zhangyi-qishan-flank",
    "dengai-feints-night-fight-saves-qishan":
      "dengai-feints-night-fight-saves-qishan",
    "huanghao-yanyu-three-recall-edicts": "huanghao-yanyu-three-recall-edicts",
    "quezhen-explains-recall-huanghao-apology":
      "quezhen-explains-recall-huanghao-apology",
    "quezhen-dazhong-farming-refuge-plan":
      "quezhen-dazhong-farming-refuge-plan",
    "wei-scout-map-xunxu-rejects-assassin":
      "wei-scout-map-xunxu-rejects-assassin",
    "zhonghui-prepared-map-dengai-separate-roads":
      "zhonghui-prepared-map-dengai-separate-roads",
    "shipbuilding-feint-wu-zhonghui-departs":
      "shipbuilding-feint-wu-zhonghui-departs",
    "simazhao-calculates-zhonghui-power-limits":
      "simazhao-calculates-zhonghui-power-limits",
    "dengai-dream-four-way-dazhong-pressure":
      "dengai-dream-four-way-dazhong-pressure",
    "jiangwei-warning-buried-palace-medium":
      "jiangwei-warning-buried-palace-medium",
    "nanzheng-bridge-luxun-xunkai-zhonghui":
      "nanzheng-bridge-luxun-xunkai-zhonghui",
    "xuyi-executed-two-cities-bypassed": "xuyi-executed-two-cities-bypassed",
    "yangping-jiangshu-surrenders-fuqian-cutoff":
      "yangping-jiangshu-surrenders-fuqian-cutoff",
    "dingjun-wind-zhonghui-memorial-dream":
      "dingjun-wind-zhonghui-memorial-dream",
    "dazhong-wangqi-lure-gansong-burned": "dazhong-wangqi-lure-gansong-burned",
    "jiangchuan-yangxin-horse-fall-yinping-block":
      "jiangchuan-yangxin-horse-fall-yinping-block",
    "ningsui-konghan-feint-yongzhou-turnback":
      "ningsui-konghan-feint-yongzhou-turnback",
    "zhangyi-liaohua-meet-retreat-jiange":
      "zhangyi-liaohua-meet-retreat-jiange",
    "dongjue-holds-jiange-jiangwei-repels-xu":
      "dongjue-holds-jiange-jiangwei-repels-xu",
    "zhonghui-arrests-zhugexu-dengai-route":
      "zhonghui-arrests-zhugexu-dengai-route",
    "yinping-tools-ropes-staged-camps": "yinping-tools-ropes-staged-camps",
    "motian-felt-descent-stone-prophecy": "motian-felt-descent-stone-prophecy",
    "jiangyou-empty-defile-mamiao-surrenders":
      "jiangyou-empty-defile-mamiao-surrenders",
    "fucheng-speed-tianxu-spared-palace-alarm":
      "fucheng-speed-tianxu-spared-palace-alarm",
    "zhugeshang-vanguard-wooden-image-mianzhu":
      "zhugeshang-vanguard-wooden-image-mianzhu",
    "zhugeshang-two-generals-defeated-letter":
      "zhugeshang-two-generals-defeated-letter",
    "mianzhu-ambush-surrounded-wu-relief":
      "mianzhu-ambush-surrounded-wu-relief",
    "zhugeshan-last-sortie-son-and-city-fall":
      "zhugeshan-last-sortie-son-and-city-fall",
    "chengdu-court-flight-wu-or-wei-debate":
      "chengdu-court-flight-wu-or-wei-debate",
    "liuchen-opposes-surrender-jiangwei-still-jiange":
      "liuchen-opposes-surrender-jiangwei-still-jiange",
    "luocheng-submission-records-orders-jiangwei":
      "luocheng-submission-records-orders-jiangwei",
    "liuchen-ancestral-temple-family-tragedy":
      "liuchen-ancestral-temple-family-tragedy",
    "liushan-coffin-surrender-dengai-enters":
      "liushan-coffin-surrender-dengai-enters",
    "jiange-surrender-order-soldiers-strike-stones":
      "jiange-surrender-order-soldiers-strike-stones",
    "jiangwei-surrenders-zhonghui-broken-arrow-oath":
      "jiangwei-surrenders-zhonghui-broken-arrow-oath",
    "dengai-promotions-wu-plan-liushan-delay":
      "dengai-promotions-wu-plan-liushan-delay",
    "wei-honors-dengai-but-forbids-unapproved":
      "wei-honors-dengai-but-forbids-unapproved",
    "jiangwei-map-zhonghui-intercepts-rewrites":
      "jiangwei-map-zhonghui-intercepts-rewrites",
    "simazhao-changan-detects-zhonghui-plan":
      "simazhao-changan-detects-zhonghui-plan",
    "weiguan-proclamations-arrest-dengai-father-son":
      "weiguan-proclamations-arrest-dengai-father-son",
    "jiangwei-hanxin-warning-secret-liushan-letter":
      "jiangwei-hanxin-warning-secret-liushan-letter",
    "simazhao-letter-forged-dowager-edict":
      "simazhao-letter-forged-dowager-edict",
    "lantern-banquet-officers-forced-signatures":
      "lantern-banquet-officers-forced-signatures",
    "qiujian-hulie-letter-huyuan-camps": "qiujian-letter-male-officer-reviewed",
    "chengdu-mutiny-zhonghui-jiangwei-fall":
      "chengdu-mutiny-zhonghui-jiangwei-fall",
    "tianxu-kills-freed-dengai-mianzhu": "tianxu-kills-freed-dengai-mianzhu",
    "chengdu-chaos-liushan-relocated-wu-defends":
      "chengdu-chaos-liushan-relocated-wu-defends",
    "huoge-waits-liushan-safety-anlegong":
      "huoge-nanzhong-receives-safe-news-reviewed",
    "liushan-music-no-longing-quezhen-prompt":
      "liushan-music-no-longing-quezhen-prompt",
    "simazhao-jinwang-heir-yan-not-you": "simazhao-jinwang-heir-yan-not-you",
    "simazhao-dies-yan-asks-caopi-precedent":
      "simazhao-dies-yan-asks-caopi-precedent",
    "sima-yan-forces-caohuan-zhangjie-protests":
      "sima-yan-forces-caohuan-zhangjie-protests",
    "abdication-platform-jin-caohuan-chenliu":
      "abdication-platform-jin-caohuan-chenliu",
    "sunxiu-dies-sunhao-replaces-child-heir":
      "sunxiu-dies-sunhao-replaces-child-heir",
    "sunhao-tyranny-wuchang-lukai-remonstrance":
      "sunhao-tyranny-wuchang-lukai-remonstrance",
    "sunhao-luoyang-omen-huahe-warns": "sunhao-luoyang-omen-huahe-warns",
    "yanghu-xiangyang-farming-no-rash-raid":
      "yanghu-xiangyang-farming-no-rash-raid",
    "yanghu-lukang-hunting-wine-medicine":
      "yanghu-lukang-hunting-wine-medicine",
    "lukang-remonstrates-sunhao-dismisses":
      "lukang-remonstrates-sunhao-dismisses",
    "yanghu-wu-opportunity-court-delays": "yanghu-wu-opportunity-court-delays",
    "yanghu-last-recommendation-duyu-tears-stone":
      "yanghu-last-recommendation-duyu-tears-stone",
    "duyu-studies-wangjun-aging-fleet": "duyu-studies-wangjun-aging-fleet",
    "zhanghua-pushes-chessboard-six-routes":
      "zhanghua-pushes-chessboard-six-routes",
    "wu-deploys-iron-chains-underwater-spikes":
      "wu-deploys-iron-chains-underwater-spikes",
    "zhouzhi-eight-hundred-lexiang-jiangling":
      "zhouzhi-eight-hundred-lexiang-jiangling",
    "duyu-breaking-bamboo-wuchang-surrenders":
      "duyu-breaking-bamboo-wuchang-surrenders",
    "wangjun-rafts-remove-spikes-burn-chains":
      "wangjun-rafts-remove-spikes-burn-chains",
    "zhangti-refuses-flight-niuzhu-last-battle":
      "zhangti-refuses-flight-niuzhu-last-battle",
    "zhanghua-jiachong-argue-final-advance":
      "zhanghua-jiachong-argue-final-advance",
    "taojun-fleet-disperses-zhangxiang-opens-gate":
      "taojun-fleet-disperses-zhangxiang-opens-gate",
    "sunhao-surrenders-wangjun-granaries-relief":
      "sunhao-surrenders-wangjun-granaries-relief",
    "jin-victory-yanghu-memory-sunxiu-grief":
      "jin-victory-yanghu-memory-sunxiu-grief",
    "sunhao-luoyang-reply-jiachong-silenced":
      "sunhao-luoyang-reply-jiachong-silenced",
    "three-kingdoms-end-river-memory": "three-kingdoms-end-river-memory",
    "opening-han-decline-prologue": "opening-han-decline-prologue",
    "opening-yellow-turbans": "yellow-turbans",
    "opening-recruitment": "notice",
    "opening-liu-zhang": "recruitment",
    "opening-guan-yu": "meeting",
    "opening-oath": "oath",
    "opening-support": "supply",
    "opening-first-battle": "battle",
    "relief-request": "relief-letter",
    "relief-qingzhou": "qingzhou",
    "relief-teacher": "teacher",
    "relief-changshe": "changshe",
    "relief-caocao": "caocao-arrives",
    "relief-arrival": "arrival-aftermath",
    "relief-prisoner": "escort",
    "relief-dongzhuo": "dongzhuo",
    "anxi-parting": "parting",
    "anxi-first-fight": "fight-zhangbao",
    "anxi-yangcheng": "yangcheng",
    "anxi-news": "war-news",
    "anxi-wancheng": "wancheng-plan",
    "anxi-sunjian": "wancheng",
    "anxi-appointment": "appointment",
    "anxi-inspector": "anxi-office",
    "anxi-whipping": "anxi-people",
    "anxi-leaving": "anxi-departure",
    "jingzhou-council": "jingzhou-council",
    "jingzhou-surrender-letter": "jingzhou-letter",
    "jingzhou-wancheng": "letter-arrival",
    "jingzhou-return-encounter": "jingzhou-encounter",
    "jingzhou-xinye": "jingzhou-xinye",
    "changban-two-paths": "changban-refugees",
    "changban-dangyang": "dangyang",
    "changban-separated": "night-attack",
    "changban-bridge": "changban-bridge",
    "changban-search": "changban-search",
    "changban-gan": "gan-rescue",
    "changban-mi": "changban-rescue",
    "changban-well": "well",
    "changban-breakthrough": "changban-escape",
    "changban-caocao": "caocao-watches",
  };
  const initial = new URLSearchParams(
    (typeof initialHash === "string" ? initialHash : location.hash).slice(1),
  );
  let selected = initial.get("su"),
    frame = null,
    focusedPlace = null,
    warmed = new Set();
  const pins = new Map();
  let shown = 0;
  const group = () =>
    source.groups.find(
      (g) =>
        g.guide?.steps?.length &&
        (Number.isInteger(g.guide.storyIndex)
          ? g.guide.storyIndex === storyIndex
          : g.passage === `chibi-${String(storyIndex + 1).padStart(2, "0")}`),
    );
  const active = () => storyIndex !== null && !!group();
  function model() {
    const g = group();
    if (!g) return null;
    const steps = g.guide.steps;
    let n = steps.findIndex(
      (s) => s.unit === selected || s.relatedUnits?.includes(selected),
    );
    if (n < 0) n = 0;
    const step = steps[n],
      unit = AtlasStoryIndex.get(step.unit);
    return { g, steps, n, step, unit };
  }
  function visibleRect() {
    const c = document.getElementById("map").getBoundingClientRect(),
      s = document.getElementById("sidebar").getBoundingClientRect();
    let right = c.right,
      bottom = c.bottom;
    if (s.left > c.left + 30) right = Math.min(right, s.left);
    else bottom = Math.min(bottom, s.top);
    const top = c.top + 52;
    return {
      left: c.left,
      top,
      right,
      bottom,
      width: Math.max(100, right - c.left),
      height: Math.max(100, bottom - top),
      map: c,
    };
  }
  function focus() {
    if (!active() || window.AtlasReader?.isOpen()) return;
    const m = model(),
      places = m.unit.places.map((p) => locById.get(p.id)),
      v = visibleRect();
    if (!places.length) return;
    const points = places.map((p) => map.project(locLL(p), 0)),
      box = L.bounds(points),
      d = box.getSize();
    const z = Math.max(
      4,
      Math.min(
        7.5,
        Math.floor(
          Math.min(
            Math.log2(Math.max(60, v.width - 132) / Math.max(1, d.x)),
            Math.log2(Math.max(60, v.height - 104) / Math.max(1, d.y)),
          ) * 10,
        ) / 10,
      ),
    );
    const center = L.latLngBounds(places.map(locLL)).getCenter(),
      size = map.getSize(),
      screenCenter = L.point(v.width / 2, v.top - v.map.top + v.height / 2);
    const target = map.unproject(
      map.project(center, z).add(size.divideBy(2).subtract(screenCenter)),
      z,
    );
    map.setView(target, z, { animate: false });
    layoutPins();
  }
  function queueFocus() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = null;
      focus();
    });
  }
  function layoutPins() {
    if (!active()) return;
    const v = visibleRect();
    document
      .getElementById("atlas-loading")
      .style.setProperty(
        "--guide-atlas-bottom",
        innerHeight - v.bottom + 5 + "px",
      );
    const note = document.getElementById("story-map-note");
    note.style.left = v.width / 2 + "px";
    note.style.maxWidth = Math.max(120, v.width - 100) + "px";
    const used = [
      ...document.querySelectorAll(".leaflet-control-zoom, #story-map-note"),
    ]
      .filter((el) => !el.hidden && el.getClientRects().length)
      .map((el) => el.getBoundingClientRect());
    for (const { marker } of pins.values()) {
      const node = marker.getElement(),
        label = node?.querySelector(".guide-pin-label");
      if (!label) continue;
      const w = label.offsetWidth,
        h = label.offsetHeight;
      let best = null,
        score = -1e9;
      for (let [x, y] of [
        [16, -h / 2],
        [-w - 10, -h / 2],
        [16, 0],
        [-w - 10, 0],
        [-w / 2, 17],
        [-w / 2, -h - 10],
        [16, -h - 14],
        [-w - 10, -h - 14],
        [16, h + 10],
        [-w - 10, h + 10],
        [-w / 2, h + 10],
        [-w / 2, -2 * h - 10],
      ]) {
        label.style.left = x + "px";
        label.style.top = y + "px";
        let r = label.getBoundingClientRect();
        // Large distances can put a marker near the viewport edge at minimum zoom.
        // Keep its label readable without changing the map's geographic position.
        x +=
          Math.max(0, v.left + 4 - r.left) - Math.max(0, r.right - v.right + 4);
        y +=
          Math.max(0, v.top + 4 - r.top) - Math.max(0, r.bottom - v.bottom + 4);
        label.style.left = x + "px";
        label.style.top = y + "px";
        r = label.getBoundingClientRect();
        const inside =
          r.left >= v.left + 4 &&
          r.right <= v.right - 4 &&
          r.top >= v.top + 4 &&
          r.bottom <= v.bottom - 4;
        const overlaps = used.filter(
          (q) =>
            r.left < q.right + 4 &&
            r.right > q.left - 4 &&
            r.top < q.bottom + 4 &&
            r.bottom > q.top - 4,
        ).length;
        const next = (inside ? 1000 : 0) - overlaps * 1500;
        if (next > score) {
          score = next;
          best = { x, y, r };
        }
        if (inside && !overlaps) break;
      }
      label.style.left = best.x + "px";
      label.style.top = best.y + "px";
      used.push(label.getBoundingClientRect());
    }
  }
  function draw() {
    if (!active()) return;
    const m = model();
    storyLayer.clearLayers();
    pins.clear();
    for (const link of m.unit.links || []) {
      const a = locById.get(link.from),
        b = locById.get(link.to);
      L.polyline([locLL(a), locLL(b)], {
        pane: "story",
        color: "#a28c61",
        weight: 1.5,
        dashArray: "5 6",
        interactive: false,
      }).addTo(storyLayer);
    }
    const places = [...m.unit.places].sort(
      (a, b) => Number(b.id === m.unit.focus) - Number(a.id === m.unit.focus),
    );
    for (const p of places) {
      const loc = locById.get(p.id),
        isCurrent = p.id === m.unit.focus,
        marker = L.marker(locLL(loc), {
          pane: "story",
          zIndexOffset: isCurrent ? 40 : 0,
          icon: L.divIcon({
            className: "guide-pin",
            html: `<button type="button" aria-label="${esc(m.step.people[p.id] || m.step.people[loc.readingId] || p.label || loc.name)}，${esc(loc.name)}" class="${isCurrent ? "current" : "related"} ${focusedPlace === p.id ? "picked" : ""}"><i></i><span class="guide-pin-label"><b>${esc(m.step.people[p.id] || m.step.people[loc.readingId] || p.label || loc.name)}</b><small>${esc(loc.name)}${isCurrent ? " · 当前发生" : p.role === "departure" ? " · 此前出发地" : ""}</small></span></button>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          }),
        }).addTo(storyLayer);
      marker.on("click", () => highlight(p.id));
      pins.set(p.id, { marker });
    }
    const note = document.getElementById("story-map-note");
    note.hidden = false;
    note.textContent = m.step.mapTitle;
    const view = visibleRect();
    note.style.left = view.width / 2 + "px";
    note.style.maxWidth = Math.max(120, view.width - 100) + "px";
    requestAnimationFrame(() => resume());
  }
  function resume(returnToStory = false) {
    if (!active()) return;
    if (returnToStory) document.querySelector(".guide-body").scrollTop = 0;
    window.AtlasScript?.apply(document.getElementById("story-view"));
    window.AtlasScript?.apply(document.getElementById("story-map-note"));
    for (const { marker } of pins.values())
      window.AtlasScript?.apply(marker.getElement());
    layoutPins();
  }
  function highlight(id) {
    if (!pins.has(id)) return;
    focusedPlace = id;
    for (const [key, { marker }] of pins)
      marker
        .getElement()
        ?.querySelector("button")
        .classList.toggle("picked", key === id);
    document
      .querySelectorAll("[data-guide-place]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.guidePlace === id)),
      );
  }
  function render(root) {
    const m = model();
    if (!m) return false;
    selected = m.step.unit;
    if (!window.AtlasReader?.isOpen()) {
      const resume = new URLSearchParams({s:String(storyIndex),su:selected});
      window.AtlasJourneyReturn?.writeHash(resume);
      window.AtlasActivity?.record({key:'guide:'+m.g.id,kind:'guide',title:'继续故事 · '+m.g.guide.title,detail:m.step.title,href:'#'+resume});
    }
    try {
      localStorage.setItem(
        "sanguo-story-guide-progress-v1",
        JSON.stringify({ group: m.g.id, unit: selected }),
      );
    } catch {}
    document.body.classList.add("story-guide-active");
    setTimeout(() => {
      if (window.AtlasReader) warm();
    }, 250);
    const { g, step, n, steps, unit } = m;
    root.setAttribute("aria-label", g.guide.title);
    const previous = Number.isInteger(g.guide.previous)
      ? `<button data-story-step="${g.guide.previous}">← 上一节</button>`
      : "<button disabled>← 上一幕</button>";
    const next = Number.isInteger(g.guide.nextChapter)
      ? `<button class="guide-next" data-guide-next-chapter="${g.guide.nextChapter}" data-guide-next-paragraph="${esc(g.guide.nextParagraph || "")}">${esc(g.guide.nextLabel || "继续读原文")} →</button>`
      : Number.isInteger(g.guide.next)
        ? `<button class="guide-next" data-story-step="${g.guide.next}">${esc(g.guide.nextLabel || `下一节：${STORY_ENTRIES[g.guide.next].title}`)} →</button>`
        : '<button class="guide-next" data-story-directory>查看故事目录 →</button>';
    const sideStory = window.AtlasSideData?.stories.find((s) => s.chapter === g.chapter && s.paragraphs.includes(step.quote.paragraph));
    root.innerHTML = `<header class="guide-heading"><div class="guide-topline"><button data-story-exit>← ${AtlasNavigation.storyBackLabel()}</button><span>${esc(g.guide.yearLabel || `${g.year}年`)} · ${esc(g.guide.period || "赤壁前夕")}</span></div><h2>${esc(g.guide.title)}</h2><p>${esc(g.guide.question)}</p><div class="guide-tools"><label>跳到这一幕<select data-guide-select aria-label="选择故事场景">${steps.map((s,i)=>`<option value="${esc(s.unit)}" ${i===n?"selected":""}>${i+1}. ${esc(s.title)}</option>`).join("")}</select></label><button type="button" class="guide-map-toggle" aria-expanded="false">展开地图</button></div><nav class="guide-progress" aria-label="这节故事的各幕">${steps.map((s, i) => `<button data-guide-step="${esc(s.unit)}" aria-label="第${i + 1}幕：${esc(s.title)}" aria-current="${i === n ? "step" : "false"}"><span>${i + 1}</span></button>`).join("")}</nav></header><article class="guide-body" aria-live="polite"><div class="guide-scene-meta">第 ${n + 1} / ${steps.length} 幕 · ${esc(step.placeLabel || (unit.focus ? locById.get(unit.focus).name : "具体地点未明"))}</div><h3>${esc(step.title)}</h3><p class="guide-story-text">${esc(step.text)}</p>${illustrations[step.unit] ? `<figure class="guide-illustration"><img src="images/story/${illustrations[step.unit]}-v1.webp" alt="${esc(step.title)}的场景插画" loading="lazy" decoding="async" width="960" height="400"><figcaption>AI 场景插画 · 艺术想象</figcaption></figure>` : ""}<div class="guide-people-heading">图上的人 · 点名字可高亮位置</div><div class="guide-people" aria-label="图上的人物与地点">${unit.places.map((p) => `<button data-guide-place="${esc(p.id)}" aria-pressed="false"><b>${esc(step.people[p.id] || step.people[locById.get(p.id).readingId] || p.label || locById.get(p.id).name)}</b><span>${esc(locById.get(p.id).name)}</span></button>`).join("")}</div><details class="guide-map-explanation"><summary>地图与改编说明</summary><p>${esc(step.why)}</p></details><div class="guide-source"><div>原文 · 第${g.chapter}回第${Number(step.quote.paragraph.split("p")[1])}段</div><blockquote data-original-script>${esc(step.quote.text)}</blockquote><button data-guide-read="${esc(step.unit)}">${g.passage ? "打开这一段原文与注释 ↗" : "打开这一段原文 ↗"}</button></div>${sideStory ? `<aside class="guide-side-story"><span>换一个人的眼睛看这一幕</span><p>${esc(sideStory.role)} · ${esc(sideStory.gameTitle)}</p><button data-side-open="${esc(sideStory.id)}">读番外，走进这一程 ↗</button><small>本站虚构延伸 · 随时返回这一幕</small></aside>` : ""}${n === steps.length - 1 && g.guide.finish ? `<p class="guide-finish">${esc(g.guide.finish)}</p>` : ""}</article><footer class="guide-navigation">${n === 0 ? previous : `<button data-guide-step="${esc(steps[n - 1].unit)}">← 上一幕</button>`}${n < steps.length - 1 ? `<button class="guide-next" data-guide-step="${esc(steps[n + 1].unit)}">下一幕 <span>→</span></button>` : next}</footer>`;
    // Keep the active scene visible when long chapters overflow the progress row.
    const progress = root.querySelector(".guide-progress");
    const current = progress.querySelector('[aria-current="step"]');
    if (progress.scrollWidth > progress.clientWidth && current) {
      const offset =
        current.getBoundingClientRect().left -
        progress.getBoundingClientRect().left +
        progress.scrollLeft;
      progress.scrollLeft = Math.max(
        0,
        Math.min(
          progress.scrollWidth - progress.clientWidth,
          offset - (progress.clientWidth - current.offsetWidth) / 2,
        ),
      );
    }
    root
      .querySelector(".guide-illustration img")
      ?.addEventListener(
        "error",
        (event) => event.currentTarget.closest("figure").remove(),
        { once: true },
      );
    root.querySelector(".guide-body").scrollTop = 0;
    window.AtlasScript?.apply(root);
    window.AtlasExperience?.syncGuideMap();
    shown++;
    return true;
  }
  function select(id) {
    const m = model();
    if (!m) return false;
    const next = m.steps.find(
      (s) => s.unit === id || s.relatedUnits?.includes(id),
    );
    if (!next) return false;
    const activeElement = document.activeElement;
    const inNext = activeElement?.classList.contains("guide-next"),
      inPrevious = activeElement?.closest(".guide-navigation") && !inNext;
    selected = next.unit;
    focusedPlace = null;
    render(document.getElementById("story-view"));
    draw();
    queueFocus();
    if (inNext)
      document.querySelector(".guide-next")?.focus({ preventScroll: true });
    else if (inPrevious)
      document
        .querySelector(".guide-navigation button:first-child")
        ?.focus({ preventScroll: true });
    else
      document
        .querySelector(`[data-guide-step="${selected}"]`)
        ?.focus({ preventScroll: true });
    syncHash();
    return true;
  }
  function leave() {
    document.body.classList.remove("story-guide-active", "guide-map-expanded");
    const note = document.getElementById("story-map-note");
    note.style.removeProperty("left");
    note.style.removeProperty("max-width");
    pins.clear();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }
  function openFromUnit(id) {
    const g = source.groups.find((g) =>
      g.guide?.steps.some((s) => s.unit === id || s.relatedUnits?.includes(id)),
    );
    if (!g) return false;
    const i = Number.isInteger(g.guide.storyIndex)
      ? g.guide.storyIndex
      : Number(g.passage.split("-")[1]) - 1;
    AtlasReader?.close({ navigate: false });
    startStory(i);
    select(id);
    return true;
  }
  document.getElementById("story-view").addEventListener("change", (e) => {
    if (e.target.matches("[data-guide-select]")) select(e.target.value);
  });
  document.getElementById("story-view").addEventListener("click", (e) => {
    const step = e.target.closest("[data-guide-step]"),
      place = e.target.closest("[data-guide-place]"),
      read = e.target.closest("[data-guide-read]"),
      continuation = e.target.closest("[data-guide-next-chapter]");
    if (step) {
      e.preventDefault();
      e.stopPropagation();
      select(step.dataset.guideStep);
    }
    if (place) {
      e.stopPropagation();
      highlight(place.dataset.guidePlace);
    }
    if (continuation) {
      e.stopPropagation();
      AtlasReader.open({
        chapter: Number(continuation.dataset.guideNextChapter),
        paragraph: continuation.dataset.guideNextParagraph || undefined,
        full: true,
        fromGuide: true,
      });
    }
    if (read) {
      e.stopPropagation();
      const u = AtlasStoryIndex.get(read.dataset.guideRead);
      const quoted = model()?.step;
      AtlasReader.open({
        chapter: u.chapter,
        scene: u.passage,
        unit: u.id,
        paragraph:
          quoted?.unit === u.id ? quoted.quote.paragraph : u.anchor.paragraph,
        fromGuide: true,
      });
    }
  });
  map.on("moveend zoomend", () => requestAnimationFrame(layoutPins));
  window.AtlasGuide = {
    active,
    render,
    draw,
    focus,
    queueFocus,
    resume,
    leave,
    select,
    openFromUnit,
    reset: () => {
      selected = null;
    },
    writeHash: (p) => {
      if (active()) p.set("su", model().step.unit);
    },
    getState: () => {
      const m = active() ? model() : null;
      return m
        ? {
            active: true,
            unit: m.step.unit,
            step: m.n + 1,
            total: m.steps.length,
            places: m.unit.places.map((p) => p.id),
            focus: m.unit.focus,
            renderCount: shown,
          }
        : { active: false };
    },
  };
  document.dispatchEvent(new Event("atlas-guide-ready"));
  function warm() {
    if (!active() || !window.AtlasReader) return;
    const chapter = model().g.chapter;
    if (warmed.has(chapter)) return;
    warmed.add(chapter);
    window.AtlasReader.prepare(chapter).then(() => {
      resume();
    });
  }
  if (storyIndex !== null) {
    renderStory();
    drawStoryRoute();
    refreshMarkers();
    queueFocus();
    syncHash();
  }
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));
  idle(warm, { timeout: 1000 });
  document
    .getElementById("story-view")
    .addEventListener("pointerover", warm, { once: true, passive: true });
})();
