# 功能实现逻辑

这份文档给接手开发者看。目标不是介绍产品，而是说明如何按现有源码复原同一套功能。

## 1. 两个命令入口

当前项目有两个入口，它们不是同一条提炼路径。

| 命令 | 入口文件 | 核心函数 | 用途 |
|---|---|---|---|
| `npm run profile -- --root <project> --out <dir>` | `scripts/profile.mjs` | `writeProjectProfile()` | 只生成项目画像、官网内容模型和品牌风格，不生成 HTML |
| `npm run generate -- --config projects.json --out dist` | `scripts/generate.mjs` | `publishProjects()` | 生成完整项目目录、HTML 候选版本、Gallery 和审计文件 |
| `npm run verify` | `scripts/verify.mjs` | `verifyDist()` | 先跑测试，再重新生成，再静态验收 `dist/` |

接手人要注意：`profile` 走 `src/project-profile.mjs`，内部用 Repomix 打包项目上下文；`generate` 走 `src/extract.mjs`，是更轻量的本地读取逻辑。两条路径最后都会生成 `website-content.json`，但前面的资料提炼方式不同。

## 2. 总流程

```text
projects.json
  -> scripts/generate.mjs
  -> src/publish.mjs publishProjects()
  -> src/extract.mjs extractProjectDraft()
  -> src/website-content.mjs buildWebsiteContentFromProfile()
  -> src/brand-style.mjs extractBrandStyle()
  -> src/style-registry.mjs buildStyleRegistry()
  -> src/template-selection.mjs buildTemplateSelection()
  -> src/template-slot-maps.mjs buildPagePlanReport()
  -> src/open-source-render.mjs renderOpenSourceVariant()
  -> src/beautiful-adapters.mjs adaptBeautifulTemplate()
  -> dist/<project>/*
```

每一步的产物都要落盘，不能只在内存里完成。验收脚本会检查这些文件是否存在。

## 3. 文件职责

| 文件 | 负责什么 |
|---|---|
| `scripts/generate.mjs` | 读取 `projects.json`，把项目路径转成绝对路径，调用发布流程 |
| `scripts/profile.mjs` | 单独生成 `project-profile.json`、`website-content.json`、`brand-style.json` |
| `scripts/verify.mjs` | 执行测试、生成、静态扫描和报告写入 |
| `src/extract.mjs` | `generate` 使用的项目资料提炼器 |
| `src/project-profile.mjs` | `profile` 使用的 Repomix 项目画像生成器 |
| `src/website-content.mjs` | 把项目画像转成官网前台内容模型 |
| `src/brand-style.mjs` | 提取品牌色、组件气质、布局密度和风格证据 |
| `src/style-registry.mjs` | 扫描并登记开源模板库存 |
| `src/template-selection.mjs` | 给模板打分，选择 primary 和 alternatives |
| `src/template-slot-maps.mjs` | 定义 adapter-ready 模板的页面角色和内容槽位 |
| `src/open-source-render.mjs` | 读取真实模板，注入项目内容，输出 HTML |
| `src/beautiful-adapters.mjs` | beautiful 模板的短字段 adapter 和审计摘要 |
| `src/publish.mjs` | 串联所有步骤并写入 `dist/` |
| `src/template-audit.mjs` | 检查 HTML 是否真实保留开源模板结构 |
| `src/visual-audit.mjs` | 做静态视觉质量检查 |

## 4. `projects.json` 输入规则

`projects.json` 的最小结构：

```json
{
  "projects": [
    {
      "root": "/absolute/path/to/project",
      "style": "saas"
    }
  ]
}
```

字段处理规则：

| 字段 | 处理逻辑 |
|---|---|
| `root` | 必须有。`scripts/generate.mjs` 会用 `path.resolve()` 转成绝对路径 |
| `style` | 传给 `extractProjectDraft()`，再用 `normalizeStyleId()` 映射成真实模板 ID |
| `demoUrl` | 优先覆盖 README 里的体验链接 |
| `githubUrl` | 优先覆盖 `.git/config` 里的 remote |
| `modules` | 传给 `buildPagePlanReport()`，控制 page-plan 保留哪些模块 |

## 5. 项目资料提炼逻辑

### 5.1 `generate` 路径

`npm run generate` 调用 `extractProjectDraft()`。

读取文件：

