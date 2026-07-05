# Template Selection

`template-selection.json` 用来记录每个项目默认展示哪个模板、备选模板有哪些、为什么选它。

## 输入

- `project-profile.json` / `project.json`：项目定位、用户、功能和 Roadmap。
- `website-content.json`：官网模块、内容长度、截图和数据展示信号。
- `brand-style.json`：已有品牌色、字体、视觉气质、布局密度和 confidence。
- 模板能力库存：`beautiful-html-templates`、`html-anything`、`huashu-design`、`frontend-slides` 的真实本地来源。

## 规则

- `brand-style.confidence=high` 时，优先匹配已有品牌色、视觉气质、字体气质和布局密度。
- `brand-style.confidence` 低时，退回到项目内容气质、目标用户、内容长短、deck 叙事、滚动官网、截图和数据/图表需求。
- `primaryTemplate` 只能选择 `adapterStatus=adapter-ready` 且属于官网交付形态的模板。
- `inventory-preview`、`adapter-pending`、`inventory-only` 只能进入备选说明或 rejected，不能包装成可交付 primary。
- 如果没有真实适合的模板，输出 `needsManualChoice=true`。

## 输出

- `primaryTemplate`：默认模板。
- `alternativeTemplates`：至少保留可交付备选。
- `rejectedTemplates`：说明被拒绝原因，尤其是非 adapter-ready 模板。
- `reason`：用通俗文字说明选择依据。
- `templateCapabilities`：每个模板补齐视觉匹配字段。
