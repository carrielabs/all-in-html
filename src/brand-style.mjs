import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import safeParser from 'postcss-safe-parser';
import sharp from 'sharp';
import { Vibrant } from 'node-vibrant/node';

const TEXT_EXTENSIONS = new Set(['.css', '.scss', '.sass', '.less', '.html', '.tsx', '.jsx', '.ts', '.js', '.vue', '.svelte']);
const STYLE_EXTENSIONS = new Set(['.css', '.scss', '.sass', '.less', '.html']);
const COMPONENT_EXTENSIONS = new Set(['.tsx', '.jsx', '.ts', '.js', '.vue', '.svelte', '.html']);
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.svg', '.ico']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'vendor', 'dist', 'output', '.playwright-cli']);
const COLOR_RE = /#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b|rgba?\([^)]+\)|hsla?\([^)]+\)/gi;

function isSkippedPath(filePath) {
  return filePath.split(path.sep).some((part) => SKIP_DIRS.has(part));
}

async function collectFiles(root) {
  const result = [];
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const relative = path.relative(root, path.join(entry.parentPath || root, entry.name));
    if (!relative || isSkippedPath(relative)) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (TEXT_EXTENSIONS.has(ext) || IMAGE_EXTENSIONS.has(ext) || /^tailwind\.config\./.test(entry.name)) {
      result.push(relative);
    }
  }
  return result.sort();
}

function normalizeHex(value) {
  const color = String(value || '').trim().toLowerCase();
  if (!color) return '';
  const hex = color.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hex) {
    const raw = hex[1].toLowerCase();
    if (raw.length === 3 || raw.length === 4) {
      return `#${raw.slice(0, 3).split('').map((char) => char + char).join('')}`;
    }
    return `#${raw.slice(0, 6)}`;
  }
  const rgb = color.match(/^rgba?\(([^)]+)\)$/i);
  if (!rgb) return '';
  const channels = rgb[1].split(',').slice(0, 3).map((part) => Number.parseFloat(part));
  if (channels.some((channel) => Number.isNaN(channel))) return '';
  return `#${channels.map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0')).join('')}`;
}

function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  return {
    r: Number.parseInt(normalized.slice(1, 3), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    b: Number.parseInt(normalized.slice(5, 7), 16)
  };
}

function luminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  return (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
}

function saturation(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const values = [rgb.r, rgb.g, rgb.b].map((value) => value / 255);
  const max = Math.max(...values);
  const min = Math.min(...values);
  return max === 0 ? 0 : (max - min) / max;
}

function colorDistance(a, b) {
  const rgbA = hexToRgb(a);
  const rgbB = hexToRgb(b);
  if (!rgbA || !rgbB) return 0;
  return Math.sqrt((rgbA.r - rgbB.r) ** 2 + (rgbA.g - rgbB.g) ** 2 + (rgbA.b - rgbB.b) ** 2);
}

function addEvidence(evidence, item) {
  if (!item.value && item.type !== 'note') return;
  evidence.push(item);
}

function colorIntent(name, property = '') {
  const key = `${name} ${property}`.toLowerCase();
  if (/surface|card|panel|paper/.test(property.toLowerCase())) return 'surface';
  if (/accent|highlight|tennis|ball|success|warning/.test(key)) return 'accent';
  if (/secondary|court|green/.test(key)) return 'secondary';
  if (/primary|brand|clay|red|main/.test(key)) return 'primary';
  if (/background|bg|chalk|canvas|page/.test(key)) return 'background';
  if (/surface|card|panel|paper/.test(key)) return 'surface';
  if (/text|ink|foreground|copy/.test(key)) return 'text';
  if (/muted|subtle|secondary-text|gray|grey/.test(key)) return 'muted';
  if (/border|line|stroke|divider/.test(key)) return 'border';
  return '';
}

