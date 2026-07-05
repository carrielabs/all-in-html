import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { extractProjectDraft } from '../src/extract.mjs';
import { extractProjectProfile, writeProjectProfile } from '../src/project-profile.mjs';
import { buildWebsiteContentFromProfile } from '../src/website-content.mjs';
import { OPEN_SOURCE_REPOS } from '../src/open-source.mjs';
import { localOpenSourceStyleInventory } from '../src/style-inventory.mjs';
import { beautifulTemplateClassificationSummary, buildStyleRegistry, defaultWebsiteVariantIds, htmlAnythingTemplateClassificationSummary, htmlAnythingTemplateClassifications, normalizeStyleId, variantFileName } from '../src/style-registry.mjs';
import { renderCatalogHtml } from '../src/render.mjs';
import { publishProjects } from '../src/publish.mjs';
import { auditOpenSourceTemplateReuse } from '../src/template-audit.mjs';
import { auditStaticVisualQuality } from '../src/visual-audit.mjs';
import { extractBrandStyle, writeBrandStyleProfile } from '../src/brand-style.mjs';
import { BEAUTIFUL_TEMPLATE_ADAPTERS, beautifulAdapterAuditSummary, beautifulAdapterReadySlugs, standardProjectFields } from '../src/beautiful-adapters.mjs';
import { renderOpenSourceVariant } from '../src/open-source-render.mjs';
import { ADAPTER_READY_TEMPLATE_IDS, TEMPLATE_SLOT_MAPS, buildPagePlansForProject } from '../src/template-slot-maps.mjs';
import { buildTemplateCapabilityInventory, buildTemplateSelection } from '../src/template-selection.mjs';

function countMatches(text, pattern) {
  return [...text.matchAll(pattern)].length;
}

function htmlFingerprint(html) {
  return {
    fontFamilies: [
      ...[...html.matchAll(/font-family:\s*([^;]+);/g)].map((match) => match[1]),
      ...[...html.matchAll(/font:\s*([^;]+);/g)].map((match) => match[1]),
      ...[...html.matchAll(/--(?:display|sans|mono):\s*([^;]+);/g)].map((match) => match[1]),
      ...[...html.matchAll(/family=([^"&]+)/g)].map((match) => decodeURIComponent(match[1].replaceAll('+', ' ')))
    ],
    classes: new Set([...html.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(/\s+/))),
    gridCount: countMatches(html, /display:\s*grid/g),
    sectionCount: countMatches(html, /<section\b/g),
    dataSource: html.match(/data-template-source="([^"]+)"/)?.[1],
    huashuStyle: html.match(/data-huashu-style="([^"]+)"/)?.[1]
  };
}

function hasAllClasses(fingerprint, classes) {
  return classes.every((className) => fingerprint.classes.has(className));
}

async function makeProject(files) {
  const root = await mkdtemp(path.join(tmpdir(), 'project-site-'));
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
  }
  return root;
}

test('extracts project basics from README, package.json, and git remote', async () => {
  const projectRoot = await makeProject({
    'README.md': '# FlowTennis\n\n面向网球培训机构的经营管理系统。\n\nDemo: https://demo.example.com\n\n## Features\n\n- 学员管理\n- 财务看板\n',
    'package.json': '{"name":"flowtennis","dependencies":{"next":"latest","react":"latest"}}',
    '.git/config': '[remote "origin"]\n\turl = git@github.com:user/flowtennis.git\n'
  });

  const draft = await extractProjectDraft({ projectRoot });

  assert.equal(draft.name, 'FlowTennis');
  assert.equal(draft.links.demo, 'https://demo.example.com');
  assert.equal(draft.links.github, 'https://github.com/user/flowtennis');
  assert.deepEqual(draft.techStack, ['Next.js', 'React']);
  assert.ok(draft.features.some((item) => item.includes('学员管理')));
});

test('marks missing required links as pending instead of inventing them', async () => {
  const projectRoot = await makeProject({
    'README.md': '# Quiet Tool\n\n一个本地效率工具。'
  });

  const draft = await extractProjectDraft({ projectRoot });

  assert.equal(draft.links.demo, '未配置');
  assert.equal(draft.links.github, '未配置');
});

test('extracts real website content from README, PRD, and AGENTS files', async () => {
  const projectRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n- 必须基于开源骨架改造，不允许重新造轮子。\n- 最终官网必须可对外销售。',
    'PRD.md': '# AI 项目官网生成器 PRD\n\n## 项目目标\n\n做一个面向个人 AI 项目的官网生成工具。用户提供一个项目根目录后，系统自动提炼项目信息，并生成一个可发布、可编辑、可展示的单页官网 HTML。\n\n## 开源项目使用方案\n\n第一版先用开源项目跑通“扫描项目 → 提炼内容 → 生成官网 → 手动编辑”的闭环。\n\n## 官网固定内容结构\n\n每个项目官网默认包含 Hero、Problem、Solution、Highlights、Screens、Features、Roadmap、Tech、CTA。\n\n## 从项目根目录提炼信息的规则\n\n按优先级读取 README.md、docs、package.json、app/pages/src/components/routes、截图、部署配置。\n',
    'README.md': '# AI 项目官网出版器 MVP\n\n这个工具是一个很薄的中间层，不替代开源项目。\n\n它负责：\n\n- 扫描本地项目根目录\n- 提炼官网字段草稿\n- 生成单项目官网 HTML\n- 生成项目列表入口\n- 输出给 `beautiful-html-templates`、`html-anything`、`huashu-design`、`frontend-slides` 继续加工的设计简报\n',
    'package.json': '{"name":"project-site-publisher"}',
    '.git/config': '[remote "origin"]\n\turl = https://github.com/user/project-site-publisher.git\n'
  });

  const draft = await extractProjectDraft({ projectRoot, demoUrl: 'https://demo.example.com' });

  assert.equal(draft.name, 'AI 项目官网出版器 MVP');
  assert.ok(draft.sources.some((source) => source.endsWith('AGENTS.md')));
  assert.ok(draft.sources.some((source) => source.endsWith('PRD.md')));
  assert.match(draft.audience, /离职后|个人 AI 项目|项目列表/);
  assert.ok(draft.problem.every((item) => !/待补充|这里补充/.test(item)));
  assert.ok(draft.solution.every((item) => !/待补充|这里补充/.test(item)));
  assert.ok(draft.highlights.length >= 4);
  assert.match(draft.positioning, /项目官网|可发布|可编辑/);
});

test('extracts domain-specific content for ordinary business projects', async () => {
  const projectRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n- 官网文案必须面向网球馆老板和教务，不要写成技术说明。',
    'PRD.md': '# FlowTennis PRD\n\n## 目标用户\n\n- 网球培训机构老板\n- 教务老师和财务人员\n\n## 解决的问题\n\n- 学员信息、排课、课包和财务核销分散在表格和微信群里，老板很难看到真实经营情况。\n- 教务需要反复核对剩余课时、教练安排和到课记录，容易出现漏核销和重复沟通。\n\n## 产品方案\n\n- 用一个后台统一管理学员、排课、课包、财务核销和经营看板。\n- 老板打开看板就能看到收入、消课、正式学员和教练工作量。\n\n## Roadmap\n\n- Next: 接入教练移动端确认上课。\n- Next: 增加分校区经营日报。\n',
    'README.md': '# FlowTennis\n\n面向网球培训机构的经营管理系统。\n\n## 功能\n\n- 学员管理\n- 智能排课\n- 课包核销\n- 财务看板\n',
    'package.json': '{"name":"flowtennis","dependencies":{"react":"latest","vite":"latest"}}'
  });

  const draft = await extractProjectDraft({ projectRoot });

  assert.match(draft.audience, /网球培训机构老板|教务|财务/);
  assert.match(draft.problem.join(' '), /学员信息|排课|课包|财务核销|经营情况/);
  assert.match(draft.solution.join(' '), /统一管理学员|经营看板|老板打开看板/);
  assert.match(draft.highlights.join(' '), /学员管理|智能排课|课包核销|财务看板/);
  assert.match(draft.roadmap.next.join(' '), /教练移动端|分校区经营日报/);
  assert.deepEqual(draft.techStack, ['React', 'Vite']);
});

