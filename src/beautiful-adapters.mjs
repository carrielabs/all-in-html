import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from './utils.mjs';
import { applyPagePlanToHtml } from './template-slot-maps.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const READY_ADAPTERS = new Set([
  'blue-professional',
  'studio',
  'neo-grid-bold',
  'bold-poster',
  'creative-mode'
]);

const ALL_BEAUTIFUL_SLUGS = [
  '8-bit-orbit',
  'biennale-yellow',
  'block-frame',
  'blue-professional',
  'bold-poster',
  'broadside',
  'capsule',
  'cartesian',
  'cobalt-grid',
  'coral',
  'creative-mode',
  'daisy-days',
  'editorial-forest',
  'editorial-tri-tone',
  'emerald-editorial',
  'grove',
  'long-table',
  'mat',
  'monochrome',
  'neo-grid-bold',
  'peoples-platform',
  'pin-and-paper',
  'pink-script',
  'playful',
  'raw-grid',
  'retro-windows',
  'retro-zine',
  'sakura-chroma',
  'scatterbrain',
  'signal',
  'soft-editorial',
  'stencil-tablet',
  'studio',
  'vellum'
];

const BASE_SLOTS = {
  h1: ['projectName', 'tagline'],
  h2: ['tagline', 'problemHeading', 'solutionHeading', 'roadmapHeading'],
  h3: ['sellingTitle1', 'sellingTitle2', 'sellingTitle3', 'roadmap1', 'roadmap2', 'roadmap3'],
  h4: ['audience', 'problemHeading', 'solutionHeading', 'roadmapHeading'],
  p: ['tagline', 'audience', 'problem1', 'solution1', 'sellingBody1', 'sellingBody2', 'sellingBody3'],
  li: ['problem1', 'problem2', 'problem3', 'sellingBody1', 'sellingBody2', 'sellingBody3', 'roadmap1', 'roadmap2', 'roadmap3']
};

const READY_SLOTS = {
  'blue-professional': BASE_SLOTS,
  studio: {
    h1: ['projectName', 'tagline'],
    h2: ['problemHeading', 'solutionHeading', 'roadmapHeading'],
    h3: ['sellingTitle1', 'sellingTitle2', 'sellingTitle3'],
    p: ['tagline', 'audience', 'problem1', 'solution1', 'roadmap1', 'roadmap2'],
    li: BASE_SLOTS.li
  },
  'neo-grid-bold': {
    h1: ['projectName', 'tagline'],
    h2: ['tagline', 'problemHeading', 'solutionHeading'],
    h3: ['sellingTitle1', 'sellingTitle2', 'sellingTitle3', 'roadmap1', 'roadmap2', 'roadmap3'],
    p: ['audience', 'problem1', 'solution1', 'sellingBody1', 'sellingBody2', 'sellingBody3'],
    li: BASE_SLOTS.li
  },
  'bold-poster': {
    h1: ['projectName'],
    h2: ['tagline', 'problemHeading', 'solutionHeading'],
    h3: ['sellingTitle1', 'sellingTitle2', 'sellingTitle3'],
    p: ['tagline', 'audience', 'problem1', 'solution1', 'sellingBody1', 'roadmap1'],
    li: BASE_SLOTS.li
  },
  'creative-mode': BASE_SLOTS
};

export const BEAUTIFUL_TEMPLATE_ADAPTERS = Object.freeze(Object.fromEntries(
  ALL_BEAUTIFUL_SLUGS.map((slug) => [
    slug,
    {
      slug,
      status: READY_ADAPTERS.has(slug) ? 'adapter-ready' : 'inventory-preview',
      slots: READY_SLOTS[slug] || {
        h1: ['projectName'],
        h2: ['tagline'],
        h3: ['sellingTitle1', 'sellingTitle2', 'sellingTitle3'],
        p: ['audience', 'problem1', 'solution1'],
        li: ['sellingBody1', 'sellingBody2', 'sellingBody3']
      },
      max: {
        projectName: 24,
        tagline: 52,
        audience: 42,
        short: 46,
        title: 16,
        body: 42
      }
    }
  ])
));