| 文件 | 用途 |
|---|---|
| `README.md` | 项目名称、定位、功能列表、Demo 链接 |
| `PRD.md` | 目标用户、痛点、方案、Roadmap |
| `AGENTS.md` | 项目硬约束，尤其是开源复用约束 |
| `package.json` | package name、技术栈 |
| `.git/config` | GitHub remote |
| `screenshots/`、`public/`、`assets/`、`docs/images/` | 截图候选 |

关键函数：

| 函数 | 规则 |
|---|---|
| `titleFromReadme()` | 取 README 第一个一级标题作为项目名 |
| `firstMeaningfulParagraph()` | 取 README 第一个非标题、非图片段落作为定位兜底 |
| `featuresFromReadme()` | 读取 README 前 8 个列表项作为功能 |
| `itemsFromSections()` | 按标题关键词读取 PRD 或 README 中的段落和列表 |
| `buildProductContent()` | 根据项目资料判断是否是官网出版器，并生成 audience/problem/solution/highlights/roadmap |
| `techStackFromPackage()` | 从 dependencies 和 devDependencies 映射主要技术栈 |
| `githubFromGitConfig()` | 把 git remote 规范化成 GitHub URL |
| `screenshotsFromProject()` | 从固定截图目录读取最多 6 张图片 |

输出对象是 `draft`，会写入 `dist/<project>/project.json`。

### 5.2 `profile` 路径

`npm run profile` 调用 `writeProjectProfile()`。

它先调用 `extractProjectProfile()`，内部用：

```text
npx repomix <projectRoot> --style json --stdout --include <REPOMIX_INCLUDE> --no-security-check
```

`REPOMIX_INCLUDE` 只打包这些内容：

- `README.md`
- `PRD.md`
- `AGENTS.md`
- `CLAUDE.md`
- `docs/**/*`
- `package.json`
- `src/app/**/*`
- `src/pages/**/*`
- `src/routes/**/*`
- `src/components/**/*`
- `app/**/*`
- `pages/**/*`
- `routes/**/*`
- `components/**/*`
- 截图目录

Repomix 路径的字段提炼更细：

| 字段 | 生成方式 |
|---|---|
| `name` | README 标题 -> package name -> 目录名 |
| `slug` | package name、README 标题或目录名经过 `slugify()` |
| `tagline` | README 第一段或 package description |
| `targetUsers` | 读取目标用户相关章节，再用 `inferAudience()` 兜底 |
| `problems` | 读取问题、痛点、背景、现状章节，缺失时用功能反推 |
| `solution` | 读取方案、核心流程章节，缺失时用功能反推 |
| `sellingPoints` | 读取卖点、亮点、核心能力章节，缺失时从功能生成 |
| `modules` | README 功能项 + 路由、组件和页面文件里暴露的模块名 |
| `userJourney` | 读取产品使用路径、用户路径、使用流程章节 |
| `roadmap` | 读取 `Done`、`Next`、`Later`、`TODO`、`计划`、`Roadmap` 开头的行 |
| `techStack` | 从 package 依赖映射 |
| `links` | 用户参数优先，其次 README Demo 和 git remote |
| `screenshots` | 从 Repomix directoryStructure 里识别图片路径 |
| `evidence` | 写入 `contextPacker=repomix` 和 include 范围 |

## 6. 官网内容模型生成逻辑

`buildWebsiteContentFromProfile(profile)` 把内部项目画像转成前台内容。

核心原则：

- `project.json` 可以保留来源和证据。
- `website-content.json` 只放访问者能看的内容。
- 禁止把 README、PRD、AGENTS、docs、package.json 这些来源词泄露到前台。
- 禁止把内部说明文字当作官网文案。

主要步骤：

1. 清洗项目名和 slug。
2. 用 `isProjectSitePublisher()` 判断是否是官网出版器类项目。
3. 生成 Hero：
   - 出版器类项目走 `projectSiteHero()`。
   - 普通项目用项目名、tagline、audience、solution 组合。
4. 生成 Problem：
   - 优先使用 `profile.problems`。
   - 如果内容不可用，使用 `fallbackProblems`。
   - 每个问题被转换成 `{ title, body }`。
5. 生成 Solution 和 Product Flow：
   - 出版器类项目固定为 5 步：读取项目资料、提炼项目价值、选择官网风格、生成官网页面、继续编辑交付。
   - 普通项目优先使用 `userJourney`，否则从 solution 和 modules 推断。
