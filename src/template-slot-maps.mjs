import { escapeHtml } from './utils.mjs';

export const ADAPTER_READY_TEMPLATE_IDS = [
  'blue-professional',
  'bold-poster',
  'creative-mode',
  'neo-grid-bold',
  'studio'
];

const SLOT_TYPES = {
  title: { type: 'title', maxChars: 18, required: true, emptyBehavior: 'remove' },
  subtitle: { type: 'subtitle', maxChars: 42, required: false, emptyBehavior: 'hide' },
  body: { type: 'body', maxChars: 54, required: false, emptyBehavior: 'hide' },
  stat: { type: 'stat', maxChars: 8, required: false, emptyBehavior: 'remove' },
  label: { type: 'label', maxChars: 18, required: false, emptyBehavior: 'hide' },
  nav: { type: 'nav', maxChars: 12, required: false, emptyBehavior: 'keep' },
  chart: { type: 'chart', maxChars: 24, required: false, emptyBehavior: 'remove' }
};

function slot(selector, kind, overrides = {}) {
  return {
    selector,
    ...SLOT_TYPES[kind],
    ...overrides
  };
}

function page(id, role, slots, options = {}) {
  return {
    id,
    role,
    classToken: id,
    slots,
    ...options
  };
}

export const TEMPLATE_SLOT_MAPS = Object.freeze({
  'blue-professional': {
    templateId: 'blue-professional',
    pages: [
      page('layout-cover', 'hero', [slot('h1', 'title', { maxChars: 20 }), slot('.subtitle', 'subtitle'), slot('.meta', 'label')]),
      page('layout-agenda', 'visual', [slot('h4', 'nav'), slot('.agenda-item h3', 'title'), slot('.agenda-item p', 'body')], { removeWhenUnrequested: true }),
      page('layout-metrics', 'visual', [slot('.metric-value', 'stat'), slot('.metric-label', 'label'), slot('.metric-desc', 'body')], { dataBlock: true }),
      page('layout-dashboard', 'visual', [slot('.stat-num', 'stat'), slot('.stat-name', 'label'), slot('.stat-context', 'body')], { dataBlock: true }),
      page('layout-split', 'problem', [slot('h2', 'title'), slot('li', 'body'), slot('.split-highlight', 'subtitle')]),
      page('layout-bars', 'visual', [slot('.bar-label', 'chart'), slot('.bar-pct', 'stat')], { dataBlock: true }),
      page('layout-quote', 'highlight', [slot('blockquote', 'title'), slot('.quote-source', 'label')]),
      page('layout-timeline', 'solution', [slot('h2', 'title'), slot('.timeline-step h3', 'title'), slot('.timeline-step p', 'body')]),
      page('layout-detail', 'feature', [slot('h2', 'title'), slot('h3', 'title'), slot('p', 'body')]),
      page('layout-closing', 'cta', [slot('h2', 'title'), slot('p', 'body'), slot('a', 'label')])
    ]
  },
  'bold-poster': {
    templateId: 'bold-poster',
    pages: [
      page('slide-hero', 'hero', [slot('.hero-title', 'title', { maxChars: 12 }), slot('.tag-body', 'subtitle'), slot('.hero-meta', 'label')]),
      page('slide-red', 'problem', [slot('.red-quote', 'title'), slot('.red-cite', 'label')]),
      page('slide-summary', 'highlight', [slot('.summary-header', 'title'), slot('.hl-label', 'label'), slot('.hl-body', 'body')]),
      page('slide-financial', 'visual', [slot('.fin-header', 'chart'), slot('.fc-num', 'stat'), slot('.fc-label', 'label')], { dataBlock: true }),
      page('slide-stat', 'visual', [slot('.stat-big', 'stat'), slot('.si-label', 'label'), slot('.stat-context', 'body')], { dataBlock: true }),
      page('slide-services', 'feature', [slot('.svc-header', 'title'), slot('.svc-title', 'title'), slot('.svc-body', 'body'), slot('li', 'body')]),
      page('slide-roadmap', 'roadmap', [slot('.rm-label', 'label'), slot('.rm-title', 'title'), slot('.rm-body', 'body')]),
      page('slide-pillars', 'solution', [slot('.pillar-title', 'title'), slot('.pillar-body', 'body'), slot('li', 'body')]),
      page('slide-global', 'visual', [slot('.global-title', 'chart'), slot('.global-stat', 'stat')], { dataBlock: true }),
      page('slide-close', 'cta', [slot('.close-title', 'title'), slot('.close-body', 'body'), slot('a', 'label')])
    ]
  },
  'creative-mode': {
    templateId: 'creative-mode',
    pages: [
      page('s1', 'hero', [slot('.row', 'title', { maxChars: 12 }), slot('.footnote', 'subtitle'), slot('.slide-meta', 'label')]),
      page('s2', 'problem', [slot('.kicker', 'label'), slot('p', 'body'), slot('.marker', 'title')]),
      page('s3', 'visual', [slot('.num', 'stat'), slot('.lbl', 'label'), slot('.desc', 'body')], { dataBlock: true }),
      page('s4', 'feature', [slot('.tag', 'label'), slot('h1', 'title'), slot('p', 'body')]),
      page('s5', 'visual', [slot('h1', 'chart'), slot('.v', 'stat'), slot('.note', 'chart')], { dataBlock: true }),
      page('s6', 'solution', [slot('h1', 'title'), slot('.t', 'title'), slot('.d', 'body')]),
      page('s7', 'roadmap', [slot('h1', 'title'), slot('h3', 'title'), slot('p', 'body')]),
      page('s8', 'cta', [slot('h1', 'title'), slot('p', 'body'), slot('a', 'label')])
    ]
  },
  'neo-grid-bold': {
    templateId: 'neo-grid-bold',
    pages: [
      page('s-cover', 'hero', [slot('h1', 'title', { maxChars: 18 }), slot('p', 'subtitle'), slot('.pagenum', 'nav')]),
      page('s-toc', 'visual', [slot('h1', 'nav'), slot('h3', 'title'), slot('p', 'body')], { removeWhenUnrequested: true }),
      page('s-stats', 'visual', [slot('.plus', 'stat'), slot('.stat-num', 'stat'), slot('.label', 'label')], { dataBlock: true }),
      page('s-features', 'highlight', [slot('h2', 'title'), slot('h3', 'title'), slot('p', 'body')]),
      page('s-chart', 'visual', [slot('.yearlabel', 'chart'), slot('span', 'chart')], { dataBlock: true }),
      page('s-section', 'problem', [slot('.lab', 'label'), slot('h2', 'title'), slot('p', 'body')]),
      page('s-quote', 'cta', [slot('.role', 'label'), slot('.who', 'title'), slot('p', 'body')]),
      page('s-cta', 'solution', [slot('h3', 'title'), slot('p', 'body'), slot('.label', 'label')]),
      page('s-consult', 'feature', [slot('h2', 'title'), slot('h3', 'title'), slot('p', 'body')]),
      page('s-chart2', 'visual', [slot('h2', 'chart'), slot('.v', 'stat')], { dataBlock: true }),
      page('s-process2', 'roadmap', [slot('h2', 'title'), slot('h3', 'title'), slot('p', 'body')]),
      page('s-matrix2', 'visual', [slot('h2', 'chart'), slot('.cell', 'chart')], { dataBlock: true })
    ]
  },
  studio: {
    templateId: 'studio',
    pages: [
      page('slide--cover', 'hero', [slot('.display', 'title', { maxChars: 16 }), slot('.cover-meta-col', 'subtitle'), slot('.cover-img-area', 'label')]),
      page('slide--chapter', 'visual', [slot('.chapter-num', 'nav'), slot('h1', 'title')], { removeWhenUnrequested: true }),
      page('slide--statement', 'problem', [slot('h1', 'title')]),
      page('slide--split', 'solution', [slot('h2', 'title'), slot('p', 'body'), slot('li', 'body')]),
      page('slide--stats', 'visual', [slot('.stat-value', 'stat'), slot('.stat-label', 'label'), slot('.stat-note', 'body')], { dataBlock: true }),
      page('slide--list', 'feature', [slot('h2', 'title'), slot('p', 'body'), slot('li', 'body')]),
      page('slide--quote', 'highlight', [slot('.quote-text', 'title'), slot('.label', 'label')]),
      page('slide--compare', 'roadmap', [slot('.compare-label', 'label'), slot('h3', 'title'), slot('p', 'body'), slot('li', 'body')]),
      page('slide--chart', 'visual', [slot('h2', 'chart'), slot('.bar-val', 'stat'), slot('.chart-source', 'chart')], { dataBlock: true }),
      page('slide--end', 'cta', [slot('h1', 'title'), slot('p', 'body'), slot('.cover-footer-col', 'label')])
    ]
  }
});