test('extracts a grounded project profile from docs, CLAUDE, app routes, components, package, and screenshots', async () => {
  const projectRoot = await makeProject({
    'README.md': '# CourtOps\n\n面向连锁球馆店长的场地运营工作台。\n\n体验：https://courtops.example.com\n\n- 场地预约\n- 会员权益\n',
    'PRD.md': '# CourtOps PRD\n\n## 目标用户\n\n- 连锁球馆店长\n- 前台排班人员\n\n## 解决的问题\n\n- 场地预约、会员权益和临时锁场分散在不同表格，前台容易重复占用场地。\n\n## 产品方案\n\n- 用统一日历管理预约、锁场和会员权益核验。\n\n## Roadmap\n\n- Done: 完成预约日历。\n- Next: 增加会员到店核验。\n',
    'CLAUDE.md': '# 协作规则\n\n- 官网必须突出店长和前台的日常使用路径。',
    'docs/operations.md': '# 运营说明\n\n## 核心卖点\n\n- 冲突预警：保存预约前检查同一场地同一时间是否已被占用。\n- 到店核验：前台扫码后确认会员权益和剩余次数。\n\n## 产品使用路径\n\n- 店长创建场地和营业时间。\n- 前台在预约日历里选择空闲时段。\n- 到店时扫码核验会员权益。\n',
    'src/app/page.tsx': 'export default function Dashboard(){ return <main>预约日历 会员核验 经营概览</main> }',
    'src/routes/bookings.ts': 'export const route = "/bookings";',
    'src/components/ConflictWarning.tsx': 'export function ConflictWarning(){ return null }',
    'public/assets/screenshots/calendar.png': 'fake image bytes',
    'package.json': JSON.stringify({
      name: 'courtops',
      description: '连锁球馆预约和会员权益核验工具',
      dependencies: { next: 'latest', react: 'latest', typescript: 'latest' }
    }),
    '.git/config': '[remote "origin"]\n\turl = https://github.com/acme/courtops.git\n'
  });

  const profile = await extractProjectProfile({ projectRoot });

  assert.equal(profile.name, 'CourtOps');
  assert.match(profile.tagline, /连锁球馆店长|场地运营工作台|会员权益核验/);
  assert.match(profile.targetUsers.join(' '), /连锁球馆店长|前台排班人员/);
  assert.match(profile.problems.join(' '), /重复占用场地|场地预约|会员权益/);
  assert.match(profile.solution.join(' '), /统一日历|预约|锁场|会员权益核验/);
  assert.match(profile.sellingPoints.map((item) => `${item.title} ${item.description}`).join(' '), /冲突预警|到店核验/);
  assert.ok(profile.sellingPoints.every((item) => item.sources.length > 0));
  assert.match(profile.modules.join(' '), /预约日历|会员核验|经营概览|ConflictWarning|bookings/);
  assert.match(profile.userJourney.join(' '), /创建场地|预约日历|扫码核验/);
  assert.match(profile.roadmap.done.join(' '), /预约日历/);
  assert.match(profile.roadmap.next.join(' '), /会员到店核验/);
  assert.deepEqual(profile.techStack, ['Next.js', 'React', 'TypeScript']);
  assert.equal(profile.links.demo, 'https://courtops.example.com');
  assert.equal(profile.links.github, 'https://github.com/acme/courtops');
  assert.deepEqual(profile.screenshots.map((item) => item.path), ['public/assets/screenshots/calendar.png']);
  assert.ok(profile.sources.includes('CLAUDE.md'));
  assert.ok(profile.sources.includes('docs/operations.md'));
  assert.ok(profile.sources.includes('src/app/page.tsx'));
  assert.ok(profile.sources.includes('src/routes/bookings.ts'));
  assert.ok(profile.sources.includes('src/components/ConflictWarning.tsx'));
});

test('omits unknown optional project profile fields instead of writing placeholders', async () => {
  const projectRoot = await makeProject({
    'README.md': '# Local Parser\n\n面向开发者的日志解析 CLI。\n\n- 读取日志文件\n- 输出错误摘要\n',
    'package.json': '{"name":"local-parser","bin":{"local-parser":"cli.js"}}'
  });

  const profile = await extractProjectProfile({ projectRoot });
  const serialized = JSON.stringify(profile);

  assert.equal(profile.name, 'Local Parser');
  assert.equal(Object.hasOwn(profile.links || {}, 'demo'), false);
  assert.equal(Object.hasOwn(profile.links || {}, 'github'), false);
  assert.equal(Object.hasOwn(profile, 'screenshots'), false);
  assert.doesNotMatch(serialized, /未配置|待补充|这里补充|demo\.example\.com|github\.com\/your-name/);
  assert.ok(profile.sellingPoints.length >= 2);
});

test('converts project-profile.json into professional website-content.json sections', () => {
  const content = buildWebsiteContentFromProfile({
    name: 'CourtOps',
    slug: 'courtops',
    tagline: '面向连锁球馆店长的场地运营工作台。',
    targetUsers: ['连锁球馆店长', '前台排班人员'],
    problems: [
      '场地预约、会员权益和临时锁场分散在不同表格，前台容易重复占用场地。',
      '店长很难快速看到当天预约、冲突和会员到店情况。'
    ],
    solution: [
      '用统一日历管理预约、锁场和会员权益核验。',
      '前台在一个工作台完成预约、扫码核验和冲突检查。'
    ],
    sellingPoints: [
      { title: '冲突预警', description: '保存预约前检查同一场地同一时间是否已被占用。' },
      { title: '到店核验', description: '前台扫码后确认会员权益和剩余次数。' },
      { title: '运营总览', description: '店长快速查看预约、锁场和会员使用情况。' }
    ],
    modules: ['预约日历', '会员核验', '经营概览'],
    userJourney: ['店长创建场地和营业时间。', '前台在预约日历里选择空闲时段。', '到店时扫码核验会员权益。'],
    roadmap: {
      done: ['完成预约日历'],
      next: ['增加会员到店核验'],
      later: ['扩展多门店经营分析']
    },
    links: {},
    screenshots: []
  });

  const requiredSections = ['hero', 'problem', 'solution', 'highlights', 'features', 'productFlow', 'screens', 'roadmap', 'cta'];
  for (const section of requiredSections) {
    assert.ok(content.sections[section], `${section} should exist`);
    assert.ok(content.sections[section].displayType, `${section} should have displayType`);
  }
  assert.equal(content.contentModel, 'website-content');
  assert.equal(content.sections.highlights.items.length >= 3, true);
  assert.equal(content.sections.screens.displayType, 'module-map');
  assert.equal(content.sections.hero.actions.some((action) => /体验|GitHub/.test(action.label)), false);
  assert.equal(content.sections.cta.actions.some((action) => /体验|GitHub/.test(action.label)), false);
  assert.doesNotMatch(JSON.stringify(content), /待补充|未配置|这里补充|产品截图待补充|可信度来源|README|PRD|AGENTS/);
  assert.match(JSON.stringify(content), /冲突预警|到店核验|运营总览/);
});

test('turns weak project-profile extraction into visitor-facing website copy', () => {
  const content = buildWebsiteContentFromProfile({
    name: 'AI 项目官网出版器 MVP',
    slug: 'project-site-publisher',
    tagline: '这个工具是一个很薄的中间层，不替代开源项目。',
    problems: ['目标用户是谁', '原来的问题是什么', 'README 中的背景介绍'],
    solution: ['原则：不从零造轮子。第一版先用开源项目跑通“扫描项目 → 提炼内容 → 生成官网 → 手动编辑”的闭环。'],
    sellingPoints: [
      { title: '卖点标题', description: '一句话解释' },
      { title: '对用户的实际价值', description: '优先选择用户能直接感知的能力' }
    ],
    modules: ['扫描本地项目根目录', '提炼官网字段草稿']
  });
  const serialized = JSON.stringify(content);
  const heroText = `${content.sections.hero.title} ${content.sections.hero.subtitle} ${content.sections.hero.summary}`;

  assert.equal(content.sections.hero.eyebrow, '个人 AI 项目开发者');
  assert.match(heroText, /个人 AI 项目|独立开发者/);
  assert.match(heroText, /看不懂|说不清|手写官网|空模板/);
  assert.match(heroText, /可展示|可销售|可编辑|HTML 官网/);
  assert.match(serialized, /项目价值说不清|手写官网成本高|容易变成空模板/);
  assert.deepEqual(content.sections.solution.items.map((item) => item.title), [
    '读取项目资料',
    '提炼项目价值',
    '选择官网风格',
    '生成官网页面',
    '继续编辑交付'
  ]);
  assert.equal(content.sections.productFlow.items.length, 5);
  assert.equal(content.sections.highlights.items.length >= 3, true);
  assert.ok(content.sections.highlights.items.every((item) => /省|减少|避免|快速|对外|继续|统一|可信/.test(item.value)));
  assert.equal(content.sections.cta.actions.some((action) => /产品体验|GitHub/.test(action.label)), false);
  assert.match(serialized, /查看项目列表|下载 HTML/);
  assert.doesNotMatch(serialized, /目标用户是谁|原来的问题是什么|README|PRD|AGENTS|卖点标题|一句话解释|未配置|待补充|这里补充/);
});

