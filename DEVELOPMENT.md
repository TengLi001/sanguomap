# 三国图志 · 开发接续

在仓库根目录执行 `python3 preview.py`，打开 [卷首](http://127.0.0.1:8788/)。改动本地脚本和样式后执行 `node scripts/asset-versions.cjs`，然后 `node --test tests/*.test.cjs` 和 `node build-atlas.cjs`。生成文件在 artifacts，验收资料放 artifacts/qa，不提交。史料修订另见 [研究门槛](research/goal.md)。

本地开发分支 `development/atlas-continuity`，从与远端同步的 d98e97a 起步。未推送，未发布。旧 Sites 首页访问曾返回 403。分轮验证和设计取舍见[前九周期](DEVELOPMENT-history.md)。

## 主线与入口

- [年图与人物](http://127.0.0.1:8788/atlas.html#world=198) · [两水绕下邳](http://127.0.0.1:8788/atlas.html#world=198&open=sketch-xiapi-0) · [沿汉水](http://127.0.0.1:8788/atlas.html#world=219&at=fancheng&along=han)。一张地图读年、地和人。97 年、190 条人物史事、175 处地名。标清实地、相关地、古今水系和证据范围。
- [关羽年表](http://127.0.0.1:8788/atlas.html#world=219&actor=关羽) · [华容道](http://127.0.0.1:8788/atlas.html#world=208&pair=关羽.曹操&when=pass) · [徐盛与曹丕](http://127.0.0.1:8788/atlas.html#world=224&hero=徐盛&with=曹丕&part=reed-men-false-walls-and-storm)。全书生成姓名、同篇和原句地名索引。661 种姓名可查，人物纪事、同篇、同段与同场分开。另见[原著索引](research/novel-index.md)与[地名校读](research/place-names.md)。
- [当年游历](http://127.0.0.1:8788/atlas.html#world=208&open=outings) · [草船借箭](http://127.0.0.1:8788/atlas.html#world=208&at=sanjiangkou&play=oars) · [空城听琴](http://127.0.0.1:8788/atlas.html#world=228&at=xicheng&play=qin)。番外保留原地、原句和人物。两个新游戏含在单文件中。旧独立页用本地站点体验。

## 第十周期 · 几人同在这一年

从「208 年刘备、曹操、孙权分别在哪里」查起。先把不同人的确切片段放回同一张图，再从图上选人换年，简化查一个人和查多个人的选择。之后回看没有专写情节的人如何进入星图与地图，检验从人物到地理、原文、分享、续读的一整条路。保留来源差异与无据可标的空白。

55. [三人同图](http://127.0.0.1:8788/atlas.html#world=208&co=刘备.曹操.孙权)　[换到樊城](http://127.0.0.1:8788/atlas.html#world=208&co=刘备.曹操.孙权&pick=crowd._._)　[许田与许都](http://127.0.0.1:8788/atlas.html#world=199&co=汉献帝.刘备.关羽.伏皇后)。先合并同段，各人可独立换条目。年尺标出有记录的年份，保留未标人名，史事只称相关地。204 项单测通过，含 696 条记录和 23,723 组首选在窄屏的布局。Chrome 四种尺寸 256 组，修正伏皇后与祝融夫人在紧凑布局中漏标。上周期全部 41 组浏览器脚本完成。下一步简化查人的第一屏。

56. [陈宫](http://127.0.0.1:8788/atlas.html#world=198&find=陈宫)　[王粲](http://127.0.0.1:8788/atlas.html#world=198&find=王粲)　[李丰](http://127.0.0.1:8788/atlas.html#world=198&find=李丰)。查人先读当年关联地或演义原句，同名先分读。移去重复的平铺纪事，目录内二次检索与返回都保留。查多人先看同图，再看同段。支持「关羽和曹操一共有过哪些重要交集？」。207 项单测通过。断网逐个查 661 人名及称谓、三种站点宽度抽查，往返查人、人物相遇、原著和地图脚本通过。回到同图时等三人的地图标识都显示再量位置。下一步让读者能在「人物」直接选一组。

57. [从 208 年选人](http://127.0.0.1:8788/atlas.html#world=208&open=people.coNames)　[从樊城再加一人](http://127.0.0.1:8788/atlas.html#world=208&co=刘备.曹操.孙权&pick=crowd._._&open=people.coNames)。从「人物」直接勾两至四位，也能按别称和姓名成组选。显示将标出的地点，保留带入的手选片段。可标点者历年 182 位，完整名录仍可查未定位者。208 项单测通过。四种 Chrome 尺寸含断网、刷新和键盘，加测人物目录、合读、全文检索与 256 组地图布局。复查王粲发现第 40 回的襄阳卡仍打开进入时的 198 年，接下来区分来路与读图依据。

58. [从 198 年读王粲与 208 年襄阳](http://127.0.0.1:8788/atlas.html#world=208&hero=王粲&part=jingzhou-council&land=1&via=198)　[周瑜的 210 年与同回 211 年](http://127.0.0.1:8788/atlas.html#world=210&hero=周瑜&part=zhouyu-final-journey-to-baqiu&land=1&open=bookDates)。人物、两人和原著摘读分清本段选幕、同篇选幕、同回纪事，来路年 `via` 与正在使用的 `world` 可分别恢复。跨年可换参考年。211 项单测覆盖来路与 9,440 条人名片段，Chrome 四种尺寸测城卡、纸本、换人、读图和离线，江陵和华阴两处改为双向核对年份。下一步回应「人物最后一次出现在哪里」。

59. [关羽最后一次出现在哪里](http://127.0.0.1:8788/atlas.html#world=208&find=关羽最后一次出现在哪里)　[陆逊](http://127.0.0.1:8788/atlas.html#world=245&find=陆逊最后一次出场)　[马忠分读](http://127.0.0.1:8788/atlas.html#world=219&open=last-ui4ixs)。首尾对读按原文段落排序。661 种姓名及称谓分成 672 组，668 组有姓名提及，179 组有在场选段，115 组末幕能落到场景地点。身后报信与追叙另列，移除 117.15 的江油报信后同图保留 695 条。214 项单测通过，四尺寸 Chrome 复核在场、追叙、姓名、原句、换人、刷新、折返，含 320 宽断网。下一步处理跨年纪事混入场景、查找入口选项过密。
