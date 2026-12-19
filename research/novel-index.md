# 让一个人进入图志

以徐盛为例。在 [224 年](http://127.0.0.1:8788/atlas.html#world=224&actor=徐盛)看当年行动，在[原著](http://127.0.0.1:8788/atlas.html#world=224&open=refs-ivknh7)查字面出现的 44 段，搜[徐盛与曹丕](http://127.0.0.1:8788/atlas.html#world=224&open=refs-ivknh7-kc9ff9)可缩到 4 段。选“全书”可以离开本年相关回目。点开段落才能判断两人是否见过、是否在同一地。

选[沿原著读徐盛](http://127.0.0.1:8788/atlas.html#world=224&hero=徐盛&part=reed-men-false-walls-and-storm)，35 个导读片段可以顺读、换人，或看导读提到的京口。年图看的是建业一侧的史事。同一地点也可以分别承担人物所在、去向、旧事、消息来源等作用。切到[王粲的首段](http://127.0.0.1:8788/atlas.html#world=198&hero=王粲&part=jingzhou-council&land=1)，从 198 年进来，仍会看到这一回关联的是 208 年。原著片段以回次排序，片段的相邻关系没有地理含义。

[分段编译器](../scripts/index-guides.cjs) 按 [全文导读](../site/story-scenes.js) 的原句边界定位。每个称谓在每个片段保留一处原文字位。同一段话也可跨两幕。正长度为字面检出，负长度为只在该处有效的在场引句。重建时另存相应校读场景和原句区间供回查。校读清单列出一段对应多幕、只有角色称谓、跨年和年图引句不符的情况。校读者可改别称表后重跑全书，无须添加一套人物剧情。

## 增补检索

1. 优先核对本地原著的姓名写法。校订后的纪事、年图、英雄名册、既有查找别名和“姓…名…字…”式自述已参与建索引。单纯增加可检索的人名只需在 [original-terms.cjs](../scripts/original-terms.cjs) 的 readings 增补如 `吴兰:[]`。有证据的别名可放在数组中。保留原著用字、回次与理由，避免单字或泛称。
2. 在仓库根目录重建并查看校读清单。修改检索词和原著时提交生成的 [novel-postings.js](../site/novel-postings.js) 和 [novel-segments.js](../site/novel-segments.js)，无需重写情节。清单保存在本机的 `artifacts/novel-review.md`。

```sh
node scripts/index-original.cjs
node scripts/review-original.cjs
node scripts/index-original.cjs --check
node scripts/asset-versions.cjs
node --test tests/*.test.cjs
node build-atlas.cjs
```

3. 在图志里用简体、繁体、别名分别试，点到原文确认高亮。抽查早中晚各部、冷门人物和歧义姓名。优先查清单里没有命中、多人同段但缺选读、或只有文字命中的人。合并校正同样适用于清单和站点。

## 哪些结论可以自动给出

| 层次 | 所需依据 |
| --- | --- |
| 原著提及、同段提及 | 同一电子本逐段匹配，保留字面、回次、段号。较长写法优先，如张翼德。遇到已知重字如公明，停用该别名。 |
| 某年相关回目 | 仅由该年纪事关联的回目筛选。一回可跨年，段落可能涉及前因后果。 |
| 同场、分别在何处 | 逐段核对在场者与地名。书信、议论、追忆须区分。只有已校读的场景才能映回对应的地点。 |
| 年图上的行动 | 见[年度人物取舍](year-people.md)。按行动及史料选取，区域示意另标。 |

同名异人可能命中同一条检索，称谓、代词、缺字与单字省称也可能漏掉。姓名词条数与人数有别。统计仅用于找线索，不能据此判断戏份、会面、阵营或历史重要性。
