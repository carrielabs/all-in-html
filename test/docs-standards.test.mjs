import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const ROOT = path.resolve(import.meta.dirname, '..');

const requiredFiles = [
  'README.md',
  'PRD.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'LICENSE',
  '.env.example',
  'projects.example.json',
  'docs/README.md',
  'docs/prd/README.md',
  'docs/prd/product-prd.md',
  'docs/prd/website-prd.md',
  'docs/handoff/README.md',
  'docs/handoff/file-organization.md',
  'docs/handoff/checklist.md',
  'docs/open-source/README.md',
  'docs/open-source/license-review.md',
  'docs/implementation/functional-logic.md'
];

const scannedDocs = [
  'README.md',
  'PRD.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'docs/README.md',
  'docs/prd/README.md',
  'docs/prd/product-prd.md',
  'docs/prd/website-prd.md',
  'docs/handoff/README.md',
  'docs/handoff/file-organization.md',
  'docs/handoff/checklist.md',
  'docs/open-source/README.md',
  'docs/open-source/license-review.md',
  'docs/implementation/functional-logic.md'
];

const forbiddenPatterns = [
  /待补充/,
  /这里补充/,
  /产品截图待补充/,
  /智能化赋能/,
  /全方位提升/,
  /一站式解决方案/,
  /重塑项目展示方式/,
  /深度洞察用户需求/,
  /打造高质量体验/,
  /\/Users\/shaobaolu\/Desktop\/all in html/,
  /\ball in html\b/
];

test('handoff and PRD source documents exist', () => {
  for (const file of requiredFiles) {
    assert.ok(existsSync(path.join(ROOT, file)), `${file} should exist`);
  }
});

test('handoff and PRD documents avoid placeholders and old local paths', async () => {
  for (const file of scannedDocs) {
    const text = await readFile(path.join(ROOT, file), 'utf8');
    for (const pattern of forbiddenPatterns) {
      assert.doesNotMatch(text, pattern, `${file} should not match ${pattern}`);
    }
  }
});

test('website PRD stays focused on website content instead of implementation detail', async () => {
  const text = await readFile(path.join(ROOT, 'docs/prd/website-prd.md'), 'utf8');
  assert.match(text, /官网内容 PRD/);
  assert.doesNotMatch(text, /##\s+\d+\.\s+需求详情/);
  assert.doesNotMatch(text, /npm run verify/);
});
