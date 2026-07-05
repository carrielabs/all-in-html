# 交接检查清单

## 交接前必须确认

- `README.md` 能说明怎么安装、生成和验收。
- `PRD.md` 能把读者带到研发 PRD 和官网内容 PRD。
- `docs/prd/product-prd.md` 能说明功能、数据流、实现边界和验收。
- `docs/prd/website-prd.md` 能直接提供官网展示文案和页面模块。
- `docs/implementation/functional-logic.md` 能说明命令、函数链路和字段流转。
- `docs/handoff/file-organization.md` 能说明哪些文件要保留，哪些不应提交。
- `docs/open-source/README.md` 能说明开源项目接入边界。
- `docs/open-source/license-review.md` 能说明 vendor 上游许可证和商用风险。
- `.gitignore` 已忽略本机配置、生成产物、临时日志、大体积开源副本和依赖目录。
- `.env.example` 存在，真实 `.env` 不进入交接包。
- `LICENSE` 存在，并说明三方开源许可需要单独复核。
- `CHANGELOG.md` 存在，并能说明最近的重要结构变化。

## 交接前必须运行

```bash
npm test
npm run verify
```

如果要声明浏览器视觉验收通过，必须额外运行：

```bash
npm run verify:browser
```

没有运行就不能写“浏览器验收已通过”。

## 不应交接为源码的内容

- `node_modules/`
- `dist/`
- `output/`
- `.playwright-cli/`
- `.env`
- `projects.json`
- `.DS_Store`

`vendor/` 默认不放进 Git。是否随交接包附带，取决于接手人是否需要离线运行模板扫描。