function parseCssColors(text, source, evidence) {
  const colors = [];
  const variables = new Map();
  const root = safeParser(text, { from: source });
  root.walkDecls((decl) => {
    const rawMatches = decl.value.match(COLOR_RE) || [];
    for (const raw of rawMatches) {
      const value = normalizeHex(raw);
      if (!value) continue;
      if (decl.prop.startsWith('--')) variables.set(decl.prop, value);
      const intent = colorIntent(decl.prop, decl.parent?.selector || '');
      const selector = decl.parent?.selector || '';
      const selectorWeight = /card|panel|surface/.test(selector.toLowerCase()) ? 2 : 0;
      colors.push({ value, source, property: decl.prop, selector, intent, weight: (intent ? 3 : 1) + selectorWeight });
      addEvidence(evidence, { type: 'css', source, property: decl.prop, value, note: intent || 'css-color' });
    }
    const variableRefs = [...decl.value.matchAll(/var\((--[^),\s]+)/g)];
    for (const match of variableRefs) {
      const value = variables.get(match[1]);
      if (!value) continue;
      const intent = colorIntent(match[1], decl.prop);
      colors.push({ value, source, property: decl.prop, selector: decl.parent?.selector || '', intent, weight: intent ? 2 : 1 });
      addEvidence(evidence, { type: 'css-variable-reference', source, property: `${decl.prop} -> ${match[1]}`, value, note: intent || 'css-var' });
    }
  });
  return colors;
}

