import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { styleById } from './style-registry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED_MARKERS = {
  'html-anything-saas-landing': ['feature-grid', 'tiers', 'btn-primary'],
  'html-anything-pricing-page': ['toggle', 'compare', 'faq'],
  'html-anything-web-proto-editorial': ['bento-grid', 'cell--hero', 'contrast'],
  'html-anything-web-proto-brutalist': ['strip', 'manifest', 'thesis-list'],
  'beautiful-blue-professional': ['deck', 'slide', 'slide-content'],
  'beautiful-studio': ['slide', 'dark', 'slide-body'],
  'beautiful-neo-grid-bold': ['slide', 'frame', 'title-block']
};

function classNamesFrom(html) {
  const classAttributes = [...html.matchAll(/class="([^"]+)"/g)]
    .flatMap((match) => match[1].split(/\s+/));
  const cssSelectors = [...html.matchAll(/\.([a-zA-Z][\w-]*)/g)]
    .map((match) => match[1]);
  return new Set([...classAttributes, ...cssSelectors].filter(Boolean));
}

export function auditOpenSourceTemplateReuse(variant, generatedHtml) {
  const style = styleById(variant);
  const source = style.sourceFile;

  const templateHtml = readFileSync(path.join(ROOT, source), 'utf8');
  const templateClasses = classNamesFrom(templateHtml);
  const generatedClasses = classNamesFrom(generatedHtml);
  const retainedClasses = [...templateClasses].filter((className) => generatedClasses.has(className));
  const requiredMarkers = REQUIRED_MARKERS[style.id] || style.evidenceSelectors || [];
  const missingMarkers = requiredMarkers.filter((marker) => !generatedHtml.includes(marker));
  const classRetention = templateClasses.size
    ? retainedClasses.length / templateClasses.size
    : 0;

  return {
    variant: style.id,
    source,
    templateClassCount: templateClasses.size,
    retainedClassCount: retainedClasses.length,
    classRetention: Number(classRetention.toFixed(3)),
    requiredMarkers,
    missingMarkers,
    passed: templateClasses.size >= 10 && classRetention >= 0.75 && missingMarkers.length === 0
  };
}

export function assertTemplateReuseAudit(audit) {
  if (!audit.passed) {
    throw new Error(
      `${audit.variant} open-source template reuse audit failed: retention=${audit.classRetention}, missing=${audit.missingMarkers.join(',') || 'none'}`
    );
  }
}
