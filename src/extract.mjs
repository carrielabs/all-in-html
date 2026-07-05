import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { normalizeStyleId } from './style-registry.mjs';
import { normalizeGithubRemote, slugify } from './utils.mjs';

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
const MISSING_VALUE = '未配置';

async function readText(file) {
  try {
    return await readFile(file, 'utf8');
  } catch {
    return '';
  }
}

async function readJson(file) {
  const text = await readText(file);
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

async function existingText(projectRoot, relativePath) {
  const text = await readText(path.join(projectRoot, relativePath));
  return text ? { path: relativePath, text } : null;
}

function firstMeaningfulParagraph(markdown) {
  return markdown
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .find((block) => block && !block.startsWith('#') && !block.startsWith('![')) || MISSING_VALUE;
}

function titleFromReadme(markdown) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim();
}

function demoFromReadme(markdown) {
  const labeled = markdown.match(/(?:Demo|体验|预览|Preview|Live)[:：]\s*(https?:\/\/\S+)/i);
  if (labeled) return cleanUrl(labeled[1]);

  const firstUrl = markdown.match(/https?:\/\/[^\s)]+/);
  return firstUrl ? cleanUrl(firstUrl[0]) : '';
}

function cleanUrl(url) {
  return String(url).replace(/[.,，。)）]+$/g, '');
}