export function beautifulAdapterReadySlugs() {
  return Object.values(BEAUTIFUL_TEMPLATE_ADAPTERS)
    .filter((adapter) => adapter.status === 'adapter-ready')
    .map((adapter) => adapter.slug);
}

function templatePathFor(slug) {
  return path.join(ROOT, 'vendor/beautiful-html-templates/templates', slug, 'template.html');
}

function templateTextFor(slug) {
  const file = templatePathFor(slug);
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

function originalTemplateEvidence(slug) {
  const html = templateTextFor(slug);
  const dir = path.dirname(templatePathFor(slug));
  const hasDeckStage = existsSync(path.join(dir, 'deck-stage.js')) || /deck-stage\.js/i.test(html);
  return {
    originalHasHover: /:hover\b/i.test(html),
    originalHasJs: /<script\b/i.test(html) || hasDeckStage,
    originalHasButton: /<button\b/i.test(html),
    originalHasCards: /class="[^"]*(?:card|tile|panel|item|cell|metric|summary|feat|row)[^"]*"/i.test(html)
  };
}

export function beautifulAdapterAuditSummary() {
  return Object.values(BEAUTIFUL_TEMPLATE_ADAPTERS).map((adapter) => {
    const evidence = originalTemplateEvidence(adapter.slug);
    const isReady = adapter.status === 'adapter-ready';
    return {
      slug: adapter.slug,
      status: adapter.status,
      ...evidence,
      preservedInteractions: isReady
        ? [
            evidence.originalHasJs ? 'native-js' : '',
            evidence.originalHasHover ? 'native-hover' : '',
            evidence.originalHasButton ? 'native-button' : '',
            evidence.originalHasCards ? 'native-card-structure' : ''
          ].filter(Boolean)
        : [],
      addedEnhancements: isReady
        ? [
            evidence.originalHasHover ? 'preserve-native-hover' : 'minimal-card-hover',
            evidence.originalHasHover ? 'preserve-native-link-hover' : 'minimal-link-hover',
            evidence.originalHasButton ? 'preserve-native-button' : 'minimal-button-hover'
          ]
        : [],
      chineseAdaptation: isReady
        ? ['cjk-text-wrap', 'safe-card-padding', 'responsive-heading-size', 'no-horizontal-overflow']
        : []
    };
  });
}

function limitText(value, max) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max) : text;
}

function splitTitleBody(value) {
  const [title, ...rest] = String(value || '').split('：');
  return {
    title: title || value,
    body: rest.length ? rest.join('：') : value
  };
}

function pickList(items, fallback, max, count = 3) {
  const clean = (items || []).filter(Boolean);
  const source = clean.length ? clean : fallback;
  return source.slice(0, count).map((item) => limitText(item, max));
}

export function standardProjectFields(project) {
  const name = limitText(project.name || '项目官网', 24);
  const tagline = limitText(project.positioning || project.tagline || name, 52);
  const audience = limitText(project.audience || '目标用户', 42);
  const problems = pickList(project.problem, ['项目价值说不清', '手写官网成本高', '内容难以复用'], 46);
  const solutions = pickList(project.solution, ['提炼本地资料', '注入真实模板', '输出可交付官网'], 46);
  const sellingPoints = pickList(project.highlights, ['真实模板复用：保留开源项目结构', '短字段注入：避免中文挤压', '硬门禁验收：失败即停止'], 80)
    .map((item) => {
      const parsed = splitTitleBody(item);
      return {
        title: limitText(parsed.title, 16),
        body: limitText(parsed.body, 42)
      };
    });
  const roadmap = [
    ...(project.roadmap?.done || []),
    ...(project.roadmap?.next || []),
    ...(project.roadmap?.later || [])
  ];
  const roadmapItems = pickList(roadmap, ['完成内容提炼', '接入模板 adapter', '扩展风格库存'], 46);

  return {
    projectName: name,
    tagline,
    audience,
    problems,
    solutions,
    sellingPoints,
    roadmap: roadmapItems,
    problemHeading: '用户问题',
    solutionHeading: '解决方案',
    roadmapHeading: 'Roadmap',
    problem1: problems[0],
    problem2: problems[1],
    problem3: problems[2],
    solution1: solutions[0],
    solution2: solutions[1],
    solution3: solutions[2],
    sellingTitle1: sellingPoints[0]?.title || '真实模板',
    sellingTitle2: sellingPoints[1]?.title || '短字段',
    sellingTitle3: sellingPoints[2]?.title || '硬门禁',
    sellingBody1: sellingPoints[0]?.body || '保留开源模板结构',
    sellingBody2: sellingPoints[1]?.body || '不同项目复用 adapter',
    sellingBody3: sellingPoints[2]?.body || '失败后停止汇报',
    roadmap1: roadmapItems[0],
    roadmap2: roadmapItems[1],
    roadmap3: roadmapItems[2],
    demoHref: linkOrHash(project.links?.demo),
    githubHref: linkOrHash(project.links?.github)
  };
}

