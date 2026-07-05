import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDesignBrief } from './brief.mjs';
import { renderEditGuide } from './edit-guide.mjs';
import { renderQualityAudit } from './quality-audit.mjs';
import { renderSilexHandoff } from './silex-handoff.mjs';
import { renderVvvebHandoff } from './vvveb-handoff.mjs';
import { extractProjectDraft } from './extract.mjs';
import { OPEN_SOURCE_VARIANTS, renderOpenSourceVariant } from './open-source-render.mjs';
import { renderCatalogHtml, renderProjectFallbackHtml } from './render.mjs';
import { beautifulTemplateClassificationSummary, normalizeStyleId, styleById, variantFileName } from './style-registry.mjs';
import { extractBrandStyle } from './brand-style.mjs';
import { buildWebsiteContentFromProfile } from './website-content.mjs';
import { buildTemplateSelection, renderTemplateSelectionDoc } from './template-selection.mjs';
import { buildPagePlanReport, renderTemplateGalleryHtml } from './template-slot-maps.mjs';
import { BEAUTIFUL_TEMPLATE_ADAPTERS } from './beautiful-adapters.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function copyTemplateResources(projectDir, style) {
  const item = styleById(style);
  if (item.provider !== 'beautiful-html-templates') return;
  const sourceDir = path.dirname(path.join(ROOT, item.sourceFile));
  const targetDir = path.join(projectDir, 'template-assets', item.slug);
  await cp(sourceDir, targetDir, {
    recursive: true,
    force: true
  });
}

export async function publishProjects({ projects, outDir }) {
  const published = [];

  for (const project of projects) {
    const draft = await extractProjectDraft({
      projectRoot: project.root,
      demoUrl: project.demoUrl,
      githubUrl: project.githubUrl,
      style: project.style
    });
    const projectDir = path.join(outDir, draft.slug);
    await mkdir(projectDir, { recursive: true });
    const templateSummary = beautifulTemplateClassificationSummary();
    const websiteContent = buildWebsiteContentFromProfile(draft);
    const brandStyle = await extractBrandStyle({
      projectRoot: project.root,
      demoUrl: project.demoUrl
    });
    const templateSelection = buildTemplateSelection({
      projectProfile: draft,
      websiteContent,
      brandStyle
    });
    const pagePlan = buildPagePlanReport(websiteContent, { modules: project.modules });
    const explicitStyle = OPEN_SOURCE_VARIANTS.includes(normalizeStyleId(draft.style)) ? normalizeStyleId(draft.style) : '';
    const selectedStyle = templateSelection.primaryTemplate?.id || OPEN_SOURCE_VARIANTS[0];
    const mainStyle = explicitStyle || selectedStyle;
    const mainHtml = mainStyle
      ? renderOpenSourceVariant(websiteContent, mainStyle)
      : renderProjectFallbackHtml(draft, templateSummary);
    const mainHtmlWithGallery = mainHtml.replace(
      '</body>',
      '<p class="template-gallery-link"><a href="template-gallery.html">Template Gallery</a></p>\n</body>'
    );
    await writeFile(path.join(projectDir, 'index.html'), mainHtmlWithGallery, 'utf8');
    await writeFile(path.join(projectDir, 'project.json'), `${JSON.stringify(draft, null, 2)}\n`, 'utf8');
    await writeFile(path.join(projectDir, 'website-content.json'), `${JSON.stringify(websiteContent, null, 2)}\n`, 'utf8');
    await writeFile(path.join(projectDir, 'brand-style.json'), `${JSON.stringify(brandStyle, null, 2)}\n`, 'utf8');
    await writeFile(path.join(projectDir, 'template-selection.json'), `${JSON.stringify(templateSelection, null, 2)}\n`, 'utf8');
    await writeFile(path.join(projectDir, 'template-selection.md'), renderTemplateSelectionDoc(templateSelection), 'utf8');
    await writeFile(path.join(projectDir, 'page-plan.json'), `${JSON.stringify(pagePlan, null, 2)}\n`, 'utf8');
    await writeFile(path.join(projectDir, 'design-brief.md'), renderDesignBrief(draft), 'utf8');
    await writeFile(path.join(projectDir, 'edit-guide.md'), renderEditGuide(draft), 'utf8');
    await writeFile(path.join(projectDir, 'silex-handoff.json'), `${JSON.stringify(renderSilexHandoff(draft), null, 2)}\n`, 'utf8');
    await writeFile(path.join(projectDir, 'vvveb-handoff.json'), `${JSON.stringify(renderVvvebHandoff(draft), null, 2)}\n`, 'utf8');

    const variantDir = path.join(projectDir, 'variants');
    await rm(variantDir, { recursive: true, force: true });
    await mkdir(variantDir, { recursive: true });
    const variantHtml = {};
    for (const style of OPEN_SOURCE_VARIANTS) {
      const html = renderOpenSourceVariant(websiteContent, style);
      variantHtml[style] = html;
      await copyTemplateResources(projectDir, style);
      await writeFile(
        path.join(variantDir, variantFileName(style)),
        html,
        'utf8'
      );
    }
    const adapterStatuses = Object.fromEntries(Object.values(BEAUTIFUL_TEMPLATE_ADAPTERS).map((adapter) => [
      adapter.slug,
      adapter.status === 'adapter-ready' ? 'adapter-ready' : 'pending'
    ]));
    const galleryHtml = renderTemplateGalleryHtml({
      project: draft,
      pagePlan,
      adapterStatuses
    });
    await writeFile(path.join(projectDir, 'template-gallery.html'), galleryHtml, 'utf8');
    await writeFile(path.join(projectDir, 'quality-audit.md'), renderQualityAudit(draft, variantHtml, pagePlan), 'utf8');

    published.push(draft);
  }

  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, 'index.html'), renderCatalogHtml(published), 'utf8');

  return { outDir, projects: published };
}