function featuresFromReadme(markdown) {
  return markdown
    .split('\n')
    .map((line) => line.match(/^\s*[-*]\s+(.+)$/)?.[1]?.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function compactLine(value) {
  return String(value || '')
    .replace(/[`*_#>-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAny(text, words) {
  return words.some((word) => text.includes(word));
}

function markdownSections(markdown) {
  const sections = [];
  let current = null;

  for (const line of markdown.split('\n')) {
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      current = { heading: compactLine(heading[2]), body: [] };
      sections.push(current);
      continue;
    }
    if (current) current.body.push(line);
  }

  return sections.map((section) => ({
    heading: section.heading,
    body: section.body.join('\n').trim()
  }));
}

function meaningfulItems(text, limit = 5) {
  const items = [];
  for (const rawLine of String(text || '').split('\n')) {
    const line = compactLine(rawLine.replace(/^\s*[-*]\s+/, ''));
    if (!line || /^#{1,6}\s/.test(rawLine) || line.startsWith('|')) continue;
    if (/^(Demo|Preview|Live|https?:\/\/)/i.test(line)) continue;
    const parts = line
      .split(/(?<=[。！？；])\s*/)
      .map((part) => compactLine(part))
      .filter((part) => part.length >= 6);
    items.push(...(parts.length ? parts : [line]));
    if (items.length >= limit) break;
  }
  return [...new Set(items)].slice(0, limit);
}

function itemsFromSections(markdowns, keywords, limit = 5) {
  const matched = [];
  for (const markdown of markdowns) {
    for (const section of markdownSections(markdown)) {
      if (keywords.some((keyword) => section.heading.includes(keyword))) {
        matched.push(...meaningfulItems(section.body, limit));
      }
    }
  }
  return [...new Set(matched)].slice(0, limit);
}

function inferAudience({ readme, prd, positioning }) {
  const explicit = itemsFromSections([prd, readme], ['目标用户', '适合谁', '受众', '客户', '用户'], 2)
    .find((item) => !item.includes('用户提供一个项目根目录'));
  const source = explicit || positioning || firstMeaningfulParagraph(readme);
  const audienceMatch = source.match(/面向([^，。；\n]+?)(?:的|，|。|$)/);
  if (audienceMatch?.[1]) return `${compactLine(audienceMatch[1])}相关负责人和实际使用者。`;
  return source && source !== MISSING_VALUE
    ? `${compactLine(source)}的目标用户、协作者或潜在客户。`
    : '需要快速理解并评估这个项目价值的访问者、协作者或潜在客户。';
}

function inferProblem({ readme, prd, features, positioning }) {
  const explicit = itemsFromSections([prd, readme], ['解决的问题', '问题', '痛点', '背景', '现状', '需求'], 3);
  if (explicit.length) return explicit;

  const namedFeatures = features.map((item) => compactLine(item)).filter(Boolean).slice(0, 4);
  if (namedFeatures.length >= 2) {
    return [
      `目标用户需要同时处理${namedFeatures.join('、')}等工作，缺少统一工具时容易出现信息分散和重复沟通。`,
      `外部访问者只看 README 或代码时，很难快速理解${compactLine(positioning)}的业务价值。`
    ];
  }

  return [
    '项目说明分散在 README、PRD、文档和代码结构中，外部访问者很难快速判断价值。',
    '缺少统一官网结构时，产品定位、使用路径、卖点和下一步行动容易表达不清。'
  ];
}

function inferSolution({ readme, prd, features }) {
  const explicit = itemsFromSections([prd, readme], ['产品方案', '解决方案', '方案', '核心流程', '使用路径'], 3);
  if (explicit.length) return explicit;

  const namedFeatures = features.map((item) => compactLine(item)).filter(Boolean).slice(0, 4);
  if (namedFeatures.length >= 2) {
    return [
      `把${namedFeatures.join('、')}整合到同一个产品工作流中，让用户不需要在多个工具之间来回切换。`,
      '用固定官网结构呈现目标用户、核心流程、卖点、Roadmap 和行动入口，帮助访问者快速判断是否值得体验。'
    ];
  }

  return [
    '把项目资料整理成固定官网字段，再按访问者视角组织成定位、问题、方案、卖点、展示和 Roadmap。',
    '生成可直接打开的 HTML 页面，同时保留内容草稿，方便继续编辑。'
  ];
}

function inferHighlights({ readme, prd, features }) {
  const explicit = itemsFromSections([prd, readme], ['核心卖点', '卖点', '亮点', '核心能力', '功能'], 5);
  const source = explicit.length ? explicit : features;
  return source
    .slice(0, 5)
    .map((item) => {
      const line = compactLine(item);
      return line.includes('：') ? line : `${line}：这是项目当前对外展示时最容易被理解的核心能力。`;
    })
    .filter(Boolean);
}

function buildProductContent({ readme, prd, agents, features }) {
  const all = `${readme}\n${prd}\n${agents}`;
  const isProjectSite = hasAny(all, ['项目官网', '官网生成', 'HTML 官网', '项目列表', 'html-anything', 'huashu-design']);
  const isOpenSourceRequired = hasAny(all, ['开源骨架', '开源项目', '不要重新造轮子', '不替代开源项目']);
  const positioning = firstMeaningfulParagraph(readme);

  const audience = isProjectSite
    ? '离职后用 AI/Codex 做了多个本地项目、需要把项目整理成可对外展示官网的个人开发者。'
    : inferAudience({ readme, prd, positioning });

  const problem = isProjectSite ? [
    '项目散落在本地目录里，别人只能看到代码或零散说明，看不懂项目到底解决什么问题。',
    '每个项目都手写官网太慢，重复整理卖点、截图、Roadmap 和体验入口会消耗大量时间。',
    '单纯让 AI 写 HTML 容易变成空模板，内容没有真实依据，视觉也容易只是换颜色。'
  ] : inferProblem({ readme, prd, features, positioning });

  const solution = isProjectSite ? [
    '读取项目根目录的 README、PRD、AGENTS、package 和文档，先生成一份有依据的官网内容稿。',
    '把内容注入 beautiful-html-templates 和 html-anything 的真实 HTML 骨架，再用 huashu-design 的风格方法做方向选择。',
    '为每个项目输出单独官网、项目列表入口、内容草稿和设计简报，让后续人工编辑或开源编辑器接手。'
  ] : inferSolution({ readme, prd, features });

  const defaultHighlights = isProjectSite ? [
    '真实内容提炼：从本地项目资料中提炼目标用户、痛点、方案和卖点，不再用空占位。',
    '开源骨架复用：优先接入 beautiful-html-templates、html-anything、huashu-design 和 frontend-slides，而不是自己造页面生成器。',
    '多风格输出：同一份内容可以生成 beautiful 模板官网、SaaS 落地页、编辑感官网、工业粗野主义等明显不同的 HTML。',
    '批量项目入口：多个项目可以统一生成列表页，每个项目保留自己的官网和风格版本。',
    '可编辑交付：输出 HTML、内容 JSON 和设计简报，方便用 Silex 或后续人工继续修改。'
  ] : inferHighlights({ readme, prd, features });

  const roadmap = isProjectSite ? {
    done: [
      '完成开源项目真实拉取、安装和运行验证。',
      '建立官网固定字段、内容草稿和多项目列表入口。',
      '完成 AGENTS、PRD、README、package.json 的真实内容提炼。',
      '接入 beautiful-html-templates 的完整 HTML 模板和 html-anything 的真实 example 骨架。',
      '建立硬测试，验证来源文件、空占位、模板结构保留和风格差异。'
    ],
    next: [
      '为每个项目补充真实产品体验链接、GitHub 链接和产品截图。',
      '接入 Silex 打开生成 HTML 的手动编辑流程。',
      '继续从 huashu-design 风格库扩展更多非换色的真实视觉方向。'
    ],
    later: [
      '把生成流程包装成可直接调用的 Skill。',
      '接入可视化编辑器，让非技术用户直接修改文案、图片和链接。'
    ]
  } : roadmapFromReadme(`${readme}\n${prd}`);

  return {
    audience,
    problem,
    solution,
    highlights: defaultHighlights.length ? defaultHighlights : ['项目定位清晰', '使用路径明确', '交付格式可编辑'],
    positioning: isProjectSite
      ? '一个把本地 AI 项目自动整理成可发布、可编辑、可对外展示官网的项目官网出版工具。'
      : positioning,
    roadmap,
    constraints: isOpenSourceRequired ? ['必须基于真实开源骨架改造，不允许只做换色模板。'] : []
  };
}

function roadmapFromReadme(markdown) {
  const todos = markdown
    .split('\n')
    .map((line) => line.match(/^\s*[-*]\s+(?:TODO|Roadmap|Next|计划|待办)[:：]?\s*(.+)$/i)?.[1]?.trim())
    .filter(Boolean);

  return {
    done: ['官网内容框架已提炼'],
    next: todos.length ? todos.slice(0, 4) : ['补充真实产品截图', '完善产品体验链接'],
    later: ['根据反馈扩展更多官网风格']
  };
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

async function githubFromGitConfig(projectRoot) {
  const config = await readText(path.join(projectRoot, '.git', 'config'));
  const match = config.match(/url\s*=\s*(.+)/);
  return match ? normalizeGithubRemote(match[1]) : '';
}

async function screenshotsFromProject(projectRoot) {
  const candidates = ['screenshots', 'public', 'assets', 'docs/images'];
  const images = [];

  for (const folder of candidates) {
    const full = path.join(projectRoot, folder);
    try {
      const info = await stat(full);
      if (!info.isDirectory()) continue;
      const entries = await readdir(full, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile() && /\.(png|jpe?g|webp|gif)$/i.test(entry.name)) {
          images.push(path.join(folder, entry.name));
        }
      }
    } catch {
      // no screenshots folder
    }
  }

  return images.slice(0, 6);
}

export async function extractProjectDraft({ projectRoot, demoUrl, githubUrl, style = 'saas' }) {
  const readme = await readText(path.join(projectRoot, 'README.md'));
  const prd = await readText(path.join(projectRoot, 'PRD.md'));
  const agents = await readText(path.join(projectRoot, 'AGENTS.md'));
  const sourceEntries = [
    await existingText(projectRoot, 'AGENTS.md'),
    await existingText(projectRoot, 'PRD.md'),
    await existingText(projectRoot, 'README.md'),
    await existingText(projectRoot, 'package.json')
  ].filter(Boolean);
  const pkg = await readJson(path.join(projectRoot, 'package.json'));
  const dirname = path.basename(projectRoot);
  const name = titleFromReadme(readme) || pkg.name || dirname;
  const features = featuresFromReadme(readme);
  const content = buildProductContent({ readme, prd, agents, features });

  return {
    name,
    slug: slugify(pkg.name || name),
    tagline: content.positioning || firstMeaningfulParagraph(readme),
    positioning: content.positioning,
    audience: content.audience,
    problem: content.problem,
    solution: content.solution,
    highlights: content.highlights,
    features,
    screenshots: await screenshotsFromProject(projectRoot),
    roadmap: content.roadmap,
    techStack: techStackFromPackage(pkg),
    links: {
      demo: demoUrl || demoFromReadme(readme) || MISSING_VALUE,
      github: githubUrl || await githubFromGitConfig(projectRoot) || MISSING_VALUE
    },
    sources: sourceEntries.map((entry) => entry.path),
    constraints: content.constraints,
    style: normalizeStyleId(style)
  };
}
