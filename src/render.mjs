import { escapeHtml, relativeProjectLink } from './utils.mjs';

function list(items = []) {
  return items.slice(0, 5).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
}

function linkOrHash(value) {
  return value && value !== '待补充' && value !== '未配置' ? value : '#';
}

export function renderProjectFallbackHtml(project, templateSummary = {}) {
  return `<!doctype html>
<html lang="zh-CN" data-generator-fallback="no-default-website-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(project.name)} - 项目官网</title>
  <link rel="icon" href="data:,">
  <style>
    body { margin: 0; background: #f7f8f5; color: #17211b; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.65; }
    main { width: min(1040px, calc(100% - 32px)); margin: 0 auto; padding: 56px 0 80px; }
    h1 { font-size: clamp(42px, 7vw, 84px); line-height: 1; letter-spacing: 0; margin: 0 0 20px; }
    h2 { font-size: clamp(24px, 3vw, 36px); margin: 56px 0 16px; }
    p { max-width: 760px; }
    .lead { font-size: 20px; color: #4e5b52; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin: 28px 0 0; }
    .actions a { color: #fff; background: #1f6b4f; text-decoration: none; font-weight: 700; padding: 12px 18px; border-radius: 8px; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
    .card { border: 1px solid #d8ded5; background: #fff; border-radius: 8px; padding: 20px; }
    .notice { border-left: 4px solid #b88a2b; background: #fff7e0; padding: 16px 18px; margin-top: 32px; max-width: 860px; }
    @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(project.name)}</h1>
    <p class="lead">${escapeHtml(project.positioning || project.tagline)}</p>
    <div class="actions">
      <a href="${escapeHtml(linkOrHash(project.links?.demo))}">产品体验</a>
      <a href="${escapeHtml(linkOrHash(project.links?.github))}">GitHub</a>
    </div>
    <div class="notice">
      默认官网候选数量：${templateSummary.defaultWebsiteTemplateCount || 0}。deck-site / poster-site 属于项目官网的不同交付形态；如果没有候选模板，生成器会停止并提示真实原因。
    </div>
    <h2>目标用户</h2>
    <p>${escapeHtml(project.audience)}</p>
    <section class="grid">
      <article class="card"><h2>问题</h2><ul>${list(project.problem)}</ul></article>
      <article class="card"><h2>方案</h2><ul>${list(project.solution)}</ul></article>
      <article class="card"><h2>卖点</h2><ul>${list(project.highlights)}</ul></article>
    </section>
    <h2>Roadmap</h2>
    <section class="grid">
      <article class="card"><h3>已完成</h3><ul>${list(project.roadmap?.done)}</ul></article>
      <article class="card"><h3>近期计划</h3><ul>${list(project.roadmap?.next)}</ul></article>
      <article class="card"><h3>长期方向</h3><ul>${list(project.roadmap?.later)}</ul></article>
    </section>
  </main>
</body>
</html>`;
}

export function renderCatalogHtml(projects) {
  const cards = projects.map((project) => `
    <article class="card">
      <p class="eyebrow">${escapeHtml(project.style || 'project')}</p>
      <h2>${escapeHtml(project.name)}</h2>
      <p>${escapeHtml(project.tagline || '项目官网')}</p>
      <a href="${escapeHtml(relativeProjectLink(project.slug))}">查看官网</a>
    </article>
  `).join('');

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>项目官网列表</title>
  <link rel="icon" href="data:,">
  <style>
    body {
      margin: 0;
      background: #f7f8f5;
      color: #17211b;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      line-height: 1.6;
    }
    main {
      width: min(1120px, calc(100% - 32px));
      margin: 0 auto;
      padding: 64px 0;
    }
    h1 {
      font-size: clamp(48px, 7vw, 88px);
      line-height: 0.96;
      margin: 0 0 24px;
      letter-spacing: 0;
    }
    .lead {
      color: #667066;
      font-size: 18px;
      max-width: 720px;
      margin: 0 0 48px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .card {
      background: #fff;
      border: 1px solid #d9dfd6;
      border-radius: 8px;
      padding: 24px;
    }
    .eyebrow {
      color: #24745a;
      font-size: 14px;
      font-weight: 700;
      margin: 0 0 8px;
    }
    a {
      display: inline-flex;
      margin-top: 24px;
      color: #24745a;
      font-weight: 700;
    }
    @media (max-width: 800px) {
      .grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <main>
    <h1>项目官网列表</h1>
    <p class="lead">这里汇总所有已经生成官网的项目。每个项目可以拥有自己的内容结构和视觉风格。</p>
    <section class="grid">${cards}</section>
  </main>
</body>
</html>`;
}
