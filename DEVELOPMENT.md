# 三国图志 · 开发接续

在仓库根目录执行 `python3 preview.py`，打开 [卷首](http://127.0.0.1:8788/)。改动本地脚本和样式后执行 `node scripts/asset-versions.cjs`，然后 `node --test tests/*.test.cjs` 和 `node build-atlas.cjs`。生成文件在 artifacts，验收资料放 artifacts/qa，不提交。史料修订另见 [研究门槛](research/goal.md)。

本地开发分支 `development/atlas-continuity`，从与远端同步的 d98e97a 起步。未推送，未发布。旧 Sites 首页访问曾返回 403。分轮验证和设计取舍见[前十二周期](DEVELOPMENT-history.md)。

## 主线与入口

- [年图与人物](http://127.0.0.1:8788/atlas.html#world=198) · [两水绕下邳](http://127.0.0.1:8788/atlas.html#world=198&open=sketch-xiapi-0) · [沿汉水](http://127.0.0.1:8788/atlas.html#world=219&at=fancheng&along=han)。一张地图读年、地和人。97 年、193 条人物史事、175 处地名。标清实地、相关地、古今水系和证据范围。
- [关羽年表](http://127.0.0.1:8788/atlas.html#world=219&actor=关羽) · [华容道](http://127.0.0.1:8788/atlas.html#world=208&pair=关羽.曹操&when=pass) · [徐盛与曹丕](http://127.0.0.1:8788/atlas.html#world=224&hero=徐盛&with=曹丕&part=reed-men-false-walls-and-storm)。全书生成姓名、同篇和原句地名索引。661 种姓名可查，人物纪事、同篇、同段与同场分开。另见[原著索引](research/novel-index.md)与[地名校读](research/place-names.md)。
- [当年游历](http://127.0.0.1:8788/atlas.html#world=208&open=outings) · [草船借箭](http://127.0.0.1:8788/atlas.html#world=208&at=sanjiangkou&play=oars) · [空城听琴](http://127.0.0.1:8788/atlas.html#world=228&at=xicheng&play=qin)。番外保留原地、原句和人物。两个新游戏含在单文件中。旧独立页用本地站点体验。

## 第十三周期 · 同一个人的星图和山河

从卷首、年图、查找、原文各选一位人物，核对所读的年代、会面的依据和返回路径。先让人一眼分出在场、提及和同篇，再看选幕与全书人名如何互通。中段按人物轨迹和地域读图重新检查，没有证据的路线保持空白。末轮从多人、小游戏和复访角度复查产品。

73. [后堂与屏后](http://127.0.0.1:8788/atlas.html#world=207&hero=刘备&part=liubiao-misses-chance)　[殿后出言](http://127.0.0.1:8788/atlas.html#world=220&hero=曹丕&part=same-root-beans-immediate-poem-spares-zhi&within=79.14&witness=frombehind)。金线连同场，隔着屏风、江面或内外门各有位置，其余标明同段、同篇。换人以本篇引用与身份同时锁定场景，保留同段内不同原句。239 项单测，825 条选幕引用、812 个换人方向，浏览器桌面及 320 断网各验 939 种排布。赤壁地图能标示战事，却尚不能表现船、寨和江面的相对关系，下一步处理。

74. [隔江望帆](http://127.0.0.1:8788/atlas.html#world=208&scene=sails&role=cao)　[黄盖的火船](http://127.0.0.1:8788/atlas.html#world=208&hero=黄盖&part=caihe-executed-fireboats-depart&within=49.32&witness=sails&land=1)。年图和全书共用上下两幅。上图分清赤壁纪事与三江口导读，下图按原句标示相对位置。点人名换读，复点查原句。241 项单测，Chrome 五种尺寸，含 320 离线、换人保持缩放、查城、重开原文、返回原视角与减少动效。下一步以雾里听鼓的三人判断串起演义、史料与一局游戏。

75. [江雾两端](http://127.0.0.1:8788/atlas.html#world=208&scene=fog&role=liang)　[鲁肃问话](http://127.0.0.1:8788/atlas.html#world=208&hero=鲁肃&part=fog-arrows-on-both-sides&within=46.8&witness=fog&land=1)。鼓声从草船传到曹营。三个判断分别回到原句，点船入局，跟孙权受箭对读。241 项单测，五种屏宽检查同舟换人、标记相让、隔段读令、从全书与年图进游戏。另玩到两舷满载、跨年查史料、回到结局再回原图。重读吕布时发现 113 篇虽可查，却还难挑出几处起读，下一步从全书证据自动选篇。

76. [吕布](http://127.0.0.1:8788/atlas.html#world=198&hero=吕布&open=bookParts)　[樊建](http://127.0.0.1:8788/atlas.html#world=198&hero=樊建&open=bookParts)　[吴蜀两位马忠](http://127.0.0.1:8788/atlas.html#world=219&hero=马忠&open=bookNames)。672 组姓名中，291 份长目录提供自动选读与连续播放。按原篇顺序，优先选在场、年图、对读和关系，其他人可直接看带姓名的底本文字。243 项单测核对 1,430 处，桌面与 320 离线打开全部长目录，另走手机、平板、换人、返回与重开。实走年图发现同一页两个入口都打开星图，下一步让单幕和全书的用途从地图上就能看懂。

77. [从年图读吕布](http://127.0.0.1:8788/atlas.html#world=198&actor=吕布)　[诸葛亮为何痛哭](http://127.0.0.1:8788/atlas.html#world=228&hero=诸葛亮&part=masu-death-liubei-warning-remembered&within=96.6)。年图直接看当幕，选读先在原图展开目录。校齐 903 条角色引句，13 处不再跳到别段。另 4 个限定称谓也能沿原句进入全书。回到第 96 回，蒋琬同场，刘备被追忆。245 项单测，桌面及窄屏离线各走 87 个引句入口、58 个年图入口，抽查手机和平板。白门楼同段分开会面和临终，短选读优先接年图会面。下一步回到卷首、人物、游历和复访做全局复盘。

78. [白帝托孤目录](http://127.0.0.1:8788/#view=library&season=223)　[草船借箭](http://127.0.0.1:8788/#view=library&season=208&q=草船借箭)　[马忠](http://127.0.0.1:8788/#view=library&season=208&q=馬忠)。卷首目录从 138 篇平铺改为原段所在的四篇。424 条纪事标题、120 回回目与 657 种底本姓名可查，同名分读，游戏复用地图上的入口。320、390、820、1440 实走选读、翻页重开、原著、游戏、查图和返回。上一轮全站复查发现从目录等处点入未指定引句的原文会误取江面图字段，已在 6c4a690 修复，受影响的五组路径复跑通过。

**周期复盘**　从 198 年下邳能一路读吕布、选白门楼、换刘备、查原文，回到原年。读者还可以从故事名入局、按人选读。四篇目录降低了选择负担，最窄屏上长题仍会截短。重新体验纸本导读时发现，跳到黄盖的火船后，点人物只会点亮旧地图，同一原段在年图中的人物、江面和时间仍需自己另找。优先打通两种读法，并核对对应精度。以上是开发时的模拟试玩。

## 第十四周期 · 沿着书里的地名回到山河

先看纸本导读与原句如何回到同一人、同一段、同一幅图。再从检索遗漏、行迹依据和多地变化评估人物与地图覆盖。后半程亲自走通开卷、辨地、查人、短玩、回访和分享，再决定有无必要加玩法。

79. [纸本望帆](http://127.0.0.1:8788/#s=70&su=caihe-executed-fireboats-depart)　[江雾](http://127.0.0.1:8788/#s=67&su=fog-arrows-on-both-sides)　[荆州三地](http://127.0.0.1:8788/#s=0&su=jingzhou-council)。1,533 幕导读按图签推荐 1,492 处人物和 41 处原句。编译时从同一份人物范围、年表和文句生成，332 处能直接接上选幕。含地点选择共 1,603 个入口逐一还原。四种屏宽走通纸本切地点、江面换人、重开和回原幕。新链接无来路时仍回年图。255 幕首选图与导读开始年不同，已有来源说明。下一步把第 120 回等处明确的分段年代带到读图年份里。

80. [孙休托孤](http://127.0.0.1:8788/atlas.html#world=264&hero=孙休&part=sunxiu-dies-sunhao-replaces-child-heir&within=120.1&land=1&open=bookDates)　[司马懿装病](http://127.0.0.1:8788/atlas.html#world=249&hero=司马懿&part=lisheng-visits-sima-feigned-deafness&within=106.24&land=1&via=238&open=bookDates.read-106-22)。62 处原文纪年与 4 处导读标年入图，原句可核验。第 101 回同段前后分读 231 和 234 年，吴建兴二年与蜀建兴二年分开。逐字复核所有依据，四种屏宽含离线重开。没有明文的相邻几幕仍可能反复跳年，尤其末回。下一步让读者看清当前段落在本回时间上的位置。

81. [羊祜与陆抗](http://127.0.0.1:8788/atlas.html#world=264&hero=羊祜&part=yanghu-lukang-hunting-wine-medicine&within=120.7&land=1&open=bookDates)。导读缺少直接纪年时，先从前后有依据的年份之间选择同回纪事，否则借用邻幕参照，可点回出处。44 个首选入口明确提示借图。末回连读从 264 到 280 年，徐盛与曹丕仍按 224 年读。252 项单测，四屏实测含离线、换年和读回前后文。逐组比对发现第 21、38、66 回仍会向前翻年，需要按原文与现有资料分清回叙和旧纪事差错。

82. [张飞赶到](http://127.0.0.1:8788/atlas.html#world=199&scene=rain&role=zhang&trace=1)　[伏后诀别](http://127.0.0.1:8788/atlas.html#world=214&open=event-e226)。在校订层校齐煮酒、车胄之死与伏皇后遇害的读图年份，附[文本依据](research/novel-index.md)。保留原记录与编号。第 21 回 10 幕都接到 199 年。新的张飞年表在最窄图上曾挤掉主角，现可将同地点的三四人排成两行。252 项单测，实走 320 宽的旧链接。第 38、66 回有明确的回叙与分地叙事，下一步让读者看见为何往回翻年。

83. [江东回叙](http://127.0.0.1:8788/atlas.html#world=202&hero=孙权&part=jiangdong-refuses-hostage&within=38.18&land=1&via=208&open=bookDates)　[许都宫中](http://127.0.0.1:8788/atlas.html#world=214&hero=伏完&part=empress-fu-entrusts-mushun-letter&within=66.23&land=1&via=215&open=bookDates)。两回转叙分七段，每段指向原著纪年或同回纪事，补 38.18 和 38.19 两个原句。第 38 回按 207、202、203、208 年读图，第 66 回由 215 回到 214，再读 215。253 项单测与四种屏宽实走，含重开和 320 断网版。接下来从卷首、图、故事和游玩重审整条路径。
