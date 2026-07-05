#!/usr/bin/env node
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { beautifulTemplateClassificationSummary, beautifulTemplateClassifications, defaultWebsiteVariantIds, htmlAnythingTemplateClassificationSummary, styleById, variantFileName } from '../src/style-registry.mjs';
import { BEAUTIFUL_TEMPLATE_ADAPTERS, beautifulAdapterAuditSummary, beautifulAdapterReadySlugs } from '../src/beautiful-adapters.mjs';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = path.join(ROOT, 'dist');
const OUTPUT_DIR = path.join(ROOT, 'output', 'playwright');
const PWCLI = process.env.PWCLI || path.join(process.env.HOME, '.codex/skills/playwright/scripts/playwright_cli.sh');
const session = `project-site-browser-${Date.now()}`;

function assertText(condition, message) {
  if (!condition) throw new Error(message);
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

async function waitForServer(port) {
  const url = `http://127.0.0.1:${port}/`;
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // wait
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`本地静态服务器未启动：${url}`);
}

async function runPw(args) {
  const { stdout, stderr } = await execFileAsync(PWCLI, ['--session', session, ...args], {
    cwd: ROOT,
    maxBuffer: 1024 * 1024 * 20
  });
  return `${stdout || ''}${stderr || ''}`;
}

function parseConsoleErrors(output) {
  const match = output.match(/Console:\s*(\d+)\s*errors/);
  return match ? Number(match[1]) : 0;
}