test('writes project-profile.json and website-content.json using Repomix as the repository context packer', async () => {
  const projectRoot = await makeProject({
    'README.md': '# ApiLens\n\n面向后端开发者的 API 变更检查工具。\n\n- OpenAPI 差异检查\n- 破坏性变更摘要\n',
    'package.json': '{"name":"api-lens","dependencies":{"hono":"latest"}}'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'project-profile-out-'));

  const outputFile = await writeProjectProfile({ projectRoot, outDir });
  const profile = JSON.parse(await readFile(outputFile, 'utf8'));
  const files = await readdir(outDir);
  const websiteContent = JSON.parse(await readFile(path.join(outDir, 'website-content.json'), 'utf8'));
  const source = await readFile(path.join(process.cwd(), 'src/project-profile.mjs'), 'utf8');

  assert.equal(path.basename(outputFile), 'project-profile.json');
  assert.deepEqual(files.sort(), ['brand-style.json', 'project-profile.json', 'website-content.json']);
  assert.equal(profile.name, 'ApiLens');
  assert.equal(websiteContent.contentModel, 'website-content');
  assert.ok(websiteContent.sections.hero.displayType);
  assert.ok(websiteContent.sections.highlights.items.length >= 3);
  assert.equal(profile.evidence.contextPacker, 'repomix');
  assert.match(source, /npx[\s\S]*repomix|repomix[\s\S]*--style/);
  assert.doesNotMatch(source, /function walk|readdir\(.*recursive|walkTextFiles/);
});

test('extracts brand visual DNA from local CSS, Tailwind config, components, and assets', async () => {
  const projectRoot = await makeProject({
    'README.md': '# FlowTennis\n\n面向网球培训机构的经营管理系统。',
    'package.json': '{"name":"flowtennis"}',
    'src/styles/theme.css': ':root { --clay: #8f4b2e; --court: #2f6f4e; --surface: #fff8ef; --ink: #201713; --border: #d6b79b; --radius-lg: 14px; } .btn-primary { background: var(--clay); color: #fff8ef; border-radius: 14px; } .card { background: #fffaf4; border: 1px solid var(--border); } body { font-family: Inter, sans-serif; }',
    'tailwind.config.js': 'export default { theme: { extend: { colors: { clay: "#8f4b2e", court: "#2f6f4e", chalk: "#fff8ef" }, borderRadius: { xl: "14px" } } } }',
    'src/components/Dashboard.jsx': 'export function Dashboard(){ return <main className="min-h-screen bg-chalk text-stone-950"><button className="btn-primary rounded-xl shadow-sm">排课</button><section className="card grid gap-4">红土球场 经营看板</section></main> }',
    'public/favicon.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#8f4b2e"/><circle cx="16" cy="16" r="8" fill="#d9f46f"/></svg>'
  });

  const brandStyle = await extractBrandStyle({ projectRoot });

  assert.equal(brandStyle.sourceType, 'mixed');
  assert.equal(brandStyle.primaryColor, '#8f4b2e');
  assert.equal(brandStyle.secondaryColor, '#2f6f4e');
  assert.equal(brandStyle.backgroundColor, '#fff8ef');
  assert.equal(brandStyle.surfaceColor, '#fffaf4');
  assert.equal(brandStyle.textColor, '#201713');
  assert.equal(brandStyle.borderColor, '#d6b79b');
  assert.equal(brandStyle.radiusScale, 'soft');
  assert.match(brandStyle.typographyMood, /clean|sans/i);
  assert.match(brandStyle.layoutDensity, /dashboard|dense|medium/i);
  assert.match(brandStyle.componentStyle, /card|button|rounded/i);
  assert.match(brandStyle.visualMood, /clay|court|sport|operational/i);
  assert.equal(brandStyle.confidence, 'high');
  assert.ok(brandStyle.evidence.some((item) => item.source.includes('theme.css') && item.value === '#8f4b2e'));
  assert.ok(brandStyle.evidence.some((item) => item.source.includes('tailwind.config.js')));
});

test('marks weak brand evidence as low confidence instead of inventing colors', async () => {
  const projectRoot = await makeProject({
    'README.md': '# Plain CLI\n\n一个日志解析工具。',
    'package.json': '{"name":"plain-cli"}'
  });

  const brandStyle = await extractBrandStyle({ projectRoot });

  assert.equal(brandStyle.sourceType, 'css');
  assert.equal(brandStyle.confidence, 'low');
  assert.equal(brandStyle.primaryColor, '');
  assert.ok(brandStyle.evidence.some((item) => /品牌资产不足/.test(item.note)));
});

test('writes brand-style.json beside profile output', async () => {
  const projectRoot = await makeProject({
    'README.md': '# ClayOps\n\n面向场馆的运营工具。',
    'package.json': '{"name":"clay-ops"}',
    'src/app.css': ':root { --primary: #8f4b2e; --secondary: #2f6f4e; --background: #fff8ef; }'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'brand-style-out-'));

  const outputFile = await writeBrandStyleProfile({ projectRoot, outDir });
  const brandStyle = JSON.parse(await readFile(outputFile, 'utf8'));

  assert.equal(path.basename(outputFile), 'brand-style.json');
  assert.equal(brandStyle.primaryColor, '#8f4b2e');
  assert.equal(brandStyle.sourceType, 'css');
});

test('template capability inventory exposes visual matching fields and adapter status', () => {
  const inventory = buildTemplateCapabilityInventory();

  assert.ok(inventory.length > 50);
  for (const item of inventory) {
    assert.ok(item.visualMood.length > 0, `${item.id} missing visualMood`);
    assert.ok(item.colorMood.length > 0, `${item.id} missing colorMood`);
    assert.ok(item.layoutDensity, `${item.id} missing layoutDensity`);
    assert.ok(item.typographyMood.length > 0, `${item.id} missing typographyMood`);
    assert.ok(item.deliveryType, `${item.id} missing deliveryType`);
    assert.ok(item.contentCapacity, `${item.id} missing contentCapacity`);
    assert.ok(Array.isArray(item.bestFor), `${item.id} missing bestFor`);
    assert.ok(item.adapterStatus, `${item.id} missing adapterStatus`);
  }
  assert.equal(inventory.find((item) => item.id === 'beautiful-blue-professional')?.adapterStatus, 'adapter-ready');
  assert.equal(inventory.find((item) => item.id === 'beautiful-vellum')?.adapterStatus, 'inventory-preview');
});

test('selects templates from brand DNA and rejects non-ready beautiful templates as primary', () => {
  const selection = buildTemplateSelection({
    projectProfile: {
      name: 'ClayOps',
      slug: 'clay-ops',
      tagline: '面向红土网球场馆的运营看板',
      targetUsers: ['网球培训机构老板', '教务和财务人员'],
      problems: ['排课、课包、财务分散，老板看不到真实经营情况。'],
      solution: ['用统一后台管理学员、排课、课包和经营看板。'],
      modules: ['经营看板', '课包核销', '排课日历'],
      roadmap: { done: ['完成经营看板'], next: ['接入分校区日报'], later: ['加入数据图表'] },
      screenshots: [{ path: 'public/screen.png' }]
    },
    websiteContent: {
      contentModel: 'website-content',
      sections: {
        hero: { summary: '统一经营看板' },
        highlights: { items: [{ title: '经营数据', body: '老板实时看收入和消课' }, { title: '课包核销', body: '减少漏核销' }, { title: '教练协作', body: '统一确认上课' }] },
        productFlow: { items: ['老板看经营数据', '教务排课', '财务核销'] },
        screens: { items: [{ title: '经营看板' }] },
        roadmap: { groups: [{ title: '近期', items: ['数据图表'] }] }
      }
    },
    brandStyle: {
      confidence: 'high',
      primaryColor: '#8f4b2e',
      secondaryColor: '#2f6f4e',
      backgroundColor: '#fff8ef',
      visualMood: 'clay, court sport, operational',
      layoutDensity: 'dashboard-dense',
      typographyMood: 'clean sans'
    }
  });

  assert.equal(selection.projectSlug, 'clay-ops');
  assert.ok(selection.primaryTemplate);
  assert.notEqual(selection.primaryTemplate.id, 'beautiful-blue-professional');
  assert.equal(selection.primaryTemplate.adapterStatus, 'adapter-ready');
  assert.ok(selection.alternativeTemplates.length >= 2);
  assert.ok(selection.alternativeTemplates.every((item) => item.id !== selection.primaryTemplate.id));
  assert.ok(selection.rejectedTemplates.some((item) => item.id === 'beautiful-vellum' && /adapter-ready/.test(item.reason)));
  assert.match(selection.reason, /品牌色|视觉气质|内容密度|adapter-ready/);
  assert.ok(selection.confidence >= 0.5);
  assert.equal(selection.needsManualChoice, false);
});

test('extracts colors from HTML style blocks without parsing full HTML as CSS', async () => {
  const projectRoot = await makeProject({
    'README.md': '# Html Product\n\n一个已有静态产品页。',
    'package.json': '{"name":"html-product"}',
    'public/index.html': '<!doctype html><html><head><style>:root { --brand: #315f9f; --background: #f7fbff; } .card { background: #ffffff; border-color: #d7e3f1; }</style></head><body><main class="card">Product</main></body></html>'
  });

  const brandStyle = await extractBrandStyle({ projectRoot });

  assert.equal(brandStyle.primaryColor, '#315f9f');
  assert.equal(brandStyle.backgroundColor, '#f7fbff');
  assert.equal(brandStyle.surfaceColor, '#ffffff');
});

test('publishes project pages and a catalog entry page', async () => {
  const projectRoot = await makeProject({
    'README.md': '# FlowTennis\n\n面向网球培训机构的经营管理系统。\n\nDemo: https://demo.example.com',
    'package.json': '{"name":"flowtennis"}',
    '.git/config': '[remote "origin"]\n\turl = https://github.com/user/flowtennis.git\n'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'project-site-out-'));

  const result = await publishProjects({
    projects: [{ root: projectRoot, style: 'saas' }],
    outDir
  });

  assert.equal(result.projects.length, 1);
  const projectHtml = await readFile(path.join(outDir, 'flowtennis', 'index.html'), 'utf8');
  const projectDraft = await readFile(path.join(outDir, 'flowtennis', 'project.json'), 'utf8');
  const websiteContent = JSON.parse(await readFile(path.join(outDir, 'flowtennis', 'website-content.json'), 'utf8'));
  const brandStyle = JSON.parse(await readFile(path.join(outDir, 'flowtennis', 'brand-style.json'), 'utf8'));
  const designBrief = await readFile(path.join(outDir, 'flowtennis', 'design-brief.md'), 'utf8');
  const editGuide = await readFile(path.join(outDir, 'flowtennis', 'edit-guide.md'), 'utf8');
  const silexHandoff = JSON.parse(await readFile(path.join(outDir, 'flowtennis', 'silex-handoff.json'), 'utf8'));
  const qualityAudit = await readFile(path.join(outDir, 'flowtennis', 'quality-audit.md'), 'utf8');
  const copiedBeautifulTemplate = await readFile(path.join(outDir, 'flowtennis', 'template-assets', 'neo-grid-bold', 'template.html'), 'utf8');
  const copiedBeautifulRuntime = await readFile(path.join(outDir, 'flowtennis', 'template-assets', 'neo-grid-bold', 'deck-stage.js'), 'utf8');
  const variantFiles = await readdir(path.join(outDir, 'flowtennis', 'variants'));
  const catalogHtml = await readFile(path.join(outDir, 'index.html'), 'utf8');

  assert.match(projectHtml, /FlowTennis/);
  assert.match(projectDraft, /"name": "FlowTennis"/);
  assert.equal(websiteContent.contentModel, 'website-content');
  assert.ok(['css', 'mixed', 'screenshot', 'url'].includes(brandStyle.sourceType));
  assert.ok(['low', 'medium', 'high'].includes(brandStyle.confidence));
  assert.ok(Array.isArray(brandStyle.evidence));
  assert.ok(websiteContent.sections.hero.displayType);
  assert.ok(websiteContent.sections.productFlow.displayType);
  assert.doesNotMatch(JSON.stringify(websiteContent), /待补充|未配置|这里补充|可信度来源|README|PRD|AGENTS/);
  assert.match(designBrief, /huashu-design/);
  assert.match(designBrief, /html-anything/);
  assert.match(designBrief, /beautiful-html-templates/);
  assert.doesNotMatch(designBrief, /open-design：\d+ 套 design-system token/);
  assert.match(designBrief, /当前真实开源接入/);
  assert.match(designBrief, /本地可用风格库存登记/);
  assert.match(designBrief, /beautiful-html-templates：\d+ 个模板风格/);
  assert.match(designBrief, /默认官网候选数量：\d+/);
  assert.match(designBrief, /deck-site/);
  assert.match(designBrief, /poster-site/);
  assert.match(designBrief, /huashu-design：网页风格 20 个，PPT 风格 20 个/);
  assert.match(designBrief, /VvvebJs：已 clone，但当前 Node\/Python 环境下受旧 `node-sass` 影响，暂降级为备选/);
  assert.match(editGuide, /Silex 已完成本地 build 验证/);
  assert.match(editGuide, /vendor\/Silex\/dist\/client\/index.html/);
  assert.match(editGuide, /silex-handoff\.json/);
  assert.match(editGuide, /当前阶段还没有完成“自动把本项目 HTML 导入 Silex 并回写”的闭环/);
  assert.doesNotMatch(editGuide, /已经支持拖拽编辑|拖拽编辑已完成|自动导入 Silex 已完成/);
  assert.equal(silexHandoff.status, 'manual-handoff-ready');
  assert.equal(silexHandoff.editor.localEntry, 'vendor/Silex/dist/client/index.html');
  assert.equal(silexHandoff.editor.automaticImportRoundtrip, 'not-run');
  assert.ok(silexHandoff.editableFiles.includes('index.html'));
  assert.ok(silexHandoff.editableFiles.filter((file) => file.startsWith('variants/beautiful-')).length >= 34);
  assert.match(qualityAudit, /已通过的文件级验收/);
  assert.match(qualityAudit, /默认官网候选数量：\d+/);
  assert.match(qualityAudit, /deck-site/);
  assert.match(qualityAudit, /poster-site/);
  assert.match(qualityAudit, /beautiful adapter-ready：\d+/);
  assert.match(qualityAudit, /库存预览模板只表示保留真实开源模板结构和来源/);
  assert.match(qualityAudit, /Beautiful Adapter Audit/);
  assert.match(qualityAudit, /原模板 hover/);
  assert.match(qualityAudit, /中文适配/);
  assert.match(qualityAudit, /模板复用审计/);
  assert.match(qualityAudit, /静态视觉质量审计/);
  assert.match(qualityAudit, /浏览器视觉验收未执行/);
  assert.match(copiedBeautifulTemplate, /Neo-Grid Bold/);
  assert.match(copiedBeautifulRuntime, /customElements|deck-stage/);
  assert.doesNotMatch(qualityAudit, /视觉验收已完成|截图对比已完成|Silex 自动导入.*已完成/);
  assert.ok(variantFiles.length >= 34);
  assert.match(catalogHtml, /FlowTennis/);
  assert.match(catalogHtml, /flowtennis\/index\.html/);
});

test('publishes multiple projects with independent content, style, and audit files', async () => {
  const flowRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n官网文案必须面向网球馆老板。',
    'PRD.md': '# FlowTennis PRD\n\n## 目标用户\n\n- 网球培训机构老板\n\n## 解决的问题\n\n- 学员、排课、课包和财务数据分散，老板看不到真实经营情况。\n\n## 产品方案\n\n- 用统一后台管理学员、排课、课包和经营看板。\n',
    'README.md': '# FlowTennis\n\n面向网球培训机构的经营管理系统。\n\n- 学员管理\n- 智能排课\n- 课包核销\n- 财务看板\n',
    'package.json': '{"name":"flowtennis","dependencies":{"react":"latest","vite":"latest"}}'
  });
  const noteRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n官网文案必须面向内容创作者。',
    'PRD.md': '# QuietNotes PRD\n\n## 目标用户\n\n- 内容创作者和独立研究者\n\n## 解决的问题\n\n- 灵感、资料和草稿散落在多个工具里，写作时很难还原上下文。\n\n## 产品方案\n\n- 用本地优先的笔记工作台组织资料、卡片和发布草稿。\n',
    'README.md': '# QuietNotes\n\n面向内容创作者的本地优先写作和资料整理工具。\n\n- 资料收集\n- 卡片整理\n- 草稿编辑\n- 发布清单\n',
    'package.json': '{"name":"quiet-notes","dependencies":{"vue":"latest","vite":"latest"}}'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'project-site-out-'));

  const result = await publishProjects({
    projects: [
      { root: flowRoot, style: 'saas', demoUrl: 'https://flow.local/app' },
      { root: noteRoot, style: 'editorial', demoUrl: 'https://notes.local/app' }
    ],
    outDir
  });

  assert.equal(result.projects.length, 2);
  const catalogHtml = await readFile(path.join(outDir, 'index.html'), 'utf8');
  const flowHtml = await readFile(path.join(outDir, 'flowtennis', 'index.html'), 'utf8');
  const noteHtml = await readFile(path.join(outDir, 'quiet-notes', 'index.html'), 'utf8');
  const flowAudit = await readFile(path.join(outDir, 'flowtennis', 'quality-audit.md'), 'utf8');
  const noteAudit = await readFile(path.join(outDir, 'quiet-notes', 'quality-audit.md'), 'utf8');
  const flowHandoff = JSON.parse(await readFile(path.join(outDir, 'flowtennis', 'silex-handoff.json'), 'utf8'));
  const noteHandoff = JSON.parse(await readFile(path.join(outDir, 'quiet-notes', 'silex-handoff.json'), 'utf8'));
  const flowVariants = await readdir(path.join(outDir, 'flowtennis', 'variants'));
  const noteVariants = await readdir(path.join(outDir, 'quiet-notes', 'variants'));

  assert.match(catalogHtml, /FlowTennis/);
  assert.match(catalogHtml, /QuietNotes/);
  assert.match(catalogHtml, /flowtennis\/index\.html/);
  assert.match(catalogHtml, /quiet-notes\/index\.html/);
  assert.match(flowHtml, /网球培训机构|学员管理|经营看板/);
  assert.match(noteHtml, /内容创作者|资料|草稿/);
  assert.doesNotMatch(flowHtml, /data-generator-fallback="no-default-website-template"/);
  assert.doesNotMatch(noteHtml, /data-generator-fallback="no-default-website-template"/);
  assert.ok(flowVariants.length >= 34);
  assert.ok(noteVariants.length >= 34);
  assert.match(flowAudit, /模板复用审计/);
  assert.match(noteAudit, /模板复用审计/);
  assert.equal(flowHandoff.status, 'manual-handoff-ready');
  assert.equal(noteHandoff.status, 'manual-handoff-ready');
  assert.doesNotMatch(`${catalogHtml}\n${flowHtml}\n${noteHtml}`, /待补充|demo\.example\.com|github\.com\/your-name|这里补充/);
});

