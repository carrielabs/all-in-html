import { defaultWebsiteVariantIds, variantFileName } from './style-registry.mjs';

function linkOrUnset(value) {
  return value && value !== '待补充' && value !== '未配置' ? value : '未配置';
}

export function renderVvvebHandoff(project) {
  return {
    status: 'lightweight-embed-candidate',
    editor: {
      name: 'VvvebJs',
      localEntry: 'vendor/VvvebJs/editor.html',
      builderScript: 'vendor/VvvebJs/libs/builder/builder.js',
      saveExample: 'vendor/VvvebJs/save.js',
      fullCmsRecommendation: 'not-first-version'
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
    apiEvidence: {
      readHtmlString: 'loadHtml(html) uses iframe.srcdoc',
      editHtmlString: 'setHtml(html) updates frame document',
      getEditedHtml: 'getHtml() returns current document HTML',
      downloadHtml: 'download() creates a data URL from getHtml()',
      serverSaveExample: 'save.js posts html to /save.php and writes an html file'
    },
    validationTargets: {
      canEmbedAsLightEditor: 'source-verified',
      canReadHtmlString: 'source-verified',
      canEditAndGetHtml: 'not-run',
      canSaveBackToProject: 'not-run'
    },
    suggestedEmbedPath: [
      '复制 VvvebJs editor.html 作为实验壳。',
      '把本项目生成的 HTML 作为字符串传给 loadHtml 或 setHtml。',
      '完成编辑后调用 getHtml 取回 HTML。',
      '先保存到临时目录，不直接覆盖 dist 原文件。'
    ],
    boundaries: [
      'VvvebJs 可以作为轻量嵌入候选。',
      '当前没有完成浏览器内真实拖拽编辑验收。',
      'Vvveb 完整 CMS 太重，不作为第一版。'
    ]
  };
}
