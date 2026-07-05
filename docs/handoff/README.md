# 项目交接说明

## 一句话说明

这个项目把本地项目资料整理成可对外展示、可销售、可编辑的项目官网。它不是在线建站平台，也不是普通 HTML 模板生成器。

## 接手前先看

1. `PRD.md`
2. `docs/prd/product-prd.md`
3. `docs/implementation/functional-logic.md`
4. `README.md`
5. `AGENTS.md`
6. `docs/open-source-integration.md`
7. `docs/open-source/README.md`
8. `docs/handoff/file-organization.md`
9. `docs/handoff/checklist.md`
10. `docs/style-injection-registry.md`

如果要做官网对外表达、销售页或官网生成规则，再读 `docs/prd/website-prd.md`。

## 目录职责

| 路径 | 说明 |
|---|---|
| `src/` | 核心逻辑 |
| `scripts/` | 命令入口 |
| `test/` | 自动化测试 |
| `docs/` | 产品、交接、选型、验收文档 |
| `vendor/` | 本地开源项目副本，体积大，不是本项目自写源码 |
| `dist/` | 生成结果，可删除后重新生成 |
| `output/` | 浏览器验收输出 |
| `.playwright-cli/` | 临时浏览器日志 |

文件命名、忽略规则和交接打包范围见 `docs/handoff/file-organization.md`。

## 常用命令

```bash
npm install
npm test
npm run profile -- --root /absolute/path/to/project --out dist/profile
npm run generate -- --config projects.json --out dist
npm run verify
```

`npm run verify:browser` 会启动本地服务和浏览器。低性能模式下不要默认执行。

## 当前产物关系

- `dist/index.html` 是项目列表入口。
- `dist/<project>/index.html` 是默认项目官网。
- `dist/<project>/template-gallery.html` 是模板 Gallery。
- `dist/<project>/variants/*.html` 是不同开源模板生成的官网候选版本。

默认官网会保留到 `template-gallery.html` 的入口，方便继续比较模板版本。

## 功能复原顺序

按 `docs/prd/product-prd.md` 和 `docs/implementation/functional-logic.md` 复原，不要只看根目录 `PRD.md`。最小顺序是：

1. `projects.json` 读取。
2. 项目资料提炼，先读 README、PRD、AGENTS、package、git remote。
3. 生成 `project.json`。
4. 转成 `website-content.json`。
5. 提取 `brand-style.json`。
6. 扫描真实开源模板库存。
7. 生成 `template-selection.json`。
8. 生成 `page-plan.json`。
9. 渲染 `variants/*.html`。
10. 生成 Gallery、审计文件和验收报告。

当前有两条提炼路径：

- `npm run profile` 走 `src/project-profile.mjs`，用 Repomix。
- `npm run generate` 走 `src/extract.mjs`，用轻量本地读取。

交接时必须说明这点，否则接手人会误以为两个命令共享同一个提炼器。

## 交接风险

- `projects.json` 里可能有本机绝对路径。接手人应复制 `projects.example.json` 后改成自己的路径。
- `vendor/` 约 3.8G，默认不进入 Git。需要离线复现时再单独打包交接。
- `Silex` 已 build 验证，但完整的打开、编辑、导出、再验收闭环还没完成。
- `VvvebJs` 是备选方向，不是第一版主路径。
- `open-design` 本轮不接入，不能写进默认生成流程。
- 不要擅自重命名用户本机项目文件夹。交接目录名、Git 仓库名或压缩包名必须先确认再改。

## 默认验收口径

交接前至少执行：

```bash
npm test
npm run verify
```

通过后检查：

- `dist/verification-report.json`
- `dist/<project>/verification-report.json`
- `dist/<project>/quality-audit.md`

不得把未跑过的浏览器验收说成已通过。
