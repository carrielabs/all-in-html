import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function safeDirs(relativePath) {
  const absolutePath = path.join(ROOT, relativePath);
  if (!existsSync(absolutePath)) return [];
  return readdirSync(absolutePath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function readLocal(relativePath) {
  const absolutePath = path.join(ROOT, relativePath);
  if (!existsSync(absolutePath)) return '';
  return readFileSync(absolutePath, 'utf8');
}

function declaredStyleCount(content, label) {
  const match = content.match(new RegExp(`${label}\\D*([0-9]+)\\s*种`));
  return match ? Number(match[1]) : 0;
}

export function localOpenSourceStyleInventory() {
  const beautifulTemplates = safeDirs('vendor/beautiful-html-templates/templates');
  const huashuStyles = readLocal('vendor/huashu-design/references/design-styles.md');
  const huashuWebStyles = declaredStyleCount(huashuStyles, '网页');
  const huashuDeckStyles = declaredStyleCount(huashuStyles, 'PPT');
  const htmlAnythingTemplates = safeDirs('vendor/html-anything/next/src/lib/templates/skills');
  const frontendSlidesAvailable = existsSync(path.join(ROOT, 'vendor/frontend-slides'));

  return {
    beautifulTemplates,
    huashuWebStyles,
    huashuDeckStyles,
    htmlAnythingTemplates,
    frontendSlidesAvailable
  };
}

export function styleInventoryMarkdown() {
  const inventory = localOpenSourceStyleInventory();
  const sample = (items, limit = 8) => items.slice(0, limit).map((item) => `\`${item}\``).join('、');

  return [
    `- beautiful-html-templates：${inventory.beautifulTemplates.length} 个模板风格，示例：${sample(inventory.beautifulTemplates)}`,
    `- html-anything：${inventory.htmlAnythingTemplates.length} 个 skill/template 目录，示例：${sample(inventory.htmlAnythingTemplates)}`,
    `- huashu-design：网页风格 ${inventory.huashuWebStyles} 个，PPT 风格 ${inventory.huashuDeckStyles} 个。`,
    `- frontend-slides：${inventory.frontendSlidesAvailable ? '已接入为发布页/deck 能力来源。' : '未发现本地目录。'}`
  ].join('\n');
}