test('publishes real content while keeping beautiful deck-site and poster-site templates as candidates', async () => {
  const projectRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n必须基于开源骨架完善，不允许自己重新造一个假的换色模板。',
    'PRD.md': '# AI 项目官网生成器 PRD\n\n## 项目目标\n\n做一个面向个人 AI 项目的官网生成工具。用户提供一个项目根目录后，系统自动提炼项目信息，并生成一个可发布、可编辑、可展示的单页官网 HTML。\n\n## 第一阶段范围\n\n必须支持从项目根目录提炼内容、生成单页 HTML 官网、首页展示产品体验链接、首页展示 GitHub 链接、不同项目可以选择不同视觉风格、生成后的 HTML 可以手动编辑。\n\n## 开源项目使用方案\n\n优先使用 beautiful-html-templates 和 html-anything 的真实 HTML 骨架，使用 huashu-design 做视觉方向，登记 frontend-slides 的发布页能力。\n',
    'README.md': '# AI 项目官网出版器 MVP\n\n这个工具是一个很薄的中间层，不替代开源项目。\n\n它负责：\n\n- 扫描本地项目根目录\n- 提炼官网字段草稿\n- 生成单项目官网 HTML\n- 生成项目列表入口\n- 输出给 `beautiful-html-templates`、`html-anything`、`huashu-design`、`frontend-slides` 继续加工的设计简报\n',
    'package.json': '{"name":"project-site-publisher"}',
    '.git/config': '[remote "origin"]\n\turl = https://github.com/user/project-site-publisher.git\n'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'project-site-out-'));

  await publishProjects({
    projects: [{ root: projectRoot, style: 'saas', demoUrl: 'https://demo.example.com' }],
    outDir
  });

  const base = path.join(outDir, 'project-site-publisher');
  const projectHtml = await readFile(path.join(base, 'index.html'), 'utf8');
  const variantFiles = await readdir(path.join(base, 'variants'));

  assert.doesNotMatch(projectHtml, /待补充|这里补充|产品截图待补充|Image Placeholder|Filebase|Quartz|Q\. ALBRECHT|Issue 04 ships/);
  assert.doesNotMatch(projectHtml, /letter-spacing:\s*-\d*\.?\d+(?:em|rem|px|%)/i);
  assert.match(projectHtml, /产品体验/);
  assert.match(projectHtml, /GitHub/);
  assert.match(projectHtml, /项目官网|官网生成|官网出版/);
  assert.doesNotMatch(projectHtml, /data-generator-fallback="no-default-website-template"/);
  assert.ok(variantFiles.filter((file) => file.startsWith('beautiful-')).length >= 34);
});

