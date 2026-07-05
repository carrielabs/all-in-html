# 文档目录

这个目录用于保存项目官网出版器的产品、交接、选型和验收资料。

## 文件地图

| 文件 | 作用 |
|---|---|
| `../PRD.md` | PRD 入口，说明双 PRD 分工 |
| `prd/README.md` | PRD 文档地图 |
| `prd/product-prd.md` | 研发/交接 PRD，说明功能模块、实现逻辑、数据流和验收 |
| `prd/website-prd.md` | 官网内容 PRD，沉淀可直接用于官网生成的定位、痛点、价值、页面模块和展示文案 |
| `../README.md` | 快速启动和命令说明 |
| `../CHANGELOG.md` | 项目变更记录 |
| `handoff/README.md` | 给接手人的项目交接说明 |
| `handoff/file-organization.md` | 文件命名、目录职责、忽略规则和交接打包建议 |
| `handoff/checklist.md` | 交接前检查清单 |
| `implementation/functional-logic.md` | 功能实现逻辑，说明每条命令、函数链路、字段流转和验收规则 |
| `open-source-integration.md` | 开源项目拉取、安装、验证和接入边界 |
| `open-source/README.md` | 开源项目交接说明、vendor 目录规则和许可证提醒 |
| `open-source/license-review.md` | vendor 上游许可证复核和商用风险分级 |
| `style-injection-registry.md` | 开源风格注入规则和模板注册表要求 |
| `template-selection.md` | 默认模板选择逻辑 |
| `brand-style-extraction.md` | 品牌风格提取规则 |
| `editor-evaluation.md` | Silex / VvvebJs 可视化编辑器验证记录 |
| `../CONTRIBUTING.md` | 协作、修改和验收规则 |
| `../LICENSE` | 项目授权边界和三方许可证提醒 |

## 文档维护规则

- `PRD.md` 是 PRD 入口，不承载完整需求。
- `docs/prd/product-prd.md` 是研发和交接主文档。
- `docs/prd/website-prd.md` 是官网内容和对外表达主文档。
- `README.md` 只放最短使用说明，不承载完整产品逻辑。
- `docs/handoff/file-organization.md` 说明哪些文件要保留、忽略或单独打包。
- `docs/open-source/README.md` 说明 `vendor/` 和上游开源项目怎么交接。
- 新增重要功能时，同步更新对应 PRD、README 和相关 docs 文件。
- 不要在官网前台展示内部来源证据，来源证据只放在 JSON、审计报告和交接文档里。
- `dist/`、`output/`、`.playwright-cli/` 是生成或验收产物，不作为文档源。
- `vendor/` 是本地开源副本，体积大，默认不进入 Git。
