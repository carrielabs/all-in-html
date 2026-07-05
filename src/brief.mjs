import { escapeHtml } from './utils.mjs';
import { OPEN_SOURCE_VARIANT_SOURCES } from './open-source-render.mjs';
import { styleProfileMarkdown } from './style-sources.mjs';
import { styleInventoryMarkdown } from './style-inventory.mjs';
import { beautifulTemplateClassificationSummary, defaultWebsiteVariantIds, htmlAnythingTemplateClassificationSummary } from './style-registry.mjs';

function valueOrUnset(value) {
  return value && value !== '待补充' && value !== '未配置' ? value : '未配置';
}

function listOrUnset(items) {
  const values = Array.isArray(items) && items.length ? items : ['未配置'];
  return values.map((item) => `- ${escapeHtml(item)}`).join('\n');
}

export function renderDesignBrief(project) {
  const classification = beautifulTemplateClassificationSummary();
  const htmlAnything = htmlAnythingTemplateClassificationSummary();
  const templateList = Object.entries(OPEN_SOURCE_VARIANT_SOURCES)
    .map(([style, source]) => `- \`${style}\`：\`${source}\``)
    .join('\n') || '- 当前没有默认官网候选模板输出。';
  const profileMarkdown = styleProfileMarkdown() || '当前没有默认官网候选模板进入交付。';

  return `# ${project.name} 官网设计简报

## 项目内容

- 项目名称：${project.name}
- 一句话定位：${project.tagline}
- 产品体验链接：${valueOrUnset(project.links?.demo)}
- GitHub 链接：${valueOrUnset(project.links?.github)}
- 风格类型：${project.style || 'saas'}

## 当前真实开源接入

当前生成流程不是自写模板，也不是只写来源标记。它会读取本地开源仓库中的真实模板文件，再做定点内容替换：

${templateList}

官网交付形态登记：

- 默认官网候选数量：${defaultWebsiteVariantIds().length}
- beautiful-html-templates：${classification.total} 个，deck-site ${classification.deliveryTypeCounts['deck-site'] || 0} 个，poster-site ${classification.deliveryTypeCounts['poster-site'] || 0} 个。
- html-anything：${htmlAnything.total} 个，scrolling-site ${htmlAnything.deliveryTypeCounts['scrolling-site'] || 0} 个，deck-site ${htmlAnything.deliveryTypeCounts['deck-site'] || 0} 个，poster-site ${htmlAnything.deliveryTypeCounts['poster-site'] || 0} 个，component ${htmlAnything.deliveryTypeCounts.component || 0} 个，component-enhanced-site ${htmlAnything.deliveryTypeCounts['component-enhanced-site'] || 0} 个，non-site-output ${htmlAnything.deliveryTypeCounts['non-site-output'] || 0} 个。
- deck-site / poster-site 是官网交付形态，不再被排除；html-anything 的 component 作为局部增强能力登记。

视觉约束来源：

${profileMarkdown}

本地可用风格库存登记：

${styleInventoryMarkdown()}

编辑器边界：

- Silex：已完成本地安装和 build 验证，作为下一步 HTML 可视化编辑方向。
- VvvebJs：已 clone，但当前 Node/Python 环境下受旧 \`node-sass\` 影响，暂降级为备选。

## 固定模块

- Hero：项目名称、一句话定位、产品体验链接、GitHub 链接、产品截图。
- Problem：目标用户和原始问题。
- Solution：产品如何解决问题。
- Highlights：3-5 个核心卖点。
- Screens / Features：产品展示和功能模块。
- Roadmap：已完成、近期计划、长期方向。
- Tech & Build：技术栈和实现方式。
- CTA：再次展示产品体验链接和 GitHub 链接。

## 设计约束

- 间距使用 8 的倍数。
- 字体层级清楚，不使用负字距。
- 每个项目可以有不同风格，但按钮、链接、卡片、截图框要保持统一。
- 不使用空洞大词、假数据、无意义装饰图标。
- 首屏必须直接出现项目名、定位、体验入口和 GitHub 入口。

## 核心卖点

${listOrUnset(project.highlights)}

## Roadmap

### 已完成
${listOrUnset(project.roadmap?.done)}

### 近期计划
${listOrUnset(project.roadmap?.next)}

### 长期方向
${listOrUnset(project.roadmap?.later)}
`;
}