export const DEFAULT_PAGE_MODULES = Object.freeze(['hero', 'problem', 'solution', 'highlight', 'feature', 'roadmap', 'cta']);

function sectionItems(section = {}) {
  return section.items || section.groups || [];
}

function itemTitle(item) {
  return typeof item === 'string' ? item : item?.title || item?.heading || '';
}

function itemBody(item) {
  return typeof item === 'string' ? item : item?.body || item?.description || item?.title || '';
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function limitText(value, max) {
  const text = cleanText(value);
  return text.length > max ? text.slice(0, max) : text;
}

function splitLongHero(title, subtitle) {
  const cleanTitle = cleanText(title);
  if (cleanTitle.length <= 20) {
    return {
      title: cleanTitle,
      subtitle: limitText(subtitle, 42)
    };
  }
  return {
    title: cleanTitle.slice(0, 20),
    subtitle: limitText(`${cleanTitle.slice(20)} ${subtitle || ''}`, 42)
  };
}

export function contentForPagePlanning(input = {}) {
  const sections = input.contentModel === 'website-content' ? input.sections || {} : null;
  const roadmapGroups = sections ? sectionItems(sections.roadmap) : [];
  const roadmapItems = sections
    ? roadmapGroups.flatMap((group) => group.items || [])
    : [
        ...(input.roadmap?.done || []),
        ...(input.roadmap?.next || []),
        ...(input.roadmap?.later || [])
      ];
  const highlights = sections
    ? sectionItems(sections.highlights).map((item) => ({
        title: itemTitle(item),
        body: itemBody(item)
      }))
    : (input.highlights || input.sellingPoints || []).map((item) => ({
        title: itemTitle(item),
        body: itemBody(item)
      }));
  const hero = splitLongHero(
    input.name || sections?.hero?.title || '项目官网',
    sections?.hero?.subtitle || sections?.hero?.summary || input.positioning || input.tagline || ''
  );

  return {
    name: limitText(input.name || '项目官网', 24),
    heroTitle: hero.title,
    heroSubtitle: hero.subtitle,
    audience: limitText(sections?.hero?.eyebrow || input.audience || '目标用户', 28),
    problem: (sections ? sectionItems(sections.problem).map(itemBody) : input.problem || input.problems || []).filter(Boolean),
    solution: (sections ? sectionItems(sections.solution).map(itemBody) : input.solution || []).filter(Boolean),
    highlights: highlights.filter((item) => item.title || item.body),
    features: (sections ? sectionItems(sections.features).map(itemTitle) : input.features || input.modules || []).filter(Boolean),
    roadmap: roadmapItems.filter(Boolean),
    actions: [
      ...(sections?.hero?.actions || []),
      ...(sections?.cta?.actions || [])
    ].filter((action) => action?.label),
    hasRealStats: false
  };
}

function hasContentForRole(content, role) {
  if (role === 'hero' || role === 'cta') return true;
  if (role === 'problem') return content.problem.length > 0;
  if (role === 'solution') return content.solution.length > 0;
  if (role === 'highlight') return content.highlights.length > 0;
  if (role === 'feature') return content.features.length > 0 || content.highlights.length > 0;
  if (role === 'roadmap') return content.roadmap.length > 0;
  if (role === 'visual') return content.hasRealStats;
  return false;
}

export function buildPagePlanForTemplate(input, templateId, options = {}) {
  const slotMap = TEMPLATE_SLOT_MAPS[templateId];
  if (!slotMap) throw new Error(`Missing slot map: ${templateId}`);
  const content = contentForPagePlanning(input);
  const requestedModules = (options.modules?.length ? options.modules : DEFAULT_PAGE_MODULES).filter((module) => DEFAULT_PAGE_MODULES.includes(module));
  const selectedPages = [];
  const usedPageIds = new Set();

  for (const module of requestedModules) {
    if (!hasContentForRole(content, module)) continue;
    const pageForRole = slotMap.pages.find((pageItem) => pageItem.role === module && !usedPageIds.has(pageItem.id));
    const plannedPage = pageForRole || {
      id: `${templateId}-${module}-planned`,
      role: module,
      slots: []
    };
    usedPageIds.add(plannedPage.id);
    selectedPages.push({
      id: plannedPage.id,
      role: plannedPage.role,
      requiredSlots: plannedPage.slots.filter((slotItem) => slotItem.required).map((slotItem) => slotItem.selector),
      slotCount: plannedPage.slots.length
    });
  }

  const selectedIds = new Set(selectedPages.map((pageItem) => pageItem.id));
  const removedPages = slotMap.pages
    .filter((pageItem) => !selectedIds.has(pageItem.id))
    .map((pageItem) => ({
      id: pageItem.id,
      role: pageItem.role,
      reason: pageItem.dataBlock && !content.hasRealStats ? 'no-real-data' : 'module-not-selected'
    }));
  const hiddenDataBlocks = slotMap.pages
    .filter((pageItem) => pageItem.dataBlock && !content.hasRealStats)
    .map((pageItem) => ({
      id: pageItem.id,
      role: pageItem.role,
      behavior: 'remove'
    }));

  return {
    templateId,
    requestedModules,
    selectedModules: selectedPages.map((pageItem) => pageItem.role),
    selectedPages,
    removedPages,
    hiddenDataBlocks,
    capacityRules: {
      heroSplit: true,
      cardTitleClamp: true,
      bodyCarryToNextPage: true,
      hideUnverifiedCharts: true
    }
  };
}

export function buildPagePlansForProject(input, options = {}) {
  return Object.fromEntries(ADAPTER_READY_TEMPLATE_IDS.map((templateId) => [
    templateId,
    buildPagePlanForTemplate(input, templateId, options)
  ]));
}

export function buildPagePlanArtifact(input, options = {}) {
  const modules = (options.modules?.length ? options.modules : DEFAULT_PAGE_MODULES).filter((module) => DEFAULT_PAGE_MODULES.includes(module));
  return {
    artifact: 'template-page-plan',
    planModel: 'template-page-plan',
    version: 1,
    modules,
    templates: buildPagePlansForProject(input, { modules })
  };
}

export function buildPagePlanReport(input, options = {}) {
  const artifact = buildPagePlanArtifact(input, options);
  return {
    planModel: 'template-page-plan',
    version: artifact.version,
    modules: artifact.modules,
    templates: artifact.templates
  };
}

function roleTexts(content, role) {
  if (role === 'hero') return [content.heroTitle, content.heroSubtitle, content.audience, content.name];
  if (role === 'problem') return ['用户问题', ...content.problem, content.heroSubtitle];
  if (role === 'solution') return ['解决方案', ...content.solution, ...content.problem.slice(0, 1)];
  if (role === 'highlight') return ['核心卖点', ...content.highlights.flatMap((item) => [item.title, item.body])];
  if (role === 'feature') return ['核心能力', ...content.features, ...content.highlights.map((item) => item.title)];
  if (role === 'roadmap') return ['Roadmap', ...content.roadmap];
  if (role === 'cta') return ['继续查看项目', content.heroSubtitle || content.name, ...content.actions.map((action) => action.label), content.name];
  return [content.name, content.heroSubtitle];
}

function textForRole(content, role, index, maxChars = 48) {
  const values = roleTexts(content, role).filter(Boolean);
  return limitText(values[index % values.length] || content.name, maxChars);
}

function findMatchingClose(html, start, tagName) {
  const tagPattern = new RegExp(`<\\/?${tagName}\\b[^>]*>`, 'gi');
  tagPattern.lastIndex = start;
  let depth = 0;
  let match;
  while ((match = tagPattern.exec(html))) {
    if (match[0][1] === '/') {
      depth -= 1;
      if (depth === 0) return tagPattern.lastIndex;
    } else {
      depth += 1;
    }
  }
  return html.length;
}

function classTokens(startTag) {
  const classValue = startTag.match(/\bclass=["']([^"']*)["']/i)?.[1] || '';
  return classValue.split(/\s+/).filter(Boolean);
}

function pageBlocks(html, slotMap) {
  const pageByToken = new Map(slotMap.pages.map((pageItem) => [pageItem.classToken, pageItem]));
  const blocks = [];
  const tagPattern = /<(section|div)\b[^>]*\bclass=["'][^"']*["'][^>]*>/gi;
  let match;
  while ((match = tagPattern.exec(html))) {
    const tokens = classTokens(match[0]);
    const pageToken = tokens.find((token) => pageByToken.has(token));
    if (!pageToken) continue;
    const start = match.index;
    const end = findMatchingClose(html, start, match[1]);
    blocks.push({
      page: pageByToken.get(pageToken),
      start,
      end,
      html: html.slice(start, end)
    });
    tagPattern.lastIndex = end;
  }
  return blocks.sort((a, b) => a.start - b.start);
}

function normalizeActiveClass(block, isFirst) {
  const withoutActive = block.replace(/\s(?:active|is-active)\b/g, '');
  if (!isFirst) return withoutActive;
  return withoutActive.replace(/\bclass=["']([^"']*)["']/, (_match, classValue) => `class="${classValue} active is-active"`);
}

function rewriteTextNodes(block, content, role) {
  let index = 0;
  return block.replace(/<(h1|h2|h3|h4|p|li|a|button|span|div)\b([^>]*)>([^<>]{1,260})<\/\1>/gi, (match, tag, attrs, text) => {
    if (!cleanText(text)) return match;
    const kind = /class=["'][^"']*(?:num|value|pagenum|counter|label|meta|tag|corner|n\b|v\b|x\b)/i.test(attrs) ? 'label' : tag === 'p' || tag === 'li' ? 'body' : 'title';
    const max = SLOT_TYPES[kind]?.maxChars || 42;
    const value = textForRole(content, role, index, max);
    index += 1;
    return `<${tag}${attrs}>${escapeHtml(value)}</${tag}>`;
  });
}

function stripUnwantedTemplateText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\bFinancial Performance\b/gi, '')
    .replace(/\bSample Dataset\b/gi, '')
    .replace(/\brespondents\b/gi, '')
    .replace(/\bBullish\b/gi, '')
    .replace(/\binflation\b/gi, '')
    .replace(/\bYoY Revenue Growth\b/gi, '')
    .replace(/\bAnnual Recurring Revenue\b/gi, '')
    .replace(/\bTotal Sample Value\b/gi, '')
    .replace(/\bActive Placeholders\b/gi, '')
    .replace(/\bPLACEHOLDER METRIC\b/gi, '')
    .replace(/\bPROJECTS BY YEAR\b/gi, '')
    .replace(/Source: \[Studio Name\][^<]*/gi, '')
    .replace(/\bIMAGE PLACEHOLDER\b/gi, '项目视觉');
}

