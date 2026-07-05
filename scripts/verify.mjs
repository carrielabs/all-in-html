#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import path from 'node:path';
import { assertTemplateReuseAudit, auditOpenSourceTemplateReuse } from '../src/template-audit.mjs';
import { assertStaticVisualQuality, auditStaticVisualQuality } from '../src/visual-audit.mjs';
import { beautifulTemplateClassificationSummary, beautifulTemplateClassifications, defaultWebsiteVariantIds, htmlAnythingTemplateClassificationSummary, variantFileName } from '../src/style-registry.mjs';
import { BEAUTIFUL_TEMPLATE_ADAPTERS, beautifulAdapterAuditSummary, beautifulAdapterReadySlugs } from '../src/beautiful-adapters.mjs';
import { ADAPTER_READY_TEMPLATE_IDS } from '../src/template-slot-maps.mjs';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = path.join(ROOT, 'dist');

const forbiddenPatterns = [
  /待补充/,
  /demo\.example\.com/,
  /github\.com\/your-name/,
  /这里补充/,
  /产品截图待补充/,
  /Image Placeholder/,
  /Lorem/,
  /Filebase/,
  /Quartz/,
  /Q\. ALBRECHT/,
  /Issue 04 ships/
];

const requiredFiles = [
  'index.html',
  'project.json',
  'website-content.json',
  'brand-style.json',
  'template-selection.json',
  'template-selection.md',
  'page-plan.json',
  'template-gallery.html',
  'design-brief.md',
  'edit-guide.md',
  'silex-handoff.json',
  'vvveb-handoff.json',
  'quality-audit.md',
  ...defaultWebsiteVariantIds().map((style) => `variants/${variantFileName(style)}`)
];

const adapterReadyResiduePattern = /Financial Performance|Sample Dataset|respondents|Bullish|inflation|YoY Revenue Growth|Annual Recurring Revenue|Total Sample Value|Active Placeholders|PLACEHOLDER METRIC|PROJECTS BY YEAR|Source: \[Studio Name\]|IMAGE PLACEHOLDER/i;

async function run(command, args) {
  const { stdout, stderr } = await execFileAsync(command, args, {
    cwd: ROOT,
    maxBuffer: 1024 * 1024 * 20
  });
  if (stdout.trim()) process.stdout.write(`${stdout.trim()}\n`);
  if (stderr.trim()) process.stderr.write(`${stderr.trim()}\n`);
}

async function readProjectFile(projectDir, relativePath) {
  return readFile(path.join(projectDir, relativePath), 'utf8');
}

function assertText(condition, message) {
  if (!condition) throw new Error(message);
}

function assertNoForbidden(content, label) {
  for (const pattern of forbiddenPatterns) {
    assertText(!pattern.test(content), `${label} 出现禁止内容：${pattern}`);
  }
}

function scanForbidden(content, label) {
  return forbiddenPatterns
    .filter((pattern) => pattern.test(content))
    .map((pattern) => ({ file: label, pattern: String(pattern) }));
}

async function verifyDist() {
  const projectDirs = await findProjectDirs();
  assertText(projectDirs.length > 0, 'dist 下没有可验收的项目目录');

  const reports = [];
  for (const projectDir of projectDirs) {
    reports.push(await verifyProjectDir(projectDir));
  }
  const templateClassification = beautifulTemplateClassificationSummary();
  const htmlAnythingTemplateClassification = htmlAnythingTemplateClassificationSummary();
  const adapterReadySlugs = beautifulAdapterReadySlugs();
  const adapterAudits = beautifulAdapterAuditSummary();
  const beautifulTemplates = beautifulTemplateClassifications().map((item) => ({
    ...item,
    status: item.defaultWebsiteEligible ? 'delivery-candidate' : 'not-deliverable',
    adapterStatus: BEAUTIFUL_TEMPLATE_ADAPTERS[item.slug]?.status || 'missing-adapter',
    reason: item.defaultWebsiteEligible ? '' : item.skipReason
  }));

  const aggregateReport = {
    status: 'passed',
    generatedAt: new Date().toISOString(),
    projectCount: reports.length,
    templateClassification,
    htmlAnythingTemplateClassification,
    beautifulAdapterSummary: {
      total: beautifulTemplates.length,
      adapterReadyCount: adapterReadySlugs.length,
      inventoryPreviewCount: beautifulTemplates.filter((item) => item.adapterStatus === 'inventory-preview').length,
      adapterReadySlugs
    },
    beautifulAdapterAudits: adapterAudits,
    defaultWebsiteTemplateCount: defaultWebsiteVariantIds().length,
    deliveryTypeCounts: {
      beautiful: templateClassification.deliveryTypeCounts,
      htmlAnything: htmlAnythingTemplateClassification.deliveryTypeCounts
    },
    interactionModeCounts: {
      beautiful: templateClassification.interactionModeCounts,
      htmlAnything: htmlAnythingTemplateClassification.interactionModeCounts
    },
    beautifulTemplates,
    projects: reports.map((report) => ({
      name: report.project.name,
      slug: report.project.slug,
      status: report.status,
      forbiddenFindings: report.forbiddenFindings.length,
      defaultWebsiteTemplateCount: report.defaultWebsiteTemplateCount,
      deliveryTypeCounts: report.deliveryTypeCounts,
      interactionModeCounts: report.interactionModeCounts,
      gates: report.gates
    }))
  };
  await writeFile(
    path.join(DIST_DIR, 'verification-report.json'),
    `${JSON.stringify(aggregateReport, null, 2)}\n`,
    'utf8'
  );
}