6. 生成 Highlights：
   - 优先使用 `sellingPoints`。
   - 不足时从 modules 和 userJourney 生成。
   - 最少补到 3 个。
7. 生成 Screens：
   - 有截图时 `displayType=screenshot`。
   - 没截图时用 `module-map` 或 `matrix`。
8. 生成 CTA：
   - 有 demo 或 GitHub 才显示外部按钮。
   - 出版器类项目没有外链时显示项目列表和下载 HTML。

输出结构固定：

```json
{
  "contentModel": "website-content",
  "name": "项目名",
  "slug": "project-slug",
  "sections": {
    "hero": {},
    "problem": {},
    "solution": {},
    "highlights": {},
    "features": {},
    "productFlow": {},
    "screens": {},
    "roadmap": {},
    "cta": {}
  }
}
```

## 7. 品牌风格提取逻辑

`extractBrandStyle()` 扫描项目里的样式和图片，生成 `brand-style.json`。

扫描规则：

- 跳过 `.git`、`node_modules`、`vendor`、`dist`、`output`、`.playwright-cli`。
- 文本文件包括 CSS、SCSS、HTML、TSX、JSX、Vue、Svelte 等。
- 图片文件包括 PNG、JPG、WEBP、AVIF、SVG、ICO。

颜色提取：

| 来源 | 方法 |
|---|---|
| CSS / style 标签 | 用 `postcss-safe-parser` 解析颜色和 CSS 变量 |
| Tailwind 配置 | 用正则读取 theme color 和 radius |
| 图片 | 用 `sharp` 取 dominant color，用 `node-vibrant` 辅助取 palette |
| 组件代码 | 统计 button、card、grid、dashboard、sport 等信号 |

字段选择：

| 字段 | 规则 |
|---|---|
| `primaryColor` | 优先取 intent=primary 的颜色，否则取饱和度和亮度适中的颜色 |
| `secondaryColor` | 与 primary 不同且距离足够远 |
| `backgroundColor` | 取浅色背景或 background intent |
| `textColor` | 取深色或 text intent |
| `radiusScale` | 根据 border-radius 数值或 rounded 词判断 |
| `layoutDensity` | 有 grid、dashboard、table、kanban 时偏 `dashboard-dense` |
| `confidence` | URL 或多来源多颜色为 high，颜色和证据足够为 medium，否则 low |

低置信度时不编造品牌色。

## 8. 开源模板注册逻辑

`buildStyleRegistry()` 生成模板库存。

来源：

| 来源 | 扫描路径 | 规则 |
|---|---|---|
| beautiful-html-templates | `vendor/beautiful-html-templates/templates/*/template.html` | 每个目录一个模板 |
| html-anything | `vendor/html-anything/next/src/lib/templates/skills/*/example.html` | 每个 skill example 一个模板 |
| huashu-design | `vendor/huashu-design/references/design-styles.md` | 作为风格方法，不直接渲染 |
| frontend-slides | `vendor/frontend-slides` | 作为 deck shell 能力来源 |

每个模板必须登记：

- `id`
- `provider`
- `slug`
- `sourceFile`
- `artifactKind`
- `deliveryType`
- `interactionMode`
- `contentCapacity`
- `requiredRuntime`
- `injectionMode`
- `preserveBody`
- `defaultWebsiteEligible`
- `huashuStyle`
- `evidenceSelectors`

beautiful 分类规则：

- metadata 或 HTML 显示 poster、broadside、zine、catalogue、manifesto 等时，归为 `poster`。
- 有 deck runtime、slide metadata、slide 结构或固定 deck canvas 时，归为 `deck`。
- 否则归为 `website`。

html-anything 分类规则：

- `HTML_ANYTHING_WEBSITE_DIRECT` 里的模板可作为直接官网。
- `HTML_ANYTHING_WEBSITE_ADAPTABLE` 里的模板可作为局部增强。
- `HTML_ANYTHING_WEBSITE_COMPONENT` 里的模板可作为组件。
- social、email、invoice、resume 等归为非官网输出。

## 9. 模板选择逻辑

`buildTemplateSelection()` 做模板打分。

输入：

- `projectProfile`
- `websiteContent`
- `brandStyle`
- `inventory`

先计算项目信号：