export function applyPagePlanToHtml(html, input, templateId, options = {}) {
  const slotMap = TEMPLATE_SLOT_MAPS[templateId];
  if (!slotMap) return html;
  const content = contentForPagePlanning(input);
  const plan = buildPagePlanForTemplate(input, templateId, options);
  const selectedById = new Map(plan.selectedPages.map((pageItem) => [pageItem.id, pageItem]));
  const blocks = pageBlocks(html, slotMap);
  if (!blocks.length) return html;

  let output = '';
  let cursor = 0;
  let selectedIndex = 0;
  for (const block of blocks) {
    output += html.slice(cursor, block.start);
    const selected = selectedById.get(block.page.id);
    if (selected) {
      const rewritten = rewriteTextNodes(normalizeActiveClass(block.html, selectedIndex === 0), content, selected.role);
      output += rewritten;
      selectedIndex += 1;
    }
    cursor = block.end;
  }
  output += html.slice(cursor);
  const planValue = encodeURIComponent(JSON.stringify({
    templateId: plan.templateId,
    selectedPages: plan.selectedPages.map((pageItem) => pageItem.id),
    removedPages: plan.removedPages.map((pageItem) => pageItem.id),
    hiddenDataBlocks: plan.hiddenDataBlocks.map((pageItem) => pageItem.id)
  }));
  return stripUnwantedTemplateText(output).replace(
    /<html\b([^>]*)>/i,
    `<html$1 data-page-plan="${planValue}" data-slot-map-version="1">`
  );
}

