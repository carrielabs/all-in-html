# 项目变更记录

## 2026-07-05

- 建立双 PRD 体系：研发/交接 PRD 和官网内容 PRD 分开维护。
- 将根目录 `PRD.md` 调整为文档入口，不再承载完整需求正文。
- 补齐官网内容 PRD，使其可直接作为官网生成器的展示内容来源。
- 补齐交接基础文件：`.env.example`、`LICENSE`、`CONTRIBUTING.md`。
- 补齐交接文档：`docs/handoff/file-organization.md`、`docs/handoff/checklist.md`。
- 补齐开源项目交接说明：`docs/open-source/README.md`。
- 明确本机配置、生成产物、临时日志、大体积开源副本和依赖目录的忽略规则。
- 将 `dist/<project>/index.html` 调整为默认项目官网，`template-gallery.html` 保留模板 Gallery。
- 新增 vendor 上游许可证复核和 PRD/README/交接文档静态门禁。

## 2026-07-04

- 建立项目官网出版器的基础生成流程。
- 支持本地项目资料读取、官网内容提炼、模板选择、多版本 HTML 输出和静态验收。
- 接入 `beautiful-html-templates`、`html-anything`、`huashu-design`、`frontend-slides`、`Silex`、`VvvebJs` 等开源来源的验证和登记流程。

更多 PRD 变更记录见 `docs/prd/changelog.md`。
