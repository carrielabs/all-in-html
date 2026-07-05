# 官网内容提炼质量审计

审计对象：

- `dist/profile/project-profile.json`
- `dist/profile/website-content.json`
- `dist/project-site-publisher/website-content.json`
- `src/website-content.mjs`
- `PRD.md`
- `README.md`
- `AGENTS.md`
- `docs/prd/website-prd.md`

备注：当前按本地项目根目录审计。项目根目录没有直接的 `project-profile.json` 和 `website-content.json`，当前可审计产物在 `dist/profile/` 和 `dist/project-site-publisher/`。

## 1. 总结论

当前官网内容“不建议直接继续做模板渲染”。

原因不是固定模块完全错，而是内容层还没有稳定：

- `website-content.json` 的当前前台文案比 `project-profile.json` 好，已经能说明大方向。
- 但它主要靠 `src/website-content.mjs` 里的项目专用兜底文案撑住，不是从干净、可信的原始内容自然提炼出来的。
- `project-profile.json` 仍混入大量“字段说明 / 提示词 / 内部规则”，例如“目标用户是谁”“卖点标题”“路由文件”“不允许为了凑版面输出空卡片”。这些不是官网内容。
- `Solution` 和 `Product Flow` 当前完全重复。
- `Features` 和 `Screens` 内容太少，且更像工程能力清单，不像前台价值展示。
- `Roadmap` 仍是默认兜底文案，不够像真实产品阶段。
- `CTA` 在缺少真实链接时表达了内部规则，能用但不适合直接放官网前台。

最终判断：

| 问题 | 结论 |
|---|---|
| 当前内容是否可用 | 不建议作为最终官网内容直接使用；只能作为二次整理草稿 |
| 固定模块是否合理 | 大体合理，但需要合并或重新定义 `Solution` / `Product Flow`，并限制 `Screens` 的展示条件 |
| 哪些模块要重做 | `Features`、`Screens/module-map`、`Roadmap`、`CTA` 必须重做；`Solution` 和 `Product Flow` 至少二选一或重新分工 |
| 下一步先改内容还是模板 | 先改内容生成逻辑和内容结构，再继续模板渲染 |
| 是否建议重做 `website-content.mjs` | 建议重做，但不是推倒全部代码；应重做内容模型、字段分层、模块约束和重复模块生成规则 |

## 2. 当前固定模块是否合理

| 模块 | 是否合理 | 审计结论 |
|---|---:|---|
| Hero | 合理 | 当前方向对，能说清“给谁用、解决什么问题、结果是什么”。需要字数和结构约束。 |
| Problem | 合理 | 当前 3 条痛点可用，比较接近真实用户问题。 |
| Solution | 部分合理 | 现在实际是流程，不是解决方案概述。和 `Product Flow` 重复。 |
| Highlights | 合理 | 当前卖点比普通 AI 文案更具体，但需要每条强制包含“用户收益 + 具体能力”。 |
| Features | 部分合理 | 现在只有 2 个功能，且偏工程提炼，不足以支撑官网前台。 |
| Product Flow | 合理 | 5 步流程清楚，适合非技术用户理解。问题是和 `Solution` 重复。 |
| Screens / module-map | 部分合理 | 没有真实截图时可以用模块图，但现在内容太少，只像两个功能点。 |
| Roadmap | 不够合理 | 当前是通用兜底，不像真实产品路线。不能直接作为官网前台内容。 |
| CTA | 部分合理 | 不展示假链接是对的，但正文不应解释“没有体验链接或 GitHub 链接时”。 |

建议保留的前台模块顺序：

1. Hero
2. Problem
3. Solution Overview
4. Highlights
5. Product Flow
6. Features
7. Module Map / Screens
8. Roadmap
9. CTA

其中 `Solution Overview` 应该讲“产品用什么方式解决问题”，`Product Flow` 才讲“用户怎么一步步使用”。两者不能再共用同一组 items。

