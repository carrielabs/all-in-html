import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const BEAUTIFUL_ROOT = 'vendor/beautiful-html-templates/templates';
const HTML_ANYTHING_ROOT = 'vendor/html-anything/next/src/lib/templates/skills';
const HUASHU_STYLES = 'vendor/huashu-design/references/design-styles.md';
const FRONTEND_SLIDES = 'vendor/frontend-slides';

const LEGACY_ALIASES = {
  saas: 'html-anything-saas-landing',
  editorial: 'html-anything-web-proto-editorial',
  brutalist: 'html-anything-web-proto-brutalist',
  pricing: 'html-anything-pricing-page'
};

const HUASHU_BY_ID = {
  'beautiful-blue-professional': '暖色出版物 Warm Editorial',
  'beautiful-studio': '媒体级粗野主义 Editorial Brutalism',
  'beautiful-neo-grid-bold': '新粗野主义撞色信息流 Neo-Brutalism',
  'html-anything-saas-landing': '斜切流体渐变带 Angled Fluid Gradient',
  'html-anything-pricing-page': '实用主义彩虹分类文档 Utility-First Colorful Docs',
  'html-anything-waitlist-page': '复古未来主义 Retro Futurism',
  'html-anything-web-proto-editorial': '暖色出版物 Warm Editorial',
  'html-anything-web-proto-brutalist': '媒体级粗野主义 Editorial Brutalism',
  'html-anything-web-proto-soft': '空间感极简 Spatial Minimalism'
};

const BEAUTIFUL_EVIDENCE = {
  'blue-professional': ['deck', 'slide', 'slide-content'],
  studio: ['slide', 'dark', 'slide-body'],
  'neo-grid-bold': ['slide', 'frame', 'title-block']
};

const HTML_ANYTHING_DEFAULT_WEBSITE_DIRECT = new Set([
  'saas-landing',
  'pricing-page',
  'web-proto-editorial'
]);

const HTML_ANYTHING_WEBSITE_DIRECT = new Set([
  'saas-landing',
  'pricing-page',
  'waitlist-page',
  'web-proto-editorial',
  'web-proto-brutalist',
  'web-proto-soft',
  'prototype-web',
  'dating-web'
]);

const HTML_ANYTHING_WEBSITE_ADAPTABLE = new Set([
  'article-magazine',
  'article-sketchnote-editorial',
  'blog-post',
  'competitive-teardown',
  'dashboard',
  'data-report',
  'digital-eguide',
  'docs-page',
  'eng-runbook',
  'exec-briefing-memo',
  'experiment-readout',
  'finance-report',
  'flowai-team-dashboard',
  'gamified-app',
  'hr-onboarding',
  'info-funnel',
  'kanban-board',
  'live-dashboard',
  'mobile-app',
  'mobile-onboarding',
  'pm-spec',
  'social-media-dashboard',
  'social-media-matrix',
  'team-okrs',
  'video-hyperframes',
  'weekly-update',
  'wireframe-sketch'
]);

const HTML_ANYTHING_WEBSITE_COMPONENT = new Set([
  'frame-data-chart-nyt',
  'frame-flowchart-sticky',
  'frame-glitch-title',
  'frame-light-leak-cinema',
  'frame-liquid-bg-hero',
  'frame-logo-outro',
  'frame-macos-notification',
  'mockup-device-3d',
  'motion-frames',
  'sprite-animation',
  'vfx-text-cursor'
]);

const HTML_ANYTHING_NON_SITE_OUTPUT = new Set([
  'article-magazine',
  'article-sketchnote-editorial',
  'blog-post',
  'competitive-teardown',
  'data-report',
  'eng-runbook',
  'exec-briefing-memo',
  'experiment-readout',
  'finance-report',
  'hr-onboarding',
  'pm-spec',
  'team-okrs',
  'weekly-update'
]);

