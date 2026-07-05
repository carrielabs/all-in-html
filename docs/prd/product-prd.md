# 项目官网出版器研发/交接 PRD

## 1. 产品定位

一句话定位：项目官网出版器把本地项目资料提取成结构化内容，并生成可对外展示、可继续编辑、可验收的项目官网。

详细定位：它不是普通 HTML 模板生成器，也不是让 AI 从零编一套页面。它的核心工作是读取项目根目录里的真实资料，包括 README、PRD、AGENTS、docs、package、截图和 git 信息，先形成项目画像，再转成官网内容模型，最后注入真实开源模板，输出官网候选版本、模板 Gallery、审计报告和交接文件。

这个产品的重点是两件事：

- 提取内容：从项目资料里提炼目标用户、痛点、方案、功能、卖点、Roadmap、链接、截图和技术栈。
- 生成官网：把提取后的内容按官网表达规则组织起来，并用真实开源模板生成 HTML。

## 2. 目标用户

| 用户 | 真实需求 |
|---|---|
| 个人 AI 项目开发者 | 做了多个本地项目，需要把项目整理成作品集、案例页或对外展示页 |
| 独立开发者 | 项目已有功能，但 README 和代码太技术，客户或合作方看不懂价值 |
| 小团队产品负责人 | 需要把内部工具、MVP、演示系统包装成专业介绍页 |
| 交付型开发者或咨询顾问 | 需要快速把项目整理成客户能理解、能验收、能继续编辑的官网材料 |

## 3. 用户痛点

### 3.1 项目资料分散，别人看不懂项目价值

一个项目通常同时有 README、PRD、docs、代码目录、截图和部署信息。开发者自己知道项目做了什么，但外部访问者只看到零散文件，很难判断它解决什么问题、适合谁、有什么价值。

### 3.2 每个项目都手写官网，成本很高

项目一多，重复整理定位、用户、痛点、功能、卖点、截图和 Roadmap 会很耗时间。手写一次可以接受，长期维护多个项目展示页就会变成负担。

### 3.3 普通 AI 生成页面容易失真

直接让 AI 写官网，常见结果是页面看起来完整，但里面有假按钮、假截图、假 GitHub、空泛卖点和模板残留。这样的页面不能交付，也不适合对外宣传。

### 3.4 模板复用容易变成“假复用”

很多做法只是写一个模板来源标记，或者复制少量 CSS，然后整页自写。这样既不尊重开源模板，也无法稳定产出不同风格的页面。

### 3.5 生成结果缺少验收证据

没有机器可读报告时，很难判断页面是否真的读取了项目资料、是否保留模板结构、是否清掉假内容、是否可以交接给下一个人继续维护。

## 4. 产品价值

### 4.1 把项目资料变成可交付内容资产

系统不只生成 HTML，还会输出 `project.json`、`website-content.json`、`brand-style.json`、`template-selection.json`、`page-plan.json` 等结构化产物。接手人可以知道内容从哪里来、经过了什么转换、最后落到哪个页面版本里。

### 4.2 用真实开源模板承载项目内容

页面结构、字体、布局和组件来自真实开源项目，包括 `beautiful-html-templates`、`html-anything`、`huashu-design` 和 `frontend-slides`。系统不是把模板名写进 HTML，而是要求保留模板主体结构并通过测试验证。

### 4.3 让官网内容更像产品介绍，不像字段搬运

系统会把内部资料转换成访问者能理解的表达：这是给谁用、解决什么问题、怎么解决、为什么值得看、下一步怎么行动。来源证据留在 JSON 和审计报告里，不放到官网前台。

### 4.4 避免假内容破坏可信度

体验链接、GitHub 链接、截图、数据和案例必须真实存在才展示。缺失时不放空按钮、不写占位、不编造。

### 4.5 交付时自带验收报告

