# 开源风格注入表

## 目的

这份表用于下一轮真实接入开源风格，避免再次出现“只写来源标记，但页面主体仍然自写”的问题。

核心原则：

- 本项目只做本地资料提炼和内容注入。
- 页面结构、视觉风格、字体、布局、组件和信息密度必须来自开源项目。
- 风格系统不能写死为 `saas`、`editorial`、`brutalist` 三个 demo。
- 每个生成页面必须能追溯到真实模板、设计系统或 Skill 风格来源。

## 当前盘点结果

| 来源 | 本地路径 | 数量 | 接入定位 | 是否可直接生成官网 |
|---|---:|---:|---|---|
| beautiful-html-templates | `vendor/beautiful-html-templates/templates/*/template.html` | 34 | deck-site / poster-site 官网候选 | 是，需与线程 0 能力库合并 |
| html-anything | `vendor/html-anything/next/src/lib/templates/skills/*/example.html` | 81 | scrolling-site、deck-site、poster-site、component、component-enhanced-site、non-site-output 全量登记 | 部分可直接用，部分做局部增强 |
| huashu-design | `vendor/huashu-design/references/design-styles.md` | 网页 20 + PPT 20 | 风格方法和审美约束 | 作为风格选择依据 |
| frontend-slides | `vendor/frontend-slides` | 模板和幻灯片骨架 | 发布感和叙事节奏 | 仅 deck/发布页场景 |

说明：本轮不接入 `open-design` 的 150 套设计系统。除非用户明确重新启用，否则它不进入注册表、默认变体和验收标准。

## 注入模式

| 模式 | 含义 | 允许修改 | 禁止行为 | 验收证据 |
|---|---|---|---|---|
| `template-html` | 直接使用完整 HTML 模板 | 文案、链接、图片、必要数据块 | 整块替换 `<body>` 后自写页面 | `data-style-source` 指向真实 `template.html`，保留模板核心 class/section |
| `example-html` | 使用 html-anything 的 example | 文案、链接、图片、符合原结构的数据 | 只保留 CSS 或 footer 来源说明 | `data-style-source` 指向真实 `example.html`，保留 example 的主体结构 |
| `method-style` | 使用 huashu-design 的风格库 | 根据风格 DNA 选择模板、字体、密度和布局 | 把风格名写进文案但视觉不变 | `data-style-method` 记录风格名，并通过布局/字体/密度测试 |
| `deck-shell` | 使用 frontend-slides 或 html-anything deck | 注入项目叙事内容 | 把官网做成普通长页冒充 deck | 保留 deck 翻页/页面结构 |

## 注册表字段

后续实现建议生成一个机器可读注册表，例如 `src/style-registry.mjs` 或 `src/style-registry.json`。

每条风格至少包含：

| 字段 | 说明 |
|---|---|
| `id` | 全局唯一 ID，例如 `beautiful:studio` |
| `provider` | `beautiful-html-templates`、`html-anything`、`huashu-design`、`frontend-slides` |
| `sourceFile` | 真实来源文件路径 |
| `metadataFile` | 可选，真实元数据路径 |
| `artifactKind` | `website`、`landing`、`deck`、`dashboard`、`article`、`social`、`email` 等 |
| `deliveryType` | `scrolling-site`、`deck-site`、`poster-site`、`component`、`component-enhanced-site`、`non-site-output` |
| `interactionMode` | `scroll`、`slide-nav`、`static-poster`、`component` |
| `contentCapacity` | `low`、`medium`、`high` |
| `bestFor` | `SaaS`、`AI工具`、`开发者工具`、`作品集`、`发布页`、`产品故事`、`社媒宣发` |
| `requiredRuntime` | `none`、`inline-js`、`external-assets` |
| `injectionMode` | 上一节中的注入模式 |
| `preserveBody` | 是否必须保留原模板 body 主体结构，默认 `true` |
| `contentSlots` | 可替换内容槽，例如 `hero.title`、`hero.subtitle`、`cta.demoUrl`、`sections.roadmap` |
| `evidenceSelectors` | 用于测试的核心 class、字体、section 或 token |
| `recommendedFor` | 适合的项目类型 |
| `avoidFor` | 不适合的项目类型 |

