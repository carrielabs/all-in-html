#!/usr/bin/env node
import { access, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { OPEN_SOURCE_REPOS } from '../src/open-source.mjs';

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

const vendorDir = path.resolve(argValue('--out', 'vendor'));
await mkdir(vendorDir, { recursive: true });

for (const repo of OPEN_SOURCE_REPOS) {
  const target = path.join(vendorDir, repo.name);
  if (await exists(target)) {
    console.log(`已存在，跳过：${repo.name}`);
    continue;
  }

  console.log(`clone ${repo.name} -> ${target}`);
  const result = spawnSync('git', ['clone', '--depth', '1', repo.url, target], {
    stdio: 'inherit'
  });

  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}

console.log(`开源项目已准备到：${vendorDir}`);