export function renderTemplateGalleryHtml({ project, pagePlan, adapterStatuses = {} }) {
  const allItems = Object.entries(adapterStatuses);
  const demoHref = project.links?.demo && project.links.demo !== '未配置' ? project.links.demo : '#';
  const githubHref = project.links?.github && project.links.github !== '未配置' ? project.links.github : '#';
  const cards = allItems.map(([slug, status]) => {
    const plan = pagePlan.templates?.[slug];
    const href = `variants/beautiful-${slug}.html`;
    const selected = plan ? `${plan.selectedPages.length} 页` : '待适配';
    return `<article class="template-card status-${escapeHtml(status)}">
      <div class="status">${escapeHtml(status)}</div>
      <h2>${escapeHtml(slug)}</h2>
      <p>${escapeHtml(selected)} · ${plan ? `删除 ${plan.removedPages.length} 页` : '保留库存预览'}</p>
      <a href="${escapeHtml(href)}">打开模板</a>
    </article>`;
  }).join('\n');

  return `<!doctype html>
<html lang="zh-CN" data-template-gallery="true">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(project.name)} - Template Gallery</title>
  <link rel="icon" href="data:,">
  <style>
    body { margin: 0; background: #f6f7f2; color: #141714; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.55; }
    main { width: min(1160px, calc(100% - 32px)); margin: 0 auto; padding: 48px 0 72px; }
    h1 { font-size: 44px; line-height: 1.05; margin: 0 0 14px; letter-spacing: 0; }
    .lead { max-width: 760px; color: #596158; margin: 0 0 28px; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 24px; }
    .actions a { color: #fff; background: #176149; text-decoration: none; font-weight: 800; border-radius: 8px; padding: 10px 14px; }
    .actions a.secondary { color: #176149; background: #e7f0ea; }
    .legend { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 28px; }
    .legend span, .status { border: 1px solid #cdd5ca; border-radius: 999px; padding: 5px 10px; font-size: 12px; font-weight: 700; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .template-card { background: #fff; border: 1px solid #d8ded4; border-radius: 8px; padding: 18px; min-height: 150px; }
    .template-card h2 { font-size: 20px; margin: 14px 0 8px; }
    .template-card p { color: #606a5f; margin: 0; }
    .template-card a { display: inline-flex; margin-top: 18px; color: #176149; font-weight: 800; }
    .status-adapter-ready .status { color: #115d45; background: #e7f5ee; border-color: #9fd2bd; }
    .status-pending .status { color: #695214; background: #fff6d8; border-color: #e6d18d; }
    .status-failed .status { color: #8c2525; background: #ffe8e5; border-color: #efaaa3; }
    @media (max-width: 820px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main>
    <h1>Template Gallery</h1>
    <p class="lead">${escapeHtml(project.name)}：${escapeHtml(project.positioning || project.tagline || '项目官网预览')}。首批 adapter-ready 模板使用 Slot Map 和 Page Plan，库存模板标记为 pending。</p>
    <div class="actions"><a href="${escapeHtml(demoHref)}">产品体验</a><a class="secondary" href="${escapeHtml(githubHref)}">GitHub</a></div>
    <div class="legend"><span>adapter-ready</span><span>pending</span><span>failed</span></div>
    <section class="grid">${cards}</section>
  </main>
</body>
</html>`;
}

export function renderTemplateGallery(variants = []) {
  const adapterStatuses = Object.fromEntries(variants.map((variant) => [
    variant.slug,
    variant.adapterStatus || 'pending'
  ]));
  return renderTemplateGalleryHtml({
    project: { name: 'Template Gallery', tagline: '模板预览' },
    pagePlan: { templates: {} },
    adapterStatuses
  });
}
