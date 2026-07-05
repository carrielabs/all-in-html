# 项目官网出版器

这个工具是一个很薄的中间层，不替代开源项目。

它负责：

- 扫描本地项目根目录
- 提炼官网字段草稿
- 生成单项目官网 HTML
- 生成项目列表入口
- 输出给 `beautiful-html-templates`、`html-anything`、`huashu-design`、`frontend-slides` 继续加工的设计简报

PRD 入口见 `PRD.md`。研发/交接看 `docs/prd/product-prd.md`，官网展示和对外表达看 `docs/prd/website-prd.md`，交接说明见 `docs/handoff/README.md`。

交接或对外打包时，目录名以项目负责人确认的名称为准。不要在未确认的情况下改动本机项目文件夹名。

## 使用方式

1. 复制示例配置

```bash
cp projects.example.json projects.json
```

2. 修改 `projects.json`

```json
{
  "projects": [
    {
      "root": "/path/to/project",
      "style": "saas"
    },
    {
      "root": "/path/to/another-project",
      "style": "editorial"
    }
  ]
}
```

`projects.json` 会写入本机绝对路径，默认不进入版本管理。交接时只保留 `projects.example.json`。

3. 生成官网

```bash
npm run generate -- --config projects.json --out dist
```

4. 查看输出

```text
dist/
  index.html
  project-name/
    index.html
    project.json
    website-content.json
    design-brief.md
    edit-guide.md
    silex-handoff.json
    quality-audit.md
    verification-report.json
    variants/
      # 仅当存在通过分类和浏览器验收的 website 模板时才生成
```

当前版本里，`dist/<project>/index.html` 是默认项目官网，并保留到 Template Gallery 的入口。模板 Gallery 位于 `dist/<project>/template-gallery.html`，其他官网候选版本在 `dist/<project>/variants/*.html` 里。

## 输出文件说明

| 文件 | 作用 |
|---|---|
| `dist/index.html` | 所有项目的总入口 |
| `dist/<project>/index.html` | 默认项目官网 |
| `dist/<project>/template-gallery.html` | 模板 Gallery，用于查看 adapter-ready 模板和库存模板 |
| `dist/<project>/variants/*.html` | 不同开源模板生成的官网候选版本 |
| `dist/<project>/project.json` | 从项目根目录提炼出来的内容草稿 |
| `dist/<project>/website-content.json` | 面向官网前台的模块化内容，包含 Hero、Problem、Solution、Highlights、Features、Product Flow、Screens、Roadmap、CTA |
| `dist/<project>/brand-style.json` | 从项目 URL、截图、样式和组件代码中提取出的品牌风格信号 |
| `dist/<project>/template-selection.json` | 默认模板、备选模板和选择原因 |
| `dist/<project>/template-selection.md` | 给人看的模板选择说明 |
| `dist/<project>/page-plan.json` | adapter-ready 模板的页面保留、删除和内容槽位计划 |
| `dist/<project>/design-brief.md` | 给开源设计工具继续加工的设计简报 |
| `dist/<project>/edit-guide.md` | 当前可编辑状态和 Silex 接入边界 |
| `dist/<project>/silex-handoff.json` | 交给 Silex / 人工编辑的结构化文件清单 |
| `dist/<project>/vvveb-handoff.json` | VvvebJs 作为轻量编辑备选的结构化交接文件 |
| `dist/<project>/quality-audit.md` | 文件级质量审计和模板复用审计 |
| `dist/<project>/verification-report.json` | `npm run verify` 生成的机器可读验收报告 |
| `dist/verification-report.json` | 所有项目的总验收报告 |

## 验收方式

```bash
npm run verify
```

这个命令会跑测试、重新生成官网、扫描假内容，并输出 `verification-report.json`。

如果需要真实浏览器视觉验收，先运行 `npm run verify`，再运行：

```bash
npm run verify:browser
```

这个命令会临时启动本地静态服务器，用 Playwright 打开每个项目的首页和默认风格版本（如有），截图到 `output/playwright/`，检查控制台错误、横向溢出、文本越界和截图差异，并输出 `output/playwright/browser-visual-report.json`。

## 当前复用开源项目的方式

| 项目 | 当前接入方式 |
|---|---|
| `beautiful-html-templates` | 读取 34 个真实 `template.html` 完整模板；作为 deck-site / poster-site 官网库存，其中首批 adapter-ready 模板用于真实项目内容注入 |
| `html-anything` | 读取 81 个真实 `example.html`，按 deliveryType 登记为 scrolling-site、deck-site、poster-site、component、component-enhanced-site、non-site-output |
| `huashu-design` | 作为多风格方向、审美判断和反 AI 味约束 |
| `frontend-slides` | 作为发布页和 deck 能力来源登记 |
| `Silex` | 打开生成后的 `index.html` 手动编辑 |
| `VvvebJs` | 作为 Silex 不合适时的拖拽编辑备选 |

本轮不接入 `open-design` 的 150 套设计系统；除非用户明确重新启用，否则它不参与默认生成和验收。

如果需要把这些开源项目拉到本地：

```bash
npm run fetch:open-source -- --out vendor
```

## 字段提炼规则

优先读取：

1. `README.md`
2. `docs`
3. `package.json`
4. `app`、`pages`、`src`、`components`、`routes`
5. `public`、`assets`、`screenshots`
6. `.git/config`

找不到的链接会保留在内容草稿中，不会自动编造；正式 HTML 不用空按钮、空卡片或“未配置”撑版面。

官网前台只展示访问者需要看的内容，不展示“内容来自哪个文件”“可信度来源”这类内部证据；来源追踪只放在 `project.json`、`quality-audit.md`、`verification-report.json` 里。

## 文档与交接

| 文件 | 作用 |
|---|---|
| `PRD.md` | PRD 入口，说明双 PRD 分工 |
| `docs/prd/product-prd.md` | 研发/交接 PRD，说明功能、实现、数据流和验收 |
| `docs/prd/website-prd.md` | 官网内容 PRD，沉淀可直接用于官网生成的定位、痛点、价值、页面模块和展示文案 |
| `docs/prd/README.md` | PRD 文档地图 |
| `docs/README.md` | 文档地图 |
| `CHANGELOG.md` | 项目变更记录 |
| `docs/handoff/README.md` | 接手人优先看的交接说明 |
| `docs/handoff/file-organization.md` | 文件命名、目录职责和交接打包规则 |
| `docs/handoff/checklist.md` | 交接前检查清单 |
| `CONTRIBUTING.md` | 协作、修改和验收规则 |
| `LICENSE` | 项目授权边界和三方许可证提醒 |
| `docs/open-source-integration.md` | 开源项目真实接入边界 |
| `docs/open-source/README.md` | 开源项目交接说明和 vendor 目录规则 |
| `docs/open-source/license-review.md` | vendor 上游许可证复核和商用风险分级 |
| `docs/style-injection-registry.md` | 模板和风格注册规则 |

## 风格类型

当前支持：

- `beautiful-<模板目录名>` 作为 deck-site / poster-site 官网库存保留；只有 `adapter-ready` 模板才代表已经完成项目短字段注入适配。
- `html-anything-*` 全量登记；默认先接入 `saas-landing`、`pricing-page`、`web-proto-editorial` 等 scrolling-site 模板，其他作为 component/deck/poster/non-site 能力库存。

兼容旧写法：

- `saas`、`editorial`、`brutalist` 会映射到对应 html-anything 官网候选。