## 第一批已登记的完整模板库存

这些来自 `beautiful-html-templates`。它们保留为 deck-site / poster-site 官网候选；线程 0 会继续补专用交付能力，本线程只保证注册表字段能与能力库合并。

| ID | 来源文件 | 元数据 | 注入模式 | 用途判断 |
|---|---|---|---|---|
| `beautiful:8-bit-orbit` | `vendor/beautiful-html-templates/templates/8-bit-orbit/template.html` | `template.json` | `template-html` | 游戏化、复古、趣味项目 |
| `beautiful:biennale-yellow` | `vendor/beautiful-html-templates/templates/biennale-yellow/template.html` | `template.json` | `template-html` | 艺术展、活动、强视觉品牌 |
| `beautiful:block-frame` | `vendor/beautiful-html-templates/templates/block-frame/template.html` | `template.json` | `template-html` | 模块化项目官网 |
| `beautiful:blue-professional` | `vendor/beautiful-html-templates/templates/blue-professional/template.html` | `template.json` | `template-html` | B2B、SaaS、咨询、投资人材料 |
| `beautiful:bold-poster` | `vendor/beautiful-html-templates/templates/bold-poster/template.html` | `template.json` | `template-html` | 发布页、活动页、大字报 |
| `beautiful:broadside` | `vendor/beautiful-html-templates/templates/broadside/template.html` | `template.json` | `template-html` | 宣言式官网、观点型项目 |
| `beautiful:capsule` | `vendor/beautiful-html-templates/templates/capsule/template.html` | `template.json` | `template-html` | 产品型、工具型、轻量发布 |
| `beautiful:cartesian` | `vendor/beautiful-html-templates/templates/cartesian/template.html` | `template.json` | `template-html` | 数据、结构化、理性产品 |
| `beautiful:cobalt-grid` | `vendor/beautiful-html-templates/templates/cobalt-grid/template.html` | `template.json` | `template-html` | 科技感、系统感、网格强的项目 |
| `beautiful:coral` | `vendor/beautiful-html-templates/templates/coral/template.html` | `template.json` | `template-html` | 轻消费、温暖服务、内容产品 |
| `beautiful:creative-mode` | `vendor/beautiful-html-templates/templates/creative-mode/template.html` | `template.json` | `template-html` | 创作工具、设计工具 |
| `beautiful:daisy-days` | `vendor/beautiful-html-templates/templates/daisy-days/template.html` | `template.json` | `template-html` | 轻松、亲和、生活方式项目 |
| `beautiful:editorial-forest` | `vendor/beautiful-html-templates/templates/editorial-forest/template.html` | `template.json` | `template-html` | 内容型、研究型、沉稳品牌 |
| `beautiful:editorial-tri-tone` | `vendor/beautiful-html-templates/templates/editorial-tri-tone/template.html` | `template.json` | `template-html` | 编辑感官网、项目故事 |
| `beautiful:emerald-editorial` | `vendor/beautiful-html-templates/templates/emerald-editorial/template.html` | `template.json` | `template-html` | 高级内容、知识产品 |
| `beautiful:grove` | `vendor/beautiful-html-templates/templates/grove/template.html` | `template.json` | `template-html` | 温和、自然、组织型项目 |
| `beautiful:long-table` | `vendor/beautiful-html-templates/templates/long-table/template.html` | `template.json` | `template-html` | 数据表、清单、目录型项目 |
| `beautiful:mat` | `vendor/beautiful-html-templates/templates/mat/template.html` | `template.json` | `template-html` | 简洁产品说明 |
| `beautiful:monochrome` | `vendor/beautiful-html-templates/templates/monochrome/template.html` | `template.json` | `template-html` | 黑白高级、作品集、开发者工具 |
| `beautiful:neo-grid-bold` | `vendor/beautiful-html-templates/templates/neo-grid-bold/template.html` | `template.json` | `template-html` | 强识别度、开发者工具、AI 产品 |
| `beautiful:peoples-platform` | `vendor/beautiful-html-templates/templates/peoples-platform/template.html` | `template.json` | `template-html` | 社区、平台、协作产品 |
| `beautiful:pin-and-paper` | `vendor/beautiful-html-templates/templates/pin-and-paper/template.html` | `template.json` | `template-html` | 资料整理、知识库、文档型产品 |
| `beautiful:pink-script` | `vendor/beautiful-html-templates/templates/pink-script/template.html` | `template.json` | `template-html` | 个人品牌、创意项目 |
| `beautiful:playful` | `vendor/beautiful-html-templates/templates/playful/template.html` | `template.json` | `template-html` | 轻量工具、年轻化产品 |
| `beautiful:raw-grid` | `vendor/beautiful-html-templates/templates/raw-grid/template.html` | `template.json` | `template-html` | 工程工具、粗粝项目说明 |
| `beautiful:retro-windows` | `vendor/beautiful-html-templates/templates/retro-windows/template.html` | `template.json` | `template-html` | 复古、桌面感、实验项目 |
| `beautiful:retro-zine` | `vendor/beautiful-html-templates/templates/retro-zine/template.html` | `template.json` | `template-html` | Zine、内容发布、个人项目 |
| `beautiful:sakura-chroma` | `vendor/beautiful-html-templates/templates/sakura-chroma/template.html` | `template.json` | `template-html` | 视觉柔和、消费产品 |
| `beautiful:scatterbrain` | `vendor/beautiful-html-templates/templates/scatterbrain/template.html` | `template.json` | `template-html` | 创意、实验、非标准叙事 |
| `beautiful:signal` | `vendor/beautiful-html-templates/templates/signal/template.html` | `template.json` | `template-html` | 科技、通讯、警报、监控类 |
| `beautiful:soft-editorial` | `vendor/beautiful-html-templates/templates/soft-editorial/template.html` | `template.json` | `template-html` | 温和编辑感官网 |
| `beautiful:stencil-tablet` | `vendor/beautiful-html-templates/templates/stencil-tablet/template.html` | `template.json` | `template-html` | 产品展示、移动端、视觉样机 |
| `beautiful:studio` | `vendor/beautiful-html-templates/templates/studio/template.html` | `template.json` | `template-html` | 设计感强、品牌声明、创作工具 |
| `beautiful:vellum` | `vendor/beautiful-html-templates/templates/vellum/template.html` | `template.json` | `template-html` | 高级文档、研究、知识产品 |