const HTML_ANYTHING_ARTIFACT_KIND_BY_SLUG = {
  invoice: 'invoice',
  'resume-modern': 'resume',
  'meeting-notes': 'meeting-notes',
  'email-marketing': 'email',
  'magazine-poster': 'poster',
  'poster-hero': 'poster',
  'ppt-keynote': 'deck'
};

const BEST_FOR = {
  'scrolling-site': ['SaaS', 'AI工具', '开发者工具', '作品集'],
  'component-enhanced-site': ['SaaS', 'AI工具', '开发者工具'],
  'deck-site': ['发布页', '产品故事', 'AI工具'],
  'poster-site': ['发布页', '产品故事', '社媒宣发'],
  component: ['SaaS', '发布页', '产品故事'],
  'non-site-output': []
};

function absolute(relativePath) {
  return path.join(ROOT, relativePath);
}

function safeDirs(relativePath) {
  const dir = absolute(relativePath);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(absolute(relativePath), 'utf8'));
}

function fileExists(relativePath) {
  return existsSync(absolute(relativePath));
}

function readText(relativePath) {
  return readFileSync(absolute(relativePath), 'utf8');
}

function titleForSlug(slug) {
  return slug.split('-').map((part) => part ? `${part[0].toUpperCase()}${part.slice(1)}` : part).join(' ');
}

function artifactKindForHtmlAnything(slug) {
  if (HTML_ANYTHING_ARTIFACT_KIND_BY_SLUG[slug]) return HTML_ANYTHING_ARTIFACT_KIND_BY_SLUG[slug];
  if (slug.startsWith('deck-') || slug === 'ppt-keynote') return 'deck';
  if (slug.startsWith('social-') || slug.startsWith('card-')) return 'social';
  if (HTML_ANYTHING_WEBSITE_COMPONENT.has(slug)) return 'component';
  if (slug.includes('dashboard')) return 'dashboard';
  if (slug.includes('report') || slug.includes('readout')) return 'report';
  if (slug.includes('mobile') || slug.includes('app') || slug.includes('kanban')) return 'app-prototype';
  if (slug.includes('docs') || slug.includes('blog') || slug.includes('article')) return 'article';
  if (slug.includes('email')) return 'email';
  if (slug.includes('invoice') || slug.includes('resume')) return 'document';
  return 'website';
}

