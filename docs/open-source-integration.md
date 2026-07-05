# 开源骨架验证与选型记录

## 真实拉取结果

| 项目 | 本地路径 | 结果 |
|---|---|---|
| html-anything | `vendor/html-anything` | 已 clone、已安装、typecheck 通过、168 个测试通过 |
| open-design | `vendor/open-design` | 已 clone，但本轮明确不接入 150 套设计系统，不参与默认生成和验收 |
| huashu-design | `vendor/huashu-design` | 已 clone、已安装；作为 Skill、风格库、验证脚本和 demo 复用 |
| frontend-slides | `vendor/frontend-slides` | 已 clone；作为风格发现和演示表达参考 |
| beautiful-html-templates | `vendor/beautiful-html-templates` | 已 clone；34 个完整 HTML 模板已登记为 deck-site / poster-site 官网候选 |
| Silex | `vendor/Silex` | 已 clone、已安装、build 通过；作为 HTML 可视化编辑器首选 |
| VvvebJs | `vendor/VvvebJs` | 已 clone；安装失败，原因是旧 `node-sass` 在当前 Node/Python 环境下编译失败 |

## 主骨架选择

当前主骨架选择 `html-anything`，并与 `beautiful-html-templates` 的 deck-site / poster-site 能力库合并。

原因：

- `beautiful-html-templates` 提供 34 个完整 HTML 模板，当前主要是 deck-site / poster-site 交付形态。
- `html-anything` 提供 81 个 `example.html`，按 scrolling-site、deck-site、poster-site、component、component-enhanced-site、non-site-output 登记。
- 默认输出不再固定为 3 个 demo，也不再把 deck/poster 排除出项目官网。
- 生成器只做本地内容提炼和注入，不把开源项目替换成自写页面。

## 设计系统选择

本轮不接入 `open-design` 的 150 套设计系统。后续如果重新启用，必须先单独建立 tokens/components 的真实复用门禁，不能只把设计系统名写进 HTML。

## 视觉方向选择

`huashu-design` 作为视觉质量与多方向方法来源。

当前已验证：

- `references/design-styles.md` 包含网页 20 种 + PPT 20 种风格库。
- Skill 明确要求真实视觉方向，而不是让用户在文字里盲选。
- 适合作为模板选择、字体组合、视觉温度和信息密度的判断来源。

## 当前已接入的真实模板库存

生成时不再手写一套相似 HTML。`src/open-source-render.mjs` 会读取真实模板文件，保留 CSS、字体、结构类名和视觉骨架，再把本地项目提炼出的内容注入进去。

默认官网交付必须先通过交付形态分类和浏览器可用性验收。当前 beautiful 库存分类结果：

| 交付形态 | 数量 | 默认官网输出 |
|---|---:|---|
| deck-site | 20 | 是，作为发布会 / pitch deck / 产品故事官网候选 |
| poster-site | 14 | 是，作为海报式 / campaign 式官网候选 |
| scrolling-site | 0 | 当前 beautiful 没有传统滚动官网 |

当前 beautiful 的 34 个模板都保留为真实开源模板库存；首批 `adapter-ready` 模板代表已经完成“标准短字段 -> 模板槽位”的内容注入适配，其余模板只能算库存预览，不能说成已经完成高质量项目内容交付。

## 当前硬测试

`npm test` 会验证：

- 内容提炼读取 `AGENTS.md`、`PRD.md`、`README.md`。
- 生成内容包含真实目标用户、问题、方案、卖点。
- 普通业务项目也必须提炼出具体业务对象、痛点、方案和 Roadmap，不能只生成通用官网话术。
- 输出 HTML 不允许出现占位文案、空链接说明或未验证素材说明。
- beautiful 模板必须全部登记 deliveryType / interactionMode / contentCapacity / bestFor / requiredRuntime。
- beautiful 模板报告必须记录 adapter-ready 数量和库存预览数量，避免把“已登记”伪装成“已完成内容适配”。
- 默认官网版本可以来自 scrolling-site、deck-site、poster-site；component 用于局部增强。
- 默认输出不应为空；报告必须记录不同交付形态数量。
- 旧的自写 `data` / `portfolio` 版本不再生成，html-anything 必须基于真实 example.html 注入内容。

`npm run verify` 是当前统一验收门，会依次执行：

- `npm test`
- `npm run generate`
- 扫描 `dist/project-site-publisher`，禁止假 demo、假 GitHub、旧模板文案和占位类内容。
- 检查真实产物是否包含 `index.html`、`project.json`、`design-brief.md`、`edit-guide.md`、`quality-audit.md`。
- 检查 `verification-report.json` 是否记录默认官网候选数量、deliveryTypeCounts、interactionModeCounts 和 beautifulAdapterSummary。
- 如果存在默认 website 风格 HTML，检查它是否保留各自开源模板结构。
- 输出每个项目自己的 `verification-report.json`，记录内容指标、模板复用比例、禁止内容扫描和未执行的视觉验收项。
- 输出 `dist/verification-report.json`，汇总所有项目的验收状态。

`npm run verify:browser` 是显式的真实浏览器验收门，不会被 `npm run verify` 偷偷触发。它会：

- 临时启动本地静态服务器。
- 用 Playwright 打开每个项目的首页和默认风格版本（如有）。
- 截图到 `output/playwright/`。
- 检查控制台错误、横向溢出、文本越界和截图差异。
- 输出 `output/playwright/browser-visual-report.json`，并把对应项目报告里的 `visualBrowserReview`、`screenshotDiff` 标记为 `passed`。
