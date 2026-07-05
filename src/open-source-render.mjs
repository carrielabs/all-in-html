import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from './utils.mjs';
import { openDesignTokenOverrideCss, styleProfileFor } from './style-sources.mjs';
import { defaultWebsiteVariantIds, normalizeStyleId, registrySourcesByDefaultVariant, styleById } from './style-registry.mjs';
import { normalizeStaticVisualCss } from './visual-audit.mjs';
import { buildWebsiteContentFromProfile } from './website-content.mjs';
import { adaptBeautifulTemplate } from './beautiful-adapters.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const OPEN_SOURCE_VARIANT_SOURCES = registrySourcesByDefaultVariant();

export const OPEN_SOURCE_VARIANTS = defaultWebsiteVariantIds();

const TEMPLATE_CACHE = new Map();

function templateHtml(variant) {
  const source = styleById(normalizeStyleId(variant)).sourceFile;
  if (!source) throw new Error(`Unknown open-source template variant: ${variant}`);
  if (!TEMPLATE_CACHE.has(source)) {
    TEMPLATE_CACHE.set(source, readFileSync(path.join(ROOT, source), 'utf8'));
  }
  return TEMPLATE_CACHE.get(source);
}

function linkOrHash(value) {
  return value && value !== '待补充' && value !== '未配置' ? value : '#';
}

function sectionItems(section = {}) {
  return section.items || section.groups || [];
}

function itemTitle(item) {
  return typeof item === 'string' ? item : item?.title || item?.heading || '';
}

function itemBody(item) {
  return typeof item === 'string' ? item : item?.body || item?.description || item?.title || '';
}

function actionHref(content, kind) {
  const actions = [
    ...(content.sections?.hero?.actions || []),
    ...(content.sections?.cta?.actions || [])
  ];
  const action = actions.find((item) => kind === 'demo'
    ? item.kind === 'primary' || /体验/.test(item.label)
    : item.kind === 'secondary' || /GitHub/i.test(item.label));
  return action?.href || '#';
}

function contentAsProject(input) {
  const content = input?.contentModel === 'website-content' ? input : buildWebsiteContentFromProfile(input || {});
  const sections = content.sections || {};
  const roadmapGroups = sectionItems(sections.roadmap);
  const roadmapItems = (title) => roadmapGroups.find((group) => group.title === title)?.items || [];
  const highlights = sectionItems(sections.highlights).map((item) => {
    const title = itemTitle(item);
    const body = itemBody(item);
    return body && body !== title ? `${title}：${body}` : title;
  });

  return {
    name: content.name,
    slug: content.slug,
    tagline: sections.hero?.subtitle || sections.hero?.summary || content.name,
    positioning: sections.hero?.subtitle || sections.hero?.summary || content.name,
    audience: sections.hero?.eyebrow || '',
    problem: sectionItems(sections.problem).map(itemBody),
    solution: sectionItems(sections.solution).map(itemBody),
    highlights,
    features: sectionItems(sections.features).map(itemTitle),
    roadmap: {
      done: roadmapItems('已完成'),
      next: roadmapItems('近期计划'),
      later: roadmapItems('长期方向')
    },
    links: {
      demo: actionHref(content, 'demo'),
      github: actionHref(content, 'github')
    },
    sources: [],
    constraints: [],
    websiteContent: content
  };
}

function list(items, limit = 5) {
  return (items || []).slice(0, limit).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
}

function textBlock(items, limit = 3) {
  return (items || []).slice(0, limit).map((item) => escapeHtml(item)).join(' ');
}

function stripTrailingSentenceMark(value) {
  return String(value || '').replace(/[。.!！?？]+$/, '');
}

function splitTitleBody(item) {
  const [title, ...rest] = String(item || '').split('：');
  return {
    title: title || item,
    body: rest.length ? rest.join('：') : item
  };
}