function requiredRuntimeFor(relativePath) {
  if (!fileExists(relativePath)) return 'none';
  const html = readText(relativePath);
  if (/<script\b/i.test(html)) return 'inline-js';
  if (/(?:src|href)=["'](?!#|data:|https?:\/\/|\/\/)[^"']+\.(?:css|js|png|jpe?g|svg|webp|gif|woff2?|ttf)/i.test(html)) {
    return 'external-assets';
  }
  return 'none';
}

function deliveryProfile({ slug, artifactKind, provider }) {
  let deliveryType = 'scrolling-site';
  if (artifactKind === 'deck') deliveryType = 'deck-site';
  if (artifactKind === 'poster') deliveryType = 'poster-site';
  if (artifactKind === 'component') deliveryType = 'component';
  if (['social', 'email', 'invoice', 'resume', 'meeting-notes', 'document'].includes(artifactKind)) {
    deliveryType = 'non-site-output';
  }
  if (provider === 'html-anything' && HTML_ANYTHING_WEBSITE_ADAPTABLE.has(slug)) {
    deliveryType = 'component-enhanced-site';
  }

  const interactionMode = deliveryType === 'deck-site'
    ? 'slide-nav'
    : deliveryType === 'poster-site'
      ? 'static-poster'
      : deliveryType === 'component'
        ? 'component'
        : 'scroll';
  const contentCapacity = deliveryType === 'deck-site'
    ? 'high'
    : deliveryType === 'scrolling-site' || deliveryType === 'component-enhanced-site'
      ? 'high'
      : deliveryType === 'poster-site'
        ? 'low'
        : deliveryType === 'component'
          ? 'low'
          : 'medium';

  return {
    deliveryType,
    interactionMode,
    contentCapacity,
    bestFor: BEST_FOR[deliveryType] || []
  };
}

function htmlAnythingClassification(slug) {
  const artifactKind = artifactKindForHtmlAnything(slug);
  const profile = deliveryProfile({ slug, artifactKind, provider: 'html-anything' });
  if (HTML_ANYTHING_NON_SITE_OUTPUT.has(slug)) {
    return {
      artifactKind,
      deliveryType: 'non-site-output',
      interactionMode: 'scroll',
      contentCapacity: profile.contentCapacity,
      bestFor: BEST_FOR['non-site-output'] || [],
      websiteFit: 'non-website-output',
      recommendedProjectTypes: [],
      skipReason: '文章、报告、备忘录、周报或规格说明等内容型输出，不作为默认项目官网组件'
    };
  }
  if (HTML_ANYTHING_WEBSITE_DIRECT.has(slug)) {
    return {
      artifactKind,
      ...profile,
      websiteFit: 'website-direct',
      recommendedProjectTypes: ['project-website', 'landing-page', 'product-launch'],
      skipReason: ''
    };
  }
  if (HTML_ANYTHING_WEBSITE_ADAPTABLE.has(slug)) {
    return {
      artifactKind,
      ...profile,
      websiteFit: 'website-adaptable',
      recommendedProjectTypes: ['dashboard-section', 'report-section', 'product-module'],
      skipReason: '适合作为 component-enhanced-site 的局部模块或数据展示区'
    };
  }
  if (HTML_ANYTHING_WEBSITE_COMPONENT.has(slug)) {
    return {
      artifactKind,
      ...profile,
      websiteFit: 'website-component',
      recommendedProjectTypes: ['hero-visual', 'chart-block', 'device-mockup'],
      skipReason: '适合作为 component 视觉组件'
    };
  }
  return {
    artifactKind,
    ...profile,
    websiteFit: 'non-website-output',
    recommendedProjectTypes: [],
    skipReason: profile.deliveryType === 'deck-site' || profile.deliveryType === 'poster-site'
      ? '属于 deck-site/poster-site 官网交付形态'
      : '社媒、邮件、发票、简历或会议纪要等非官网输出形态'
  };
}

function textIncludesAny(text, patterns) {
  return patterns.some((pattern) => pattern.test(text));
}

function beautifulClassification(slug, metadata = null) {
  const info = metadata || (fileExists(`${BEAUTIFUL_ROOT}/${slug}/template.json`) ? readJson(`${BEAUTIFUL_ROOT}/${slug}/template.json`) : {});
  const html = fileExists(`${BEAUTIFUL_ROOT}/${slug}/template.html`) ? readText(`${BEAUTIFUL_ROOT}/${slug}/template.html`) : '';
  const descriptor = [
    slug,
    info.name,
    info.tagline,
    ...(info.mood || []),
    ...(info.occasion || []),
    ...(info.tone || [])
  ].filter(Boolean).join(' ').toLowerCase();
  const hasDeckRuntime = fileExists(`${BEAUTIFUL_ROOT}/${slug}/deck-stage.js`);
  const hasSlideMetadata = Boolean(info.slide_count || info.navigation);
  const hasSlideStructure = /class="[^"]*\b(slide|deck|frame)\b|id="deck"|slide-counter|nav-dot|nav-btn/i.test(html);
  const hasFixedDeckCanvas = /100vh|overflow:\s*hidden|height:\s*100%/i.test(html);
  const hasPosterMetadata = textIncludesAny(descriptor, [
    /poster/,
    /broadside/,
    /zine/,
    /catalogue/,
    /cassette/,
    /manifesto/,
    /magazine/
  ]);

  if (hasPosterMetadata) {
    return {
      artifactKind: 'poster',
      skipReason: 'template.json/meta describes poster-like catalogue/zine/broadside/deck usage'
    };
  }
  if (hasDeckRuntime || hasSlideMetadata || (hasSlideStructure && hasFixedDeckCanvas)) {
    return {
      artifactKind: 'deck',
      skipReason: 'template.json or template structure declares slide/deck navigation'
    };
  }
  if (!html) {
    return {
      artifactKind: 'experimental',
      skipReason: 'missing template.html'
    };
  }
  return {
    artifactKind: 'website',
    skipReason: ''
  };
}

