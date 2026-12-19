# 三国图志 · 开发接续

在仓库根目录执行 `python3 preview.py`，打开 [卷首](http://127.0.0.1:8788/)。改动本地脚本和样式后执行 `node scripts/asset-versions.cjs`，然后 `node --test tests/*.test.cjs` 和 `node build-atlas.cjs`。生成文件在 artifacts，验收资料放 artifacts/qa，不提交。史料修订另见 [研究门槛](research/goal.md)。

## 第一周期 · 从一座城读懂一年

基线 d98e97a，2026-12-19 核对 GitHub main 一致。原 Sites 首页从开发环境访问仍为 Cloudflare 403。保留卷首、星空和江行的沉浸感，先补上城点、史事与文学之间的断点。计划按城池依据、两图对读、史料原文、返回定位、人物查找、推理体验推进。

1. [209 年江陵](http://127.0.0.1:8788/atlas.html#world=209&at=jiangling) 原来只给下一条小说纪事 280 年。现按既有 18 个地点的裁定起年与小说合排，在全图地点卡区分考订与底色推测。江陵三标记限定城域，新野标出驻军。Chrome 手机视口与桌面检查江陵转年、新野卡片，104 项单测通过，重建离线版。开发预览入口改为重新验证缓存，避免旧 HTML 引用旧脚本。