| 信号 | 计算方式 |
|---|---|
| `contentLength` | 项目文字 token 数 |
| `screenshotCount` | profile 截图数 + screens 内容数 |
| `hasData` | 文本里出现数据、图表、看板、dashboard、chart、metric 等 |
| `needsDeck` | 出现 Roadmap、发布、故事、pitch、演示，或内容项较多 |
| `needsScroll` | 内容项多、有截图，或出现官网、landing、website、产品体验 |
| `contentDensity` | 文字多或 section 项多为 high，中等为 medium，否则 low |

再计算品牌信号：

- `confidence`
- `visualMood`
- `layoutDensity`
- `typographyMood`
- `colorMood`

打分规则：

| 加分项 | 分数逻辑 |
|---|---|
| adapter-ready 且是官网交付形态 | +30 |
| 品牌色匹配 | high 置信度权重大，low 权重小 |
| 视觉气质匹配 | 项目词、品牌气质与模板气质重叠越多越高 |
| 字体气质匹配 | 最多 +12 |
| 内容密度匹配 | +10 |
| 交付形态匹配 | scrolling、deck、poster、component-enhanced 各按场景加分 |
| 数据/看板适配 | +10 |
| 截图承载能力 | +6 |
| 海报承载长内容 | -16 |

只有同时满足这些条件才能成为 `primaryTemplate`：

- `adapterStatus === "adapter-ready"`
- `deliveryType` 属于 `scrolling-site`、`deck-site`、`poster-site`、`component-enhanced-site`
- 分数大于等于 44

否则 `needsManualChoice=true`。

## 10. Page Plan 和 Slot Map 逻辑

`src/template-slot-maps.mjs` 只对首批 adapter-ready 模板定义页面角色和内容槽位。

当前 adapter-ready 模板：

- `blue-professional`
- `bold-poster`
- `creative-mode`
- `neo-grid-bold`
- `studio`

页面角色：

| role | 含义 |
|---|---|
| `hero` | 首屏 |
| `problem` | 用户问题 |
| `solution` | 解决方案 |
| `highlight` | 核心卖点 |
| `feature` | 功能模块 |
| `roadmap` | Roadmap |
| `cta` | 行动入口 |
| `visual` | 图表、数据、视觉展示 |

生成 page-plan 的步骤：

1. 把 `website-content` 压平成 `contentForPagePlanning()`。
2. 取用户指定 modules；没有指定时用默认模块：hero、problem、solution、highlight、feature、roadmap、cta。
3. 对每个模块判断是否有内容。
4. 在模板 slotMap 中找到第一个 role 匹配且未使用的页面。
5. 生成 `selectedPages`。
6. 未选中的页面进入 `removedPages`。
7. 如果没有真实数据，所有 dataBlock 页面进入 `hiddenDataBlocks`。

这样做的目的：

- 防止模板原来的统计图、假数据、英文示例残留。
- 防止把所有模板页面都强行保留。
- 防止直接覆盖整个 `<body>`。

## 11. HTML 渲染逻辑

`renderOpenSourceVariant(project, variant)` 是 HTML 渲染总入口。

流程：

1. 用 `normalizeStyleId()` 规范化模板 ID。
2. 如果输入是 `website-content`，先通过 `contentAsProject()` 转成旧 project 结构。
3. 用 `styleById()` 找到模板注册信息。
4. 如果 provider 是 `beautiful-html-templates`，走 `renderBeautifulTemplate()`。
5. 如果是 html-anything 的几个默认官网模板，走对应 renderer：
   - `renderSaas()`
   - `renderPricing()`
   - `renderEditorial()`
   - `renderBrutalist()`

beautiful 渲染：

```text
templateHtml()
  -> normalizeStaticVisualCss()
  -> prepareTemplate()
  -> adaptBeautifulTemplate()
  -> applyPagePlanToHtml()
  -> ensureProjectH1()
  -> removeTemplateResidue()
```

关键规则：

- 必须读取真实 `template.html`。
- 必须给 `<html>` 写入 `data-template-source`、`data-style-source`、`data-template-provider`、`data-injection-mode`。
- 必须把 `<body>` 标记为 `data-open-source-skeleton`。
- beautiful 模板的相对资源会复制到 `template-assets/<slug>/`，并重写资源路径。
- adapter-ready 模板使用短字段注入，避免中文挤压版面。
- 渲染后清除 `Filebase`、`Quartz`、`Q. ALBRECHT`、`Issue 04 ships`、`Lorem ipsum` 等模板残留。