async function findProjectDirs() {
  const entries = await readdir(DIST_DIR, { withFileTypes: true });
  const dirs = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const projectDir = path.join(DIST_DIR, entry.name);
    try {
      await readFile(path.join(projectDir, 'project.json'), 'utf8');
      dirs.push(projectDir);
    } catch {
      // Not a generated project directory.
    }
  }
  return dirs.sort();
}

async function verifyProjectDir(projectDir) {
  const files = await readdir(projectDir, { recursive: true });
  const projectSlug = path.basename(projectDir);
  for (const file of requiredFiles) {
    assertText(files.includes(file), `${projectSlug} 缺少生成文件：${file}`);
  }

  const forbiddenFindings = [];
  for (const file of requiredFiles) {
    const content = await readProjectFile(projectDir, file);
    assertNoForbidden(content, `${projectSlug}/${file}`);
    forbiddenFindings.push(...scanForbidden(content, `${projectSlug}/${file}`));
  }

  const project = JSON.parse(await readProjectFile(projectDir, 'project.json'));
  const brandStyle = JSON.parse(await readProjectFile(projectDir, 'brand-style.json'));
  const templateSelection = JSON.parse(await readProjectFile(projectDir, 'template-selection.json'));
  const pagePlan = JSON.parse(await readProjectFile(projectDir, 'page-plan.json'));
  const silexHandoff = JSON.parse(await readProjectFile(projectDir, 'silex-handoff.json'));
  const vvvebHandoff = JSON.parse(await readProjectFile(projectDir, 'vvveb-handoff.json'));
  const templateClassification = beautifulTemplateClassificationSummary();
  const htmlAnythingTemplateClassification = htmlAnythingTemplateClassificationSummary();
  const adapterReadySlugs = beautifulAdapterReadySlugs();
  const adapterAudits = beautifulAdapterAuditSummary();
  const beautifulTemplates = beautifulTemplateClassifications().map((item) => ({
    ...item,
    status: item.defaultWebsiteEligible ? 'delivery-candidate' : 'not-deliverable',
    adapterStatus: BEAUTIFUL_TEMPLATE_ADAPTERS[item.slug]?.status || 'missing-adapter',
    reason: item.defaultWebsiteEligible ? '' : item.skipReason
  }));
  assertText(project.sources.includes('AGENTS.md'), `${project.slug} project.json 未记录 AGENTS.md 来源`);
  assertText(project.sources.includes('PRD.md'), `${project.slug} project.json 未记录 PRD.md 来源`);
  assertText(project.sources.includes('README.md'), `${project.slug} project.json 未记录 README.md 来源`);
  assertText(typeof brandStyle.sourceType === 'string', `${project.slug} brand-style.json 缺少 sourceType`);
  assertText(['url', 'screenshot', 'css', 'mixed'].includes(brandStyle.sourceType), `${project.slug} brand-style.json sourceType 不合法`);
  assertText(['low', 'medium', 'high'].includes(brandStyle.confidence), `${project.slug} brand-style.json confidence 不合法`);
  assertText(Array.isArray(brandStyle.evidence), `${project.slug} brand-style.json 缺少 evidence`);
  assertText(templateSelection.selectionModel === 'template-selection', `${project.slug} template-selection.json 类型不正确`);
  assertText(templateSelection.primaryTemplate?.adapterStatus === 'adapter-ready', `${project.slug} primaryTemplate 必须是 adapter-ready`);
  assertText((templateSelection.alternativeTemplates || []).length >= 2, `${project.slug} alternativeTemplates 不足 2 个`);
  assertText(Boolean(templateSelection.reason), `${project.slug} template-selection 缺少选择原因`);
  assertText(templateSelection.needsManualChoice === false, `${project.slug} 当前项目必须能自动选出 primaryTemplate`);
  assertText(pagePlan.planModel === 'template-page-plan', `${project.slug} page-plan.json 类型不正确`);
  assertText(ADAPTER_READY_TEMPLATE_IDS.every((slug) => pagePlan.templates?.[slug]), `${project.slug} page-plan 缺少首批 adapter-ready 模板`);
  assertText(Object.values(pagePlan.templates || {}).every((plan) => plan.removedPages.length >= 1), `${project.slug} page-plan 必须删除原模板多余页面`);
  assertText(project.problem.length >= 3, `${project.slug} 问题提炼不足`);
  assertText(project.solution.length >= 3, `${project.slug} 解决方案提炼不足`);
  assertText(project.highlights.length >= 4, `${project.slug} 核心卖点不足`);
  assertText(project.roadmap.done.length >= 3, `${project.slug} Roadmap 已完成项不足`);
  assertText(silexHandoff.status === 'manual-handoff-ready', `${project.slug} Silex handoff 状态不正确`);
  assertText(silexHandoff.editor?.localEntry === 'vendor/Silex/dist/client/index.html', `${project.slug} Silex handoff 缺少本地入口`);
  assertText(silexHandoff.editor?.automaticImportRoundtrip === 'not-run', `${project.slug} Silex handoff 不应声称已完成自动导入回写`);
  assertText(silexHandoff.editableFiles?.includes('index.html'), `${project.slug} Silex handoff 缺少可编辑首页`);
  assertText(vvvebHandoff.status === 'lightweight-embed-candidate', `${project.slug} VvvebJs handoff 状态不正确`);
  assertText(vvvebHandoff.editor?.fullCmsRecommendation === 'not-first-version', `${project.slug} Vvveb 完整 CMS 不应作为第一版`);
  assertText(vvvebHandoff.validationTargets?.canSaveBackToProject === 'not-run', `${project.slug} VvvebJs handoff 不应声称已完成保存回写`);

  const variantHtml = Object.fromEntries(await Promise.all(defaultWebsiteVariantIds().map(async (style) => [
    style,
    await readProjectFile(projectDir, `variants/${variantFileName(style)}`)
  ])));
  for (const slug of ADAPTER_READY_TEMPLATE_IDS) {
    const html = variantHtml[`beautiful-${slug}`] || '';
    const textOnly = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
    assertText(/data-page-plan=/.test(html), `${project.slug}/beautiful-${slug} 缺少 Page Plan 标记`);
    assertText(!adapterReadyResiduePattern.test(textOnly), `${project.slug}/beautiful-${slug} 仍有原模板英文占位或假数据`);
  }
  const reuseAudits = Object.fromEntries(Object.entries(variantHtml).map(([style, html]) => [
    style,
    auditOpenSourceTemplateReuse(style, html)
  ]));
  const visualAudits = Object.fromEntries(Object.entries(variantHtml).map(([style, html]) => [
    style,
    auditStaticVisualQuality(style, html)
  ]));
  for (const audit of Object.values(reuseAudits)) {
    assertTemplateReuseAudit(audit);
  }
  for (const audit of Object.values(visualAudits)) {
    assertStaticVisualQuality(audit);
  }
  if (variantHtml['beautiful-blue-professional']) {
    assertText(/blue-professional\/template.html/.test(variantHtml['beautiful-blue-professional']), 'blue-professional 未标记真实 beautiful 模板');
    assertText(/class="deck"/.test(variantHtml['beautiful-blue-professional']), 'blue-professional 缺少模板结构 deck');
  }
  if (variantHtml['beautiful-studio']) {
    assertText(/studio\/template.html/.test(variantHtml['beautiful-studio']), 'studio 未标记真实 beautiful 模板');
    assertText(/slide-body/.test(variantHtml['beautiful-studio']), 'studio 缺少模板结构 slide-body');
  }
  if (variantHtml['beautiful-neo-grid-bold']) {
    assertText(/neo-grid-bold\/template.html/.test(variantHtml['beautiful-neo-grid-bold']), 'neo-grid-bold 未标记真实 beautiful 模板');
    assertText(/title-block/.test(variantHtml['beautiful-neo-grid-bold']), 'neo-grid-bold 缺少模板结构 title-block');
  }

  const audit = await readProjectFile(projectDir, 'quality-audit.md');
  assertText(/已通过的文件级验收/.test(audit), `${project.slug} quality-audit 缺少文件级验收说明`);
  assertText(/模板复用审计/.test(audit), `${project.slug} quality-audit 缺少模板复用审计`);
  assertText(/静态视觉质量审计/.test(audit), `${project.slug} quality-audit 缺少静态视觉质量审计`);
  assertText(/Slot Map \/ Page Plan/.test(audit), `${project.slug} quality-audit 缺少 Slot Map / Page Plan`);
  assertText(/默认官网候选数量/.test(audit), `${project.slug} quality-audit 缺少模板分类统计`);
  assertText(/浏览器视觉验收未执行/.test(audit), `${project.slug} quality-audit 必须诚实记录未执行的视觉验收`);

  const report = {
    status: 'passed',
    generatedAt: new Date().toISOString(),
    project: {
      name: project.name,
      slug: project.slug,
      sources: project.sources,
      contentMetrics: {
        problemCount: project.problem.length,
        solutionCount: project.solution.length,
        highlightCount: project.highlights.length,
        roadmapDoneCount: project.roadmap.done.length,
        roadmapNextCount: project.roadmap.next.length,
        roadmapLaterCount: project.roadmap.later.length
      },
      links: project.links
    },
    brandStyle: {
      sourceType: brandStyle.sourceType,
      confidence: brandStyle.confidence,
      primaryColor: brandStyle.primaryColor,
      evidenceCount: brandStyle.evidence.length
    },
    requiredFiles,
    forbiddenFindings,
    templateClassification,
    htmlAnythingTemplateClassification,
    pagePlan,
    beautifulAdapterSummary: {
      total: beautifulTemplates.length,
      adapterReadyCount: adapterReadySlugs.length,
      inventoryPreviewCount: beautifulTemplates.filter((item) => item.adapterStatus === 'inventory-preview').length,
      adapterReadySlugs
    },
    beautifulAdapterAudits: adapterAudits,
    defaultWebsiteTemplateCount: defaultWebsiteVariantIds().length,
    deliveryTypeCounts: {
      beautiful: templateClassification.deliveryTypeCounts,
      htmlAnything: htmlAnythingTemplateClassification.deliveryTypeCounts
    },
    interactionModeCounts: {
      beautiful: templateClassification.interactionModeCounts,
      htmlAnything: htmlAnythingTemplateClassification.interactionModeCounts
    },
    beautifulTemplates,
    templateReuse: reuseAudits,
    staticVisualQuality: visualAudits,
    editableHandoff: {
      status: silexHandoff.status,
      editor: silexHandoff.editor.name,
      editableFiles: silexHandoff.editableFiles,
      automaticImportRoundtrip: silexHandoff.editor.automaticImportRoundtrip
    },
    gates: {
      tests: 'passed',
      generation: 'passed',
      staticScan: 'passed',
      openSourceTemplateReuse: 'passed',
      staticVisualQuality: 'passed',
      brandStyleExtraction: 'passed',
      templateSelection: 'passed',
      editableHandoff: 'passed',
      visualBrowserReview: 'not-run',
      screenshotDiff: 'not-run',
      silexImportRoundtrip: 'not-run'
    }
  };
  await writeFile(
    path.join(projectDir, 'verification-report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8'
  );
  return report;
}

try {
  await run('npm', ['test']);
  await run('npm', ['run', 'generate']);
  await verifyDist();
  console.log('verify 通过：测试、生成、静态产物扫描均已完成。');
} catch (error) {
  console.error(`verify 失败：${error.message}`);
  process.exit(1);
}
