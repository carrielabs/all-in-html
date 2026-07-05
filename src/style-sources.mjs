import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildStyleRegistry, defaultWebsiteVariantIds, normalizeStyleId, styleById } from './style-registry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HUASHU_SOURCE = 'vendor/huashu-design/references/design-styles.md';

export const STYLE_PROFILES = Object.fromEntries(
  defaultWebsiteVariantIds().map((id) => {
    const style = styleById(id);
    return [id, {
      huashuStyle: style.huashuStyle,
      huashuSource: HUASHU_SOURCE,
      templatePack: style.slug,
      templatePackSource: style.metadataFile || style.sourceFile,
      provider: style.provider,
      sourceFile: style.sourceFile,
      injectionMode: style.injectionMode
    }];
  })
);

function readLocal(relativePath) {
  return readFileSync(path.join(ROOT, relativePath), 'utf8');
}

export function styleProfileFor(variant) {
  const style = styleById(normalizeStyleId(variant));
  const huashu = readLocal(HUASHU_SOURCE);
  const probe = style.huashuStyle.split(' ')[0];

  if (style.provider !== 'frontend-slides' && probe && !huashu.includes(probe)) {
    throw new Error(`Missing huashu style profile: ${style.huashuStyle}`);
  }

  return {
    huashuStyle: style.huashuStyle,
    huashuSource: HUASHU_SOURCE,
    templatePack: style.slug,
    templatePackSource: style.metadataFile || style.sourceFile,
    provider: style.provider,
    sourceFile: style.sourceFile,
    injectionMode: style.injectionMode
  };
}

export function openDesignTokenOverrideCss() {
  return '';
}

export function styleProfileMarkdown() {
  return defaultWebsiteVariantIds()
    .map((id) => {
      const profile = styleProfileFor(id);
      return [
        `### ${id}`,
        `- provider：${profile.provider}`,
        `- source：\`${profile.sourceFile}\``,
        `- injection：${profile.injectionMode}`,
        profile.provider === 'beautiful-html-templates' ? `- beautiful-html-templates：${profile.templatePack}` : '',
        `- huashu-design：${profile.huashuStyle}（\`${profile.huashuSource}\`）`
      ].filter(Boolean).join('\n');
    })
    .join('\n\n');
}

export function registryMarkdown() {
  const registry = buildStyleRegistry();
  const grouped = Object.groupBy
    ? Object.groupBy(registry, (item) => item.provider)
    : registry.reduce((acc, item) => {
        acc[item.provider] ||= [];
        acc[item.provider].push(item);
        return acc;
      }, {});

  return Object.entries(grouped)
    .map(([provider, items]) => `- ${provider}：${items.length} 项`)
    .join('\n');
}