## 3. 每个模块现在是否讲清楚

| 模块 | 给谁用 | 解决什么问题 | 为什么值得看 | 怎么工作 | 和普通模板 / AI 页面不同 | 下一步行动 |
|---|---|---|---|---|---|---|
| Hero | 已讲清 | 已讲清 | 基本讲清 | 简略 | 已讲到“不靠空模板” | 缺真实行动入口 |
| Problem | 间接讲清 | 已讲清 | 基本讲清 | 不需要讲 | 已讲到空模板问题 | 不涉及 |
| Solution | 未单独讲清 | 部分讲清 | 部分讲清 | 已讲清流程 | 部分讲清 | 不涉及 |
| Highlights | 部分讲清 | 部分讲清 | 已讲清 | 部分讲清 | 已讲清 | 不涉及 |
| Features | 没讲清 | 没讲清 | 不够 | 只列了能力 | 不够 | 不涉及 |
| Product Flow | 已讲清 | 已讲清 | 部分讲清 | 已讲清 | 部分讲清 | 不涉及 |
| Screens / module-map | 没讲清 | 不够 | 不够 | 不够 | 不够 | 不涉及 |
| Roadmap | 没讲清 | 不够 | 不够 | 不够 | 不够 | 不涉及 |
| CTA | 部分讲清 | 不涉及 | 不够 | 不涉及 | 讲成了内部规则 | 有，但弱 |

## 4. 哪些模块内容太泛

### Features 太泛

当前只有：

- 扫描本地项目根目录
- 提炼官网字段草稿

问题：

- 像内部功能，不像用户价值。
- 没覆盖 README 里提到的“生成单项目官网、生成项目列表入口、输出设计简报、继续加工”等能力。
- “字段草稿”不是前台好词，用户更关心“能不能生成可展示内容”。

建议改成：

- 项目资料读取
- 官网内容提炼
- 真实模板注入
- 多版本候选生成
- 项目列表入口
- 质量审计和交接材料

### Screens / module-map 太泛

当前只有两个节点，无法形成“产品形态展示”。

建议：

- 有真实截图：展示截图。
- 没有真实截图：展示“输入资料 -> 内容模型 -> 模板生成 -> 多版本输出 -> 审计交接”的模块图。
- 不要把 `project-profile.json` 里的字段名、文件名、来源证据放到前台。

### Roadmap 太泛

当前：

- 官网内容结构已形成
- 补充真实体验链接、截图和可编辑流程
- 沉淀为可复用的项目官网出版流程

问题：

- 太像临时兜底。
- 没有版本阶段。
- “补充真实体验链接”像待办，不像路线图。

建议按 `website-prd.md`：

- V0.1 本地官网出版流水线
- V0.2 编辑和交接增强
- V0.3 发布和作品集能力

### CTA 太泛

当前 CTA 正文在解释缺链接处理规则，这属于内部规则，不适合前台。

建议改成：

- 标题：把下一个本地项目变成官网
- 正文：从项目资料开始整理，而不是从空白页面开始。
- 按钮：有真实入口才展示；没有外部链接时只保留“查看项目列表”“打开当前 HTML”这类真实本地入口。

## 5. 哪些模块内容重复

| 重复模块 | 当前问题 | 建议 |
|---|---|---|
| `solution` 和 `productFlow` | 两者 items 完全相同，都是 5 步流程 | `solution` 改成 3 条方案原则；`productFlow` 保留 5 步操作流程 |
| `features` 和 `screens` | 两者都来自 `modules`，当前都只有两个类似节点 | `features` 写能力清单；`screens/module-map` 写产品结构或产物结构 |
| `highlights` 和 `features` | 部分都在讲“内容提炼、模板承载” | `highlights` 写卖点收益；`features` 写已实现能力 |
| `problem` 和 `hero.summary` | 都提到“不靠空模板” | Hero 保留一句，Problem 展开具体场景即可 |

## 6. 哪些模块不适合直接放进官网前台

