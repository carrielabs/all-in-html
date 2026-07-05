# 项目官网出版器 PRD 入口

本项目采用双 PRD 体系，不再把研发交接和官网表达写进同一个文件。

## 文档入口

| 文档 | 用途 |
|---|---|
| `docs/prd/product-prd.md` | 研发/交接 PRD，说明功能模块、实现逻辑、数据流、需求详情、完成标准和验收 |
| `docs/prd/website-prd.md` | 官网内容 PRD，沉淀可直接用于官网生成的定位、痛点、价值、页面模块和展示文案 |
| `docs/prd/README.md` | PRD 文档地图 |
| `docs/prd/changelog.md` | PRD 变更记录 |
| `docs/implementation/functional-logic.md` | 函数级实现逻辑和字段流转 |
| `docs/handoff/file-organization.md` | 文件命名、目录职责和交接打包规则 |
| `docs/open-source/README.md` | 开源项目交接说明和 vendor 目录规则 |
| `docs/open-source/license-review.md` | vendor 上游许可证复核和商用风险分级 |

## 读取顺序

研发或交接先读：

1. `docs/prd/product-prd.md`
2. `docs/implementation/functional-logic.md`
3. `docs/handoff/README.md`
4. `docs/handoff/file-organization.md`

官网、销售表达或内容生成先读：

1. `docs/prd/website-prd.md`
2. `docs/prd/product-prd.md`
3. `docs/open-source-integration.md`

## 当前产品定位

项目官网出版器把本地项目资料提取成结构化内容，并生成可对外展示、可继续编辑、可验收的项目官网。

它的核心目标是跑通两件事：

- 提取内容：从项目根目录提炼真实项目资料。
- 生成官网：把提取后的内容注入真实开源模板，输出可交付 HTML 和验收报告。

## 维护规则

- 研发、交接、数据流和验收改动，更新 `docs/prd/product-prd.md`。
- 官网表达、对外卖点、页面结构、展示素材和文案规则改动，更新 `docs/prd/website-prd.md`。
- 具体源码链路改动，更新 `docs/implementation/functional-logic.md`。
- 文件命名、目录职责、交接打包规则改动，更新 `docs/handoff/file-organization.md`。
- 重大 PRD 调整，写入 `docs/prd/changelog.md`。
