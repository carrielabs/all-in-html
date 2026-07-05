const FORBIDDEN_TEXT = /待补充|未配置|这里补充|产品截图待补充|demo\.example\.com|github\.com\/your-name/i;
const INTERNAL_TEXT = /可信度来源|README|PRD|AGENTS|CLAUDE|docs|package\.json|来源|证据|contextPacker|repomix/i;
const INSTRUCTIONAL_TEXT = /目标用户是谁|原来的问题是什么|没有这个产品时|这个问题带来的成本|产品核心思路|主要使用路径|关键模块|用户完成任务|简单项目|中等项目|复杂项目|卖点标题|一句话解释|对应截图|对用户的实际价值|提炼来源|呈现方式|路由文件|页面文件名|API 接口名|视觉承载方式|不允许|必须|建议包含|优先选择|每个卡片/i;

function compact(value) {
  return String(value || '')
    .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
    .replace(/[`*_#>-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleCase(value) {
  const text = compact(value).replace(/[。.!！?？]+$/g, '');
  if (text.length <= 18) return text;
  const byPunctuation = text.split(/[，,；;。.!！?？]/).map(compact).find((item) => item.length >= 4 && item.length <= 18);
  return byPunctuation || text.slice(0, 16);
}

function isUsable(value) {
  const text = compact(value);
  return text.length >= 2
    && !FORBIDDEN_TEXT.test(text)
    && !INTERNAL_TEXT.test(text)
    && !INSTRUCTIONAL_TEXT.test(text);
}

function cleanList(items, limit = 6) {
  const seen = new Set();
  const result = [];
  for (const item of items || []) {
    const text = compact(typeof item === 'string' ? item : `${item.title || ''}${item.description ? `：${item.description}` : ''}`);
    if (!isUsable(text) || seen.has(text)) continue;
    seen.add(text);
    result.push(text);
    if (result.length >= limit) break;
  }
  return result;
}

function validUrl(value) {
  const text = compact(value);
  if (!text || FORBIDDEN_TEXT.test(text)) return '';
  if (/^https?:\/\//i.test(text) || text.startsWith('/') || text.startsWith('./') || text.startsWith('../')) return text;
  return '';
}

function isProjectSitePublisher(profile) {
  return /项目官网|官网出版|官网生成|HTML 官网|生成官网/.test([
    profile.name,
    profile.tagline,
    ...(profile.modules || []),
    ...(profile.solution || [])
  ].map(compact).join(' '));
}

function audienceLabel(profile) {
  if (isProjectSitePublisher(profile)) return '个人 AI 项目开发者';
  const users = cleanList(profile.targetUsers, 2);
  if (users.length) return users.join('、');
  const match = compact(profile.tagline).match(/面向([^，。；]+?)(?:的|，|。|$)/);
  return match?.[1] ? compact(match[1]) : '目标用户';
}

function featureTitle(value) {
  return titleCase(String(value).split(/[：:]/)[0]);
}

function valueDescription(title, fallback = '') {
  const text = compact(`${title} ${fallback}`);
  if (/扫描|读取|导入|提取/.test(text)) return '自动把分散资料收拢成可继续使用的产品内容。';
  if (/提炼|总结|字段|内容/.test(text)) return '把功能说明转换成访问者能快速理解的价值表达。';
  if (/生成|官网|HTML|发布|出版/.test(text)) return '把项目能力直接落成可展示、可交付的官网页面。';
  if (/列表|入口|多项目|批量/.test(text)) return '让多个项目可以统一展示，同时保留各自重点。';
  if (/开源|模板|骨架|风格/.test(text)) return '复用真实模板和风格资产，减少从零设计的不确定性。';
  if (/编辑|手动|Silex|交付/.test(text)) return '产物保留继续编辑空间，方便后续人工精修。';
  if (/预约|日历|排课/.test(text)) return '把关键安排集中到一条清晰路径里，减少冲突和重复确认。';
  if (/核验|权益|课包|财务/.test(text)) return '把结果核对前置到操作流程中，降低漏查和错算风险。';
  return fallback || `${titleCase(title)}让用户能更快完成核心任务。`;
}

function projectSiteHero(name) {
  return {
    eyebrow: '个人 AI 项目开发者',
    title: '把个人 AI 项目变成能对外展示的专业官网',
    subtitle: `${name} 面向独立开发者和作品集项目，把别人看不懂的本地项目资料，整理成可展示、可销售、可继续编辑的 HTML 官网。`,
    summary: '不用从零写整套官网文案，也不靠空模板凑页面；让访问者快速看懂项目给谁用、解决什么痛点、为什么值得继续了解。'
  };
}

function projectSiteProblems() {
  return [
    { title: '项目价值说不清', body: '项目已经做出来了，但代码、说明和方案分散在本地目录里，别人很难一眼看懂它解决什么问题。' },
    { title: '手写官网成本高', body: '每个项目都要重新整理目标用户、痛点、卖点、截图和 Roadmap，越做项目越难持续对外展示。' },
    { title: '页面容易变空模板', body: '直接让 AI 写页面，常常只得到漂亮但空泛的文案，缺少真实项目价值和可验证的产品路径。' }
  ];
}

function projectSiteFlow() {
  return [
    { step: '01', title: '读取项目资料', body: '读取项目里的说明、方案、配置、截图和链接，先建立真实项目轮廓。' },
    { step: '02', title: '提炼项目价值', body: '把功能、技术和文档翻译成目标用户、真实痛点、解决方案和核心卖点。' },
    { step: '03', title: '选择官网风格', body: '从已接入的真实开源模板和视觉风格中选择适合这个项目的表达方式。' },
    { step: '04', title: '生成官网页面', body: '输出结构完整的官网内容和 HTML 页面，让项目可以进入作品集或对外展示。' },
    { step: '05', title: '继续编辑交付', body: '保留可编辑 HTML 和结构化内容，后续可以补截图、改文案、接入编辑器继续精修。' }
  ];
}

function projectSiteHighlights() {
  return [
    {
      title: '一眼讲清项目价值',
      body: '自动把本地资料整理成 Hero、痛点、方案、卖点和 Roadmap。',
      value: '让访问者快速判断项目是否值得体验、合作或继续了解。',
      visual: 'value-card'
    },
    {
      title: '把技术能力翻译成产品卖点',
      body: '不把实现细节直接堆到前台，而是转成用户能感知的结果。',
      value: '减少技术说明带来的理解门槛，让非技术用户也能看懂。',
      visual: 'value-card'
    },
    {
      title: '不编造链接和截图',
      body: '有真实体验入口和截图才展示；缺失时用流程图、模块图或功能路径替代。',
      value: '避免假内容破坏可信度，让官网看起来更稳、更真实。',
      visual: 'module-map'
    },
    {
      title: '真实开源风格承载',
      body: '页面表达建立在已接入的真实模板和风格资源上，不从零手搓一套空页面。',
      value: '省掉从零设计官网的时间，同时减少模板同质化。',
      visual: 'style-card'
    },
    {
      title: '适合多项目作品集',
      body: '每个项目都能生成独立官网内容，也能进入统一项目列表。',
      value: '让多个 AI 项目形成对外展示资产，而不是散落在文件夹里。',
      visual: 'matrix'
    }
  ];
}

function cardItems(items, fallbackItems, limit = 3) {
  const source = cleanList(items, limit).length ? cleanList(items, limit) : fallbackItems;
  return source.slice(0, limit).map((item) => ({
    title: typeof item === 'object' ? item.title : featureTitle(item),
    body: typeof item === 'object' ? item.body : valueDescription(item, item.includes('：') ? item.split(/[：:]/).slice(1).join('：') : '')
  }));
}

function sellingPointItems(profile) {
  if (isProjectSitePublisher(profile)) return projectSiteHighlights();

  const raw = (profile.sellingPoints || [])
    .map((item) => ({
      title: featureTitle(item.title || item),
      body: compact(item.description)
    }))
    .filter((item) => isUsable(item.title) && isUsable(`${item.title} ${item.body}`));

  const fromModules = cleanList([...(profile.modules || []), ...(profile.userJourney || [])], 6)
    .map((item) => ({ title: featureTitle(item), body: valueDescription(item) }));

  const combined = [...raw, ...fromModules];
  const seen = new Set();
  const result = [];
  for (const item of combined) {
    if (seen.has(item.title)) continue;
    seen.add(item.title);
    result.push({
      title: item.title,
      body: item.body || valueDescription(item.title),
      value: valueDescription(item.title, item.body),
      visual: /流程|路径|创建|选择|扫码|扫描|生成/.test(`${item.title} ${item.body}`) ? 'flow-block' : 'value-card'
    });
    if (result.length >= 5) break;
  }

  while (result.length < 3) {
    const defaults = [
      ['清晰定位', '访问者打开页面后能快速判断这个项目解决什么问题。'],
      ['完整路径', '从问题、方案到行动入口形成连续的产品叙事。'],
      ['可继续交付', '内容结构适合继续进入模板、编辑器或人工精修。']
    ];
    const [title, body] = defaults[result.length];
    result.push({ title, body, value: body, visual: 'value-card' });
  }
  return result;
}

function roadmapGroups(roadmap = {}) {
  return [
    { title: '已完成', items: cleanList(roadmap.done, 5) },
    { title: '近期计划', items: cleanList(roadmap.next, 5) },
    { title: '长期方向', items: cleanList(roadmap.later, 5) }
  ].filter((group) => group.items.length);
}

function productFlow(profile) {
  if (isProjectSitePublisher(profile)) {
    return projectSiteFlow();
  }
  const journey = cleanList(profile.userJourney, 5);
  const solution = cleanList(profile.solution, 4);
  const modules = cleanList(profile.modules, 4);
  const steps = journey.length >= 2 ? journey : [
    solution[0] || `先把${audienceLabel(profile)}最分散的任务集中起来。`,
    modules[0] ? `再通过${modules.slice(0, 3).join('、')}完成关键操作。` : '再按清晰流程完成关键操作。',
    '最后得到可以判断、复用或继续行动的结果。'
  ];
  return steps.slice(0, 5).map((item, index) => ({
    step: String(index + 1).padStart(2, '0'),
    title: featureTitle(item),
    body: compact(item)
  }));
}

function screenSection(profile) {
  const screenshots = (profile.screenshots || [])
    .map((item) => ({ path: item.path || item, title: featureTitle(item.title || item.path || item) }))
    .filter((item) => isUsable(item.path));
  if (screenshots.length) {
    return {
      displayType: 'screenshot',
      heading: '产品界面展示',
      items: screenshots.slice(0, 6)
    };
  }
  const modules = cleanList(profile.modules, 8);
  return {
    displayType: modules.length >= 5 ? 'matrix' : 'module-map',
    heading: '产品形态展示',
    items: (modules.length ? modules : productFlow(profile).map((item) => item.title)).slice(0, 8).map((item) => ({
      title: featureTitle(item),
      body: valueDescription(item),
      visual: 'module-node'
    }))
  };
}

function linkActions(profile) {
  const actions = [];
  const demo = validUrl(profile.links?.demo);
  const github = validUrl(profile.links?.github);
  if (demo) actions.push({ label: '产品体验', href: demo, kind: 'primary' });
  if (github) actions.push({ label: 'GitHub', href: github, kind: 'secondary' });
  return actions;
}

function ctaActions(profile) {
  const actions = linkActions(profile);
  if (actions.length) return actions;
  if (isProjectSitePublisher(profile)) {
    return [
      { label: '查看项目列表', href: '../index.html', kind: 'secondary' },
      { label: '下载 HTML', href: 'index.html', kind: 'secondary' }
    ];
  }
  return [];
}

export function buildWebsiteContentFromProfile(profile = {}) {
  const name = compact(profile.name) || 'Project';
  const isPublisher = isProjectSitePublisher(profile);
  const hero = isPublisher ? projectSiteHero(name) : null;
  const tagline = hero?.subtitle || (isUsable(profile.tagline) ? compact(profile.tagline) : `${name}帮助${audienceLabel(profile)}更快完成核心任务。`);
  const modules = cleanList(profile.modules, 8);
  const fallbackProblems = isPublisher
    ? projectSiteProblems()
    : [
      { title: '资料分散', body: `${audienceLabel(profile)}需要理解项目价值，但信息分散在多个文件和界面里。` },
      { title: '价值难判断', body: `只看功能名称时，访问者很难判断${name}能带来的实际结果。` },
      { title: '路径不连续', body: '缺少清晰展示路径时，产品卖点、流程和下一步行动容易断开。' }
    ];
  const problems = cardItems(isPublisher ? [] : profile.problems, fallbackProblems, 3);
  const solutions = productFlow(profile);
  const highlights = sellingPointItems(profile);
  const roadmap = roadmapGroups(profile.roadmap);
  const actions = ctaActions(profile);
  const externalActions = linkActions(profile);

  return {
    contentModel: 'website-content',
    name,
    slug: compact(profile.slug),
    sections: {
      hero: {
        displayType: 'split',
        eyebrow: hero?.eyebrow || audienceLabel(profile),
        title: hero?.title || name,
        subtitle: tagline,
        summary: hero?.summary || cleanList(profile.solution, 1)[0] || highlights[0].body,
        actions: externalActions,
        visual: {
          displayType: (profile.screenshots || []).length ? 'screenshot' : 'module-map',
          items: isPublisher ? ['资料读取', '价值提炼', '风格选择', '官网生成', '后续编辑'] : modules.slice(0, 4)
        }
      },
      problem: {
        displayType: 'cards',
        heading: '为什么需要它',
        items: problems
      },
      solution: {
        displayType: 'flow',
        heading: '产品如何解决',
        items: solutions
      },
      highlights: {
        displayType: 'cards',
        heading: '核心卖点',
        items: highlights
      },
      features: {
        displayType: modules.length >= 6 ? 'matrix' : 'cards',
        heading: '功能模块',
        items: (modules.length ? modules : highlights.map((item) => item.title)).slice(0, 8).map((item) => ({
          title: featureTitle(item),
          body: valueDescription(item),
          visual: 'tag-group'
        }))
      },
      productFlow: {
        displayType: 'flow',
        heading: '产品使用路径',
        items: solutions
      },
      screens: screenSection(profile),
      roadmap: {
        displayType: 'timeline',
        heading: 'Roadmap',
        groups: roadmap.length ? roadmap : [
          { title: '已完成', items: ['官网内容结构已形成。'] },
          { title: '近期计划', items: ['补充真实体验链接、截图和可编辑流程。'] },
          { title: '长期方向', items: ['沉淀为可复用的项目官网出版流程。'] }
        ]
      },
      cta: {
        displayType: 'split',
        heading: isPublisher ? '把下一个项目也变成官网' : `继续了解 ${name}`,
        body: externalActions.length
          ? '你可以直接体验产品或查看源码。'
          : isPublisher
            ? '没有体验链接或 GitHub 链接时，不放空按钮；你仍然可以查看项目列表，或直接打开生成后的 HTML 继续编辑。'
            : '当前内容已整理成官网结构，可以继续进入模板生成和人工精修。',
        actions
      }
    }
  };
}
