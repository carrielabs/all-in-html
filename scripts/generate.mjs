#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { publishProjects } from '../src/publish.mjs';

function usage() {
  return `用法:
  npm run generate -- --config projects.json --out dist

projects.json 示例:
{
  "projects": [
    {
      "root": "/path/to/project",
      "style": "saas",
      "demoUrl": "https://demo.example.com",
      "githubUrl": "https://github.com/user/repo"
    }
  ]
}`;
}

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

const configFile = argValue('--config', 'projects.json');
const outDir = path.resolve(argValue('--out', 'dist'));

try {
  const config = JSON.parse(await readFile(path.resolve(configFile), 'utf8'));
  const projects = (config.projects || []).map((project) => ({
    ...project,
    root: path.resolve(project.root)
  }));

  if (!projects.length) {
    throw new Error('projects 不能为空');
  }

  const result = await publishProjects({ projects, outDir });
  console.log(`已生成 ${result.projects.length} 个项目官网：${outDir}`);
} catch (error) {
  console.error(error.message);
  console.error(usage());
  process.exit(1);
}