| 内容 | 是否适合前台 | 原因 |
|---|---:|---|
| `project-profile.json.sources` | 不适合 | 来源证据应进审计报告，不进官网 |
| `project-profile.json.evidence` | 不适合 | `contextPacker`、`repomix` 是内部证据 |
| `project-profile.json.problems` 当前内容 | 不适合 | 多数是提问模板，不是用户痛点 |
| `project-profile.json.sellingPoints` 当前内容 | 不适合 | “卖点标题”“一句话解释”是字段说明 |
| `project-profile.json.modules` 的内部规则 | 不适合 | “不允许”“路由文件”“页面文件名”不是前台内容 |
| CTA 中的缺链接规则解释 | 不适合 | 可以作为生成规则，不能作为官网正文 |

## 7. 哪些内容来自工程实现，应该改成用户价值

| 当前表达 | 问题 | 前台应改成 |
|---|---|---|
| 扫描本地项目根目录 | 工程动作 | 自动读取本地项目资料 |
| 提炼官网字段草稿 | 内部字段语言 | 把项目资料整理成可展示官网内容 |
| website-content.json | 内部文件名 | 官网内容素材 |
| project-profile.json | 内部文件名 | 项目资料草稿 |
| contextPacker / repomix | 内部工具 | 不放前台 |
| 真实开源模板接入门禁 | 工程验收 | 复用真实开源模板，不从零仿写 |
| 质量审计和 verification-report | 内部交付物 | 生成可检查、可交接的结果 |
| 缺少 Demo/GitHub 时不展示按钮 | 生成规则 | 只展示真实可点击入口 |

## 8. 每个模块的内容约束表

| 模块 | 数量约束 | 字数约束 | 必须包含 | 禁止出现 |
|---|---|---|---|---|
| Hero | 1 组 | 标题不超过 24 个中文字符；副标题 45 到 90 字 | 用户 + 痛点 + 结果 | 文件名、来源证据、空泛口号、假链接 |
| Problem | 3 条优先，最多 5 条 | 标题不超过 12 字；正文 35 到 60 字 | 真实用户场景 + 具体麻烦 | “效率低、体验差”这种空话 |
| Solution | 3 条 | 标题不超过 12 字；正文 35 到 70 字 | 产品解决思路 + 与痛点对应 | 和 Product Flow 使用同一组文案 |
| Highlights | 4 到 6 条 | 标题不超过 14 字；正文 30 到 60 字；收益 25 到 50 字 | 卖点标题 + 用户收益 + 具体能力 | 只写功能、不写收益 |
| Features | 4 到 8 条 | 标题不超过 12 字；正文 25 到 50 字 | 已实现能力 + 用户能理解的作用 | 路由名、函数名、字段名、未完成能力 |
| Product Flow | 4 到 6 步 | 步骤标题不超过 10 字；正文 25 到 50 字 | 用户动作 + 系统产出 | 技术流水账 |
| Screens / module-map | 3 到 6 个节点或真实截图 | 节点标题不超过 10 字；说明 20 到 45 字 | 真实截图，或输入/处理/输出结构 | 假截图、绝对路径、来源证据 |
| Roadmap | 3 个阶段 | 阶段标题不超过 14 字；正文 30 到 60 字 | 版本阶段 + 用户可感知能力 | 工程流水账、模糊愿景、未验证承诺 |
| CTA | 1 组，按钮 0 到 2 个 | 标题不超过 16 字；正文 20 到 45 字 | 下一步行动 + 真实入口 | 解释内部缺链接规则、空按钮 |

## 9. 对 `website-content.json` 字段结构的修改建议

建议拆成两层内容：

### 9.1 `website-content.raw.json`

用途：保留完整提炼结果、来源、置信度、缺失项和内部判断。

建议字段：