function rewriteRelativeTemplateAssets(html, style) {
  if (style.provider !== 'beautiful-html-templates') return html;
  const assetBase = `../template-assets/${style.slug}/`;
  return html.replace(
    /\b(src|href)=["'](?!#|data:|https?:\/\/|\/\/)([^"']+\.(?:css|js|png|jpe?g|svg|webp|gif|woff2?|ttf))["']/gi,
    (_match, attr, assetPath) => `${attr}="${assetBase}${assetPath.replace(/^\.\//, '')}"`
  );
}

function prepareTemplate(project, variant) {
  const style = styleById(normalizeStyleId(variant));
  const source = style.sourceFile;
  const profile = styleProfileFor(style.id);
  const deliveryAttributes = `data-delivery-type="${style.deliveryType || 'scrolling-site'}" data-artifact-kind="${style.artifactKind || 'website'}" data-interaction-mode="${style.interactionMode || 'scroll'}"`;
  return rewriteRelativeTemplateAssets(normalizeStaticVisualCss(templateHtml(variant)), style)
    .replace(/image placeholder/gi, 'Project visual asset')
    .replace(/Lorem ipsum[\s\S]*?(?:\.|<br>)/gi, `${escapeHtml(project.positioning || project.tagline)}.`)
    .replace(/<html[^>]*>/, `<html lang="zh-CN" data-template-source="${source}" data-style-source="${source}" data-template-provider="${style.provider}" data-injection-mode="${style.injectionMode}" data-huashu-style="${escapeHtml(profile.huashuStyle)}" ${deliveryAttributes}>`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(project.name)} - ${style.id}</title>`)
    .replace('</title>', '</title>\n  <link rel="icon" href="data:,">')
    .replace('<body>', `<body data-open-source-skeleton="${source}">`)
    .replace('</style>', `
${openDesignTokenOverrideCss(style.id)}
    .od-link-button { display: inline-flex; align-items: center; justify-content: center; text-decoration: none; cursor: pointer; }
    .od-link-button.btn-primary, .od-link-button.btn-secondary { padding: 11px 20px; border-radius: 8px; font-weight: 500; }
    .od-link-button.btn-link { padding: 11px 0; }
    .od-project-links { position: fixed; left: 20px; bottom: 20px; z-index: 999; display: flex; gap: 8px; font: 600 12px/1.2 system-ui, sans-serif; }
    .od-project-links a { color: inherit; background: rgba(255,255,255,.82); border: 1px solid rgba(0,0,0,.14); border-radius: 999px; padding: 8px 12px; text-decoration: none; backdrop-filter: blur(8px); }
    .od-visually-hidden { position: absolute !important; width: 1px !important; height: 1px !important; padding: 0 !important; margin: -1px !important; overflow: hidden !important; clip: rect(0, 0, 0, 0) !important; white-space: nowrap !important; border: 0 !important; }
  </style>`)
    .replace('</body>', '</body>');
}

function replaceFirst(html, pattern, value) {
  return html.replace(pattern, value);
}

function projectContentPool(project, styleName) {
  return [
    project.name,
    project.positioning || project.tagline,
    project.audience,
    ...(project.problem || []),
    ...(project.solution || []),
    ...(project.highlights || []),
    ...(project.features || []),
    ...(project.roadmap?.done || []),
    ...(project.roadmap?.next || []),
    ...(project.roadmap?.later || []),
    `产品体验：${linkOrHash(project.links?.demo)}`,
    `GitHub：${linkOrHash(project.links?.github)}`,
    `风格来源：${styleName}`
  ].filter(Boolean);
}

function replaceSimpleTagText(html, tag, values) {
  let index = 0;
  return html.replace(new RegExp(`<${tag}([^>]*)>([^<]*)<\\/${tag}>`, 'gi'), (match, attrs) => {
    const value = values[index % values.length];
    index += 1;
    return `<${tag}${attrs}>${escapeHtml(value)}</${tag}>`;
  });
}

function replaceTemplateProductDescriptions(html, project) {
  const replacement = escapeHtml(project.solution?.[0] || project.positioning || project.tagline);
  return html.replace(
    /<div class="desc">[^<]*(?:Quartz|cassette|transport|bias|VU meter)[^<]*<\/div>/gi,
    `<div class="desc">${replacement}</div>`
  );
}

function injectProjectLinks(html, project) {
  const demo = escapeHtml(linkOrHash(project.links?.demo));
  const github = escapeHtml(linkOrHash(project.links?.github));
  let count = 0;
  return html.replace(/href="#"/g, () => {
    count += 1;
    return `href="${count % 2 ? demo : github}"`;
  });
}

function ensureProjectLinkText(html, project) {
  if (/<a\b[^>]*>[\s\S]*?产品体验[\s\S]*?<\/a>/.test(html) && /<a\b[^>]*>[\s\S]*?GitHub[\s\S]*?<\/a>/.test(html)) return html;
  const demo = escapeHtml(linkOrHash(project.links?.demo));
  const github = escapeHtml(linkOrHash(project.links?.github));
  const links = `<div class="od-project-links"><a href="${demo}">产品体验</a><a href="${github}">GitHub</a></div>`;
  return html.replace('</body>', `${links}\n</body>`);
}

function ensureProjectH1(html, project) {
  if (/<h1\b/i.test(html)) return html;
  return html.replace(/(<body[^>]*>)/i, `$1\n<h1 class="od-visually-hidden">${escapeHtml(project.name)}</h1>`);
}

function removeTemplateResidue(html, project) {
  return html
    .replace(/Filebase/g, escapeHtml(project.name))
    .replace(/Quartz/g, escapeHtml(project.name))
    .replace(/Q\. ALBRECHT/g, escapeHtml(project.name))
    .replace(/Issue 04 ships/g, escapeHtml(project.positioning || project.tagline))
    .replace(/Image Placeholder/gi, 'Project visual asset')
    .replace(/Lorem ipsum/gi, escapeHtml(project.positioning || project.tagline));
}

function renderBeautifulTemplate(project, style) {
  let html = prepareTemplate(project, style.id);
  html = adaptBeautifulTemplate(html, project, style);
  html = ensureProjectH1(html, project);
  return removeTemplateResidue(html, project);
}

export function renderOpenSourceVariant(project, variant) {
  const id = normalizeStyleId(variant);
  const contentProject = contentAsProject(project);
  const style = styleById(id);
  if (style.provider === 'beautiful-html-templates') return renderBeautifulTemplate(contentProject, style);
  if (id === 'html-anything-web-proto-editorial') return renderEditorial(contentProject);
  if (id === 'html-anything-web-proto-brutalist') return renderBrutalist(contentProject);
  if (id === 'html-anything-pricing-page') return renderPricing(contentProject);
  return renderSaas(contentProject);
}

function renderSaas(project) {
  const demo = escapeHtml(linkOrHash(project.links?.demo));
  const github = escapeHtml(linkOrHash(project.links?.github));
  const features = (project.highlights || []).slice(0, 3).map((item, index) => {
    const feature = splitTitleBody(item);
    return `      <div class="feature">
        <span class="num">${String(index + 1).padStart(2, '0')}</span>
        <h3>${escapeHtml(feature.title)}</h3>
        <p>${escapeHtml(feature.body)}</p>
      </div>`;
  }).join('\n');
  const tiers = [
    ['已完成', project.roadmap?.done],
    ['近期计划', project.roadmap?.next],
    ['长期方向', project.roadmap?.later]
  ].map(([title, items], index) => `      <div class="tier${index === 1 ? ' featured' : ''}">
        <h3>${title}</h3>
        <div class="price">${index + 1}<small>/ phase</small></div>
        <ul>${list(items, 4)}</ul>
        <a class="od-link-button btn-secondary" style="width: 100%;" href="${github}">查看进度</a>
      </div>`).join('\n');
  const sources = (project.sources || []).map((source) => `<span>${escapeHtml(source)}</span>`).join('');

  let html = prepareTemplate(project, 'saas');
  html = replaceFirst(html, '◰ Filebase', `◰ ${escapeHtml(project.name)}`);
  html = replaceFirst(html, '<a href="#features">Features</a>', '<a href="#features">卖点</a>');
  html = replaceFirst(html, '<a href="#pricing">Pricing</a>', '<a href="#pricing">Roadmap</a>');
  html = replaceFirst(html, '<a href="#docs">Docs</a>', `<a href="${github}">GitHub</a>`);
  html = replaceFirst(html, '<button class="btn-secondary" style="margin-left: 12px;">Sign in</button>', `<a class="od-link-button btn-secondary" style="margin-left: 12px;" href="${demo}">产品体验</a>`);
  html = replaceFirst(html, "File sync that doesn't eat your bandwidth.", escapeHtml(project.positioning || project.tagline));
  html = replaceFirst(html, "Block-level deltas, end-to-end encryption, and a pricing model that doesn't punish you for working with video.", escapeHtml(project.audience));
  html = replaceFirst(html, '<button class="btn-primary">Get Filebase</button>', `<a class="od-link-button btn-primary" href="${demo}">产品体验</a>`);
  html = replaceFirst(html, '<button class="btn-link">Read the whitepaper →</button>', `<a class="od-link-button btn-link" href="${github}">GitHub →</a>`);
  html = replaceFirst(html, /<div class="wrap feature-grid">[\s\S]*?<\/div>\s*<\/section>/, `<div class="wrap feature-grid">\n${features}\n    </div>\n  </section>`);
  html = replaceFirst(html, '<h2>Used by teams at</h2>', '<h2>内容来源</h2>');
  html = replaceFirst(html, /<div class="logos">[\s\S]*?<\/div>/, `<div class="logos">${sources}</div>`);
  html = replaceFirst(html, '<h2>Pricing</h2>', '<h2>Roadmap</h2>');
  html = replaceFirst(html, 'Pick a tier. Switch or cancel any time.', escapeHtml(project.problem?.[0] || ''));
  html = replaceFirst(html, /<div class="tiers">[\s\S]*?<\/div>\s*<\/section>/, `<div class="tiers">\n${tiers}\n    </div>\n  </section>`);
  html = replaceFirst(html, 'Sync less, ship more.', '把项目变成别人一眼能看懂、愿意继续点开的官网。');
  html = replaceFirst(html, '14-day free trial. No credit card needed.', escapeHtml(project.solution?.[0] || ''));
  html = replaceFirst(html, '<button>Get Filebase</button>', `<a class="od-link-button btn-secondary" href="${demo}">打开产品体验</a>`);
  html = replaceFirst(html, /© Filebase · Privacy · Terms · Status/, '基于 html-anything / huashu-design / beautiful-html-templates 的官网出版流程');
  return html;
}

function renderPricing(project) {
  const demo = escapeHtml(linkOrHash(project.links?.demo));
  const github = escapeHtml(linkOrHash(project.links?.github));
  const tiers = [
    ['问题', project.problem, '理解现状'],
    ['方案', project.solution, '看清路径'],
    ['Roadmap', project.roadmap?.next?.length ? project.roadmap.next : project.roadmap?.done, '继续推进']
  ].map(([title, items, cta], index) => `      <div class="tier${index === 1 ? ' featured' : ''}">
        ${index === 1 ? '<span class="featured-pill">Recommended</span>' : ''}
        <h2>${escapeHtml(title)}</h2>
        <p class="desc">${escapeHtml(items?.[0] || project.positioning || project.tagline)}</p>
        <div class="price">${String(index + 1).padStart(2, '0')} <small>/ section</small></div>
        <ul>${list(items, 5)}</ul>
        <a class="cta ${index === 1 ? 'cta-primary' : 'cta-secondary'} od-link-button" href="${index === 2 ? github : demo}">${escapeHtml(cta)}</a>
      </div>`).join('\n');
  const compareRows = (project.highlights || []).slice(0, 5).map((item) => {
    const feature = splitTitleBody(item);
    return `<tr><td>${escapeHtml(feature.title)}</td><td class="has">✓</td><td class="has">✓</td><td>${escapeHtml(feature.body)}</td></tr>`;
  }).join('\n');
  const faq = [
    ['适合谁使用？', project.audience],
    ['解决什么问题？', project.problem?.[0] || project.positioning],
    ['下一步看哪里？', project.roadmap?.next?.[0] || project.solution?.[0] || project.tagline]
  ].map(([summary, body]) => `<details><summary>${escapeHtml(summary)}</summary><p>${escapeHtml(body || '')}</p></details>`).join('\n      ');

  let html = prepareTemplate(project, 'html-anything-pricing-page');
  html = replaceFirst(html, 'One flat rate. No throttling.', escapeHtml(project.name));
  html = replaceFirst(html, 'Start free. Pick a paid tier the day you outgrow it. Switch yearly billing for two months off.', escapeHtml(project.positioning || project.tagline));
  html = replaceFirst(html, '<button class="active">Monthly</button>', '<button class="active">官网内容</button>');
  html = replaceFirst(html, '<button>Yearly · save 17%</button>', '<button>项目路径</button>');
  html = replaceFirst(html, /<section class="tiers" data-od-id="tiers">[\s\S]*?<\/section>/, `<section class="tiers" data-od-id="tiers">\n${tiers}\n    </section>`);
  html = replaceFirst(html, '<h3>Plan comparison</h3>', '<h3>核心卖点对照</h3>');
  html = replaceFirst(html, /<thead><tr><th>Feature<\/th><th>Solo<\/th><th>Team<\/th><th>Enterprise<\/th><\/tr><\/thead>\s*<tbody>[\s\S]*?<\/tbody>/, `<thead><tr><th>能力</th><th>首页</th><th>官网</th><th>价值</th></tr></thead>
        <tbody>
          ${compareRows}
        </tbody>`);
  html = replaceFirst(html, '<h3>Common questions</h3>', '<h3>常见问题</h3>');
  html = replaceFirst(html, /<details>[\s\S]*?<\/details>\s*<details>[\s\S]*?<\/details>\s*<details>[\s\S]*?<\/details>/, faq);
  html = html.replace(/button\.cta/g, '.cta');
  return html;
}

function renderEditorial(project) {
  const demo = escapeHtml(linkOrHash(project.links?.demo));
  const github = escapeHtml(linkOrHash(project.links?.github));
  const cells = (project.highlights || []).slice(0, 5).map((item, index) => {
    const feature = splitTitleBody(item);
    const className = index === 0 ? 'cell cell--hero' : index === 1 ? 'cell cell--tall' : index === 4 ? 'cell cell--wide' : 'cell cell--small';
    const chip = ['green', 'blue', 'yellow', 'red', 'green'][index] || 'green';
    return `        <div class="${className}">
          <span class="num">0${index + 1} / proof</span>
          <span class="chip chip--${chip}">${index === 0 ? 'Core' : 'Signal'}</span>
          <h3>${escapeHtml(feature.title)}</h3>
          <p>${escapeHtml(feature.body)}</p>
        </div>`;
  }).join('\n');

  let html = prepareTemplate(project, 'editorial');
  html = replaceFirst(html, '<span class="brand">Quartz<em> · workspace</em></span>', `<span class="brand">${escapeHtml(project.name)}<em> · studio</em></span>`);
  html = replaceFirst(html, '<button class="cta">Open workspace</button>', `<a class="cta od-link-button" href="${demo}">产品体验</a>`);
  html = replaceFirst(html, 'Now in private beta · build 0.4.7', 'Project Website Publisher · html-anything skeleton');
  html = replaceFirst(html, /<h1>[\s\S]*?<\/h1>/, `<h1>${escapeHtml(project.name)} <em>${escapeHtml(project.positioning || project.tagline)}</em></h1>`);
  html = replaceFirst(html, /<p class="lede">[\s\S]*?<\/p>/, `<p class="lede">${escapeHtml(project.audience)}</p>`);
  html = replaceFirst(html, '<button class="btn btn-primary">Request access</button>', `<a class="btn btn-primary od-link-button" href="${demo}">产品体验</a>`);
  html = replaceFirst(html, '<button class="btn-link">Read the manual</button>', `<a class="btn btn-link od-link-button" href="${github}">GitHub</a>`);
  html = replaceFirst(html, /<div class="bento-grid">[\s\S]*?<\/div>\s*<\/section>/, `<div class="bento-grid">\n${cells}\n      </div>\n    </section>`);
  html = replaceFirst(html, /<h2>Quartz isn't trying to be a wiki\. Or a CMS\. Or a second brain\.<\/h2>[\s\S]*?<\/section>/, `<h2>先从项目资料提炼，再进入设计系统。</h2>
        <div>
          <div class="pair">
            <div><div class="label">Problem</div><p>${escapeHtml(project.problem?.[0] || '')}</p></div>
            <div><div class="label">Solution</div><p>${escapeHtml(project.solution?.[0] || '')}</p></div>
            <div><div class="label">Sources</div><p>${escapeHtml((project.sources || []).join(' / '))}</p></div>
            <div><div class="label">Constraint</div><p>${escapeHtml(project.constraints?.[0] || '基于真实开源骨架生成。')}</p></div>
          </div>
        </div>
      </div>
    </section>`);
  html = replaceFirst(html, /<div class="pricing-head">[\s\S]*?<\/div>\s*<div class="tiers">[\s\S]*?<\/div>\s*<\/section>/, `<div class="pricing-head">
        <h2>Roadmap 不是流水账，而是下一步产品可信度。</h2>
        <p>${escapeHtml(textBlock(project.solution, 2))}</p>
      </div>
      <div class="tiers">
        <div class="tier"><h3>已完成</h3><p class="sub">Done</p><ul>${list(project.roadmap?.done, 4)}</ul></div>
        <div class="tier tier--highlight"><h3>近期计划</h3><p class="sub">Next</p><ul>${list(project.roadmap?.next, 4)}</ul></div>
        <div class="tier"><h3>长期方向</h3><p class="sub">Later</p><ul>${list(project.roadmap?.later, 4)}</ul></div>
      </div>
    </section>`);
  html = replaceFirst(html, /Quartz · Bordeaux, FR · v0\.4\.7 · 2026/, 'Open-source skeleton: html-anything · Visual method: huashu-design');
  html = replaceFirst(html, /<a href="#">Manual<\/a> · <a href="#">Changelog<\/a> · <a href="#">Status<\/a> · <a href="#">Privacy<\/a>/, `<a href="${github}">GitHub</a>`);
  return html;
}

function renderBrutalist(project) {
  const demo = escapeHtml(linkOrHash(project.links?.demo));
  const github = escapeHtml(linkOrHash(project.links?.github));
  const theses = (project.highlights || []).slice(0, 5).map((item, index) => {
    const feature = splitTitleBody(item);
    return `      <div class="thesis">
        <div class="num">${String(index + 1).padStart(2, '0')}<small>/05</small></div>
        <div>
          <h3>${escapeHtml(feature.title)}</h3>
          <p>${escapeHtml(feature.body)}</p>
        </div>
        <div class="tag">>>> PROOF</div>
      </div>`;
  }).join('\n');

  let html = prepareTemplate(project, 'brutalist');
  html = replaceFirst(html, 'FIELD/UNIT/04<sup>® EST 2026</sup>', `${escapeHtml(project.name)}<sup>® SITE</sup>`);
  html = replaceFirst(html, '<li><a href="#index">[ INDEX ]</a></li>', `<li><a href="${demo}">[ 产品体验 ]</a></li>`);
  html = replaceFirst(html, '<li><a href="#specimen">[ SPECIMEN ]</a></li>', `<li><a href="${github}">[ GITHUB ]</a></li>`);
  html = replaceFirst(html, 'FILE NO. <span class="red">04 / 0731</span>', 'NO FAKE TEMPLATE');
  html = replaceFirst(html, '04</div>', '03</div>');
  html = replaceFirst(html, 'PRINTED MATTER · FOR THE WEB', 'FIELD UNIT · PROJECT WEBSITE');
  html = replaceFirst(html, '.hero .meta-col h2 {', '.hero .meta-col h1 {');
  html = replaceFirst(html, /<h2>Instrument for the&nbsp;legible&nbsp;web<span class="red">\.<\/span><\/h2>/, `<h1>${escapeHtml(stripTrailingSentenceMark(project.positioning || project.tagline))}<span class="red">.</span></h1>`);
  html = replaceFirst(html, /<p>Field Unit 04 is[\s\S]*?<\/p>/, `<p>${escapeHtml(project.audience)}</p>`);
  html = replaceFirst(html, /<div>\s*<div class="meta-row">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/section>/, `<div>
        <div class="meta-row"><b>DEMO</b><span><a href="${demo}">产品体验</a></span></div>
        <div class="meta-row"><b>CODE</b><span><a href="${github}">GitHub</a></span></div>
        <div class="meta-row"><b>SOURCES</b><span>${escapeHtml((project.sources || []).join(' / '))}</span></div>
      </div>
    </div>
  </section>`);
  html = replaceFirst(html, /<span class="drop">T<\/span>[\s\S]*?<\/div>\s*<div class="credits">/, `<span class="drop">T</span>${escapeHtml(textBlock(project.problem, 3))}
    </div>
    <div class="credits">`);
  html = replaceFirst(html, /<b>CONTRIBUTORS<\/b><br>[\s\S]*?<b>FILED UNDER<\/b><br>[\s\S]*?Infrastructure/, `<b>SOLUTION</b><br>
      ${escapeHtml(textBlock(project.solution, 3))}
      <hr>
      <b>OPEN SOURCE</b><br>
      html-anything<br>huashu-design<br>beautiful-html-templates`);
  html = replaceFirst(html, /<h2>Six theses on a <em>quieter<\/em> web<span class="red">\.<\/span><\/h2>\s*<div class="thesis-list">[\s\S]*?<\/div>\s*<\/section>/, `<h2>Make projects <em>legible</em><span class="red">.</span></h2>
    <div class="thesis-list">
${theses}
    </div>
  </section>`);
  html = replaceFirst(html, /<div class="index-grid">[\s\S]*?<\/div>\s*<\/section>/, `<div class="index-grid">
      <div class="header">№</div><div class="header">TITLE</div><div class="header">AUTHOR</div><div class="header">DEPT.</div><div class="header right">PP.</div><div class="header right">TIME</div>
      <div>01</div><div>${escapeHtml((project.roadmap?.done || []).join(' / '))}</div><div>LOCAL</div><div class="red">DONE</div><div class="right">01</div><div class="right">NOW</div>
      <div>02</div><div>${escapeHtml((project.roadmap?.next || []).join(' / '))}</div><div>PRODUCT</div><div>NEXT</div><div class="right">02</div><div class="right">SOON</div>
      <div>03</div><div>${escapeHtml((project.roadmap?.later || []).join(' / '))}</div><div>EDITOR</div><div class="red">LATER</div><div class="right">03</div><div class="right">LATER</div>
    </div>
  </section>`);
  html = replaceFirst(html, /Issue 04 ships[\s\S]*?PRE-ORDER · SHIP 14\.JUN<\/span>/, `<strong><a href="${demo}">产品体验</a></strong>
      和
      <strong><a href="${github}">GitHub</a></strong>
      是首页固定入口。页面内容来自本地项目资料，不靠空占位撑版面。`);
  html = replaceFirst(html, /<dl>[\s\S]*?<\/dl>/, `<dl>
      <dt>HTML</dt><dd>html-anything example skeleton</dd>
      <dt>VISUAL</dt><dd>huashu-design direction method</dd>
      <dt>STYLE</dt><dd>beautiful-html-templates registry</dd>
      <dt>EDIT</dt><dd>Silex direction for visual editing</dd>
    </dl>`);
  html = replaceFirst(html, /FIELD&nbsp;UNIT&nbsp;04<small>[\s\S]*?<\/small>/, `${escapeHtml(project.name)}<small>® / generated from local AGENTS · PRD · README</small>`);
  return html;
}
