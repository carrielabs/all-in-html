# PRD 变更记录

## 2026-07-05

- 建立 `docs/prd/` 双 PRD 体系。
- 新增 `product-prd.md`，作为研发/交接 PRD。
- 新增 `website-prd.md`，作为官网内容 PRD。
- 新增 `README.md`，说明 PRD 文档分工。
- 将根目录 `PRD.md` 调整为文档入口，不再承载完整需求正文。
- 明确研发 PRD 负责提取和生成的实现规则，官网 PRD 负责展示内容、页面模块和文案规则。
- 将 `website-prd.md` 调整为官网内容源，移除研发式实现说明，补充可直接用于官网生成的展示文案和展示边界。
- 补齐 `.env.example`、`LICENSE`、`CONTRIBUTING.md`、文件组织规范、交接检查清单和开源项目交接说明。
- 明确 `projects.json`、`vendor/`、`dist/`、`output/`、`.playwright-cli/` 等文件的交接和忽略规则。
- 新增根目录 `CHANGELOG.md`，作为接手人优先可见的项目变更记录。
- 复核 `vendor/` 上游许可证，新增 `docs/open-source/license-review.md`。
- 将 `dist/<project>/index.html` 调整为默认项目官网，`template-gallery.html` 保留模板 Gallery。
- 增加 PRD、README 和交接文档的静态门禁测试。