function linkOrHash(value) {
  return value && value !== '待补充' && value !== '未配置' ? value : '#';
}

function valuesForKeys(fields, keys) {
  return keys.map((key) => fields[key]).filter(Boolean);
}

function replaceSimpleTagText(html, tag, values) {
  if (!values.length) return html;
  let index = 0;
  return html.replace(new RegExp(`<${tag}([^>]*)>([^<]*)<\\/${tag}>`, 'gi'), (match, attrs) => {
    const originalText = match.replace(new RegExp(`^<${tag}[^>]*>|<\\/${tag}>$`, 'gi'), '').trim();
    if (!originalText) return match;
    const value = values[index % values.length];
    index += 1;
    return `<${tag}${attrs}>${escapeHtml(value)}</${tag}>`;
  });
}

function applySlots(html, adapter, fields) {
  return Object.entries(adapter.slots).reduce((current, [tag, keys]) => (
    replaceSimpleTagText(current, tag, valuesForKeys(fields, keys))
  ), html);
}

function injectProjectLinks(html, fields) {
  let count = 0;
  return html.replace(/href="#"/g, () => {
    count += 1;
    return `href="${escapeHtml(count % 2 ? fields.demoHref : fields.githubHref)}"`;
  });
}

function ensureProjectLinks(html, fields) {
  if (/产品体验/.test(html) && /GitHub/.test(html)) return html;
  const links = `<div class="od-project-links"><a href="${escapeHtml(fields.demoHref)}">产品体验</a><a href="${escapeHtml(fields.githubHref)}">GitHub</a></div>`;
  return html.replace('</body>', `${links}\n</body>`);
}

function adapterEnhancementCss(slug, audit) {
  if (audit.status !== 'adapter-ready') return '';
  const selector = `html[data-interaction-enhanced="${slug}"]`;
  const minimalHover = audit.originalHasHover
    ? ''
    : `
${selector} :is(a, button, .btn, .nav-btn, .card, .metric-card, .summary-hl, .svc-card, .global-card, .stat-card, .compare-panel, .cell, .row, .feat):hover {
  transform: translateY(-2px);
  filter: brightness(1.03);
}
${selector} :is(a, button, .btn, .nav-btn, .card, .metric-card, .summary-hl, .svc-card, .global-card, .stat-card, .compare-panel, .cell, .row, .feat) {
  transition: transform .18s ease, filter .18s ease, opacity .18s ease;
}`;
  return `
<style data-adapter-enhancement="${escapeHtml(slug)}">
${selector}, ${selector} body {
  max-width: 100vw;
  overflow-x: hidden;
}
${selector} :is(h1, h2, h3, h4, p, li, a, button, span) {
  overflow-wrap: anywhere;
  word-break: normal;
  text-wrap: pretty;
}
${selector} :is(h1, h2, h3) {
  line-height: 1.15;
  max-width: 100%;
}
${selector} :is(p, li, a, button, span) {
  line-height: 1.5;
}
${selector} :is(.card, .metric-card, .summary-hl, .svc-card, .global-card, .stat-card, .compare-panel, .cell, .row, .feat, .agenda-item) {
  min-width: 0;
  max-width: 100%;
  padding-inline: clamp(16px, 2.2vw, 34px);
}
${selector} :is(a, button, .btn, .cta-btn, .nav-btn) {
  cursor: pointer;
}
${selector} :is(a, button, .btn, .cta-btn, .nav-btn):hover {
  opacity: .82;
}
${minimalHover}
</style>`;
}