function cssTextForFile(text, relativePath) {
  if (path.extname(relativePath).toLowerCase() !== '.html') return text;
  return [...String(text).matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((match) => match[1])
    .join('\n');
}

function parseTailwindColors(text, source, evidence) {
  const colors = [];
  for (const match of text.matchAll(/([A-Za-z0-9_-]+)\s*:\s*["'`]((?:#|rgb|hsl)[^"'`]+)["'`]/g)) {
    const value = normalizeHex(match[2]);
    if (!value) continue;
    const intent = colorIntent(match[1]);
    colors.push({ value, source, property: match[1], intent, weight: intent ? 3 : 2 });
    addEvidence(evidence, { type: 'tailwind-config', source, property: match[1], value, note: intent || 'theme-color' });
  }
  for (const match of text.matchAll(/borderRadius\s*:\s*\{([\s\S]*?)\}/g)) {
    addEvidence(evidence, { type: 'tailwind-config', source, property: 'borderRadius', value: match[1].replace(/\s+/g, ' ').trim(), note: 'radius-scale' });
  }
  return colors;
}

function parseComponentSignals(text, source, evidence) {
  const lower = text.toLowerCase();
  const signals = {
    buttons: (lower.match(/button|btn-|btn_|className=.*btn/g) || []).length,
    cards: (lower.match(/\bcard\b|rounded|shadow|panel/g) || []).length,
    grids: (lower.match(/\bgrid\b|dashboard|table|kanban/g) || []).length,
    sport: (lower.match(/tennis|court|clay|球场|网球|红土|运动/g) || []).length
  };
  if (signals.buttons || signals.cards || signals.grids || signals.sport) {
    addEvidence(evidence, { type: 'component-code', source, property: 'className/components', value: JSON.stringify(signals), note: 'component-style-signals' });
  }
  return signals;
}

async function imageColor(filePath, source, evidence) {
  try {
    const stats = await sharp(filePath).resize(64, 64, { fit: 'inside' }).stats();
    const dominant = stats.dominant ? `#${[stats.dominant.r, stats.dominant.g, stats.dominant.b].map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}` : '';
    if (dominant) {
      addEvidence(evidence, { type: 'image-sharp', source, property: 'dominant', value: dominant, note: 'dominant-color' });
    }
    try {
      const palette = await Vibrant.from(filePath).getPalette();
      const vibrant = palette.Vibrant?.hex || palette.Muted?.hex || '';
      if (vibrant) {
        addEvidence(evidence, { type: 'image-node-vibrant', source, property: 'palette', value: normalizeHex(vibrant), note: 'palette-color' });
        return [dominant, normalizeHex(vibrant)].filter(Boolean);
      }
    } catch {
      // sharp is already the primary local image extractor.
    }
    return dominant ? [dominant] : [];
  } catch {
    return [];
  }
}

function chooseByIntent(colors, intent) {
  return colors
    .filter((item) => item.intent === intent)
    .sort((a, b) => b.weight - a.weight)[0]?.value || '';
}

function choosePrimary(colors) {
  const byIntent = chooseByIntent(colors, 'primary');
  if (byIntent) return byIntent;
  const candidates = colors
    .filter((item) => {
      const light = luminance(item.value);
      return light > 0.12 && light < 0.82 && saturation(item.value) > 0.18;
    })
    .sort((a, b) => b.weight - a.weight || saturation(b.value) - saturation(a.value));
  return candidates[0]?.value || '';
}

function chooseSecondary(colors, primary) {
  const byIntent = chooseByIntent(colors, 'secondary');
  if (byIntent && byIntent !== primary) return byIntent;
  return colors.find((item) => item.value !== primary && colorDistance(item.value, primary) > 60 && luminance(item.value) > 0.12 && luminance(item.value) < 0.85)?.value || '';
}

function chooseLight(colors, intent, fallbackMax = 0.96) {
  const byIntent = chooseByIntent(colors, intent);
  if (byIntent) return byIntent;
  return colors.find((item) => luminance(item.value) > 0.84 && luminance(item.value) <= fallbackMax)?.value || '';
}

function chooseDark(colors, intent) {
  const byIntent = chooseByIntent(colors, intent);
  if (byIntent) return byIntent;
  return colors.find((item) => luminance(item.value) < 0.28)?.value || '';
}

function radiusScale(evidence) {
  const joined = evidence.map((item) => `${item.property || ''} ${item.value || ''} ${item.note || ''}`).join(' ');
  const values = [...joined.matchAll(/(\d+(?:\.\d+)?)px/g)].map((match) => Number(match[1]));
  if (values.some((value) => value >= 14)) return 'soft';
  if (values.some((value) => value >= 8)) return 'medium';
  if (values.some((value) => value > 0)) return 'sharp';
  if (/rounded-xl|rounded-2xl|pill/.test(joined)) return 'soft';
  if (/rounded|card/.test(joined)) return 'medium';
  return 'unknown';
}

function summarizeSignals(componentSignals, textCorpus, evidence) {
  const lower = textCorpus.toLowerCase();
  const componentStyle = [
    componentSignals.buttons ? 'button-led' : '',
    componentSignals.cards ? 'card-based' : '',
    componentSignals.grids ? 'grid/dashboard' : '',
    /rounded|border-radius/.test(lower) ? 'rounded' : ''
  ].filter(Boolean).join(', ') || 'unknown';
  const layoutDensity = componentSignals.grids || /dashboard|table|kanban|管理|看板/.test(lower) ? 'dashboard-dense' : 'medium';
  const typographyMood = /font-family[^;]*(inter|system-ui|sans)|font-sans|sans-serif/i.test(textCorpus) ? 'clean sans' : 'unknown';
  const visualMood = [
    /clay|红土|#8f4b2e|brown|terra/i.test(textCorpus) ? 'clay' : '',
    /court|网球场|tennis|球场|#2f6f4e/i.test(textCorpus) ? 'court sport' : '',
    /dashboard|管理|看板|运营/i.test(textCorpus) ? 'operational' : ''
  ].filter(Boolean).join(', ') || (evidence.length ? 'product-derived' : 'unknown');
  return { componentStyle, layoutDensity, typographyMood, visualMood };
}

function confidenceFor({ colors, evidence, sourceTypes }) {
  const colorCount = new Set(colors.map((item) => item.value)).size;
  if (sourceTypes.has('url') || (sourceTypes.size >= 2 && colorCount >= 4)) return 'high';
  if (colorCount >= 3 && evidence.length >= 3) return 'medium';
  return 'low';
}

function sourceTypeFor(sourceTypes) {
  if (sourceTypes.has('url')) return sourceTypes.size > 1 ? 'mixed' : 'url';
  if (sourceTypes.has('screenshot') && sourceTypes.size === 1) return 'screenshot';
  if (sourceTypes.size > 1) return 'mixed';
  return 'css';
}

async function extractUrlStyle(url, evidence) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    const styles = await page.evaluate(() => {
      const sample = (selector) => {
        const element = document.querySelector(selector);
        if (!element) return {};
        const style = window.getComputedStyle(element);
        return {
          color: style.color,
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
          borderRadius: style.borderRadius,
          fontFamily: style.fontFamily
        };
      };
      return {
        body: sample('body'),
        button: sample('button, a[href]'),
        card: sample('.card, [class*="card"], section')
      };
    });
    const colors = [];
    for (const [scope, style] of Object.entries(styles)) {
      for (const [property, raw] of Object.entries(style)) {
        const value = normalizeHex(raw);
        if (!value) continue;
        const intent = colorIntent(scope, property);
        colors.push({ value, source: url, property: `${scope}.${property}`, intent, weight: 4 });
        addEvidence(evidence, { type: 'url-computed-style', source: url, property: `${scope}.${property}`, value, note: intent || 'computed-style' });
      }
    }
    return colors;
  } finally {
    await browser.close();
  }
}

export async function extractBrandStyle({ projectRoot, demoUrl = '' } = {}) {
  const evidence = [];
  const sourceTypes = new Set();
  const colors = [];
  let componentSignals = { buttons: 0, cards: 0, grids: 0, sport: 0 };
  let textCorpus = '';

  if (/^https?:\/\//i.test(demoUrl)) {
    try {
      colors.push(...await extractUrlStyle(demoUrl, evidence));
      sourceTypes.add('url');
    } catch (error) {
      addEvidence(evidence, {
        type: 'note',
        source: demoUrl,
        property: 'playwright',
        value: 'not-run',
        note: `Playwright URL extraction skipped: ${error.message.split('\n')[0]}`
      });
    }
  }

  const files = await collectFiles(projectRoot);
  for (const relative of files) {
    const absolute = path.join(projectRoot, relative);
    const ext = path.extname(relative).toLowerCase();
    if (/^tailwind\.config\./.test(path.basename(relative))) {
      const text = await readFile(absolute, 'utf8');
      textCorpus += `\n${text}`;
      colors.push(...parseTailwindColors(text, relative, evidence));
      sourceTypes.add('css');
      continue;
    }
    if (STYLE_EXTENSIONS.has(ext)) {
      const text = await readFile(absolute, 'utf8');
      textCorpus += `\n${text}`;
      const cssText = cssTextForFile(text, relative);
      colors.push(...parseCssColors(cssText, relative, evidence));
      if ((text.match(COLOR_RE) || []).length) sourceTypes.add('css');
      continue;
    }
    if (COMPONENT_EXTENSIONS.has(ext)) {
      const text = await readFile(absolute, 'utf8');
      textCorpus += `\n${text}`;
      const signals = parseComponentSignals(text, relative, evidence);
      componentSignals = {
        buttons: componentSignals.buttons + signals.buttons,
        cards: componentSignals.cards + signals.cards,
        grids: componentSignals.grids + signals.grids,
        sport: componentSignals.sport + signals.sport
      };
      continue;
    }
    if (IMAGE_EXTENSIONS.has(ext) && /(?:public|assets|screenshots|docs\/images|logo|favicon|icon)/i.test(relative)) {
      const imageColors = await imageColor(absolute, relative, evidence);
      colors.push(...imageColors.map((value) => ({ value, source: relative, property: 'image', intent: colorIntent(relative), weight: 2 })));
      if (imageColors.length) sourceTypes.add('screenshot');
    }
  }

  const uniqueColors = [];
  const seen = new Set();
  for (const color of colors) {
    const value = normalizeHex(color.value);
    if (!value || seen.has(`${value}:${color.intent}:${color.property}`)) continue;
    seen.add(`${value}:${color.intent}:${color.property}`);
    uniqueColors.push({ ...color, value });
  }

  const primaryColor = choosePrimary(uniqueColors);
  const secondaryColor = chooseSecondary(uniqueColors, primaryColor);
  const backgroundColor = chooseLight(uniqueColors, 'background');
  const surfaceColor = chooseLight(uniqueColors, 'surface') || backgroundColor;
  const textColor = chooseDark(uniqueColors, 'text');
  const borderColor = chooseByIntent(uniqueColors, 'border');
  const mutedColor = chooseByIntent(uniqueColors, 'muted') || borderColor;
  const accentColor = chooseByIntent(uniqueColors, 'accent') || uniqueColors.find((item) => item.value !== primaryColor && item.value !== secondaryColor && saturation(item.value) > 0.2)?.value || '';
  const confidence = confidenceFor({ colors: uniqueColors, evidence, sourceTypes });

  if (confidence === 'low') {
    addEvidence(evidence, { type: 'note', source: projectRoot, property: 'confidence', value: 'low', note: '品牌资产不足，未编造品牌色' });
  }

  return {
    sourceType: sourceTypeFor(sourceTypes),
    primaryColor: confidence === 'low' && !primaryColor ? '' : primaryColor,
    secondaryColor,
    accentColor,
    backgroundColor,
    surfaceColor,
    textColor,
    mutedColor,
    borderColor,
    radiusScale: radiusScale(evidence),
    ...summarizeSignals(componentSignals, textCorpus, evidence),
    confidence,
    evidence: evidence.slice(0, 80)
  };
}

export async function writeBrandStyleProfile({ projectRoot, outDir, demoUrl } = {}) {
  const brandStyle = await extractBrandStyle({ projectRoot, demoUrl });
  await mkdir(outDir, { recursive: true });
  const outputFile = path.join(outDir, 'brand-style.json');
  await writeFile(outputFile, `${JSON.stringify(brandStyle, null, 2)}\n`, 'utf8');
  return outputFile;
}
