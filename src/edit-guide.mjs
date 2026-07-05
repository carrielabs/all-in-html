import { defaultWebsiteVariantIds, variantFileName } from './style-registry.mjs';

function linkOrUnset(value) {
  return value && value !== '待补充' && value !== '未配置' ? value : '未配置';
}

export function renderEditGuide(project) {
  const variantFiles = defaultWebsiteVariantIds().length
    ? defaultWebsiteVariantIds().map((style) => `\`variants/${variantFileName(style)}\``).join('、')
    : '无默认官网候选风格版本。';

  return `# ${project.name} 编辑交接说明

## 当前可编辑状态

- 生成结果是标准静态 HTML 文件，可以直接手动改文案、链接和局部样式。
- Silex 已完成本地 build 验证，可作为下一步可视化编辑方向。
- Silex 本地入口：\`vendor/Silex/dist/client/index.html\`
- Silex 主脚本：\`vendor/Silex/dist/client/js/main.js\`
- 当前阶段还没有完成“自动把本项目 HTML 导入 Silex 并回写”的闭环，所以只能把 Silex 作为下一步方向。
- VvvebJs 已作为备选拉取；它的前端源码包含 \`loadHtml\`、\`setHtml\`、\`getHtml\` 和下载能力，适合后续做轻量嵌入实验。
- Vvveb 完整 CMS 不作为第一版，因为它会把问题扩大成后台、主题、保存接口和内容管理系统。

## 本项目输出

- 官网首页：\`index.html\`
- 风格版本：${variantFiles}
- 内容草稿：\`project.json\`
- 设计简报：\`design-brief.md\`
- Silex 交接清单：\`silex-handoff.json\`
- VvvebJs 交接清单：\`vvveb-handoff.json\`
- 产品体验链接：${linkOrUnset(project.links?.demo)}
- GitHub 链接：${linkOrUnset(project.links?.github)}

## 下一步接入边界

1. 第一版优先验证 Silex：打开生成 HTML，人工改文字、链接、图片，再导出 HTML/CSS。
2. 如果 Silex 导入体验不顺，再验证 VvvebJs：把 HTML 字符串交给 \`loadHtml\` / \`setHtml\`，编辑后用 \`getHtml\` 取回。
3. 任何保存回写都必须先写入临时输出目录，验收通过后再进入正式生成结果；当前不声称已经支持自动回写。
`;
}
