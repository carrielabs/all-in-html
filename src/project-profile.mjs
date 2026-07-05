import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { normalizeGithubRemote, slugify } from './utils.mjs';
import { extractBrandStyle } from './brand-style.mjs';
import { buildWebsiteContentFromProfile } from './website-content.mjs';

const execFileAsync = promisify(execFile);

const REPOMIX_INCLUDE = [
  'README.md',
  'PRD.md',
  'AGENTS.md',
  'CLAUDE.md',
  'docs/**/*',
  'package.json',
  'src/app/**/*',
  'src/pages/**/*',
  'src/routes/**/*',
  'src/components/**/*',
  'app/**/*',
  'pages/**/*',
  'routes/**/*',
  'components/**/*',
  'public/assets/screenshots/**/*',
  'public/screenshots/**/*',
  'assets/screenshots/**/*',
  'screenshots/**/*'
].join(',');

const TECH_MAP = [
  ['next', 'Next.js'],
  ['react', 'React'],
  ['vue', 'Vue'],
  ['svelte', 'Svelte'],
  ['vite', 'Vite'],
  ['astro', 'Astro'],
  ['tailwindcss', 'Tailwind CSS'],
  ['typescript', 'TypeScript'],
  ['express', 'Express'],
  ['fastify', 'Fastify'],
  ['hono', 'Hono']
];

const IMAGE_PATH = /(?:^|\/)(?:public\/assets\/screenshots|public\/screenshots|assets\/screenshots|screenshots)\/[^\s]+?\.(?:png|jpe?g|webp|gif|avif)$/i;