`npm run verify` 会重新生成官网并检查必需文件、禁止内容、模板复用、静态视觉质量和 adapter-ready 状态。交接时可以用报告证明生成结果不是空模板。

## 5. 产品目标

### 5.1 当前版本目标

- 支持本地项目资料提取。
- 支持官网前台内容模型生成。
- 支持真实开源模板库存扫描和分类。
- 支持 adapter-ready 模板选择。
- 支持多版本 HTML 候选输出。
- 支持模板 Gallery、质量审计和机器可读验收报告。

### 5.2 交接前目标

- 让新人能根据 PRD 和实现逻辑文档复原整条流程。
- 让研发知道每个模块输入什么、输出什么、完成标准是什么。
- 让官网表达和研发实现分开维护。
- 明确提取规则和生成规则，避免后续继续靠临时理解开发。

### 5.3 产品化目标

- 补齐 Silex 可视化编辑闭环。
- 增加更多 adapter-ready 模板。
- 明确默认官网和 Gallery 的最终入口关系。
- 支持更多真实项目案例。
- 后续可包装成 Skill 或一键发布工具。

## 6. 功能概览

| 功能名称 | 功能能力描述 | 实现方案 | 当前状态 | 后续要求 |
|---|---|---|---|---|
| 项目配置读取 | 读取 `projects.json` 中的项目根目录、风格、链接和模块偏好 | `scripts/generate.mjs` 解析 JSON 并调用 `publishProjects()` | 已实现 | 增加配置校验和错误提示 |
| 项目资料提取 | 从本地项目根目录读取 README、PRD、AGENTS、docs、package、截图和 git remote | `src/extract.mjs` 轻量读取，`src/project-profile.mjs` 用 Repomix 深度读取 | 已实现两条路径 | 后续统一或明确两条路径的使用边界 |
| 项目画像生成 | 生成项目名、定位、用户、痛点、方案、卖点、功能、Roadmap、链接和截图 | 输出 `project.json` 或 `project-profile.json` | 已实现 | 增加字段完整性报告 |
| 官网内容模型 | 把内部项目画像转成官网前台内容 | `buildWebsiteContentFromProfile()` 输出 `website-content.json` | 已实现 | 持续优化普通项目的表达质量 |
| 品牌风格提取 | 提取颜色、圆角、字体气质、布局密度和组件风格 | `src/brand-style.mjs` 使用 PostCSS、sharp、node-vibrant | 已实现 | 增加更稳定的 URL 视觉提取 |
| 开源模板库存扫描 | 登记 beautiful、html-anything、huashu、frontend-slides 的真实模板和风格来源 | `src/style-registry.mjs` 扫描 `vendor/` | 已实现 | 补充更多 evidenceSelectors |
| 模板选择 | 从库存中选择 primary 和 alternatives | `src/template-selection.mjs` 按 adapter、交付形态、品牌、密度、数据需求打分 | 已实现 | 提高无强品牌项目的匹配准确度 |
| Page Plan | 决定 adapter-ready 模板保留哪些页面、删除哪些页面 | `src/template-slot-maps.mjs` | 已实现首批模板 | 扩展更多模板 slot map |
| HTML 候选生成 | 将官网内容注入真实模板，生成默认官网和多个候选版本 | `src/open-source-render.mjs` 和 `src/beautiful-adapters.mjs` | 已实现 | 持续优化默认官网选择 |
| 模板 Gallery | 展示所有 beautiful 模板状态和候选版本入口 | `renderTemplateGalleryHtml()` | 已实现 | 改善 Gallery 与默认官网的入口关系 |
| 项目列表入口 | 汇总多个项目生成总入口 | `renderCatalogHtml()` | 已实现 | 增加项目信息摘要和筛选 |
| 质量审计 | 输出文件级、模板复用、静态视觉审计 | `src/quality-audit.mjs`、`template-audit.mjs`、`visual-audit.mjs` | 已实现 | 增加更细的文案质量审计 |
| Silex 交接 | 生成可视化编辑交接文件 | `src/silex-handoff.mjs` | 交接说明已实现 | 完成导入、编辑、导出闭环 |
| VvvebJs 交接 | 提供轻量编辑器备选方案 | `src/vvveb-handoff.mjs` | 候选说明已实现 | 验证真实浏览器编辑体验 |
| 静态验收 | 执行测试、生成、扫描、报告 | `scripts/verify.mjs` | 已实现 | 后续增加 PRD 文档门禁 |
| 浏览器验收 | 用 Playwright 打开页面并检查视觉问题 | `scripts/verify-browser.mjs` | 已实现但不默认执行 | 需要用户明确同意后运行 |

