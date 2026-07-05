const NEGATIVE_LETTER_SPACING = /letter-spacing:\s*-\d*\.?\d+(?:em|rem|px|%)/i;
const FAKE_CONTENT = /待补充|这里补充|产品截图待补充|Image Placeholder|Lorem/i;

export function normalizeStaticVisualCss(html) {
  return html.replace(/letter-spacing:\s*-\d*\.?\d+(?:em|rem|px|%)/gi, 'letter-spacing: 0');
}

export function auditStaticVisualQuality(label, html) {
  const findings = [];
  if (NEGATIVE_LETTER_SPACING.test(html)) {
    findings.push('negative-letter-spacing');
  }
  if (FAKE_CONTENT.test(html)) {
    findings.push('fake-or-placeholder-content');
  }
  if (!/data-template-source=/.test(html)) {
    findings.push('missing-template-source');
  }
  if (!/data-style-source=/.test(html)) {
    findings.push('missing-style-source');
  }
  if (!/data-injection-mode=/.test(html)) {
    findings.push('missing-injection-mode');
  }
  if (!/data-huashu-style=/.test(html)) {
    findings.push('missing-huashu-style');
  }

  return {
    label,
    passed: findings.length === 0,
    findings
  };
}

export function assertStaticVisualQuality(audit) {
  if (!audit.passed) {
    throw new Error(`${audit.label} static visual audit failed: ${audit.findings.join(', ')}`);
  }
}