function compactLine(value) {
  return String(value || '')
    .replace(/\[(.*?)\]\((.*?)\)/g, '$1 $2')
    .replace(/[`*_#>-]/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanUrl(url) {
  return String(url || '').replace(/[.,，。)）]+$/g, '');
}

function unique(values) {
  return [...new Set(values.map(compactLine).filter(Boolean))];
}

function titleFromReadme(markdown) {
  return markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
}

function firstParagraph(markdown) {
  return markdown
    .split(/\n{2,}/)
    .filter((block) => !block.trim().startsWith('#') && !block.trim().startsWith('!['))
    .map((block) => compactLine(block))
    .find((block) => block);
}

function markdownSections(markdown, source) {
  const sections = [];
  let current = null;
  for (const line of String(markdown || '').split('\n')) {
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      current = { heading: compactLine(heading[2]), body: [], source };
      sections.push(current);
      continue;
    }
    if (current) current.body.push(line);
  }
  return sections.map((section) => ({
    heading: section.heading,
    body: section.body.join('\n').trim(),
    source: section.source
  }));
}

function lineItems(text, limit = 8) {
  const items = [];
  for (const rawLine of String(text || '').split('\n')) {
    const bullet = rawLine.match(/^\s*[-*]\s+(?:\[[ x]\]\s*)?(.+)$/i)?.[1];
    const numbered = rawLine.match(/^\s*\d+[.)、]\s+(.+)$/)?.[1];
    const roadmap = rawLine.match(/^\s*(?:Done|Next|Later|TODO|计划|Roadmap)[:：]\s*(.+)$/i)?.[1];
    const line = compactLine(bullet || numbered || roadmap || '');
    if (!line || /^https?:\/\//i.test(line)) continue;
    items.push(line);
    if (items.length >= limit) break;
  }
  return unique(items);
}

function sectionItems(sources, keywords, limit = 6) {
  const found = [];
  for (const source of sources) {
    for (const section of markdownSections(source.text, source.path)) {
      if (!keywords.some((keyword) => section.heading.includes(keyword))) continue;
      found.push(...lineItems(section.body, limit).map((text) => ({ text, source: section.source })));
      const paragraphs = section.body
        .split(/\n{2,}/)
        .map(compactLine)
        .filter((line) => line.length >= 8 && !line.startsWith('|'));
      found.push(...paragraphs.map((text) => ({ text, source: section.source })));
    }
  }
  return dedupeEvidence(found).slice(0, limit);
}

function dedupeEvidence(items) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const text = compactLine(item.text);
    if (!text || seen.has(text)) continue;
    seen.add(text);
    result.push({ text, source: item.source });
  }
  return result;
}

function inferAudience(tagline) {
  const match = String(tagline || '').match(/面向([^，。；\n]+?)(?:的|，|。|$)/);
  return match?.[1] ? [compactLine(match[1])] : [];
}

function inferProblem({ features, tagline }) {
  const names = features.map((item) => item.text).slice(0, 4);
  if (!names.length) return [];
  const audience = inferAudience(tagline)[0] || '目标用户';
  return [{
    text: `${audience}需要处理${names.join('、')}，缺少统一工具时容易重复整理和漏掉关键信息。`,
    source: features[0].source
  }];
}

function inferSolution({ features }) {
  const names = features.map((item) => item.text).slice(0, 4);
  if (!names.length) return [];
  return [{
    text: `把${names.join('、')}集中到同一条使用路径里，让用户能从输入、处理到结果输出连续完成。`,
    source: features[0].source
  }];
}

function sellingPointsFromEvidence(items) {
  return items.slice(0, 5).map((item) => {
    const [title, ...rest] = item.text.split(/[：:]/);
    return {
      title: compactLine(title),
      description: compactLine(rest.join('：')) || `${compactLine(title)}是项目资料中明确出现的核心能力。`,
      sources: [item.source]
    };
  }).filter((item) => item.title);
}

function roadmapFromSources(sources) {
  const done = [];
  const next = [];
  const later = [];
  for (const source of sources) {
    for (const rawLine of source.text.split('\n')) {
      const match = compactLine(rawLine).match(/^(Done|Next|Later|TODO|计划|Roadmap)[:：]\s*(.+)$/i);
      if (!match) continue;
      if (/^done$/i.test(match[1])) done.push(match[2]);
      else if (/^later$/i.test(match[1])) later.push(match[2]);
      else next.push(match[2]);
    }
  }
  return omitEmpty({
    done: unique(done).slice(0, 5),
    next: unique(next).slice(0, 5),
    later: unique(later).slice(0, 5)
  });
}

function techStackFromPackage(pkg) {
  const deps = {
    ...(pkg.dependencies || {}),
    ...(pkg.devDependencies || {})
  };
  return TECH_MAP
    .filter(([key]) => Object.hasOwn(deps, key))
    .map(([, label]) => label);
}

function modulesFromSources({ sources, features }) {
  const modules = [...features.map((item) => item.text)];
  for (const source of sources) {
    if (!/(^|\/)(app|pages|routes|components)(\/|$)|src\/(app|pages|routes|components)\//.test(source.path)) continue;
    const basename = path.basename(source.path, path.extname(source.path));
    if (basename && !['index', 'page', 'route'].includes(basename)) modules.push(basename);
    modules.push(...[...source.text.matchAll(/>([^<>{}]{2,24})</g)].map((match) => compactLine(match[1])));
    const route = source.text.match(/["'`]\/([a-z0-9-_/]+)["'`]/i)?.[1];
    if (route) modules.push(route.split('/').filter(Boolean).pop());
  }
  return unique(modules).slice(0, 12);
}

function demoFromText(text) {
  const labeled = text.match(/(?:Demo|体验|预览|Preview|Live)[:：]\s*(https?:\/\/\S+)/i);
  return labeled ? cleanUrl(labeled[1]) : '';
}

async function githubFromGitConfig(projectRoot) {
  try {
    const config = await readFile(path.join(projectRoot, '.git', 'config'), 'utf8');
    const match = config.match(/url\s*=\s*(.+)/);
    return match ? normalizeGithubRemote(match[1]) : '';
  } catch {
    return '';
  }
}

async function packProjectWithRepomix(projectRoot) {
  const { stdout } = await execFileAsync(
    'npx',
    [
      'repomix',
      projectRoot,
      '--style',
      'json',
      '--stdout',
      '--include',
      REPOMIX_INCLUDE,
      '--no-security-check'
    ],
    { maxBuffer: 1024 * 1024 * 30 }
  );
  return JSON.parse(stdout);
}

function sourcesFromRepomix(pack) {
  return Object.entries(pack.files || {}).map(([filePath, text]) => ({
    path: filePath,
    text: String(text || '')
  }));
}

function screenshotsFromDirectoryStructure(directoryStructure) {
  const stack = [];
  return String(directoryStructure || '')
    .split('\n')
    .map((line) => {
      const indent = line.match(/^\s*/)?.[0].length || 0;
      const depth = Math.floor(indent / 2);
      const name = line.trim().replace(/\/$/, '');
      if (!name) return '';
      stack[depth] = name;
      stack.length = depth + 1;
      return stack.join('/');
    })
    .filter((filePath) => IMAGE_PATH.test(filePath))
    .map((filePath) => ({ path: filePath, source: 'repomix.directoryStructure' }));
}

function omitEmpty(object) {
  const result = {};
  for (const [key, value] of Object.entries(object)) {
    if (Array.isArray(value) && !value.length) continue;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const child = omitEmpty(value);
      if (Object.keys(child).length) result[key] = child;
      continue;
    }
    if (value !== undefined && value !== null && value !== '') result[key] = value;
  }
  return result;
}