## 7. 业务流程 / 用户地图

### 7.1 角色地图

| 角色 | 关注点 | 典型动作 |
|---|---|---|
| 项目作者 | 想把项目整理成对外可看的官网 | 配置项目路径，运行生成命令，查看候选页面 |
| 接手开发者 | 想知道系统怎么实现和怎么验收 | 阅读研发 PRD、实现逻辑文档和验收报告 |
| 官网内容维护者 | 想优化对外表达 | 阅读官网 PRD，调整定位、痛点、价值和页面结构 |
| 客户或访问者 | 想快速判断项目是否有价值 | 打开生成的官网或项目列表页 |

### 7.2 主流程

```text
准备项目目录
  -> 配置 projects.json
  -> 运行 npm run generate
  -> 系统提取项目资料
  -> 生成 project.json
  -> 转换 website-content.json
  -> 提取 brand-style.json
  -> 扫描并选择模板
  -> 生成 page-plan.json
  -> 输出 variants/*.html
  -> 输出模板 Gallery 和项目列表
  -> 运行 npm run verify
  -> 根据报告决定是否交付或继续编辑
```

### 7.3 内容提取到官网生成流程

```text
README / PRD / AGENTS / docs / package / screenshots / git remote
  -> 项目画像
  -> 官网内容模型
  -> 模板选择
  -> 页面计划
  -> HTML 候选版本
  -> 质量审计
```

## 8. 需求详情

### 8.1 项目配置

目标：用户能用一个 JSON 文件告诉系统要处理哪些项目。

输入：

- `projects.json`
- 每个项目至少包含 `root`
- 可选字段包括 `style`、`demoUrl`、`githubUrl`、`modules`

处理规则：

- `root` 必须解析成绝对路径。
- `style` 通过 `normalizeStyleId()` 映射成真实模板 ID。
- 用户手动提供的 `demoUrl` 和 `githubUrl` 优先级高于项目内自动提取。
- `modules` 只影响 page-plan，不应该强行改写项目内容本身。

完成标准：

- 配置合法时能生成 `dist/`。
- 配置为空时给出明确错误。
- 输出项目 slug 不应包含空格或危险字符。

### 8.2 项目资料提取

目标：从项目根目录提取能支持官网生成的真实信息。

提取范围：

| 来源 | 提取内容 |
|---|---|
| `README.md` | 项目名、定位、功能列表、Demo 链接、截图引用 |
| `PRD.md` | 目标用户、痛点、方案、功能范围、Roadmap |
| `AGENTS.md` / `CLAUDE.md` | 项目约束、生成纪律、禁止事项 |
| `docs/**/*` | 业务说明、功能说明、图片、补充资料 |
| `package.json` | package name、description、dependencies、devDependencies |
| `app` / `pages` / `routes` / `components` | 页面名、路由名、组件名、可推断模块 |
| 截图目录 | 产品截图或展示素材 |
| `.git/config` | GitHub remote |

提取规则：

- 先读显式文档，再从功能名和目录结构推断。
- 显式内容优先于推断内容。
- 用户手动传入链接优先于自动读取。
- 找不到的信息留在内部草稿或省略，不得编造。
- 提取结果必须记录 `sources`，方便交接追踪。

