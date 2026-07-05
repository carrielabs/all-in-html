import { OPEN_SOURCE_VARIANT_SOURCES } from './open-source-render.mjs';
import { STYLE_PROFILES } from './style-sources.mjs';
import { auditOpenSourceTemplateReuse } from './template-audit.mjs';
import { auditStaticVisualQuality } from './visual-audit.mjs';
import { beautifulTemplateClassificationSummary, defaultWebsiteVariantIds, htmlAnythingTemplateClassificationSummary } from './style-registry.mjs';
import { beautifulAdapterAuditSummary, beautifulAdapterReadySlugs } from './beautiful-adapters.mjs';

export function renderQualityAudit(project, variantHtml = {}, pagePlan = null) {
  const classification = beautifulTemplateClassificationSummary();
  const htmlAnything = htmlAnythingTemplateClassificationSummary();
  const adapterReadySlugs = beautifulAdapterReadySlugs();
  const adapterAudits = beautifulAdapterAuditSummary()
    .filter((audit) => audit.status === 'adapter-ready')
    .map((audit) => [
      `### ${audit.slug}`,
      `- 原模板 hover：${audit.originalHasHover ? '有' : '无'}`,
      `- 原模板 JS：${audit.originalHasJs ? '有' : '无'}`,
      `- 保留交互：${audit.preservedInteractions.join('、') || '无'}`,
      `- 新增最小增强：${audit.addedEnhancements.join('、') || '无'}`,
      `- 中文适配：${audit.chineseAdaptation.join('、') || '无'}`
    ].join('\n'))
    .join('\n\n');
  const variants = Object.keys(OPEN_SOURCE_VARIANT_SOURCES)
    .map((style) => {
      const profile = STYLE_PROFILES[style];
      return [
        `### ${style}`,
        `- HTML 骨架：\`${OPEN_SOURCE_VARIANT_SOURCES[style]}\``,
        `- 视觉方向：${profile.huashuStyle}`,
        `- 来源项目：${profile.provider}`,
        `- 注入方式：${profile.injectionMode}`,
        `- 模板库映射：${profile.templatePack}`
      ].join('\n');
    })
    .join('\n\n') || '当前没有默认官网候选模板进入交付。';
  const reuseAudits = Object.keys(OPEN_SOURCE_VARIANT_SOURCES)
    .map((style) => {
      const html = variantHtml[style] || '';
      const audit = html ? auditOpenSourceTemplateReuse(style, html) : null;
      return [
        `### ${style}`,
        audit
          ? `- 模板 class 保留：${audit.retainedClassCount}/${audit.templateClassCount}（${Math.round(audit.classRetention * 100)}%）`
          : '- 模板 class 保留：未计算',
        audit
          ? `- 必要结构标记：${audit.requiredMarkers.join('、')}`
          : '- 必要结构标记：未计算',
        audit
          ? `- 审计结果：${audit.passed ? '通过' : '未通过'}`
          : '- 审计结果：未计算'
      ].join('\n');
    })
    .join('\n\n') || '当前没有默认官网候选模板需要计算模板复用。';
  const visualAudits = Object.keys(OPEN_SOURCE_VARIANT_SOURCES)
    .map((style) => {
      const html = variantHtml[style] || '';
      const audit = html ? auditStaticVisualQuality(style, html) : null;
      return [
        `### ${style}`,
        audit
          ? `- 静态视觉审计：${audit.passed ? '通过' : '未通过'}` 
          : '- 静态视觉审计：未计算',
        audit
          ? `- 发现问题：${audit.findings.length ? audit.findings.join('、') : '无'}`
          : '- 发现问题：未计算'
      ].join('\n');
    })
    .join('\n\n') || '当前没有默认官网候选模板需要计算静态视觉审计。';
  const htmlAnythingDelivery = Object.entries(htmlAnything.deliveryTypeCounts)
    .map(([type, count]) => `- ${type}：${count}`)
    .join('\n');
  const beautifulDelivery = Object.entries(classification.deliveryTypeCounts)
    .map(([type, count]) => `- ${type}：${count}`)
    .join('\n');
  const pagePlanAudit = pagePlan?.templates
    ? Object.values(pagePlan.templates)
        .map((plan) => [
          `### ${plan.templateId}`,
          `- 选择页面：${plan.selectedPages.map((page) => `${page.id}(${page.role})`).join('、')}`,
          `- 删除页面：${plan.removedPages.map((page) => `${page.id}(${page.reason})`).join('、') || '无'}`,
          `- 隐藏无真实数据图表/数字：${plan.hiddenDataBlocks.map((page) => page.id).join('、') || '无'}`
        ].join('\n'))
        .join('\n\n')
    : '本次未生成 Page Plan。';

  return `# ${project.name} 质量审计

## 已通过的文件级验收

- 内容来源：已读取本地 \`${project.sources.join('`、`')}\`。
- 内容完整度：已生成目标用户、问题、解决方案、核心卖点、Roadmap、产品体验入口和 GitHub 入口。
- 缺失信息处理：缺失链接标记为“未配置”，不虚构 URL。
- 开源复用：默认官网候选必须来自本地真实开源模板文件。
- 模板复用：会计算生成页与原始模板的 class/结构保留比例，防止只贴来源名。
- 静态视觉底线：会检查负字距、假占位内容和风格来源声明。
- 风格差异：存在多个默认官网候选时，测试会检查模板来源、huashu 风格、字体、布局 class、结构密度差异，不允许只换颜色。
- Slot Map：首批 adapter-ready 模板已登记真实页面角色和可注入文字槽位。
- Page Plan：会按项目模块选择保留页面，并隐藏没有真实数据的图表/统计块。
- 可编辑性：已输出静态 HTML、project.json、design-brief.md 和 edit-guide.md；Silex 已 build 验证，但导入回写闭环未完成。

## 官网交付形态

- 默认官网候选数量：${defaultWebsiteVariantIds().length}
- beautiful 模板总数：${classification.total}
- deck：${classification.deck}
- poster：${classification.poster}
- experimental：${classification.experimental}
- beautiful adapter-ready：${adapterReadySlugs.length}
- beautiful 库存预览：${Math.max(0, classification.total - adapterReadySlugs.length)}
- html-anything 模板总数：${htmlAnything.total}

beautiful 交付形态：

${beautifulDelivery || '- 无'}

html-anything 交付形态：

${htmlAnythingDelivery || '- 无'}

说明：deck-site / poster-site 属于官网交付形态，不再被写成“不适合作为官网”。但只有 adapter-ready 模板才表示已经完成短字段注入适配；库存预览模板只表示保留真实开源模板结构和来源，不等于高质量项目内容交付。

## 多版风格证据

${variants}

## 模板复用审计

${reuseAudits}

## 静态视觉质量审计

${visualAudits}

## Beautiful Adapter Audit

${adapterAudits || '当前没有 adapter-ready beautiful 模板。'}

## Slot Map / Page Plan

${pagePlanAudit}

## 尚未执行的验收

- 浏览器视觉验收未执行。
- 截图对比未执行。
- Silex 自动导入生成 HTML 并回写未执行。

原因：当前执行规则要求不打开浏览器、不截图、不启动 dev server。这里不把这些未执行项包装成完成项。
`;
}