```json
{
  "contentModel": "website-content.raw",
  "project": {
    "name": "",
    "slug": "",
    "tagline": ""
  },
  "audiences": [],
  "problems": [],
  "solutions": [],
  "features": [],
  "sellingPoints": [],
  "flows": [],
  "screenshots": [],
  "links": {},
  "roadmap": {
    "done": [],
    "next": [],
    "later": []
  },
  "sources": [],
  "evidence": {},
  "missing": []
}
```

特点：

- 可以保留来源证据。
- 可以保留低置信度内容。
- 可以保留缺失项。
- 不直接进入官网前台。

### 9.2 `website-content.public.json`

用途：只放真正能上官网前台的内容。

建议字段：

```json
{
  "contentModel": "website-content.public",
  "project": {
    "name": "",
    "slug": "",
    "category": "",
    "audience": ""
  },
  "lengthProfile": "medium",
  "sections": {
    "hero": {},
    "problem": {},
    "solution": {},
    "highlights": {},
    "features": {},
    "productFlow": {},
    "moduleMap": {},
    "roadmap": {},
    "cta": {}
  },
  "quality": {
    "readyForPublic": false,
    "blockedReasons": []
  }
}
```

特点：

- 不包含 `sources`、`evidence`、本地绝对路径、内部工具名。
- 每个模块只保留能直接渲染的标题、正文、按钮和展示结构。
- 增加 `readyForPublic`，防止内容不合格时继续渲染成漂亮空页面。

## 10. 是否需要不同长度版本

建议需要。

| 版本 | 用途 | 内容策略 |
|---|---|---|
| `short` | poster / deck / 首屏卡片 | Hero + 3 个痛点/卖点 + 3 步流程 + 1 个 CTA |
| `medium` | 普通官网 | 当前固定模块，但每个模块严格控量 |
| `long` | 文档型官网 / 案例页 | 增加完整功能、产物说明、交接说明、质量保障 |

建议字段：

```json
{
  "variants": {
    "short": { "sections": {} },
    "medium": { "sections": {} },
    "long": { "sections": {} }
  }
}
```

也可以不复制三份全文，而是在每个模块上提供长度版本：

```json
{
  "sections": {
    "hero": {
      "short": {},
      "medium": {},
      "long": {}
    }
  }
}
```

更推荐第一种，模板选择时更简单。

## 11. 是否建议重做 `website-content.mjs`

建议重做内容生成逻辑，但不要重做模板渲染。

应重做的部分：

1. 拆分 raw 和 public 两层。
2. 先清洗 `project-profile.json`，过滤字段说明、提示词、内部规则。
3. 为每个官网模块建立硬约束。
4. 避免 `solution` 和 `productFlow` 共用同一组内容。
5. 让 `features` 从 README / PRD 的真实能力中提取，不只取 `modules` 的前两项。
6. `Screens/module-map` 没有截图时生成产品结构图内容，不再重复功能卡。
7. `Roadmap` 使用版本阶段，不输出“已完成 / 近期计划 / 长期方向”的泛化兜底。
8. `CTA` 只输出用户下一步行动，不输出缺链接处理规则。
9. 给 public 内容增加 `readyForPublic` 和 `blockedReasons`。
10. 加测试：只要 public 内容出现来源证据、字段说明、重复模块、空泛 Roadmap，就失败。

不建议改的部分：

- 不改模板。
- 不改 CSS。
- 不做 Gallery。
- 不动开源模板接入逻辑。

## 12. 建议下一步

下一步先改内容，不继续改模板。

推荐执行顺序：

1. 修 `project-profile.json` 的提炼质量，避免把 PRD 字段说明当成产品内容。
2. 拆 `website-content.raw.json` 和 `website-content.public.json`。
3. 重写 `src/website-content.mjs` 的模块生成规则。
4. 给每个模块加内容约束测试。
5. 重新生成 `dist/profile/website-content.public.json`。
6. 确认 public 内容合格后，再继续模板渲染。

一句话结论：现在模板不是最先要修的问题，内容模型和内容提炼质量才是。