## html-anything 接入规则

`html-anything` 有 81 个 `example.html`。必须全部登记进注册表，生成项目官网时按 deliveryType 选择：scrolling-site 可直接整页输出，component / component-enhanced-site 可作为局部增强，deck-site / poster-site 作为发布型官网候选，non-site-output 只在用户明确选择对应输出时使用。

优先用于官网的条目：

| ID | 来源文件 | 注入模式 | 备注 |
|---|---|---|---|
| `html-anything:saas-landing` | `vendor/html-anything/next/src/lib/templates/skills/saas-landing/example.html` | `example-html` | SaaS 官网，但不能再作为唯一默认 |
| `html-anything:web-proto-editorial` | `vendor/html-anything/next/src/lib/templates/skills/web-proto-editorial/example.html` | `example-html` | 编辑感官网 |
| `html-anything:web-proto-brutalist` | `vendor/html-anything/next/src/lib/templates/skills/web-proto-brutalist/example.html` | `example-html` | 粗野主义官网 |
| `html-anything:web-proto-soft` | `vendor/html-anything/next/src/lib/templates/skills/web-proto-soft/example.html` | `example-html` | 柔和官网 |
| `html-anything:pricing-page` | `vendor/html-anything/next/src/lib/templates/skills/pricing-page/example.html` | `example-html` | 商业化模块 |
| `html-anything:waitlist-page` | `vendor/html-anything/next/src/lib/templates/skills/waitlist-page/example.html` | `example-html` | MVP 等待名单 |
| `html-anything:prototype-web` | `vendor/html-anything/next/src/lib/templates/skills/prototype-web/example.html` | `example-html` | Web 产品原型展示 |
| `html-anything:docs-page` | `vendor/html-anything/next/src/lib/templates/skills/docs-page/example.html` | `example-html` | 开发者工具文档官网 |
| `html-anything:digital-eguide` | `vendor/html-anything/next/src/lib/templates/skills/digital-eguide/example.html` | `example-html` | 指南、教程、知识产品 |
| `html-anything:dashboard` | `vendor/html-anything/next/src/lib/templates/skills/dashboard/example.html` | `example-html` | 管理后台或数据产品展示 |
| `html-anything:live-dashboard` | `vendor/html-anything/next/src/lib/templates/skills/live-dashboard/example.html` | `example-html` | 实时数据产品 |
| `html-anything:flowai-team-dashboard` | `vendor/html-anything/next/src/lib/templates/skills/flowai-team-dashboard/example.html` | `example-html` | AI 团队协作类产品 |