function beautifulItem(slug) {
  const metadataFile = `${BEAUTIFUL_ROOT}/${slug}/template.json`;
  const metadata = fileExists(metadataFile) ? readJson(metadataFile) : {};
  const classification = beautifulClassification(slug, metadata);
  const delivery = deliveryProfile({
    slug,
    artifactKind: classification.artifactKind,
    provider: 'beautiful-html-templates'
  });
  return {
    id: `beautiful-${slug}`,
    provider: 'beautiful-html-templates',
    slug,
    name: metadata.name || titleForSlug(slug),
    sourceFile: `${BEAUTIFUL_ROOT}/${slug}/template.html`,
    metadataFile,
    artifactKind: classification.artifactKind,
    deliveryType: delivery.deliveryType,
    interactionMode: delivery.interactionMode,
    contentCapacity: delivery.contentCapacity,
    bestFor: delivery.bestFor,
    requiredRuntime: requiredRuntimeFor(`${BEAUTIFUL_ROOT}/${slug}/template.html`) === 'none' && fileExists(`${BEAUTIFUL_ROOT}/${slug}/deck-stage.js`)
      ? 'inline-js'
      : requiredRuntimeFor(`${BEAUTIFUL_ROOT}/${slug}/template.html`),
    websiteFit: delivery.deliveryType === 'scrolling-site' ? 'website-direct' : delivery.deliveryType,
    injectionMode: 'template-html',
    preserveBody: true,
    defaultWebsiteEligible: ['scrolling-site', 'deck-site', 'poster-site'].includes(delivery.deliveryType),
    skipReason: classification.skipReason,
    huashuStyle: HUASHU_BY_ID[`beautiful-${slug}`] || '暖色出版物 Warm Editorial',
    evidenceSelectors: BEAUTIFUL_EVIDENCE[slug] || [],
    recommendedProjectTypes: metadata.occasion || metadata.mood || [],
    recommendedFor: metadata.occasion || metadata.mood || [],
    avoidFor: metadata.avoid_for ? [metadata.avoid_for] : []
  };
}

function htmlAnythingItem(slug) {
  const id = `html-anything-${slug}`;
  const classification = htmlAnythingClassification(slug);
  return {
    id,
    provider: 'html-anything',
    slug,
    name: titleForSlug(slug),
    sourceFile: `${HTML_ANYTHING_ROOT}/${slug}/example.html`,
    metadataFile: '',
    artifactKind: classification.artifactKind,
    deliveryType: classification.deliveryType,
    interactionMode: classification.interactionMode,
    contentCapacity: classification.contentCapacity,
    bestFor: classification.bestFor,
    requiredRuntime: requiredRuntimeFor(`${HTML_ANYTHING_ROOT}/${slug}/example.html`),
    websiteFit: classification.websiteFit,
    injectionMode: 'example-html',
    preserveBody: true,
    defaultWebsiteEligible: classification.deliveryType === 'scrolling-site' && HTML_ANYTHING_DEFAULT_WEBSITE_DIRECT.has(slug),
    skipReason: classification.skipReason,
    huashuStyle: HUASHU_BY_ID[id] || '实用主义彩虹分类文档 Utility-First Colorful Docs',
    evidenceSelectors: slug === 'saas-landing'
      ? ['feature-grid', 'tiers', 'btn-primary']
      : slug === 'pricing-page'
        ? ['toggle', 'compare', 'faq']
      : slug === 'web-proto-editorial'
        ? ['bento-grid', 'cell--hero', 'contrast']
        : slug === 'web-proto-brutalist'
          ? ['strip', 'manifest', 'thesis-list']
          : [],
    recommendedProjectTypes: classification.recommendedProjectTypes,
    recommendedFor: classification.recommendedProjectTypes,
    avoidFor: []
  };
}

