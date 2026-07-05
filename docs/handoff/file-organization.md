# 文件命名和目录整理规范

## 项目目录名

交接或对外打包时，项目根目录名称以项目负责人确认的名称为准。

不要为了“看起来更专业”擅自重命名用户本机文件夹。若确实需要统一 Git 仓库名、压缩包名或部署目录名，必须先确认名称，再执行改名。

## 根目录文件职责

| 路径 | 是否应保留 | 说明 |
|---|---|---|
| `README.md` | 是 | 快速启动、命令、输出产物说明 |
| `PRD.md` | 是 | PRD 入口，不写完整需求正文 |
| `AGENTS.md` | 是 | 本项目执行约束 |
| `package.json` / `package-lock.json` | 是 | Node 项目和依赖锁定 |
| `projects.example.json` | 是 | 可提交的示例配置 |
| `projects.json` | 否 | 本机真实路径配置，默认不提交 |
| `.env.example` | 是 | 环境变量示例 |
| `.env` | 否 | 本机密钥或私有配置 |
| `LICENSE` | 是 | 项目授权边界 |
| `CONTRIBUTING.md` | 是 | 接手人协作和验收规则 |

## 目录职责

| 目录 | 职责 | 交接规则 |
|---|---|---|
| `src/` | 生成器核心逻辑 | 必须保留 |
| `scripts/` | 命令入口 | 必须保留 |
| `test/` | 自动化测试 | 必须保留 |
| `docs/` | PRD、交接、开源接入和实现说明 | 必须保留 |
| `vendor/` | 本地开源项目副本 | 体积大，默认不提交，可用 `npm run fetch:open-source` 重新拉取 |
| `dist/` | 生成结果 | 可删除后重新生成，默认不提交 |
| `output/` | 浏览器验收产物 | 默认不提交 |
| `.playwright-cli/` | 临时浏览器日志 | 默认不提交 |
| `node_modules/` | npm 依赖 | 默认不提交 |

## 交接打包建议

轻量交接包包含：

```text
README.md
PRD.md
AGENTS.md
CONTRIBUTING.md
LICENSE
package.json
package-lock.json
projects.example.json
.env.example
src/
scripts/
test/
docs/
```

如果接手人需要离线复现模板库存，再单独附带 `vendor/`。不要把 `dist/` 当作源码交接，它只是生成结果。
