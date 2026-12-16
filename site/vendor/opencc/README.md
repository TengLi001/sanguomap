# OpenCC-JS 1.4.2

固定版本来自 npm 发布包 `opencc-js@1.4.2`，只托管 UMD full bundle 与许可证。

- 项目：https://github.com/nk2028/opencc-js
- 发布包：https://registry.npmjs.org/opencc-js/-/opencc-js-1.4.2.tgz
- MIT 和 Apache-2.0：见 LICENSE、Apache-2.0.txt、THIRD_PARTY_LICENSES.md。
- 仅在首次打开阅读器时加载。字形显示转换不改写本地电子底本；繁体正文恢复原始节点文本，不通过简体反推。


## 阅读专用组件（2026-10-23）

`core.js` 保留官方 1.4.2 核心原文件。`reader.js` 由 `node tools/build_reader_script.cjs` 生成：保留完整繁转简规则、兼容字归一化、简转繁的全部单字规则与本站文本实际出现的词组；不含其他地区预设。词组优先级和最长匹配均采用官方算法。

构建时逐项比较本站 JSON 字段、原文各段、地名别名、代码与页面文案，以及其简体结果，和 full.js 转换结果保持一致。新增/改写文案后重新生成；发布执行 `--check` 验证。阅读器只加载有内容指纹的 reader.js，full.js 留作离线构建和校验参照。繁体原文仍直接使用底本，不通过简体反推。
