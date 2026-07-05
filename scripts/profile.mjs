#!/usr/bin/env node
import path from 'node:path';
import { writeProjectProfile } from '../src/project-profile.mjs';

function usage() {
  return `用法:
  npm run profile -- --root /path/to/project --out dist/project-profile

生成 project-profile.json 和 website-content.json，不生成 HTML。`;
}

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

const root = argValue('--root', process.cwd());
const outDir = argValue('--out', path.join(process.cwd(), 'dist', 'profile'));
const demoUrl = argValue('--demo-url', '');
const githubUrl = argValue('--github-url', '');

try {
  const outputFile = await writeProjectProfile({
    projectRoot: path.resolve(root),
    outDir: path.resolve(outDir),
    demoUrl,
    githubUrl
  });
  console.log(`已生成：${outputFile}`);
} catch (error) {
  console.error(error.message);
  console.error(usage());
  process.exit(1);
}