function attachAdapterAuditAttributes(html, style, audit) {
  if (audit.status !== 'adapter-ready') return html;
  const auditValue = encodeURIComponent(JSON.stringify({
    originalHasHover: audit.originalHasHover,
    originalHasJs: audit.originalHasJs,
    preservedInteractions: audit.preservedInteractions,
    addedEnhancements: audit.addedEnhancements,
    chineseAdaptation: audit.chineseAdaptation
  }));
  return html.replace(
    /<html\b([^>]*)>/i,
    `<html$1 data-interaction-enhanced="${escapeHtml(style.slug)}" data-cjk-fit="true" data-adapter-audit="${auditValue}">`
  );
}

function injectAdapterEnhancementCss(html, style, audit) {
  const css = adapterEnhancementCss(style.slug, audit);
  if (!css) return html;
  return html.includes('</head>')
    ? html.replace('</head>', `${css}\n</head>`)
    : html.replace('</body>', `${css}\n</body>`);
}

function sanitizeTemplateResidue(html, fields) {
  return html
    .replace(/Filebase/g, escapeHtml(fields.projectName))
    .replace(/Quartz/g, escapeHtml(fields.projectName))
    .replace(/Q\. ALBRECHT/g, escapeHtml(fields.projectName))
    .replace(/Issue 04 ships/g, escapeHtml(fields.tagline))
    .replace(/Financial Performance/gi, escapeHtml(fields.sellingTitle1))
    .replace(/Sample Dataset/gi, escapeHtml(fields.sellingTitle2))
    .replace(/respondents/gi, 'users')
    .replace(/Bullish/gi, escapeHtml(fields.sellingTitle3))
    .replace(/inflation/gi, escapeHtml(fields.roadmap1))
    .replace(/YoY Revenue Growth/gi, escapeHtml(fields.sellingBody1))
    .replace(/Annual Recurring Revenue/gi, escapeHtml(fields.sellingBody2))
    .replace(/Total Sample Value/gi, escapeHtml(fields.sellingBody3))
    .replace(/Active Placeholders/gi, escapeHtml(fields.roadmap2))
    .replace(/PLACEHOLDER METRIC/gi, escapeHtml(fields.roadmap3))
    .replace(/PROJECTS BY YEAR/gi, escapeHtml(fields.roadmapHeading))
    .replace(/Source: \[Studio Name\]/gi, escapeHtml(fields.projectName))
    .replace(/Image Placeholder/gi, 'Project visual asset')
    .replace(/image placeholder/gi, 'Project visual asset')
    .replace(/Lorem ipsum[\s\S]*?(?:\.|<br>)/gi, `${escapeHtml(fields.tagline)}.`);
}

export function adaptBeautifulTemplate(html, project, style) {
  const adapter = BEAUTIFUL_TEMPLATE_ADAPTERS[style.slug];
  if (!adapter) throw new Error(`Missing beautiful template adapter: ${style.slug}`);
  const fields = standardProjectFields(project);
  const audit = beautifulAdapterAuditSummary().find((item) => item.slug === style.slug) || { status: adapter.status };
  let output = html.replace(
    /<html\b([^>]*)>/i,
    `<html$1 data-beautiful-adapter="${escapeHtml(style.slug)}" data-adapter-status="${adapter.status}">`
  );
  output = attachAdapterAuditAttributes(output, style, audit);
  output = applySlots(output, adapter, fields);
  output = applyPagePlanToHtml(output, project.websiteContent || project, style.slug, project.pagePlanOptions || {});
  output = injectProjectLinks(output, fields);
  output = ensureProjectLinks(output, fields);
  output = injectAdapterEnhancementCss(output, style, audit);
  return sanitizeTemplateResidue(output, fields);
}