完成标准：

- 至少生成项目名、定位、问题、方案、卖点和 Roadmap。
- 不能把模板假文案当作项目资料。
- 不能把缺失链接变成官网前台按钮。

### 8.3 官网内容生成

目标：把项目画像转换成访问者能看懂的官网内容。

输出：

- `website-content.json`

生成规则：

- Hero 要回答给谁用、解决什么问题、带来什么结果。
- Problem 写真实痛点，不写字段解释。
- Solution 写产品路径，不写抽象口号。
- Highlights 写产品卖点，和痛点区分开。
- Features 写功能模块，不堆模板词。
- Screens 有截图用截图，没有截图用模块图或流程图。
- CTA 只展示真实存在的链接。

完成标准：

- 前台内容不出现 README、PRD、AGENTS、docs、package.json 等内部来源词。
- 不出现占位文案、空链接说明或未验证素材说明。
- 不出现假 Demo 或假 GitHub。

### 8.4 品牌风格提取

目标：从项目已有资产中提取风格信号，用于模板选择。

输入：

- 线上 URL
- 截图、logo、favicon
- CSS、SCSS、HTML style
- Tailwind 配置
- 组件代码

输出：

- `brand-style.json`

完成标准：

- 有证据才输出品牌色。
- 低置信度时 `confidence=low`，不强行补颜色。
- evidence 数组必须记录来源。

### 8.5 模板库存和选择

目标：保证页面来自真实开源模板，而不是自写仿模板。

模板来源：

- `beautiful-html-templates`
- `html-anything`
- `huashu-design`
- `frontend-slides`

选择规则：

- primaryTemplate 必须是 `adapter-ready`。
- 模板必须属于官网交付形态。
- 分数必须达到最低阈值。
- 库存模板只能进入预览或备选，不能当成高质量交付。

完成标准：

- `template-selection.json` 有 primary、alternatives、rejected 和 reason。
- `template-selection.md` 能让人读懂为什么选这个模板。

### 8.6 Page Plan

目标：控制模板页面保留、删除和内容槽位注入。

要求：

- 每个 adapter-ready 模板必须有 slot map。
- 没有真实数据时删除数据图表页。
- 未选中的页面进入 `removedPages`。
- 输出 `data-page-plan` 标记。

完成标准：

- `page-plan.json` 包含首批 adapter-ready 模板。
- 每个模板至少删除一个不适合当前内容的页面。
- adapter-ready HTML 不残留原模板业务假数据。

### 8.7 HTML 生成和输出

目标：输出可打开、可审计、可继续编辑的 HTML 候选版本。

输出：

- `dist/index.html`
- `dist/<project>/index.html`
- `dist/<project>/template-gallery.html`
- `dist/<project>/variants/*.html`

当前规则：

- `dist/index.html` 是项目列表入口。
- `dist/<project>/index.html` 是默认项目官网。
- `dist/<project>/template-gallery.html` 是模板 Gallery。
- `variants/*.html` 是不同模板生成的官网候选版本。

完成标准：

- 每个 variant 必须保留真实模板主体结构。
- 每个 HTML 必须有机器可读来源标记。
- 不得整块覆盖模板 body 后自写页面。

### 8.8 编辑器交接

目标：让生成结果能进入后续人工编辑或可视化编辑。

当前输出：

- `edit-guide.md`
- `silex-handoff.json`
- `vvveb-handoff.json`

完成标准：

- 不能声称已完成未验证的自动回写。
- Silex 只能标记为手动交接已准备。
- VvvebJs 只能标记为轻量编辑候选。

### 8.9 验收和报告

目标：每次交付都能用机器报告证明结果可用。

验收命令：

```bash
npm test
npm run verify
```

完成标准：

- 测试通过。
- 生成通过。
- 静态扫描通过。
- 生成项目级和总级 `verification-report.json`。
- `quality-audit.md` 记录模板复用、静态视觉和未执行项。

