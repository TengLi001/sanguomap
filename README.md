[![三国图志 · 一百二十回演义，一卷可游的山河](media/cover.jpg)](https://github.com/user-attachments/assets/eb89dda5-2629-4e8a-9312-fc2503cc981f)

<h1 align="center">三国图志 · Sanguomap</h1>

<p align="center">
  在地图上读《三国演义》。沿江行舟，逐年看城，点一句引文回到书中。<br>
  <em>An interactive atlas of Romance of the Three Kingdoms</em>
</p>

<p align="center">
  <a href="https://github.com/TengLi001/sanguomap/releases/latest/download/sanguomap.html"><b>下载离线图志</b></a>　 · 　
  <a href="https://github.com/user-attachments/assets/eb89dda5-2629-4e8a-9312-fc2503cc981f">▶ 33 秒宣传片</a>　 · 　
  <a href="#本地运行">本地运行</a>
</p>

https://github.com/user-attachments/assets/eb89dda5-2629-4e8a-9312-fc2503cc981f

## 从赤壁顺流而下，为什么会倒退六回？

第四十九回，曹操在北岸等来江南的一簇帆影。把船往下游划一站，到了柴桑，书却翻回第四十三回。鲁肃和孔明才刚刚上船，孙刘两家还没谈妥。

![大江东去实录，船从赤壁驶向柴桑](media/river.gif)

打开离线图志，进入 **大江东去**，选 **赤壁**，点 **行舟**。到柴桑后，点「登舟望柴桑郡來」读原段。合上书，换成 **按回读**，你会从柴桑逆流回到赤壁。

这一程有两种顺序。江水把六座城连在一起，小说把故事的前因后果连在一起。

## 换个地方读三国

| 一城两图 · 荆州 | 英雄如星 · 桃园 |
| :--- | :--- |
| ![金线两侧分别为 208 年和 219 年的荆州](media/jingzhou.jpg) | ![刘备、关羽和张飞三颗星在月下相连](media/stars.jpg) |
| 拖动金线，对照 208 年与 219 年的荆州。点「逐年读」，看这十一年里发生过什么。 | 从桃园的三颗星开始，点一个人跟着他走。44 幕长卷里，有些人会再见，有些人就此别过。 |
| **三顾草庐 · 隆中** | **我的书斋 · 山河手记** |
| ![隆中山谷里可循歌声、叩柴门、等孔明醒来](media/longzhong.jpg) | ![书斋里的摘句、地名与手记](media/desk.jpg) |
| 在画里找路，循歌声、留一封信，等孔明醒来。访记里还能补读错过的线索。 | 把原句和地点记在一起。从手记点年份回到地图，点引文回到原段。 |

全书 **120 回**，图上可查 **173 个地点**，收录 **424 条校订后纪事**。年尺覆盖公元 **184–280 年**，势力范围按 **38 个时点**示意，边界据哈佛 CHGIS V5 郡级多边形数字化生成（学术研究用途）。河流与地形取自现代地理资料，年代沿用演义叙事，番外为虚构故事。

## 本地运行

**只想读书**　下载 [sanguomap.html](https://github.com/TengLi001/sanguomap/releases/latest/download/sanguomap.html)，保存后用现代浏览器打开。单文件内含图志、原著和画卷，断网也能打开。

**要看完整站点**　纸本导读、在线底图和七个独立番外可从站点首页进入。装有 Python 3 即可启动，无需安装前端依赖。

```sh
git clone https://github.com/TengLi001/sanguomap.git
cd sanguomap
python3 preview.py
```

打开 [卷首](http://127.0.0.1:8788/)，也可以直达 [赤壁行舟](http://127.0.0.1:8788/atlas.html#river=3) · [荆州对读](http://127.0.0.1:8788/atlas.html#world=219&vs=208&at=jingzhou&lens=jingzhou) · [三顾草庐](http://127.0.0.1:8788/atlas.html#visits=) · [我的书斋](http://127.0.0.1:8788/atlas.html#desk=)。

> 手记和进度保存在当前浏览器。离线文件和本地站点各自保存，换设备或清理浏览器前，请先在书斋里备份。

## 开发与校读

站点源码和静态资源在 [site/](site/)。[纪事与地点](site/data.js)、[校订层](site/editorial.js) 和 [原著索引](site/data/reading/index.json) 分开维护。使用 Node.js 22 或更新版本，在仓库根目录运行以下命令。

```sh
node --test tests/*.test.cjs
node build-atlas.cjs
```

两个命令依次核对章节、势力数据与交互逻辑，生成 `artifacts/sanguomap.html`。生成文件不纳入 Git。若有意修订源数据，请同步检查 [文件校验值](tests/sources.json)。

发现地名、引文或人物关系有误，欢迎[提交问题](https://github.com/TengLi001/sanguomap/issues)，附上回目、原句和地图年份，方便一起核对。

## 许可

原创程序代码遵循 [GNU GPL v3.0 only](LICENSE)。分发受该协议约束的修改版时，须按 GPL 第 3 版提供相应源码。