## 12. 发布逻辑

`publishProjects({ projects, outDir })` 是完整生成流程。

对每个项目执行：

1. 调用 `extractProjectDraft()` 得到 `draft`。
2. 创建 `dist/<project-slug>/`。
3. 调用 `buildWebsiteContentFromProfile(draft)`。
4. 调用 `extractBrandStyle()`。
5. 调用 `buildTemplateSelection()`。
6. 调用 `buildPagePlanReport()`。
7. 渲染一个 main HTML。
8. 写入：
   - `project.json`
   - `website-content.json`
   - `brand-style.json`
   - `template-selection.json`
   - `template-selection.md`
   - `page-plan.json`
   - `design-brief.md`
   - `edit-guide.md`
   - `silex-handoff.json`
   - `vvveb-handoff.json`
9. 清空并重建 `variants/`。
10. 对 `OPEN_SOURCE_VARIANTS` 中每个模板生成一个 HTML 文件。
11. 生成 `template-gallery.html`。
12. 保留 `index.html` 作为默认项目官网，并在页面内提供 Gallery 入口。
13. 生成 `quality-audit.md`。
14. 所有项目完成后写入 `dist/index.html`。

当前实现里的特殊点：

`publishProjects()` 会把默认官网写入 `index.html`，并把模板列表写入 `template-gallery.html`。默认官网页面内保留 Gallery 入口。

## 13. 验收逻辑

`npm run verify` 的执行顺序：

```text
npm test
  -> npm run generate
  -> verifyDist()
```

`verifyDist()` 检查：

1. `dist/` 下至少有一个项目目录。
2. 每个项目目录必须包含 `requiredFiles`。
3. 所有 requiredFiles 不得出现禁止内容：
   - 假占位文案
   - 假 demo
   - 假 GitHub
   - 原模板残留
   - Lorem
4. `project.json` 必须记录 AGENTS、PRD、README 来源。
5. `brand-style.json` 必须有合法 sourceType、confidence、evidence。
6. `template-selection.json` 必须有 adapter-ready primaryTemplate，备选模板不少于 2 个。
7. `page-plan.json` 必须包含首批 adapter-ready 模板，且每个模板至少删除 1 个原模板页面。
8. `project.json` 的问题、方案、卖点、Roadmap 数量必须达标。
9. Silex / Vvveb handoff 不能声称已完成未验证的回写能力。
10. adapter-ready beautiful HTML 必须有 `data-page-plan`，且不能残留原模板假数据。
11. 每个 variant 必须通过模板复用审计和静态视觉质量审计。
12. 写入项目级 `verification-report.json`。
13. 写入总级 `dist/verification-report.json`。

## 14. 如果要从零复原，按这个顺序开发

1. 先实现 `projects.json` 读取和 `dist/` 输出目录。
2. 实现项目资料提炼，先支持 README、PRD、AGENTS、package、git remote。
3. 实现 `project.json`。
4. 实现 `website-content.json`，先固定 9 个 section。
5. 实现禁止前台假内容的清洗规则。
6. 实现开源模板注册表，先登记真实 sourceFile，不渲染也要能分类。
7. 实现 adapter-ready 状态，不允许库存模板冒充可交付模板。
8. 实现模板选择，primary 必须是 adapter-ready。
9. 实现 page-plan，能删除无真实数据的模板页面。
10. 实现 beautiful 模板注入，保留原 body 主体结构。
11. 实现 html-anything 默认官网 renderer。
12. 实现 `variants/*.html` 输出。
13. 实现 Gallery，展示模板状态和候选版本。
14. 实现 quality audit 和 verification report。
15. 最后实现 Silex / Vvveb 交接文件。

## 15. 新人最容易踩错的地方

- 把 `dist/<project>/index.html` 当成唯一官网。当前它是默认官网，但模板 Gallery 和其他候选版本仍然需要保留入口。
- 只读 `PRD.md`，没读 `AGENTS.md`，导致错误地自写页面。
- 把 `data-template-source` 当成模板复用证据。真实证据是主体结构、class、字体、布局、组件结构仍在。
- 把 `inventory-preview` 模板当成 adapter-ready。
- 用长 PRD 文案直接塞进 deck/poster 模板，导致中文溢出。
- 没有真实数据时保留原模板图表。
- 把 `npm run verify:browser` 说成默认验收。它需要用户明确同意后再跑。