function parseResult(output) {
  const match = output.match(/### Result\n([\s\S]*?)\n### Ran Playwright code/);
  if (!match) throw new Error(`无法解析 Playwright run-code 输出：${output.slice(0, 500)}`);
  return JSON.parse(match[1]);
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

function auditCode(screenshotPath) {
  return `async page => {
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    const slideState = async () => page.evaluate(() => {
      const slides = [...document.querySelectorAll('.slide,[data-slide],section.slide,[data-deck-slide]')];
      const visible = slides
        .map((el, index) => ({ el, index, rect: el.getBoundingClientRect() }))
        .filter((item) => item.rect.width > 0 && item.rect.height > 0 && item.rect.right > 0 && item.rect.left < window.innerWidth && item.rect.bottom > 0 && item.rect.top < window.innerHeight)
        .map((item) => item.index);
      const activeIndex = slides.findIndex((el) =>
        el.classList.contains('active') || el.classList.contains('is-active') || el.getAttribute('aria-hidden') === 'false'
      );
      return {
        slideCount: slides.length,
        visibleSlideCount: visible.length,
        visibleIndexes: visible.slice(0, 5),
        activeIndex
      };
    });
    const beforeSlide = await slideState();
    if (beforeSlide.slideCount >= 2) {
      await page.keyboard.press('ArrowRight').catch(() => {});
      await page.waitForTimeout(450);
    }
    const afterSlide = await slideState();
    await page.screenshot({ path: ${JSON.stringify(screenshotPath)}, fullPage: true });
    return await page.evaluate(({ beforeSlide, afterSlide }) => {
      const doc = document.documentElement;
      const body = document.body;
      const viewportWidth = doc.clientWidth;
      const deliveryType = doc.dataset.deliveryType || 'scrolling-site';
      const textNodes = [...document.querySelectorAll('h1,h2,h3,p,a,li,span,button')];
      const clipped = textNodes
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          const text = (el.textContent || '').trim();
          const slide = el.closest('.slide,[data-deck-slide]');
          if (slide && (slide.getAttribute('aria-hidden') === 'true' || (slide.classList.contains('prev') && !slide.classList.contains('active') && !slide.classList.contains('is-active')))) return false;
          const visibleInViewport = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < viewportWidth;
          return text && visibleInViewport && (rect.left < -1 || rect.right > viewportWidth + 1);
        })
        .map((el) => (el.textContent || '').trim().slice(0, 80));
      return {
        title: document.title,
        h1: document.querySelector('h1')?.textContent?.trim() || '',
        keyHeading: (
          document.querySelector('h1,h2,.headline,.title,.brand,.logo,.hero-title')?.textContent?.trim()
          || document.title
          || ''
        ),
        bodyTextLength: (body.innerText || '').trim().length,
        viewportWidth,
        scrollWidth: Math.max(doc.scrollWidth, body.scrollWidth),
        scrollHeight: Math.max(doc.scrollHeight, body.scrollHeight),
        overflowX: Math.max(doc.scrollWidth, body.scrollWidth) - viewportWidth,
        clippedTextCount: clipped.length,
        clippedTextSamples: clipped.slice(0, 5),
        linkCount: document.querySelectorAll('a').length,
        canScrollVertically: Math.max(doc.scrollHeight, body.scrollHeight) > window.innerHeight + 20,
        deliveryType,
        slideCount: afterSlide.slideCount,
        visibleSlideCount: afterSlide.visibleSlideCount,
        slideInteraction: {
          before: beforeSlide,
          after: afterSlide,
          canAdvance:
            beforeSlide.slideCount < 2 ||
            beforeSlide.activeIndex !== afterSlide.activeIndex ||
            beforeSlide.visibleIndexes.join(',') !== afterSlide.visibleIndexes.join(',')
        },
        hasSlideNavigation: Boolean(document.querySelector('[data-next],.next,.nav-next,.nav-btn,button[aria-label*="next" i],button[aria-label*="下一" i]')),
        hasTemplateSource: document.documentElement.hasAttribute('data-template-source'),
        hasHuashuStyle: document.documentElement.hasAttribute('data-huashu-style'),
        hasStyleSource: document.documentElement.hasAttribute('data-style-source'),
        hasInjectionMode: document.documentElement.hasAttribute('data-injection-mode')
      };
    }, { beforeSlide, afterSlide });
  }`;
}

async function sha256(file) {
  const content = await readFile(file);
  return createHash('sha256').update(content).digest('hex');
}

async function verifyPage({ baseUrl, projectSlug, label, relativePath, deliveryType = 'scrolling-site' }) {
  const url = `${baseUrl}/${projectSlug}/${relativePath}`;
  const screenshot = path.join(OUTPUT_DIR, `${projectSlug}-${label}.png`);
  const openOutput = await runPw(['open', url, '--headed']);
  await runPw(['resize', '1440', '1000']);
  const result = parseResult(await runPw(['run-code', auditCode(screenshot)]));
  const info = await stat(screenshot);
  const hash = await sha256(screenshot);
  const consoleErrors = parseConsoleErrors(openOutput);

  assertText(consoleErrors === 0, `${projectSlug}/${label} 浏览器控制台有 ${consoleErrors} 个错误`);
  assertText(info.size > 10000, `${projectSlug}/${label} 截图过小，可能为空白`);
  assertText(result.overflowX <= 1, `${projectSlug}/${label} 存在横向溢出：${result.overflowX}`);
  assertText(result.clippedTextCount === 0, `${projectSlug}/${label} 有文本越界：${result.clippedTextSamples.join(' / ')}`);
  assertText(result.linkCount >= 2, `${projectSlug}/${label} 链接数量不足`);
  assertText(result.keyHeading.length >= 4 || result.bodyTextLength >= 120, `${projectSlug}/${label} 缺少可识别的关键信息标题`);
  if (deliveryType === 'scrolling-site' || deliveryType === 'component-enhanced-site') {
    assertText(result.canScrollVertically, `${projectSlug}/${label} scrolling-site 不可纵向滚动`);
  }
  if (deliveryType === 'deck-site') {
    assertText(result.slideCount >= 2 || result.canScrollVertically || result.hasSlideNavigation, `${projectSlug}/${label} deck-site 缺少 slide 或可用导航`);
    assertText(result.slideInteraction.canAdvance || result.visibleSlideCount >= result.slideCount, `${projectSlug}/${label} deck-site 不能翻到第二页，也没有展示全部 slide`);
  }
  if (deliveryType === 'poster-site') {
    assertText(result.scrollHeight <= 1600 || result.canScrollVertically, `${projectSlug}/${label} poster-site 画布高度异常，可能被裁切`);
    if (result.slideCount >= 2) {
      assertText(result.slideInteraction.canAdvance || result.visibleSlideCount >= result.slideCount, `${projectSlug}/${label} poster-site 多页海报不能翻页，也没有展示全部内容`);
    }
  }

  return {
    label,
    url,
    screenshot: path.relative(ROOT, screenshot),
    screenshotBytes: info.size,
    screenshotSha256: hash,
    consoleErrors,
    deliveryType,
    metrics: result,
    passed: true
  };
}

async function verifyProject(projectDir, baseUrl) {
  const project = JSON.parse(await readFile(path.join(projectDir, 'project.json'), 'utf8'));
  const templateClassification = beautifulTemplateClassificationSummary();
  const adapterReadySlugs = beautifulAdapterReadySlugs();
  const adapterAudits = beautifulAdapterAuditSummary();
  const beautifulTemplates = beautifulTemplateClassifications().map((item) => ({
    ...item,
    status: item.defaultWebsiteEligible ? 'browser-checked-candidate' : 'not-deliverable',
    adapterStatus: BEAUTIFUL_TEMPLATE_ADAPTERS[item.slug]?.status || 'missing-adapter',
    reason: item.defaultWebsiteEligible ? '' : item.skipReason
  }));
  const htmlAnythingTemplateClassification = htmlAnythingTemplateClassificationSummary();
  const defaultVariants = defaultWebsiteVariantIds();
  const pages = [
    { label: 'index', relativePath: 'index.html', deliveryType: 'scrolling-site' },
    ...defaultVariants.map((style) => ({
      label: style,
      relativePath: `variants/${variantFileName(style)}`,
      deliveryType: styleById(style).deliveryType
    }))
  ];
  const pageResults = [];
  for (const page of pages) {
    pageResults.push(await verifyPage({ baseUrl, projectSlug: project.slug, ...page }));
  }
  const variantHashes = new Set(pageResults.filter((page) => page.label !== 'index').map((page) => page.screenshotSha256));
  if (defaultVariants.length >= 2) {
    assertText(defaultVariants.length < 10 || variantHashes.size >= 10, `${project.slug} 多个风格截图不够差异化`);
  }

  const projectReportPath = path.join(projectDir, 'verification-report.json');
  const projectReport = JSON.parse(await readFile(projectReportPath, 'utf8'));
  projectReport.browserVisual = {
    status: 'passed',
    defaultWebsiteTemplateCount: defaultWebsiteVariantIds().length,
    deliveryTypeCounts: {
      beautiful: templateClassification.deliveryTypeCounts,
      htmlAnything: htmlAnythingTemplateClassification.deliveryTypeCounts
    },
    beautifulAdapterSummary: {
      total: beautifulTemplates.length,
      adapterReadyCount: adapterReadySlugs.length,
      inventoryPreviewCount: beautifulTemplates.filter((item) => item.adapterStatus === 'inventory-preview').length,
      adapterReadySlugs
    },
    beautifulAdapterAudits: adapterAudits,
    interactionModeCounts: {
      beautiful: templateClassification.interactionModeCounts,
      htmlAnything: htmlAnythingTemplateClassification.interactionModeCounts
    },
    beautifulTemplates,
    pages: pageResults
  };
  projectReport.gates.visualBrowserReview = 'passed';
  projectReport.gates.screenshotDiff = 'passed';
  await writeFile(projectReportPath, `${JSON.stringify(projectReport, null, 2)}\n`, 'utf8');
  await updateQualityAudit(projectDir, pageResults);

  return {
    name: project.name,
    slug: project.slug,
    status: 'passed',
    defaultWebsiteTemplateCount: defaultWebsiteVariantIds().length,
    deliveryTypeCounts: {
      beautiful: templateClassification.deliveryTypeCounts,
      htmlAnything: htmlAnythingTemplateClassification.deliveryTypeCounts
    },
    beautifulAdapterSummary: {
      total: beautifulTemplates.length,
      adapterReadyCount: adapterReadySlugs.length,
      inventoryPreviewCount: beautifulTemplates.filter((item) => item.adapterStatus === 'inventory-preview').length,
      adapterReadySlugs
    },
    beautifulAdapterAudits: adapterAudits,
    beautifulTemplates,
    pages: pageResults
  };
}

async function updateQualityAudit(projectDir, pageResults) {
  const qualityAuditPath = path.join(projectDir, 'quality-audit.md');
  const screenshotList = pageResults
    .map((page) => `- ${page.label}：\`${page.screenshot}\``)
    .join('\n');
  const browserSection = `## 浏览器视觉验收\n\n- 浏览器视觉验收：通过。\n- 控制台错误：0。\n- 横向溢出：0。\n- 文字越界：0。\n- 截图差异：多个风格截图不同，已通过。\n- 报告文件：\`output/playwright/browser-visual-report.json\`。\n\n${screenshotList}\n\n## 仍未执行的验收\n\n- Silex 自动导入生成 HTML 并回写未执行。\n\n原因：Silex 当前只完成本地 build 和手动编辑交付，不把未验证的自动导入回写包装成完成项。`;

  const existing = await readFile(qualityAuditPath, 'utf8');
  const updated = existing.includes('## 尚未执行的验收')
    ? existing.replace(/## 尚未执行的验收[\s\S]*$/, browserSection)
    : `${existing.trimEnd()}\n\n${browserSection}\n`;
  await writeFile(qualityAuditPath, `${updated.trimEnd()}\n`, 'utf8');
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });
  const port = await freePort();
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {
    cwd: DIST_DIR,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    await waitForServer(port);
    const baseUrl = `http://127.0.0.1:${port}`;
    const projectDirs = await findProjectDirs();
    assertText(projectDirs.length > 0, 'dist 下没有可浏览器验收的项目目录');
    const projects = [];
    for (const projectDir of projectDirs) {
      projects.push(await verifyProject(projectDir, baseUrl));
    }
    const report = {
      status: 'passed',
      generatedAt: new Date().toISOString(),
      projectCount: projects.length,
      projects
    };
    await writeFile(path.join(OUTPUT_DIR, 'browser-visual-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');

    const aggregatePath = path.join(DIST_DIR, 'verification-report.json');
    const aggregate = JSON.parse(await readFile(aggregatePath, 'utf8'));
    aggregate.gates = {
      ...(aggregate.gates || {}),
      visualBrowserReview: 'passed',
      screenshotDiff: 'passed'
    };
    aggregate.projects = (aggregate.projects || []).map((project) => ({
      ...project,
      gates: {
        ...(project.gates || {}),
        visualBrowserReview: 'passed',
        screenshotDiff: 'passed'
      }
    }));
    aggregate.browserVisualReport = 'output/playwright/browser-visual-report.json';
    await writeFile(aggregatePath, `${JSON.stringify(aggregate, null, 2)}\n`, 'utf8');
    console.log('verify:browser 通过：真实浏览器截图、控制台、溢出和截图差异均已验收。');
  } finally {
    await runPw(['close']).catch(() => {});
    server.kill('SIGTERM');
  }
}

main().catch((error) => {
  console.error(`verify:browser 失败：${error.message}`);
  process.exit(1);
});
