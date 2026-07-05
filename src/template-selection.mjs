import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BEAUTIFUL_TEMPLATE_ADAPTERS } from './beautiful-adapters.mjs';
import { buildStyleRegistry } from './style-registry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRIMARY_DELIVERY_TYPES = new Set(['scrolling-site', 'deck-site', 'poster-site', 'component-enhanced-site']);
const HIGH_BRAND_CONFIDENCE = new Set(['high']);

function absolute(relativePath = '') {
  return path.join(ROOT, relativePath);
}

function readJsonIfExists(relativePath = '') {
  if (!relativePath || !existsSync(absolute(relativePath))) return {};
  return JSON.parse(readFileSync(absolute(relativePath), 'utf8'));
}

function words(value) {
  return String(value || '')
    .toLowerCase()
    .split(/[^a-z0-9\u4e00-\u9fff#]+/u)
    .filter(Boolean);
}

function compactList(items) {
  return [...new Set(items.flatMap((item) => Array.isArray(item) ? item : words(item)).filter(Boolean))];
}

function normalizeHex(value = '') {
  const match = String(value).trim().toLowerCase().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return '';
  const raw = match[1];
  if (raw.length === 3) return `#${raw.split('').map((char) => char + char).join('')}`;
  return `#${raw}`;
}

function hexToRgb(hex) {
  const value = normalizeHex(hex);
  if (!value) return null;
  return {
    r: Number.parseInt(value.slice(1, 3), 16),
    g: Number.parseInt(value.slice(3, 5), 16),
    b: Number.parseInt(value.slice(5, 7), 16)
  };
}

function colorFamily(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return '';
  const max = Math.max(rgb.r, rgb.g, rgb.b);
  const min = Math.min(rgb.r, rgb.g, rgb.b);
  if (max - min < 24) {
    if (max < 60) return 'dark';
    if (min > 210) return 'light';
    return 'neutral';
  }
  if (rgb.r > 170 && rgb.g > 130 && rgb.b < 90) return 'cream';
  if (rgb.r > 140 && rgb.g < 120 && rgb.b < 90) return 'brown';
  if (rgb.r > 180 && rgb.g < 110 && rgb.b < 130) return 'red';
  if (rgb.r > 180 && rgb.g >= 100 && rgb.g < 190 && rgb.b < 100) return 'orange';
  if (rgb.r > 170 && rgb.g > 160 && rgb.b < 100) return 'yellow';
  if (rgb.g > rgb.r && rgb.g >= rgb.b) return 'green';
  if (rgb.b > rgb.r && rgb.b > rgb.g && rgb.g > 130) return 'cyan';
  if (rgb.b > rgb.r && rgb.b >= rgb.g) return 'blue';
  if (rgb.r > 130 && rgb.b > 130) return 'pink';
  return 'mixed';
}

function paletteFamilies(palette = {}) {
  const colors = Object.values(palette)
    .map((value) => normalizeHex(value))
    .filter(Boolean)
    .map(colorFamily)
    .filter(Boolean);
  const description = words(palette.description || '');
  const mood = compactList([...colors, ...description]);
  if (mood.some((item) => ['red', 'orange', 'yellow', 'brown', 'cream', 'warm'].includes(item))) mood.push('warm');
  if (mood.some((item) => ['blue', 'cyan', 'dark', 'cobalt'].includes(item))) mood.push('cool');
  return compactList(mood);
}

function typographyMood(metadata = {}, style = {}) {
  const typography = metadata.typography || {};
  return compactList([
    typography.display,
    typography.body,
    typography.mono,
    typography.cn,
    typography.style,
    style.huashuStyle
  ]);
}

function adapterStatusFor(style) {
  if (style.provider === 'beautiful-html-templates') {
    return BEAUTIFUL_TEMPLATE_ADAPTERS[style.slug]?.status || 'missing-adapter';
  }
  if (style.provider === 'html-anything' && style.defaultWebsiteEligible) return 'adapter-ready';
  if (style.provider === 'html-anything' && style.websiteFit === 'website-direct') return 'adapter-pending';
  return 'inventory-only';
}

function visualMoodFor(style, metadata = {}) {
  return compactList([
    style.name,
    style.huashuStyle,
    metadata.tagline,
    metadata.mood,
    metadata.tone,
    metadata.occasion,
    style.recommendedFor,
    style.bestFor
  ]);
}

function colorMoodFor(style, metadata = {}) {
  const paletteMood = paletteFamilies(metadata.palette);
  const fromName = words(`${style.name} ${style.huashuStyle} ${metadata.tagline || ''}`);
  return compactList([...paletteMood, ...fromName]);
}

function layoutDensityFor(style, metadata = {}) {
  if (metadata.density) return metadata.density;
  if (style.contentCapacity === 'high') return 'high';
  if (style.contentCapacity === 'low') return 'low';
  return 'medium';
}

export function buildTemplateCapabilityInventory(registry = buildStyleRegistry()) {
  return registry.map((style) => {
    const metadata = readJsonIfExists(style.metadataFile);
    return {
      id: style.id,
      provider: style.provider,
      slug: style.slug,
      name: style.name,
      visualMood: visualMoodFor(style, metadata),
      colorMood: colorMoodFor(style, metadata),
      layoutDensity: layoutDensityFor(style, metadata),
      typographyMood: typographyMood(metadata, style),
      deliveryType: style.deliveryType,
      interactionMode: style.interactionMode,
      contentCapacity: style.contentCapacity,
      bestFor: style.bestFor,
      adapterStatus: adapterStatusFor(style),
      defaultWebsiteEligible: Boolean(style.defaultWebsiteEligible),
      websiteFit: style.websiteFit,
      recommendedFor: style.recommendedFor || [],
      avoidFor: style.avoidFor || []
    };
  });
}

function listFromSection(section = {}) {
  return [
    ...(section.items || []),
    ...(section.groups || []).flatMap((group) => group.items || [])
  ].map((item) => typeof item === 'string' ? item : `${item.title || ''} ${item.body || item.description || ''}`.trim());
}

function projectSignals(projectProfile = {}, websiteContent = {}) {
  const sections = websiteContent.sections || {};
  const text = [
    projectProfile.name,
    projectProfile.tagline,
    projectProfile.positioning,
    projectProfile.audience,
    projectProfile.targetUsers,
    projectProfile.problems,
    projectProfile.solution,
    projectProfile.modules,
    projectProfile.userJourney,
    projectProfile.roadmap?.done,
    projectProfile.roadmap?.next,
    projectProfile.roadmap?.later,
    sections.hero?.summary,
    listFromSection(sections.problem),
    listFromSection(sections.solution),
    listFromSection(sections.highlights),
    listFromSection(sections.features),
    listFromSection(sections.productFlow),
    listFromSection(sections.roadmap)
  ].flat().filter(Boolean).join(' ');
  const sectionItems = [
    ...listFromSection(sections.highlights),
    ...listFromSection(sections.features),
    ...listFromSection(sections.productFlow),
    ...listFromSection(sections.roadmap)
  ];
  const screenshotCount = (projectProfile.screenshots || []).length + listFromSection(sections.screens).length;
  const hasData = /数据|图表|看板|dashboard|chart|metric|财务|收入|核销|report/i.test(text);
  const needsDeck = /roadmap|路线图|发布|故事|pitch|演示|叙事|阶段/i.test(text) || sectionItems.length >= 10;
  const needsScroll = sectionItems.length >= 8 || screenshotCount > 0 || /官网|landing|website|产品体验/i.test(text);
  const contentLength = words(text).length;
  return {
    text,
    words: words(text),
    contentLength,
    screenshotCount,
    hasData,
    needsDeck,
    needsScroll,
    contentDensity: contentLength > 130 || sectionItems.length >= 10 ? 'high' : sectionItems.length >= 5 ? 'medium' : 'low'
  };
}

function brandSignals(brandStyle = {}) {
  const colors = [
    brandStyle.primaryColor,
    brandStyle.secondaryColor,
    brandStyle.accentColor,
    brandStyle.backgroundColor,
    brandStyle.surfaceColor
  ].map(normalizeHex).filter(Boolean);
  return {
    confidence: brandStyle.confidence || 'low',
    visualMood: words(brandStyle.visualMood),
    layoutDensity: words(brandStyle.layoutDensity),
    typographyMood: words(brandStyle.typographyMood),
    colorMood: compactList(colors.map(colorFamily))
  };
}

function overlapScore(a, b, weight) {
  const left = new Set(a);
  const hits = b.filter((item) => left.has(item));
  return { score: hits.length * weight, hits: compactList(hits) };
}

function deliveryScore(template, signals) {
  if (signals.needsScroll && template.deliveryType === 'scrolling-site') return 16;
  if (signals.needsScroll && template.deliveryType === 'component-enhanced-site') return 12;
  if (signals.needsDeck && template.deliveryType === 'deck-site') return 12;
  if (signals.contentDensity === 'low' && template.deliveryType === 'poster-site') return 8;
  if (signals.contentDensity === 'high' && template.contentCapacity === 'high') return 10;
  if (signals.contentDensity === 'medium' && ['high', 'medium'].includes(template.contentCapacity)) return 8;
  return 0;
}

function scoreTemplate(template, { project, brand }) {
  let score = 0;
  const reasons = [];
  if (template.adapterStatus === 'adapter-ready' && PRIMARY_DELIVERY_TYPES.has(template.deliveryType)) {
    score += 30;
    reasons.push('可作为 adapter-ready 官网模板');
  }
  const brandWeight = HIGH_BRAND_CONFIDENCE.has(brand.confidence) ? 12 : 5;
  const color = overlapScore(template.colorMood, brand.colorMood, brandWeight);
  if (color.score) {
    score += color.score;
    reasons.push(`品牌色匹配：${color.hits.join('、')}`);
  }
  const visual = overlapScore(template.visualMood, [...brand.visualMood, ...project.words], HIGH_BRAND_CONFIDENCE.has(brand.confidence) ? 7 : 4);
  if (visual.score) {
    score += Math.min(visual.score, 28);
    reasons.push(`视觉气质匹配：${visual.hits.slice(0, 4).join('、')}`);
  }
  const typography = overlapScore(template.typographyMood, brand.typographyMood, 4);
  if (typography.score) {
    score += Math.min(typography.score, 12);
    reasons.push(`字体气质匹配：${typography.hits.slice(0, 3).join('、')}`);
  }
  const layoutHit = template.layoutDensity.includes(project.contentDensity) || project.contentDensity === 'high' && template.layoutDensity.includes('high');
  if (layoutHit) {
    score += 10;
    reasons.push(`内容密度匹配：${template.layoutDensity}`);
  }
  const delivery = deliveryScore(template, project);
  if (delivery) {
    score += delivery;
    reasons.push(`交付形态匹配：${template.deliveryType}`);
  }
  if (project.hasData && /dashboard|data|stat|report|grid|b2b|saas|consulting|founder|product|tech|运营|数据/.test(template.visualMood.join(' '))) {
    score += 10;
    reasons.push('适合数据/看板表达');
  }
  if (project.screenshotCount > 0 && ['scrolling-site', 'deck-site'].includes(template.deliveryType)) {
    score += 6;
    reasons.push('可承载截图或产品模块');
  }
  if (template.deliveryType === 'poster-site' && project.contentDensity === 'high') {
    score -= 16;
    reasons.push('内容偏长，海报容量不足');
  }
  return { score, reasons };
}

function selectionTemplate(template, scored) {
  return {
    id: template.id,
    provider: template.provider,
    slug: template.slug,
    name: template.name,
    adapterStatus: template.adapterStatus,
    deliveryType: template.deliveryType,
    contentCapacity: template.contentCapacity,
    visualMood: template.visualMood.slice(0, 10),
    colorMood: template.colorMood.slice(0, 10),
    layoutDensity: template.layoutDensity,
    typographyMood: template.typographyMood.slice(0, 8),
    score: Number(scored.score.toFixed(2)),
    reason: scored.reasons.slice(0, 5).join('；') || '匹配信号不足'
  };
}

function rejectReason(template, scored) {
  if (template.adapterStatus !== 'adapter-ready') return 'adapterStatus 不是 adapter-ready，不能作为 primary';
  if (!PRIMARY_DELIVERY_TYPES.has(template.deliveryType)) return `deliveryType=${template.deliveryType} 不是官网交付形态`;
  if (scored.score < 44) return '综合品牌色、视觉气质、内容密度和交付形态后分数不足';
  return '已有更高匹配度模板';
}

export function buildTemplateSelection({ projectProfile = {}, websiteContent = {}, brandStyle = {}, inventory = buildTemplateCapabilityInventory() } = {}) {
  const project = projectSignals(projectProfile, websiteContent);
  const brand = brandSignals(brandStyle);
  const scored = inventory
    .map((template) => ({ template, scored: scoreTemplate(template, { project, brand }) }))
    .sort((a, b) => b.scored.score - a.scored.score || a.template.id.localeCompare(b.template.id));
  const deliverable = scored.filter(({ template, scored: itemScore }) => (
    template.adapterStatus === 'adapter-ready'
    && PRIMARY_DELIVERY_TYPES.has(template.deliveryType)
    && itemScore.score >= 44
  ));
  const primary = deliverable[0] || null;
  const alternatives = deliverable.slice(1, 4);
  const rejected = scored
    .filter(({ template }) => !primary || template.id !== primary.template.id)
    .filter(({ template }) => !alternatives.some((item) => item.template.id === template.id))
    .slice(0, 24)
    .map(({ template, scored: itemScore }) => ({
      id: template.id,
      name: template.name,
      adapterStatus: template.adapterStatus,
      deliveryType: template.deliveryType,
      score: Number(itemScore.score.toFixed(2)),
      reason: rejectReason(template, itemScore)
    }));

  const needsManualChoice = !primary;
  const reason = needsManualChoice
    ? '没有模板同时满足 adapter-ready、官网交付形态和最低匹配分，需要人工选择。'
    : `选择 ${primary.template.id}：${selectionTemplate(primary.template, primary.scored).reason}。已综合品牌色、视觉气质、内容密度、deck/滚动官网需求、截图/数据承载和 adapter-ready 状态。`;

  return {
    selectionModel: 'template-selection',
    projectSlug: projectProfile.slug || websiteContent.slug || '',
    projectName: projectProfile.name || websiteContent.name || '',
    needsManualChoice,
    primaryTemplate: primary ? selectionTemplate(primary.template, primary.scored) : null,
    alternativeTemplates: alternatives.map(({ template, scored: itemScore }) => selectionTemplate(template, itemScore)),
    rejectedTemplates: rejected,
    reason,
    confidence: primary ? Number(Math.min(0.95, Math.max(0.5, primary.scored.score / 100)).toFixed(2)) : 0,
    inputs: {
      brandConfidence: brand.confidence,
      brandColorMood: brand.colorMood,
      contentDensity: project.contentDensity,
      needsDeck: project.needsDeck,
      needsScroll: project.needsScroll,
      hasScreenshots: project.screenshotCount > 0,
      hasDataOrCharts: project.hasData
    },
    templateCapabilities: inventory
  };
}

export function renderTemplateSelectionDoc(selection) {
  const primary = selection.primaryTemplate;
  const alternatives = selection.alternativeTemplates || [];
  const rejected = selection.rejectedTemplates || [];
  return [
    '# Template Selection',
    '',
    `项目：${selection.projectName || selection.projectSlug}`,
    '',
    `是否需要人工选择：${selection.needsManualChoice ? '是' : '否'}`,
    `置信度：${selection.confidence}`,
    '',
    '## Primary',
    '',
    primary
      ? `- ${primary.id}（${primary.deliveryType} / ${primary.adapterStatus}）：${primary.reason}`
      : '- 暂无 primaryTemplate',
    '',
    '## Alternatives',
    '',
    ...alternatives.map((item) => `- ${item.id}（${item.deliveryType} / ${item.adapterStatus}）：${item.reason}`),
    alternatives.length ? '' : '- 暂无备选模板',
    '',
    '## Selection Reason',
    '',
    selection.reason,
    '',
    '## Rejected Samples',
    '',
    ...rejected.slice(0, 12).map((item) => `- ${item.id}：${item.reason}`)
  ].join('\n');
}