test('beautiful adapters use reusable short project fields instead of long PRD content', () => {
  const fields = standardProjectFields({
    name: 'AI 项目官网出版器 MVP 超长项目名也不能把海报标题撑爆',
    positioning: '这是一个非常长的项目定位说明，来自 PRD 和 README，不能原封不动塞进 deck 或 poster 的固定版式里，否则会出现中文挤压变形和横向溢出。',
    audience: '个人 AI 项目开发者、独立开发者、需要把项目变成可展示官网的人',
    problem: [
      '项目资料散落在 README、PRD、AGENTS 和截图里，很难快速提炼成对外可读的官网内容。',
      '手写官网成本高，而且多轮 AI 生成容易变成没有真实开源模板骨架的假页面。',
      '不同项目内容长度不同，不能每次都重新人工适配 34 个模板。'
    ],
    highlights: [
      '真实模板复用：完整保留开源模板结构、class、JS 和资源目录。',
      '短字段注入：先把项目内容压缩成标准字段，再交给模板 adapter。',
      '验收门禁：连续两次同一错误直接停止汇报。'
    ],
    roadmap: {
      done: ['跑通本地项目内容提炼'],
      next: ['接入 34 个 beautiful 模板 adapter'],
      later: ['把更多开源风格做成可复用库存']
    },
    links: {
      demo: 'https://demo.example.com',
      github: 'https://github.com/user/project'
    }
  });

  assert.ok(beautifulAdapterReadySlugs().length >= 5);
  assert.equal(Object.keys(BEAUTIFUL_TEMPLATE_ADAPTERS).includes('blue-professional'), true);
  assert.equal(Object.keys(BEAUTIFUL_TEMPLATE_ADAPTERS).includes('studio'), true);
  assert.equal(Object.keys(BEAUTIFUL_TEMPLATE_ADAPTERS).includes('neo-grid-bold'), true);
  assert.ok(fields.projectName.length <= 24);
  assert.ok(fields.tagline.length <= 52);
  assert.ok(fields.audience.length <= 42);
  assert.equal(fields.problems.length, 3);
  assert.equal(fields.sellingPoints.length, 3);
  assert.equal(fields.roadmap.length, 3);
  assert.ok(fields.problems.every((item) => item.length <= 46));
  assert.ok(fields.sellingPoints.every((item) => item.title.length <= 16 && item.body.length <= 42));
});

test('beautiful adapter output preserves native runtime and avoids universal deck fallback', () => {
  const project = {
    contentModel: 'website-content',
    name: 'AI 项目官网出版器 MVP',
    slug: 'project-site-publisher',
    sections: {
      hero: {
        eyebrow: '个人 AI 项目开发者',
        subtitle: '把本地项目资料提炼成真实可交付官网',
        summary: '扫描 README、PRD、AGENTS，并把内容注入真实开源模板。',
        actions: [
          { kind: 'primary', label: '产品体验', href: 'https://demo.local' },
          { kind: 'secondary', label: 'GitHub', href: 'https://github.com/user/project' }
        ]
      },
      problem: { items: ['项目价值说不清', '手写官网成本高', 'AI 容易生成假模板'] },
      solution: { items: ['读取本地项目资料', '提炼短字段', '复用开源模板 adapter'] },
      highlights: {
        items: [
          { title: '真实模板', body: '保留原始 class、JS 和目录结构' },
          { title: '短字段', body: '不同项目复用同一套 adapter' },
          { title: '硬门禁', body: '同一错误连续两次就停止' }
        ]
      },
      features: { items: ['内容提炼', '模板注入', '验收报告'] },
      roadmap: {
        groups: [
          { title: '已完成', items: ['项目资料提炼'] },
          { title: '近期计划', items: ['beautiful adapter'] },
          { title: '长期方向', items: ['更多风格库存'] }
        ]
      },
      cta: {
        actions: [
          { kind: 'primary', label: '产品体验', href: 'https://demo.local' },
          { kind: 'secondary', label: 'GitHub', href: 'https://github.com/user/project' }
        ]
      }
    }
  };

  const blue = renderOpenSourceVariant(project, 'beautiful-blue-professional');
  const neo = renderOpenSourceVariant(project, 'beautiful-neo-grid-bold');

  assert.match(blue, /data-beautiful-adapter="blue-professional"/);
  assert.match(blue, /data-adapter-status="adapter-ready"/);
  assert.doesNotMatch(blue, /od-deck-nav|window\.changeSlide|deliverySupportScript/);
  assert.match(blue, /class="deck"/);
  assert.match(blue, /class="[^"]*\bslide\b[^"]*\bactive\b[^"]*"/);
  assert.match(blue, /AI 项目官网出版器/);
  assert.match(blue, /产品体验|GitHub/);
  assert.doesNotMatch(blue, /待补充|这里补充|Image Placeholder|Lorem ipsum/);

  assert.match(neo, /data-beautiful-adapter="neo-grid-bold"/);
  assert.match(neo, /src="\.\.\/template-assets\/neo-grid-bold\/deck-stage\.js"/);
  assert.doesNotMatch(neo, /od-deck-nav|window\.changeSlide|deliverySupportScript/);
});