function methodItems() {
  if (!fileExists(HUASHU_STYLES)) return [];
  return [
    {
      id: 'huashu-web-styles',
      provider: 'huashu-design',
      slug: 'web-styles',
      name: '网页 20 种风格库',
      sourceFile: HUASHU_STYLES,
      metadataFile: '',
      artifactKind: 'method',
      deliveryType: 'component',
      interactionMode: 'component',
      contentCapacity: 'medium',
      bestFor: ['SaaS', 'AI工具', '开发者工具', '作品集', '发布页', '产品故事'],
      requiredRuntime: 'none',
      injectionMode: 'method-style',
      preserveBody: false,
      defaultWebsiteEligible: false,
      websiteFit: 'method',
      skipReason: '风格方法库，不是可直接渲染的官网模板',
      huashuStyle: '网页风格库(20种)',
      evidenceSelectors: [],
      recommendedProjectTypes: ['style-selection'],
      recommendedFor: ['style-selection'],
      avoidFor: []
    }
  ];
}

function frontendSlidesItems() {
  if (!fileExists(FRONTEND_SLIDES)) return [];
  return [
    {
      id: 'frontend-slides-deck-shell',
      provider: 'frontend-slides',
      slug: 'deck-shell',
      name: 'Frontend Slides Deck Shell',
      sourceFile: FRONTEND_SLIDES,
      metadataFile: '',
      artifactKind: 'deck',
      deliveryType: 'deck-site',
      interactionMode: 'slide-nav',
      contentCapacity: 'high',
      bestFor: ['发布页', '产品故事'],
      requiredRuntime: 'external-assets',
      injectionMode: 'deck-shell',
      preserveBody: true,
      defaultWebsiteEligible: false,
      websiteFit: 'deck-site',
      skipReason: 'deck shell 能力来源，当前不直接渲染单项目 HTML',
      huashuStyle: 'PPT 20 种',
      evidenceSelectors: [],
      recommendedProjectTypes: ['launch-deck', 'presentation'],
      recommendedFor: ['launch-deck', 'presentation'],
      avoidFor: []
    }
  ];
}

export function buildStyleRegistry() {
  const beautiful = safeDirs(BEAUTIFUL_ROOT)
    .filter((slug) => fileExists(`${BEAUTIFUL_ROOT}/${slug}/template.html`))
    .map(beautifulItem);
  const htmlAnything = safeDirs(HTML_ANYTHING_ROOT)
    .filter((slug) => fileExists(`${HTML_ANYTHING_ROOT}/${slug}/example.html`))
    .map(htmlAnythingItem);

  return [
    ...beautiful,
    ...htmlAnything,
    ...methodItems(),
    ...frontendSlidesItems()
  ];
}

export function defaultWebsiteVariantIds() {
  return buildStyleRegistry()
    .filter((item) => item.defaultWebsiteEligible && ['scrolling-site', 'deck-site', 'poster-site'].includes(item.deliveryType))
    .map((item) => item.id);
}

export function normalizeStyleId(style = '') {
  const normalized = String(style || '').replace(':', '-');
  const defaultVariant = defaultWebsiteVariantIds()[0] || '';
  const alias = Object.hasOwn(LEGACY_ALIASES, normalized) ? LEGACY_ALIASES[normalized] : undefined;
  return alias ?? (normalized || defaultVariant);
}

export function variantFileName(style) {
  const id = normalizeStyleId(style);
  return id ? `${id}.html` : '';
}

