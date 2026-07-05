# HTML 可视化编辑器验证报告

## 结论

第一版推荐：Silex 优先，VvvebJs 备选。

原因很简单：Silex 更像完整的可视化建站工具，目标就是编辑静态站点并导出 HTML/CSS；VvvebJs 更像可以嵌进我们自己页面里的轻量编辑器，适合后面做“浏览器里打开 HTML 字符串、编辑、取回 HTML”的实验。Vvveb 完整 CMS 不作为第一版，因为它会把范围扩大到后台、主题、保存接口和内容管理系统。

## 本地验证环境

- 项目路径：本地项目根目录
- 当前 Node：`v23.1.0`
- 当前 pnpm：`10.15.1`
- 本轮没有启动浏览器，没有启动 dev server，没有做视觉测试。

## 已执行命令

```bash
pnpm --dir vendor/Silex build
node --check vendor/VvvebJs/save.js
node -e "检查 VvvebJs editor.html 和 builder.js 中的 init/loadHtml/setHtml/getHtml/download"
```

结果：

- Silex build：通过。
- Silex build 警告：`vendor/Silex/package.json` 声明 Node 需要 `>=24`，当前是 `v23.1.0`。
- VvvebJs `save.js` 语法检查：通过。
- VvvebJs 本地依赖：`vendor/VvvebJs/node_modules/express` 不存在，所以没有启动保存服务。

## Silex 验证

| 问题 | 结论 | 证据 |
|---|---|---|
| 是否能打开本项目生成的 HTML | not-run | 没有启动 Silex 服务和浏览器，不能包装成已完成 |
| 是否能修改文字 | not-run | 需要浏览器内手动验证 |
| 是否能修改链接 | not-run | 需要浏览器内手动验证 |
| 是否能修改图片 | not-run | 需要浏览器内手动验证 |
| 是否能保存或导出回 HTML/CSS | 方向成立，未完成闭环 | Silex 官方定位是静态 HTML 输出；本地 build 已通过，但未跑导出 |

本地可用入口：

- Silex 前端入口：`vendor/Silex/dist/client/index.html`
- Silex 主脚本：`vendor/Silex/dist/client/js/main.js`
- Silex 启动命令建议：`pnpm --dir vendor/Silex start`
- Silex 默认地址：`http://localhost:6805`

第一版建议路径：

1. 启动 Silex。
2. 打开或导入本项目生成的 `dist/project-site-publisher/index.html`。
3. 手动改一个标题、一处链接、一张图片。
4. 导出 HTML/CSS 到临时目录。
5. 用本项目验收确认导出后的 HTML 还能正常展示。

风险：

- Silex 不是“直接覆盖原 HTML 文件”的模型，它内部有 `WebsiteData` 存储结构，发布时再生成静态文件。
- 所以第一版不要承诺自动回写原文件，先做“人工导出，再验收导出结果”。

## VvvebJs 验证

| 问题 | 结论 | 证据 |
|---|---|---|
| 是否能作为轻量 HTML 编辑器嵌入 | 可以作为候选 | `vendor/VvvebJs/editor.html` 直接初始化 `Vvveb.Builder` |
| 是否能读取 HTML 字符串 | source-verified | `vendor/VvvebJs/libs/builder/builder.js` 有 `loadHtml(html)`，内部使用 `iframe.srcdoc = html` |
| 是否能编辑后取回 HTML | source-verified / not-run | 源码有 `setHtml(html)` 和 `getHtml()`；浏览器内真实编辑未跑 |
| 是否能下载 HTML | source-verified | 源码 `download()` 使用 `Vvveb.Builder.getHtml()` 生成下载内容 |
| 是否能保存回服务器 | 示例存在，未跑通 | `save.js` 可写 HTML，但本地没有安装 VvvebJs 的 `express` 依赖，也没有启动服务 |

适合我们的轻量方案：

1. 做一个很薄的 VvvebJs 实验壳。
2. 把生成后的 HTML 内容作为字符串传入 `loadHtml` 或 `setHtml`。
3. 用户编辑完后调用 `getHtml()` 取回完整 HTML。
4. 先保存到临时目录，不直接覆盖正式生成结果。

不建议第一版上 Vvveb 完整 CMS：

- 它不是单纯“编辑一个 HTML 文件”，而是完整 CMS 产品。
- 第一版目标只是生成官网后可视化微调，不需要后台、登录、主题系统、内容管理和部署链路。

## handoff 字段建议

`silex-handoff.json` 应该包含：

- `editor.localEntry`
- `editor.localServerCommand`
- `editor.localServerUrl`
- `editor.automaticImportRoundtrip`
- `editableFiles`
- `validationTargets.canOpenGeneratedHtml`
- `validationTargets.canEditText`
- `validationTargets.canEditLinks`
- `validationTargets.canEditImages`
- `validationTargets.canExportHtmlCss`
- `suggestedManualPath`
- `boundaries`

`vvveb-handoff.json` 应该包含：

- `editor.localEntry`
- `editor.builderScript`
- `editor.saveExample`
- `editor.fullCmsRecommendation`
- `editableFiles`
- `apiEvidence.readHtmlString`
- `apiEvidence.editHtmlString`
- `apiEvidence.getEditedHtml`
- `apiEvidence.downloadHtml`
- `validationTargets.canEmbedAsLightEditor`
- `validationTargets.canReadHtmlString`
- `validationTargets.canEditAndGetHtml`
- `validationTargets.canSaveBackToProject`
- `suggestedEmbedPath`
- `boundaries`

## 最低成本推荐

先用 Silex 做人工编辑闭环验证。

如果 Silex 导入已有 HTML 的体验不稳定，再用 VvvebJs 做轻量嵌入实验。VvvebJs 的优势是可以围绕 HTML 字符串工作，未来更容易做成“生成后打开一个编辑画板，改完取回 HTML”的产品体验。

官方参考：

- [Silex GitHub](https://github.com/silexlabs/Silex)
- [Silex 在线版](https://v3.silex.me/)
- [VvvebJs GitHub](https://github.com/givanz/VvvebJs)
- [VvvebJs Demo](https://www.vvveb.com/vvvebjs/editor.html)
- [Vvveb CMS GitHub](https://github.com/givanz/Vvveb)