test('beautiful adapter audits record native interactions and minimal enhancements for the first five templates', () => {
  const audits = beautifulAdapterAuditSummary();
  const bySlug = Object.fromEntries(audits.map((audit) => [audit.slug, audit]));

  assert.deepEqual(beautifulAdapterReadySlugs().sort(), [
    'blue-professional',
    'bold-poster',
    'creative-mode',
    'neo-grid-bold',
    'studio'
  ].sort());
  assert.equal(audits.length, 34);

  assert.equal(bySlug['blue-professional'].originalHasHover, true);
  assert.equal(bySlug['bold-poster'].originalHasHover, true);
  assert.equal(bySlug['creative-mode'].originalHasHover, false);
  assert.equal(bySlug['neo-grid-bold'].originalHasHover, false);
  assert.equal(bySlug.studio.originalHasHover, false);

  for (const slug of beautifulAdapterReadySlugs()) {
    assert.equal(bySlug[slug].status, 'adapter-ready');
    assert.equal(bySlug[slug].originalHasJs, true);
    assert.ok(bySlug[slug].preservedInteractions.includes('native-js'));
    assert.ok(bySlug[slug].chineseAdaptation.includes('cjk-text-wrap'));
    assert.ok(bySlug[slug].chineseAdaptation.includes('safe-card-padding'));
  }

  for (const slug of ['creative-mode', 'neo-grid-bold', 'studio']) {
    assert.ok(bySlug[slug].addedEnhancements.includes('minimal-card-hover'));
    assert.ok(bySlug[slug].addedEnhancements.includes('minimal-link-hover'));
  }
});

test('defines slot maps and page plans for the first five adapter-ready beautiful templates', () => {
  const expected = [
    'blue-professional',
    'bold-poster',
    'creative-mode',
    'neo-grid-bold',
    'studio'
  ];
  const content = buildWebsiteContentFromProfile({
    name: 'AI 项目官网出版器 MVP',
    slug: 'project-site-publisher',
    tagline: '把本地项目资料整理成可对外展示的项目官网。',
    targetUsers: ['个人 AI 项目开发者'],
    problems: ['项目价值说不清', '模板英文和假数据容易残留', '长中文容易挤压版式'],
    solution: ['读取本地项目资料', '按模块选择模板页面', '把内容注入真实槽位'],
    sellingPoints: [
      { title: '真实模板', description: '保留开源模板结构和资源' },
      { title: 'Slot Map', description: '只把内容放进合适页面槽位' },
      { title: 'Page Plan', description: '没有真实数据的图表不展示' }
    ],
    roadmap: {
      done: ['完成内容提炼'],
      next: ['完成首批模板页面计划'],
      later: ['支持自定义模块顺序']
    }
  });

  assert.deepEqual(ADAPTER_READY_TEMPLATE_IDS.sort(), expected.sort());

  for (const templateId of expected) {
    const slotMap = TEMPLATE_SLOT_MAPS[templateId];
    assert.equal(slotMap.templateId, templateId);
    assert.ok(slotMap.pages.length >= 4, `${templateId} should map real template pages`);
    assert.ok(slotMap.pages.every((page) => page.id && page.role && Array.isArray(page.slots)));
    assert.ok(slotMap.pages.every((page) => ['hero', 'problem', 'solution', 'highlight', 'feature', 'roadmap', 'cta', 'visual'].includes(page.role)));

    const slots = slotMap.pages.flatMap((page) => page.slots);
    assert.ok(slots.length >= 8, `${templateId} should expose visible text slots`);
    assert.ok(slots.every((slot) => slot.selector && ['title', 'subtitle', 'body', 'stat', 'label', 'nav', 'chart'].includes(slot.type)));
    assert.ok(slots.every((slot) => Number.isInteger(slot.maxChars) && slot.maxChars > 0));
    assert.ok(slots.every((slot) => typeof slot.required === 'boolean'));
    assert.ok(slots.every((slot) => ['hide', 'remove', 'keep'].includes(slot.emptyBehavior)));
  }

  const plans = buildPagePlansForProject(content, { modules: ['hero', 'problem', 'solution', 'roadmap'] });
  assert.deepEqual(Object.keys(plans).sort(), expected.sort());

  for (const templateId of expected) {
    const plan = plans[templateId];
    assert.equal(plan.templateId, templateId);
    assert.deepEqual(plan.requestedModules, ['hero', 'problem', 'solution', 'roadmap']);
    assert.deepEqual(plan.selectedModules, ['hero', 'problem', 'solution', 'roadmap']);
    assert.ok(plan.selectedPages.length >= 4);
    assert.ok(plan.removedPages.length >= 1, `${templateId} should delete unused original pages`);
    assert.ok(plan.hiddenDataBlocks.length >= 1, `${templateId} should hide fake charts or stats without real data`);
    assert.equal(plan.selectedPages.some((page) => page.role === 'highlight'), false);
    assert.equal(plan.capacityRules.heroSplit, true);
    assert.equal(plan.capacityRules.cardTitleClamp, true);
  }
});

test('first five beautiful adapters render only planned pages and remove placeholder business data', () => {
  const project = buildWebsiteContentFromProfile({
    name: 'AI 项目官网出版器 MVP',
    slug: 'project-site-publisher',
    tagline: '为个人 AI 项目生成可发布、可编辑、可销售的官网。',
    targetUsers: ['个人 AI 项目开发者'],
    problems: ['项目价值说不清', '英文模板假数据残留', '内容重复硬填满页面'],
    solution: ['读取本地项目资料', '建立 Slot Map', '按 Page Plan 注入模板'],
    sellingPoints: [
      { title: '真实复用', description: '保留开源模板主体结构' },
      { title: '按槽位注入', description: '只进入合适页面和文字槽' },
      { title: '清理假数据', description: '没有真实数据就隐藏图表' }
    ],
    roadmap: {
      done: ['完成官网内容模型'],
      next: ['完成首批 5 个模板 slot map'],
      later: ['开放 modules 自定义配置']
    }
  });
  const forbiddenTemplateResidue = /Financial Performance|Sample Dataset|respondents|Bullish|inflation|YoY Revenue Growth|Annual Recurring Revenue|Total Sample Value|Active Placeholders|PLACEHOLDER METRIC|PROJECTS BY YEAR|Source: \[Studio Name\]|IMAGE PLACEHOLDER/i;

  for (const slug of ADAPTER_READY_TEMPLATE_IDS) {
    const html = renderOpenSourceVariant(project, `beautiful-${slug}`);
    const textOnly = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');

    assert.match(html, new RegExp(`data-beautiful-adapter="${slug}"`));
    assert.match(html, /data-page-plan="/);
    assert.doesNotMatch(textOnly, forbiddenTemplateResidue, `${slug} should not keep original placeholder data`);
    assert.match(textOnly, /AI 项目官网出版器|项目价值说不清|Slot Map|Page Plan|首批 5 个模板/);
  }
});

test('publishes page-plan.json and a template gallery homepage for project previews', async () => {
  const projectRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n官网必须只把内容放进合适模板槽位。',
    'PRD.md': '# 项目官网 PRD\n\n## 项目目标\n\n把本地项目资料生成可对外展示的项目官网。\n\n## 解决的问题\n\n- 原模板英文和假数据残留。\n- 12 页硬填满导致内容重复。\n- 没有真实数据的图表不应该显示。\n\n## 产品方案\n\n- 建立 Slot Map。\n- 建立 Page Plan。\n- 首页展示模板 Gallery。\n',
    'README.md': '# AI 项目官网出版器 MVP\n\n面向个人 AI 项目的官网生成工具。\n\n- 扫描项目\n- 提炼内容\n- 生成官网\n- 生成模板 Gallery\n',
    'package.json': '{"name":"project-site-publisher"}'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'project-site-out-'));

  await publishProjects({
    projects: [{ root: projectRoot, style: 'saas', demoUrl: 'https://demo.example.com' }],
    outDir
  });

  const base = path.join(outDir, 'project-site-publisher');
  const pagePlan = JSON.parse(await readFile(path.join(base, 'page-plan.json'), 'utf8'));
  const gallery = await readFile(path.join(base, 'template-gallery.html'), 'utf8');
  const index = await readFile(path.join(base, 'index.html'), 'utf8');
  const qualityAudit = await readFile(path.join(base, 'quality-audit.md'), 'utf8');

  assert.deepEqual(Object.keys(pagePlan.templates).sort(), ADAPTER_READY_TEMPLATE_IDS.sort());
  assert.equal(pagePlan.modules.join(','), 'hero,problem,solution,highlight,feature,roadmap,cta');
  assert.ok(pagePlan.templates['blue-professional'].removedPages.length >= 1);
  assert.ok(pagePlan.templates.studio.hiddenDataBlocks.length >= 1);
  assert.match(gallery, /Template Gallery/);
  assert.match(gallery, /adapter-ready/);
  assert.match(gallery, /pending/);
  assert.match(gallery, /failed/);
  assert.match(gallery, /variants\/beautiful-blue-professional\.html/);
  assert.match(index, /Template Gallery/);
  assert.doesNotMatch(index, /data-template-gallery="true"/);
  assert.doesNotMatch(index, /data-generator-fallback="no-default-website-template"/);
  assert.match(qualityAudit, /Slot Map/);
  assert.match(qualityAudit, /Page Plan/);
});