export function styleById(style) {
  const id = normalizeStyleId(style);
  const item = buildStyleRegistry().find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown style id: ${style}`);
  return item;
}

export function registrySourcesByDefaultVariant() {
  return Object.fromEntries(defaultWebsiteVariantIds().map((id) => {
    const item = styleById(id);
    return [id, item.sourceFile];
  }));
}

export function beautifulTemplateClassifications() {
  return buildStyleRegistry()
    .filter((item) => item.provider === 'beautiful-html-templates')
    .map((item) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
      artifactKind: item.artifactKind,
      deliveryType: item.deliveryType,
      interactionMode: item.interactionMode,
      contentCapacity: item.contentCapacity,
      bestFor: item.bestFor,
      requiredRuntime: item.requiredRuntime,
      defaultWebsiteEligible: item.defaultWebsiteEligible,
      skipReason: item.skipReason
    }));
}

export function beautifulTemplateClassificationSummary() {
  const items = beautifulTemplateClassifications();
  const count = (kind) => items.filter((item) => item.artifactKind === kind).length;
  const skipped = items.filter((item) => !item.defaultWebsiteEligible);
  const deliveryTypeCounts = items.reduce((acc, item) => {
    acc[item.deliveryType] = (acc[item.deliveryType] || 0) + 1;
    return acc;
  }, {});
  const interactionModeCounts = items.reduce((acc, item) => {
    acc[item.interactionMode] = (acc[item.interactionMode] || 0) + 1;
    return acc;
  }, {});
  return {
    total: items.length,
    website: count('website'),
    deck: count('deck'),
    poster: count('poster'),
    experimental: count('experimental'),
    deliveryTypeCounts,
    interactionModeCounts,
    defaultWebsiteTemplateCount: items.filter((item) => item.defaultWebsiteEligible).length,
    skipped: skipped.length,
    skippedTemplates: skipped.map((item) => ({
      id: item.id,
      artifactKind: item.artifactKind,
      reason: item.skipReason
    }))
  };
}

export function htmlAnythingTemplateClassifications() {
  return buildStyleRegistry()
    .filter((item) => item.provider === 'html-anything')
    .map((item) => ({
      id: item.id,
      sourceFile: item.sourceFile,
      artifactKind: item.artifactKind,
      deliveryType: item.deliveryType,
      interactionMode: item.interactionMode,
      contentCapacity: item.contentCapacity,
      bestFor: item.bestFor,
      requiredRuntime: item.requiredRuntime,
      websiteFit: item.websiteFit,
      defaultWebsiteEligible: item.defaultWebsiteEligible,
      recommendedProjectTypes: item.recommendedProjectTypes,
      skipReason: item.skipReason
    }));
}

export function htmlAnythingTemplateClassificationSummary() {
  const items = htmlAnythingTemplateClassifications();
  const count = (fit) => items.filter((item) => item.websiteFit === fit).length;
  const skipped = items.filter((item) => item.websiteFit !== 'website-direct');
  const deliveryTypeCounts = items.reduce((acc, item) => {
    acc[item.deliveryType] = (acc[item.deliveryType] || 0) + 1;
    return acc;
  }, {});
  const interactionModeCounts = items.reduce((acc, item) => {
    acc[item.interactionMode] = (acc[item.interactionMode] || 0) + 1;
    return acc;
  }, {});
  return {
    total: items.length,
    deliveryTypeCounts,
    interactionModeCounts,
    websiteDirect: count('website-direct'),
    websiteAdaptable: count('website-adaptable'),
    websiteComponent: count('website-component'),
    nonWebsiteOutput: count('non-website-output'),
    defaultWebsiteTemplateCount: items.filter((item) => item.defaultWebsiteEligible).length,
    skippedTemplateCount: skipped.length,
    skippedTemplates: skipped.map((item) => ({
      id: item.id,
      artifactKind: item.artifactKind,
      websiteFit: item.websiteFit,
      reason: item.skipReason
    }))
  };
}
