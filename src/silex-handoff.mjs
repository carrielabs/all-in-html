import { defaultWebsiteVariantIds, variantFileName } from './style-registry.mjs';

function linkOrUnset(value) {
  return value && value !== '待补充' && value !== '未配置' ? value : '未配置';
}

export function renderSilexHandoff(project) {
  return {
    status: 'manual-handoff-ready',
    editor: {
      name: 'Silex',
      localEntry: 'vendor/Silex/dist/client/index.html',
      localMainScript: 'vendor/Silex/dist/client/js/main.js',
      verifiedBuild: true,
      buildCommand: 'pnpm --dir vendor/Silex build',
      localServerCommand: 'pnpm --dir vendor/Silex start',
      localServerUrl: 'http://localhost:6805',
      automaticImportRoundtrip: 'not-run'
    },
    project: {
      name: project.name,
      slug: project.slug,
      demoUrl: linkOrUnset(project.links?.demo),
      githubUrl: linkOrUnset(project.links?.github)
    },
    editableFiles: [
      'index.html',
      ...defaultWebsiteVariantIds().map((style) => `variants/${variantFileName(style)}`)
    ],
    validationTargets: {
      canOpenGeneratedHtml: 'not-run',
      canEditText: 'not-run',
      canEditLinks: 'not-run',
      canEditImages: 'not-run',
      canExportHtmlCss: 'not-run'
    },
    suggestedManualPath: [
      '启动 Silex 本地服务。',
      '在 Silex 中导入或打开生成的 index.html。',
      '人工修改一处标题、一处链接和一张图片。',
      '导出 HTML/CSS 到临时目录。',
      '用本项目静态验收确认导出文件仍能正常展示。'
    ],
    companionFiles: [
      'project.json',
      'design-brief.md',
      'edit-guide.md',
      'quality-audit.md',
      'verification-report.json'
    ],
    boundaries: [
      '生成结果是标准静态 HTML，可以人工修改文案、链接和局部 CSS。',
      'Silex 本地 build 已验证，但当前没有完成自动导入生成 HTML 并回写的闭环。',
      'VvvebJs 已验证源码层面的 HTML 字符串读写接口，当前只作为轻量嵌入备选。'
    ]
  };
}