test('beautiful interaction and Chinese-fit enhancements are scoped to the first five adapter-ready templates', () => {
  const project = {
    contentModel: 'website-content',
    name: 'AI 项目官网出版器 MVP 超长项目名也不能把海报标题撑爆',
    slug: 'project-site-publisher',
    sections: {
      hero: {
        eyebrow: '个人 AI 项目开发者、独立开发者、需要把项目变成可展示官网的人',
        subtitle: '这是一个非常长的项目定位说明，不能原封不动塞进 deck 或 poster 的固定版式里',
        summary: '扫描 README、PRD、AGENTS，并把内容注入真实开源模板。',
        actions: [
          { kind: 'primary', label: '产品体验', href: 'https://demo.local' },
          { kind: 'secondary', label: 'GitHub', href: 'https://github.com/user/project' }
        ]
      },
      problem: { items: ['项目资料散落在 README、PRD、AGENTS 和截图里，很难快速提炼成对外可读的官网内容。', '手写官网成本高', 'AI 容易生成假模板'] },
      solution: { items: ['读取本地项目资料', '提炼短字段', '复用开源模板 adapter'] },
      highlights: {
        items: [
          { title: '真实模板复用', body: '完整保留开源模板结构、class、JS 和资源目录' },
          { title: '短字段注入', body: '先压缩成标准字段，再交给模板 adapter' },
          { title: '验收门禁', body: '连续两次同一错误直接停止汇报' }
        ]
      },
      features: { items: ['内容提炼', '模板注入', '验收报告'] },
      roadmap: {
        groups: [
          { title: '已完成', items: ['项目资料提炼'] },
          { title: '近期计划', items: ['beautiful adapter'] },
          { title: '长期方向', items: ['更多风格库存'] }
        ]
      },
      cta: {
        actions: [
          { kind: 'primary', label: '产品体验', href: 'https://demo.local' },
          { kind: 'secondary', label: 'GitHub', href: 'https://github.com/user/project' }
        ]
      }
    }
  };

  for (const slug of beautifulAdapterReadySlugs()) {
    const html = renderOpenSourceVariant(project, `beautiful-${slug}`);
    assert.match(html, new RegExp(`data-interaction-enhanced="${slug}"`));
    assert.match(html, /data-cjk-fit="true"/);
    assert.match(html, /data-adapter-audit="/);
    assert.match(html, /overflow-wrap:\s*anywhere/);
    assert.match(html, /line-height:\s*1\.[456]/);
    assert.match(html, /:hover/);
    assert.doesNotMatch(html, /od-deck-nav|window\.changeSlide|deliverySupportScript/);
  }

  const inventoryPreview = renderOpenSourceVariant(project, 'beautiful-vellum');
  assert.doesNotMatch(inventoryPreview, /data-interaction-enhanced=/);
  assert.doesNotMatch(inventoryPreview, /data-cjk-fit="true"/);
});

test('normalizes static visual quality issues while preserving open-source structure', async () => {
  const projectRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n官网必须保持专业视觉底线。',
    'PRD.md': '# 项目官网 PRD\n\n## 项目目标\n\n生成真实项目官网。\n\n## 核心卖点\n\n- 真实内容\n- 开源模板\n- 多风格输出\n- 可编辑交付\n',
    'README.md': '# AI 项目官网出版器 MVP\n\n面向个人 AI 项目的官网生成工具。\n\n- 扫描项目\n- 提炼内容\n- 生成官网\n- 生成列表入口\n',
    'package.json': '{"name":"project-site-publisher"}'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'project-site-out-'));

  await publishProjects({
    projects: [{ root: projectRoot, style: 'saas', demoUrl: 'https://demo.example.com' }],
    outDir
  });

  for (const style of defaultWebsiteVariantIds()) {
    const html = await readFile(path.join(outDir, 'project-site-publisher', 'variants', variantFileName(style)), 'utf8');
    const audit = auditStaticVisualQuality(style, html);

    assert.equal(audit.passed, true);
    assert.deepEqual(audit.findings, []);
  }
});

test('style variants differ in structure, typography, layout, and density, not just colors', async () => {
  const projectRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n官网必须读取真实项目资料。',
    'PRD.md': '# AI 项目官网生成器 PRD\n\n## 项目目标\n\n生成可发布、可编辑、可对外展示的项目官网。\n\n## 核心卖点\n\n- 真实内容提炼\n- 开源骨架复用\n- 多风格输出\n- 可编辑交付\n',
    'README.md': '# AI 项目官网出版器 MVP\n\n面向个人 AI 项目的官网生成工具。\n\n- 扫描本地项目根目录\n- 提炼官网字段草稿\n- 生成单项目官网 HTML\n- 生成项目列表入口\n',
    'package.json': '{"name":"project-site-publisher"}'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'project-site-out-'));

  await publishProjects({
    projects: [{ root: projectRoot, style: 'saas', demoUrl: 'https://demo.example.com' }],
    outDir
  });

  const classification = beautifulTemplateClassificationSummary();
  const variantFiles = await readdir(path.join(outDir, 'project-site-publisher', 'variants'));

  assert.equal(classification.website, 0);
  assert.equal(classification.deck, 20);
  assert.equal(classification.poster, 14);
  assert.ok(variantFiles.length >= 3);
  assert.ok(defaultWebsiteVariantIds().length >= 3);
  assert.ok(defaultWebsiteVariantIds().some((id) => id.startsWith('beautiful-')));
  assert.ok(defaultWebsiteVariantIds().some((id) => id.startsWith('html-anything-')));
});

test('audits retained open-source template structure quantitatively', async () => {
  const projectRoot = await makeProject({
    'AGENTS.md': '# 运行约束\n\n必须基于真实模板。',
    'PRD.md': '# 项目官网 PRD\n\n## 项目目标\n\n生成真实项目官网。\n\n## 核心卖点\n\n- 真实内容\n- 真实模板\n- 多风格输出\n- 可编辑交付\n',
    'README.md': '# AI 项目官网出版器 MVP\n\n面向个人 AI 项目的官网生成工具。\n\n- 扫描项目\n- 提炼内容\n- 生成官网\n- 生成列表入口\n',
    'package.json': '{"name":"project-site-publisher"}'
  });
  const outDir = await mkdtemp(path.join(tmpdir(), 'project-site-out-'));

  await publishProjects({
    projects: [{ root: projectRoot, style: 'saas', demoUrl: 'https://demo.example.com' }],
    outDir
  });

  for (const style of defaultWebsiteVariantIds()) {
    const html = await readFile(path.join(outDir, 'project-site-publisher', 'variants', variantFileName(style)), 'utf8');
    const audit = auditOpenSourceTemplateReuse(style, html);

    assert.ok(audit.templateClassCount >= 10);
    assert.ok(audit.classRetention >= 0.75);
    assert.deepEqual(audit.missingMarkers, []);
    assert.equal(audit.passed, true);
  }
});

test('renders catalog HTML for multiple projects', () => {
  const html = renderCatalogHtml([
    { name: 'A', slug: 'a', tagline: '第一个项目', style: 'saas' },
    { name: 'B', slug: 'b', tagline: '第二个项目', style: 'editorial' }
  ]);

  assert.match(html, /A/);
  assert.match(html, /B/);
  assert.match(html, /a\/index\.html/);
  assert.match(html, /b\/index\.html/);
});

test('does not keep a local handwritten project-page renderer fallback', async () => {
  const renderSource = await readFile(path.join(process.cwd(), 'src/render.mjs'), 'utf8');
  const publishSource = await readFile(path.join(process.cwd(), 'src/publish.mjs'), 'utf8');

  assert.doesNotMatch(renderSource, /renderProjectHtml|STYLE_TOKENS|contenteditable="true"/);
  assert.doesNotMatch(publishSource, /renderProjectHtml/);
  assert.match(publishSource, /renderOpenSourceVariant/);
});

test('keeps local open-source checkouts available for the publisher pipeline', async () => {
  const requiredFiles = [
    'vendor/html-anything/next/src/lib/templates/skills/saas-landing/example.html',
    'vendor/html-anything/next/src/lib/templates/skills/web-proto-editorial/example.html',
    'vendor/html-anything/next/src/lib/templates/skills/web-proto-brutalist/example.html',
    'vendor/huashu-design/references/design-styles.md',
    'vendor/frontend-slides/SKILL.md',
    'vendor/beautiful-html-templates/index.json',
    'vendor/Silex/package.json',
    'vendor/Silex/dist/client/index.html',
    'vendor/Silex/dist/client/js/main.js',
    'vendor/VvvebJs/package.json'
  ];

  for (const file of requiredFiles) {
    const content = await readFile(path.join(process.cwd(), file), 'utf8');
    assert.ok(content.length > 20, `${file} should be present`);
  }
});

