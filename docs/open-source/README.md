# 开源项目接入说明

## 文档关系

这份文档说明开源项目在交接时怎么处理。详细验证记录看：

- `../open-source-integration.md`
- `license-review.md`
- `../style-injection-registry.md`
- `../template-selection.md`

## 当前开源来源

| 来源 | 当前用途 | 交接状态 |
|---|---|---|
| `beautiful-html-templates` | 完整 HTML 模板库存，首批 adapter-ready 模板用于内容注入 | 已接入 |
| `html-anything` | scrolling-site、deck-site、poster-site 等模板库存 | 已接入 |
| `huashu-design` | 风格方向、审美判断和反 AI 味约束 | 已接入 |
| `frontend-slides` | deck 和发布页表达参考 | 已接入 |
| `Silex` | HTML 可视化编辑首选方向 | 已验证 build，编辑闭环未完成 |
| `VvvebJs` | 轻量拖拽编辑备选 | 安装存在环境问题，仅作备选 |
| `open-design` | 150 套设计系统 | 本轮不接入默认流程 |

## vendor 目录规则

`vendor/` 是本地开源项目副本，当前约 3.8G。它不是本项目自写源码，也不建议默认放进 Git。

重新拉取命令：

```bash
npm run fetch:open-source -- --out vendor
```

如果接手环境不能访问外网，可以把 `vendor/` 单独打包交接，但要说明它来自上游开源项目。

## 接入底线

- 不能只写模板来源标记来冒充真实复用。
- 不能复制少量 CSS 后整页自写。
- 不能整块覆盖开源模板的 `<body>`。
- 只能在真实模板允许的结构和槽位里注入项目内容。
- 每个输出 HTML 必须能追溯模板来源。
- 模板、字体、组件结构和页面密度必须来自真实来源。

## 许可证提醒

本项目自己的 `LICENSE` 只说明本项目授权边界。开源模板、组件、编辑器和 npm 包仍受各自上游许可证约束。

对外售卖或客户交付前，必须复核这些上游项目的许可证是否允许商业使用、再分发和修改。

当前复核结果见 `license-review.md`。其中 Silex 是 AGPL-3.0，高于其他 MIT / Apache-2.0 项目的商业化风险，不能直接包装成闭源内嵌能力。
