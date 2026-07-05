import path from 'node:path';

export function slugify(value) {
  return String(value || 'project')
    .trim()
    .toLowerCase()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function normalizeGithubRemote(remote) {
  const value = String(remote || '').trim();
  if (!value) return '';

  const sshMatch = value.match(/^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/);
  if (sshMatch) return `https://github.com/${sshMatch[1]}/${sshMatch[2]}`;

  const httpsMatch = value.match(/^(https:\/\/github\.com\/[^/]+\/.+?)(?:\.git)?$/);
  if (httpsMatch) return httpsMatch[1];

  return value;
}

export function relativeProjectLink(slug) {
  return path.posix.join(slug, 'index.html');
}