export async function extractProjectProfile({ projectRoot, demoUrl, githubUrl } = {}) {
  const pack = await packProjectWithRepomix(projectRoot);
  const sources = sourcesFromRepomix(pack);
  const byPath = Object.fromEntries(sources.map((source) => [source.path, source.text]));
  const readme = byPath['README.md'] || '';
  const pkg = byPath['package.json'] ? JSON.parse(byPath['package.json']) : {};
  const markdownSources = sources.filter((source) => ['.md', '.mdx', '.txt'].includes(path.extname(source.path)));
  const featureEvidence = dedupeEvidence([
    ...sectionItems(markdownSources, ['功能模块', '功能', 'Features'], 8),
    ...lineItems(readme, 12).map((text) => ({ text, source: 'README.md' }))
  ]).slice(0, 10);
  const tagline = firstParagraph(readme) || pkg.description;
  const explicitProblems = sectionItems(markdownSources, ['解决的问题', '痛点', '问题', '背景', '现状'], 6);
  const explicitSolution = sectionItems(markdownSources, ['产品方案', '解决方案', '方案', '核心流程'], 6);
  const explicitSellingPoints = sectionItems(markdownSources, ['核心卖点', '卖点', '亮点', '核心能力'], 5);
  const links = {
    demo: demoUrl || demoFromText(sources.map((source) => source.text).join('\n')),
    github: githubUrl || await githubFromGitConfig(projectRoot)
  };

  return omitEmpty({
    name: titleFromReadme(readme) || pkg.name || path.basename(projectRoot),
    slug: slugify(pkg.name || titleFromReadme(readme) || path.basename(projectRoot)),
    tagline,
    targetUsers: unique([
      ...sectionItems(markdownSources, ['目标用户', '适合谁', '用户', '客户', '受众'], 5).map((item) => item.text),
      ...inferAudience(tagline)
    ]).slice(0, 6),
    problems: (explicitProblems.length ? explicitProblems : inferProblem({ features: featureEvidence, tagline })).map((item) => item.text),
    solution: (explicitSolution.length ? explicitSolution : inferSolution({ features: featureEvidence })).map((item) => item.text),
    sellingPoints: explicitSellingPoints.length ? sellingPointsFromEvidence(explicitSellingPoints) : sellingPointsFromEvidence(featureEvidence),
    modules: modulesFromSources({ sources, features: featureEvidence }),
    userJourney: sectionItems(markdownSources, ['产品使用路径', '使用路径', '用户路径', '使用流程'], 6).map((item) => item.text),
    roadmap: roadmapFromSources(markdownSources),
    techStack: techStackFromPackage(pkg),
    links,
    screenshots: screenshotsFromDirectoryStructure(pack.directoryStructure),
    sources: sources.map((source) => source.path),
    evidence: {
      contextPacker: 'repomix',
      include: REPOMIX_INCLUDE
    }
  });
}

export async function writeProjectProfile({ projectRoot, outDir, demoUrl, githubUrl } = {}) {
  const profile = await extractProjectProfile({ projectRoot, demoUrl, githubUrl });
  const brandStyle = await extractBrandStyle({ projectRoot, demoUrl });
  await mkdir(outDir, { recursive: true });
  const outputFile = path.join(outDir, 'project-profile.json');
  await writeFile(outputFile, `${JSON.stringify(profile, null, 2)}\n`, 'utf8');
  await writeFile(
    path.join(outDir, 'brand-style.json'),
    `${JSON.stringify(brandStyle, null, 2)}\n`,
    'utf8'
  );
  await writeFile(
    path.join(outDir, 'website-content.json'),
    `${JSON.stringify(buildWebsiteContentFromProfile(profile), null, 2)}\n`,
    'utf8'
  );
  return outputFile;
}
