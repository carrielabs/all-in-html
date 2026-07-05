# 贡献说明

## 先读这些文件

1. `AGENTS.md`
2. `PRD.md`
3. `docs/prd/product-prd.md`
4. `docs/implementation/functional-logic.md`
5. `docs/handoff/README.md`

如果改官网表达，再读 `docs/prd/website-prd.md`。

## 本地启动

```bash
npm install
cp projects.example.json projects.json
npm run generate -- --config projects.json --out dist
npm test
npm run verify
```

`projects.json` 写本机路径，默认不进入版本管理。

## 修改规则

- 不要绕过真实开源模板自写相似页面。
- 不要把假 Demo、假 GitHub、假截图或占位文案写进官网。
- 不要把 `.env`、token、密钥或本机绝对路径提交出去。
- 研发逻辑改动同步更新 `docs/prd/product-prd.md`。
- 官网文案或页面模块改动同步更新 `docs/prd/website-prd.md`。
- 函数链路或字段流转改动同步更新 `docs/implementation/functional-logic.md`。
- 重要交接规则改动同步更新 `docs/handoff/README.md`。

## 验收要求

交付前至少跑：

```bash
npm test
npm run verify
```

`npm run verify:browser` 会启动浏览器，不是默认门禁。低性能模式下必须得到明确同意后再跑。