其余 `article`、`deck`、`social`、`email`、`invoice`、`resume` 类模板也要登记；deck/poster 属于官网交付形态，social/email/invoice/resume 属于 non-site-output。

## huashu-design 接入规则

`huashu-design` 是风格方法库，不是普通 HTML 模板库。它的接入方式：

- 从 `references/design-styles.md` 抽取网页 20 种风格名和适配场景。
- 生成时记录 `data-style-method`，例如 `Warm Editorial`、`Neo-Brutalism`。
- 用它决定模板选择、字体组合、视觉温度、信息密度，不允许只把风格名写进 footer。

最低接入要求：

| 字段 | 要求 |
|---|---|
| 风格名 | 必须来自 `design-styles.md` |
| 适配原因 | 必须写入生成元数据 |
| 视觉证据 | 字体、布局、颜色、密度至少 3 项与风格 DNA 对齐 |
| 禁止 | 只换颜色、只写风格名、继续输出同一个极简结构 |

## 生成流程

下一轮真实引入时，流程应改成：

```text
读取本地项目资料
  ↓
提炼内容字段
  ↓
扫描开源风格注册表
  ↓
按项目类型选择真实风格；默认官网候选可以是 scrolling-site、deck-site、poster-site，component 用于局部增强
  ↓
在真实模板、example 或 deck 能力上注入内容
  ↓
写入 data-style-source / data-style-method
  ↓
运行硬测试
  ↓
通过后才输出 HTML
```

## 硬测试门禁

| 门禁 | 必须验证 |
|---|---|
| 来源门禁 | 每个 HTML 必须有真实 `data-style-source` |
| 结构门禁 | 保留来源模板的核心 class、section 或组件结构 |
| 禁止回流 | 不允许读取模板后整块替换 `<body>` 自写 |
| 数量门禁 | 注册表发现的风格数量必须大于 50 |
| 分类门禁 | 所有模板必须登记 deliveryType / interactionMode / contentCapacity / bestFor / requiredRuntime |
| 默认输出门禁 | 默认官网输出不能为空；deck-site / poster-site 是官网候选 |
| 浏览器门禁 | scrolling-site 可滚动；deck-site 能翻页或看到全部 slide；poster-site 关键信息不裁切 |
| 内容门禁 | 文案来自本地资料，不允许模板假文案残留 |
| 停止门禁 | 核心门禁失败时停止生成，不输出可交付 HTML |

## 下一轮实现拆分

建议按这个顺序做，避免爆炸：

1. 新增风格扫描器：自动发现 `beautiful-html-templates`、`html-anything`、`huashu-design`、`frontend-slides`。
2. 生成机器注册表：至少包含 `id`、`provider`、`sourceFile`、`injectionMode`、`artifactKind`。
3. 合并线程 0 的 `beautiful-html-templates` 34 个 deck-site / poster-site 能力库。
4. 再把 `html-anything` 的 81 个 example 全部登记，按 `deliveryType` 接入。
5. 把 `frontend-slides` 登记为 deck/发布页能力来源。
6. 最后用 `huashu-design` 做风格选择和审美约束。