## 9. 数据需求边界

### 9.1 输入数据边界

系统只读取本地项目根目录内的公开项目资料，不读取 `.env`、密钥、token 或敏感配置。

`brand-style.mjs` 会跳过：

- `.git`
- `node_modules`
- `vendor`
- `dist`
- `output`
- `.playwright-cli`

### 9.2 输出数据边界

官网前台只展示访问者需要看的内容。来源证据、置信度、文件路径和内部扫描信息只能出现在：

- `project.json`
- `brand-style.json`
- `quality-audit.md`
- `verification-report.json`
- 交接文件

### 9.3 链接和截图边界

- Demo 链接必须来自用户配置或 README。
- GitHub 链接必须来自用户配置或 git remote。
- 截图必须来自真实目录。
- 缺失时不展示，不编造。

## 10. 测试和验收

### 10.1 默认门禁

| 命令 | 验证内容 |
|---|---|
| `npm test` | 单元测试、发布流程、模板复用、adapter、page-plan、风格差异 |
| `npm run verify` | 测试、生成、必需文件、禁止内容、模板复用、静态视觉、报告写入 |

### 10.2 浏览器验收

`npm run verify:browser` 会启动本地服务并用 Playwright 检查页面。它不是默认门禁，低性能模式下必须得到用户明确同意后再运行。

### 10.3 失败停止规则

同类测试、构建或验收连续失败两次时停止修改，汇报：

- 失败命令
- 失败原因
- 已尝试方案
- 下一步需要用户确认的选择

## 11. 版本计划

### 11.1 V0.1 本地出版流水线

目标：本地项目进来，结构化内容和 HTML 候选版本出去。

范围：

- 项目扫描。
- 内容模型。
- 模板库存。
- 多版本 HTML。
- 静态验收。

### 11.2 V0.2 交接和编辑闭环

目标：接手人能复原，非技术用户能继续编辑。

范围：

- 完成 Silex 导入、编辑、导出、再验收。
- 持续优化默认官网和 Gallery 的入口体验。
- 增加更多 adapter-ready 模板。
- 补充文档门禁。

### 11.3 V0.3 对外发布能力

目标：让项目官网能进入真实发布和展示流程。

范围：

- 一键发布。
- 多项目作品集。
- 更多行业模板。
- Skill 化调用。

## 12. 技术架构

需要放。原因是这个项目的交接重点不是页面样式，而是内容提取、模板复用、生成验收这条流水线。如果不写技术架构，新人很难复原系统。

### 12.1 架构图

```text
配置层 projects.json
  -> 提取层 extract / project-profile
  -> 内容层 website-content
  -> 风格层 brand-style / style-registry
  -> 决策层 template-selection / page-plan
  -> 渲染层 open-source-render / beautiful-adapters
  -> 交付层 dist / handoff / audit
  -> 验收层 npm test / npm run verify
```

### 12.2 关键技术

| 技术 | 用途 |
|---|---|
| Node.js ESM | 命令行和生成器主体 |
| Repomix | `profile` 路径下打包项目上下文 |
| PostCSS safe parser | 解析 CSS 和 HTML style 颜色 |
| sharp | 提取图片主色 |
| node-vibrant | 辅助提取图片调色板 |
| Playwright | 浏览器视觉验收，非默认执行 |
| node:test | 自动化测试 |

## 13. 完成标准

研发交接视角下，完成必须同时满足：

- 文档能说明产品是什么、谁用、解决什么问题。
- 研发能根据 `product-prd.md` 和 `functional-logic.md` 复原功能。
- 官网表达能根据 `website-prd.md` 生成对外页面。
- 提取规则和生成规则单独写清楚。
- 功能概览覆盖当前所有主要模块。
- 数据边界和验收方式清楚。
- `npm test` 和 `npm run verify` 通过。