test('keeps required open-source repos as explicit integration targets', () => {
  const names = OPEN_SOURCE_REPOS.map((repo) => repo.name);

  assert.deepEqual(names, [
    'html-anything',
    'huashu-design',
    'frontend-slides',
    'beautiful-html-templates',
    'Silex',
    'VvvebJs'
  ]);
});

test('AGENTS.md locks open-source usage into hard gates', async () => {
  const agents = await readFile(path.join(process.cwd(), 'AGENTS.md'), 'utf8');

  assert.match(agents, /先把指定开源项目在本地跑通/);
  assert.match(agents, /禁止只用框架名义自己新建一套页面/);
  assert.match(agents, /禁止把“使用开源项目”偷换成“在 HTML 里写来源标记”/);
  assert.match(agents, /禁止整块替换开源模板的 `<body>` 后自己重写页面/);
  assert.match(agents, /连续两次测试失败、构建失败或验收失败，必须停止修改并向用户汇报/);
});

test('package exposes a single file-level verification gate', async () => {
  const pkg = JSON.parse(await readFile(path.join(process.cwd(), 'package.json'), 'utf8'));
  const verifyScript = await readFile(path.join(process.cwd(), 'scripts/verify.mjs'), 'utf8');
  const browserVerifyScript = await readFile(path.join(process.cwd(), 'scripts/verify-browser.mjs'), 'utf8');

  assert.equal(pkg.scripts.verify, 'node scripts/verify.mjs');
  assert.equal(pkg.scripts['verify:browser'], 'node scripts/verify-browser.mjs');
  assert.match(verifyScript, /npm', \['test'\]/);
  assert.match(verifyScript, /npm', \['run', 'generate'\]/);
  assert.match(verifyScript, /forbiddenPatterns/);
  assert.match(verifyScript, /auditOpenSourceTemplateReuse/);
  assert.match(verifyScript, /assertTemplateReuseAudit/);
  assert.match(verifyScript, /auditStaticVisualQuality/);
  assert.match(verifyScript, /assertStaticVisualQuality/);
  assert.match(verifyScript, /verification-report\.json/);
  assert.match(verifyScript, /silex-handoff\.json/);
  assert.match(verifyScript, /editableHandoff/);
  assert.match(verifyScript, /findProjectDirs/);
  assert.match(verifyScript, /projectCount/);
  assert.match(verifyScript, /contentMetrics/);
  assert.match(verifyScript, /templateReuse/);
  assert.match(verifyScript, /staticVisualQuality/);
  assert.match(verifyScript, /visualBrowserReview: 'not-run'/);
  assert.match(verifyScript, /silexImportRoundtrip: 'not-run'/);
  assert.doesNotMatch(verifyScript, /DIST_PROJECT/);
  assert.match(verifyScript, /templateClassification/);
  assert.match(verifyScript, /defaultWebsiteTemplateCount/);
  assert.match(verifyScript, /deliveryTypeCounts/);
  assert.match(verifyScript, /interactionModeCounts/);
  assert.match(verifyScript, /beautifulAdapterSummary/);
  assert.match(verifyScript, /adapterReadyCount/);
  assert.match(verifyScript, /beautifulAdapterAudits/);
  assert.match(browserVerifyScript, /python3/);
  assert.match(browserVerifyScript, /page\.screenshot/);
  assert.match(browserVerifyScript, /browser-visual-report\.json/);
  assert.match(browserVerifyScript, /quality-audit\.md/);
  assert.match(browserVerifyScript, /beautifulAdapterSummary/);
  assert.match(browserVerifyScript, /adapterReadyCount/);
  assert.match(browserVerifyScript, /beautifulAdapterAudits/);
  assert.match(browserVerifyScript, /visualBrowserReview = 'passed'/);
  assert.match(browserVerifyScript, /screenshotDiff = 'passed'/);
  assert.match(browserVerifyScript, /canScrollVertically/);
});

test('discovers broad local open-source style inventory instead of only three demos', async () => {
  const beautifulTemplates = await readdir(path.join(process.cwd(), 'vendor/beautiful-html-templates/templates'));
  const huashuStyles = await readFile(path.join(process.cwd(), 'vendor/huashu-design/references/design-styles.md'), 'utf8');
  const inventory = localOpenSourceStyleInventory();
  const registry = buildStyleRegistry();
  const classification = beautifulTemplateClassificationSummary();

  assert.ok(beautifulTemplates.length >= 30, 'beautiful-html-templates should expose dozens of template styles');
  assert.match(huashuStyles, /网页风格库\(20种\)/);
  assert.match(huashuStyles, /PPT 20 种/);
  assert.ok(inventory.beautifulTemplates.length >= 30);
  assert.equal(inventory.huashuWebStyles, 20);
  assert.equal(inventory.huashuDeckStyles, 20);
  assert.ok(inventory.htmlAnythingTemplates.length >= 80);
  assert.equal(inventory.frontendSlidesAvailable, true);
  assert.ok(registry.length > 50);
  assert.equal(registry.filter((item) => item.provider === 'beautiful-html-templates').length, 34);
  assert.ok(registry.filter((item) => item.provider === 'html-anything').length >= 80);
  assert.equal(
    classification.total,
    34,
    'beautiful-html-templates inventory must classify all 34 local templates'
  );
  assert.equal(
    defaultWebsiteVariantIds().filter((id) => id.startsWith('beautiful-')).length,
    34,
    'beautiful deck/poster templates must stay available as deck-site/poster-site website candidates'
  );
  assert.ok(beautifulAdapterReadySlugs().length >= 5);
  assert.equal(Object.keys(BEAUTIFUL_TEMPLATE_ADAPTERS).length, 34);
  assert.equal(classification.website, 0);
  assert.equal(classification.deck, 20);
  assert.equal(classification.poster, 14);
  assert.equal(classification.deliveryTypeCounts['deck-site'], 20);
  assert.equal(classification.deliveryTypeCounts['poster-site'], 14);
  assert.equal(registry.filter((item) => item.provider === 'beautiful-html-templates' && item.defaultWebsiteEligible).length, 34);
  assert.ok(registry.every((item) => item.deliveryType));
  assert.ok(registry.every((item) => item.interactionMode));
  assert.ok(registry.every((item) => item.contentCapacity));
  assert.ok(registry.every((item) => Array.isArray(item.bestFor)));
  assert.ok(registry.every((item) => item.requiredRuntime));
  const htmlAnythingSummary = htmlAnythingTemplateClassificationSummary();
  const htmlAnythingClassifications = htmlAnythingTemplateClassifications();
  assert.equal(htmlAnythingSummary.total, 81);
  assert.ok(htmlAnythingSummary.deliveryTypeCounts['scrolling-site'] >= 3);
  assert.ok(htmlAnythingSummary.deliveryTypeCounts.component >= 3);
  assert.ok(htmlAnythingSummary.deliveryTypeCounts['non-site-output'] >= 20);
  assert.deepEqual(
    ['html-anything-saas-landing', 'html-anything-pricing-page', 'html-anything-web-proto-editorial'].every((id) => defaultWebsiteVariantIds().includes(id)),
    true,
    'default website generation must include screened html-anything scrolling-site templates'
  );
  assert.equal(
    htmlAnythingClassifications.find((item) => item.id === 'html-anything-deck-simple')?.deliveryType,
    'deck-site'
  );
  assert.equal(
    htmlAnythingClassifications.find((item) => item.id === 'html-anything-dashboard')?.deliveryType,
    'component-enhanced-site'
  );
  assert.equal(
    htmlAnythingClassifications.find((item) => item.id === 'html-anything-frame-liquid-bg-hero')?.deliveryType,
    'component'
  );
  assert.equal(normalizeStyleId('saas'), 'html-anything-saas-landing');
  assert.equal(variantFileName('beautiful:studio'), 'beautiful-studio.html');
});

test('fails fake open-source usage that only stamps source strings then rewrites the page', async () => {
  const renderer = await readFile(path.join(process.cwd(), 'src/open-source-render.mjs'), 'utf8');
  const publisher = await readFile(path.join(process.cwd(), 'src/publish.mjs'), 'utf8');

  assert.equal(renderer.includes('replace(/<body>[\\s\\S]*<\\/body>/'), false, 'renderer must not replace the full open-source template body with a self-written page');
  assert.doesNotMatch(
    publisher,
    /const OPEN_SOURCE_VARIANTS = \['saas', 'editorial', 'brutalist'\]/,
    'publisher must not hard-code only three demo styles as the whole style system'
  );
  assert.match(
    renderer,
    /data-style-source|styleSource|templateSlot|data-injection-mode/,
    'generated HTML must carry real style/template source metadata beyond a skeleton stamp'
  );
});
