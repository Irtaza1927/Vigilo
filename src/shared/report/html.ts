// builds the standalone html report that users can save, print or share.
// security rules for this file:
// 1. every dynamic value goes through escapehtml, because startup names and registry values can be attacker controlled.
// 2. the page carries a strict content security policy and contains no javascript at all.
// 3. it loads nothing from the internet: fonts and styles are inline.

import type { Finding, SealedReport } from '../types';

/** escapes text for safe use inside html content and attributes. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STATUS_LABEL = { pass: 'Pass', warn: 'Warning', fail: 'Fail', unknown: 'Unknown' } as const;

/** renders one finding as an html block. */
function findingHtml(f: Finding): string {
  const evidence = f.evidence
    .map((e) => `<tr><td>${escapeHtml(e.source)}</td><td>${escapeHtml(e.key)}</td><td class="mono">${escapeHtml(e.value)}</td></tr>`)
    .join('');
  const rem = f.remediation && (f.status === 'fail' || f.status === 'warn')
    ? `<h4>How to fix${f.remediation.needsAdmin ? ' (run PowerShell as administrator)' : ''}</h4><pre>${escapeHtml(f.remediation.fix)}</pre>
       <h4>Undo</h4><pre>${escapeHtml(f.remediation.rollback)}</pre>
       <p class="note"><strong>What could break:</strong> ${escapeHtml(f.remediation.mayBreak)}</p>`
    : '';
  const kev = f.kevCves.length ? `<span class="tag kev">Actively exploited: ${escapeHtml(f.kevCves.join(', '))}</span>` : '';
  const techniques = f.techniques.map((t) => `<span class="tag">${escapeHtml(t.id)} ${escapeHtml(t.name)}</span>`).join('');
  return `<section class="finding ${escapeHtml(f.status)}">
    <div class="head"><span class="pill ${escapeHtml(f.status)}">${STATUS_LABEL[f.status]}</span>
    <h3>${f.priority ? `#${f.priority} ` : ''}${escapeHtml(f.title)}</h3>
    <span class="meta">${escapeHtml(f.severity)} severity, ${escapeHtml(f.confidence)} confidence</span></div>
    <p class="summary">${escapeHtml(f.summary)}</p>
    <p>${escapeHtml(f.plain)}</p>
    <div class="tags">${kev}${techniques}</div>
    <table><thead><tr><th>Source</th><th>Key</th><th>Value</th></tr></thead><tbody>${evidence}</tbody></table>
    ${rem}
  </section>`;
}

/** builds the complete html document for a sealed report. */
export function buildHtmlReport(sealed: SealedReport): string {
  const { report, sha256 } = sealed;
  const { meta, summary } = report;
  const paths = report.attackPaths
    .map((p) => `<section class="path"><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.story)}</p><p class="note"><strong>Impact:</strong> ${escapeHtml(p.impact)}</p>
      <ol>${p.steps.map((s) => `<li><span class="mono">${escapeHtml(s.id)}</span> ${escapeHtml(s.name)}</li>`).join('')}</ol></section>`)
    .join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vigilo Security Report</title>
<style>
body{margin:0;background:#0b0d12;color:#e6e8ef;font:15px/1.55 system-ui,Segoe UI,Arial,sans-serif}
main{max-width:960px;margin:0 auto;padding:40px 24px}
h1{font-size:28px;margin:0}h2{margin-top:40px;font-size:20px}h3{margin:0;font-size:17px}h4{margin:16px 0 6px;font-size:13px;color:#9aa3b5;text-transform:uppercase;letter-spacing:.06em}
.hero{display:flex;gap:24px;align-items:center;padding:24px;border:1px solid #232838;border-radius:20px;background:#121620}
.score{font-size:56px;font-weight:700;color:#5eead4}.grade{font-size:22px;color:#c4b5fd}
.meta,.note{color:#9aa3b5;font-size:13px}.mono,pre{font-family:Consolas,monospace;font-size:12.5px}
pre{background:#0b0d12;border:1px solid #232838;border-radius:10px;padding:12px;white-space:pre-wrap;word-break:break-all}
.finding,.path{border:1px solid #232838;border-radius:16px;padding:20px;margin:14px 0;background:#121620}
.finding.fail{border-left:4px solid #f87171}.finding.warn{border-left:4px solid #fbbf24}.finding.pass{border-left:4px solid #34d399}.finding.unknown{border-left:4px solid #64748b}
.head{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.summary{font-weight:600}
.pill{font-size:12px;font-weight:700;padding:3px 10px;border-radius:99px}.pill.fail{background:#3b1517;color:#fca5a5}.pill.warn{background:#3a2a0b;color:#fcd34d}.pill.pass{background:#0f2e24;color:#6ee7b7}.pill.unknown{background:#1e2533;color:#cbd5e1}
.tags{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tag{font-size:12px;padding:2px 8px;border:1px solid #2c3346;border-radius:8px;color:#c7cbd6}.tag.kev{border-color:#7f1d1d;color:#fca5a5}
table{width:100%;border-collapse:collapse;margin-top:10px}td,th{text-align:left;padding:6px 8px;border-bottom:1px solid #1d2230;vertical-align:top;font-size:13px}th{color:#9aa3b5;font-weight:600}
footer{margin-top:48px;color:#6b7385;font-size:12px;word-break:break-all}
@media print{body{background:#fff;color:#111}.hero,.finding,.path{background:#fff;border-color:#ccc}pre{background:#f5f5f5;border-color:#ddd}}
</style></head><body><main>
<p class="meta">Vigilo Security Report${meta.sample ? ' (Sample data)' : ''}${meta.redacted ? ' (Redacted)' : ''}</p>
<div class="hero"><div><div class="score">${summary.score}</div><div class="grade">Grade ${escapeHtml(summary.grade)}</div></div>
<div><h1>${escapeHtml(meta.hostname)}</h1><p class="meta">${escapeHtml(meta.osCaption)} (build ${escapeHtml(meta.osBuild)})<br>
Scanned ${escapeHtml(new Date(meta.finishedAt).toUTCString())}${meta.isAdmin ? ', as administrator' : ', without administrator rights'}<br>
Coverage ${summary.coverage}%: ${summary.counts.fail} fail, ${summary.counts.warn} warning, ${summary.counts.pass} pass, ${summary.counts.unknown} unknown</p></div></div>
${paths ? `<h2>Attack Paths</h2>${paths}` : ''}
<h2>Findings</h2>${report.findings.map(findingHtml).join('')}
<footer>Generated offline by Vigilo ${escapeHtml(meta.appVersion)}. No data left this computer.<br>
KEV source: ${escapeHtml(meta.kevSnapshot)}<br>Report SHA-256: ${escapeHtml(sha256)}</footer>
</main></body></html>`;
}
