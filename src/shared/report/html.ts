// builds the professional vigilo security report used for html export, pdf export and printing.
// security rules for this file:
// 1. every dynamic value goes through escapehtml, because startup names and registry values can be attacker controlled.
// 2. the standalone page carries a strict content security policy and contains no javascript at all.
// 3. it loads nothing from the internet: the logo is inline svg and fonts are system fonts.
// the report uses a clean light design so it reads well on screen, on paper and as a pdf.

import type { Finding, SealedReport, ScanReport, Severity } from '../types';
import { SEVERITY_WEIGHT } from '../engine/scoring';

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
const SEVERITY_LABEL: Record<Severity, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
const CONFIDENCE_LABEL = { high: 'High', medium: 'Medium', low: 'Low' } as const;
const GRADE_COLOR: Record<string, string> = { A: '#059669', B: '#0d9488', C: '#d97706', D: '#ea580c', F: '#dc2626' };

/** the vigilo logo as inline svg, so the report needs no external files. */
export const LOGO_SVG = `<svg class="logo" viewBox="0 0 64 64" width="40" height="40" aria-hidden="true"><defs><linearGradient id="vr-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><path d="M32 4 54 12v18c0 14-9.5 24.5-22 30C19.5 54.5 10 44 10 30V12z" fill="none" stroke="url(#vr-g)" stroke-width="5" stroke-linejoin="round"/><circle cx="32" cy="30" r="8.5" fill="url(#vr-g)"/></svg>`;

/** report styles, scoped under .vr so they can also be injected into a page for printing. */
export const REPORT_CSS = `
.vr{--ink:#0f172a;--muted:#475569;--soft:#64748b;--line:#e2e8f0;--panel:#f8fafc;--brand:#0d9488;--violet:#7c3aed;--bad:#dc2626;--warn:#d97706;--ok:#059669;--unk:#64748b;
  color:var(--ink);background:#fff;font:13px/1.6 "Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;max-width:900px;margin:0 auto;padding:36px 40px 48px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.vr *{box-sizing:border-box}
.vr h1{font-size:26px;line-height:1.2;margin:28px 0 6px;letter-spacing:-.01em}
.vr h2{font-size:17px;margin:34px 0 12px;padding-bottom:8px;border-bottom:2px solid var(--ink);break-after:avoid;page-break-after:avoid}
.vr h3{font-size:15px;margin:0}
.vr h4{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--soft);margin:16px 0 6px;break-after:avoid}
.vr p{margin:6px 0}
.vr .mono,.vr pre,.vr code{font-family:Consolas,"JetBrains Mono","Courier New",monospace}
.vr .brandbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:16px;border-bottom:1px solid var(--line)}
.vr .brand{display:flex;align-items:center;gap:12px}
.vr .brand .name{font-size:20px;font-weight:700;letter-spacing:-.02em}
.vr .brand .tag{font-size:11px;color:var(--soft)}
.vr .docmeta{text-align:right;font-size:11px;color:var(--soft);line-height:1.5}
.vr .docmeta strong{color:var(--ink);font-size:12px}
.vr .lead{color:var(--muted);font-size:13.5px}
.vr .notice{margin:14px 0;padding:10px 14px;border-radius:8px;font-size:12px;border:1px solid}
.vr .notice.sample{background:#fffbeb;border-color:#fcd34d;color:#92400e}
.vr .notice.redacted{background:#f0fdfa;border-color:#99f6e4;color:#115e59}
.vr .notice.tampered{background:#fef2f2;border-color:#fca5a5;color:#991b1b}
.vr .scoreband{display:grid;grid-template-columns:170px 1fr;gap:22px;align-items:center;margin-top:22px;padding:20px;border:1px solid var(--line);border-radius:14px;background:var(--panel);break-inside:avoid}
.vr .ring{position:relative;width:150px;height:150px}
.vr .ring svg{transform:rotate(-90deg)}
.vr .ring .val{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.vr .ring .num{font-size:40px;font-weight:700;line-height:1}
.vr .ring .of{font-size:11px;color:var(--soft)}
.vr .tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.vr .tile{background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.vr .tile .k{font-size:10.5px;color:var(--soft);text-transform:uppercase;letter-spacing:.08em}
.vr .tile .v{font-size:22px;font-weight:700;line-height:1.3}
.vr .grade{display:inline-block;font-weight:800;font-size:15px;padding:2px 10px;border-radius:6px;color:#fff}
.vr table{width:100%;border-collapse:collapse;margin:8px 0;font-size:12px}
.vr th,.vr td{text-align:left;padding:7px 9px;border-bottom:1px solid var(--line);vertical-align:top}
.vr th{background:var(--panel);font-weight:600;color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.vr tr{break-inside:avoid;page-break-inside:avoid}
.vr td.mono{font-size:11px;word-break:break-all}
.vr table.ev{table-layout:fixed}
.vr table.ev td{word-break:break-word}
.vr .kv td:first-child{width:34%;color:var(--muted)}
.vr .pill{display:inline-block;font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:99px;white-space:nowrap}
.vr .pill.fail{background:#fee2e2;color:#b91c1c}.vr .pill.warn{background:#fef3c7;color:#b45309}.vr .pill.pass{background:#d1fae5;color:#047857}.vr .pill.unknown{background:#e2e8f0;color:#334155}
.vr .sev{font-weight:600}.vr .sev.critical{color:var(--bad)}.vr .sev.high{color:#ea580c}.vr .sev.medium{color:var(--warn)}.vr .sev.low{color:var(--soft)}
.vr .kev{display:inline-block;font-size:10.5px;font-weight:700;color:#b91c1c;border:1px solid #fca5a5;background:#fef2f2;padding:1px 7px;border-radius:6px}
.vr .finding{border:1px solid var(--line);border-left-width:5px;border-radius:12px;padding:16px 18px;margin:14px 0;break-inside:auto}
.vr .finding.fail{border-left-color:var(--bad)}.vr .finding.warn{border-left-color:var(--warn)}.vr .finding.pass{border-left-color:var(--ok)}.vr .finding.unknown{border-left-color:var(--unk)}
.vr .fhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px;break-after:avoid}
.vr .fmeta{font-size:11.5px;color:var(--soft);margin-top:2px}
.vr .summary{font-weight:600;margin-top:8px}
.vr pre{background:#0f172a;color:#e2e8f0;border-radius:8px;padding:10px 12px;font-size:11px;white-space:pre-wrap;word-break:break-all;margin:4px 0;break-inside:avoid}
.vr .cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.vr .callout{background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 12px;font-size:12px;margin-top:8px;break-inside:avoid}
.vr .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.vr .chip{font-size:10.5px;border:1px solid #ddd6fe;background:#f5f3ff;color:#5b21b6;padding:2px 8px;border-radius:6px}
.vr .chip b{font-family:Consolas,monospace}
.vr .refs{font-size:11px;color:var(--soft);margin-top:8px}
.vr .path{border:1px solid #fecaca;background:#fff7f7;border-radius:12px;padding:14px 16px;margin:12px 0;break-inside:avoid}
.vr .steps{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px}
.vr .step{font-size:11px;border:1px solid #ddd6fe;background:#fff;border-radius:6px;padding:3px 8px}
.vr .arrow{color:var(--bad);font-weight:700}
.vr ol.top{margin:6px 0 0 18px;padding:0}
.vr ol.top li{margin:3px 0}
.vr .integrity{border:1px solid var(--line);border-radius:12px;padding:14px 16px;background:var(--panel);break-inside:avoid}
.vr .hash{font-family:Consolas,monospace;font-size:11px;word-break:break-all;background:#fff;border:1px solid var(--line);border-radius:6px;padding:6px 8px;margin-top:6px}
.vr .endnote{margin-top:36px;padding-top:14px;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:12px;font-size:11px;color:var(--soft)}
.vr .pagebreak{break-before:page;page-break-before:always}
@media (max-width:700px){.vr{padding:20px}.vr .scoreband{grid-template-columns:1fr}.vr .tiles{grid-template-columns:repeat(2,1fr)}.vr .cols{grid-template-columns:1fr}}
`;

/** formats an iso date for the report. */
function when(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toUTCString().replace('GMT', 'UTC');
}

/** a status pill. */
function pill(status: Finding['status']): string {
  return `<span class="pill ${escapeHtml(status)}">${STATUS_LABEL[status]}</span>`;
}

/** builds the plain language executive summary paragraph from the report data. */
export function executiveSummary(report: ScanReport): string {
  const { summary, findings, attackPaths } = report;
  const total = findings.length;
  const verified = total - summary.counts.unknown;
  const issues = summary.counts.fail + summary.counts.warn;
  const kev = findings.filter((f) => (f.status === 'fail' || f.status === 'warn') && f.kevCves.length > 0).length;
  const parts = [
    `Vigilo verified ${verified} of ${total} security checks on this computer and scored it ${summary.score} out of 100 (grade ${summary.grade}).`,
    issues === 0 ? 'No verified check needs attention.' : `${issues} ${issues === 1 ? 'issue needs' : 'issues need'} attention: ${summary.counts.fail} failed and ${summary.counts.warn} ${summary.counts.warn === 1 ? 'warning' : 'warnings'}.`,
  ];
  if (kev > 0) parts.push(`${kev} of these ${kev === 1 ? 'is' : 'are'} linked to vulnerabilities that attackers are actively exploiting, according to the CISA Known Exploited Vulnerabilities catalog, and should be fixed first.`);
  if (attackPaths.length > 0) parts.push(`The weaknesses combine into ${attackPaths.length} realistic attack ${attackPaths.length === 1 ? 'path' : 'paths'}, described in this report.`);
  if (summary.counts.unknown > 0) parts.push(`${summary.counts.unknown} ${summary.counts.unknown === 1 ? 'check' : 'checks'} could not be verified and ${summary.counts.unknown === 1 ? 'was' : 'were'} left out of the score instead of being guessed${report.meta.isAdmin ? '' : '; running Vigilo as administrator usually resolves this'}.`);
  return parts.join(' ');
}

/** renders the circular score gauge. */
function scoreRing(score: number, grade: string): string {
  const r = 64;
  const c = 2 * Math.PI * r;
  const color = GRADE_COLOR[grade] ?? '#0f172a';
  return `<div class="ring"><svg width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="12"/><circle cx="75" cy="75" r="${r}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${((score / 100) * c).toFixed(1)} ${c.toFixed(1)}"/></svg>
  <div class="val"><div class="num">${score}</div><div class="of">out of 100</div></div></div>`;
}

/** renders one detailed finding. */
function findingHtml(f: Finding): string {
  const actionable = f.status === 'fail' || f.status === 'warn';
  const evidence = f.evidence.map((e) => `<tr><td>${escapeHtml(e.source)}</td><td>${escapeHtml(e.key)}</td><td class="mono">${escapeHtml(e.value)}</td></tr>`).join('');
  const rem = actionable && f.remediation
    ? `<h4>Remediation${f.remediation.needsAdmin ? ' (run in PowerShell as administrator)' : ''}</h4>
       <div class="cols"><div><div class="fmeta">Fix</div><pre>${escapeHtml(f.remediation.fix)}</pre></div><div><div class="fmeta">Undo</div><pre>${escapeHtml(f.remediation.rollback)}</pre></div></div>
       <div class="callout"><strong>What could break:</strong> ${escapeHtml(f.remediation.mayBreak)}</div>`
    : '';
  const kev = actionable ? f.kevCves.map((c) => `<span class="kev">Actively exploited: ${escapeHtml(c)}</span>`).join(' ') : '';
  const techniques = f.techniques.map((t) => `<span class="chip"><b>${escapeHtml(t.id)}</b> ${escapeHtml(t.name)}</span>`).join('');
  return `<section class="finding ${escapeHtml(f.status)}">
    <div class="fhead">${pill(f.status)}<h3>${f.priority ? `${f.priority}. ` : ''}${escapeHtml(f.title)}</h3>${kev}</div>
    <div class="fmeta">${actionable ? `<span class="sev ${escapeHtml(f.severity)}">${SEVERITY_LABEL[f.severity]} severity</span> · ` : ''}${CONFIDENCE_LABEL[f.confidence]} confidence · Check ID <span class="mono">${escapeHtml(f.checkId)}</span></div>
    <p class="summary">${escapeHtml(f.summary)}</p>
    <h4>Why it matters</h4><p>${escapeHtml(f.plain)}</p>
    <h4>Technical detail</h4><p>${escapeHtml(f.technical)}</p>
    <h4>Evidence collected</h4>
    <table class="ev"><thead><tr><th style="width:30%">Source</th><th style="width:22%">Key</th><th style="width:48%">Value</th></tr></thead><tbody>${evidence}</tbody></table>
    ${rem}
    <div class="chips">${techniques}</div>
    <div class="refs">References: ${f.references.map(escapeHtml).join(' · ')}</div>
  </section>`;
}

/** builds the report markup (without the page shell) and its css. used by both export and print. */
export function buildReportParts(sealed: SealedReport, options: { integrityOk?: boolean } = {}): { css: string; body: string } {
  const { report, sha256 } = sealed;
  const { meta, summary } = report;
  const actionable = report.findings.filter((f) => f.status === 'fail' || f.status === 'warn');
  const durationSec = Math.max(0, Math.round((Date.parse(meta.finishedAt) - Date.parse(meta.startedAt)) / 1000));
  const gradeColor = GRADE_COLOR[summary.grade] ?? '#0f172a';

  const notices = [
    meta.sample ? '<div class="notice sample"><strong>Sample data.</strong> This report was generated by the Vigilo engine from pre-recorded probe output describing a fictional computer. It does not describe a real machine.</div>' : '',
    meta.redacted ? '<div class="notice redacted"><strong>Redacted report.</strong> The computer name and user name were replaced with [COMPUTER] and [USER] everywhere in this report.</div>' : '',
    options.integrityOk === false ? '<div class="notice tampered"><strong>Integrity warning.</strong> This report data was modified after it was created. Do not rely on it.</div>' : '',
  ].join('');

  const actionPlan = actionable.length
    ? `<table><thead><tr><th>#</th><th>Check</th><th>Status</th><th>Severity</th><th>Finding</th></tr></thead><tbody>${actionable
        .map((f) => `<tr><td>${f.priority}</td><td><strong>${escapeHtml(f.title)}</strong>${f.kevCves.length ? '<br><span class="kev">Actively exploited</span>' : ''}</td><td>${pill(f.status)}</td><td><span class="sev ${escapeHtml(f.severity)}">${SEVERITY_LABEL[f.severity]}</span></td><td>${escapeHtml(f.summary)}</td></tr>`)
        .join('')}</tbody></table>`
    : '<p>Every verified check passed. No action is required.</p>';

  const paths = report.attackPaths.length
    ? report.attackPaths
        .map((p) => `<div class="path"><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.story)}</p><p><strong>Impact:</strong> ${escapeHtml(p.impact)}</p>
          <p class="fmeta">Made possible by: ${p.checkIds.map((id) => escapeHtml(report.findings.find((f) => f.checkId === id)?.title ?? id)).join(', ')}</p>
          <div class="steps">${p.steps.map((s, i) => `${i ? '<span class="arrow">&rarr;</span>' : ''}<span class="step"><b class="mono">${escapeHtml(s.id)}</b> ${escapeHtml(s.name)}</span>`).join('')}</div></div>`)
        .join('')
    : '<p>None of the weaknesses found combine into a known attack path.</p>';

  const startup = report.startupEntries.length
    ? `<h2>Startup Program Inventory</h2><p class="lead">Every program that starts automatically at sign in, as read from Windows. Flagged entries match patterns commonly used by malware and should be reviewed.</p>
       <table><thead><tr><th style="width:20%">Name</th><th>Command</th><th style="width:22%">Assessment</th></tr></thead><tbody>${report.startupEntries
         .map((e) => `<tr><td>${escapeHtml(e.name)}</td><td class="mono">${escapeHtml(e.command)}</td><td>${e.suspicious ? `<span class="pill warn">Review</span><br>${escapeHtml(e.reasons.join('; '))}` : '<span class="pill pass">No known pattern</span>'}</td></tr>`)
         .join('')}</tbody></table>`
    : '';

  const weights = (Object.keys(SEVERITY_WEIGHT) as Severity[]).map((s) => `<tr><td>${SEVERITY_LABEL[s]}</td><td>${SEVERITY_WEIGHT[s]}</td></tr>`).join('');

  const body = `<div class="vr">
  <div class="brandbar">
    <div class="brand">${LOGO_SVG}<div><div class="name">Vigilo</div><div class="tag">Scans everything. Sends nothing.</div></div></div>
    <div class="docmeta"><strong>Security Posture Report</strong><br>Report ID <span class="mono">${escapeHtml(meta.scanId)}</span><br>Generated ${escapeHtml(when(meta.finishedAt))}</div>
  </div>

  <h1>Windows Security Posture Report</h1>
  <p class="lead">Prepared for <strong>${escapeHtml(meta.hostname)}</strong> · ${escapeHtml(meta.osCaption)} · Generated offline by Vigilo ${escapeHtml(meta.appVersion)}</p>
  ${notices}

  <div class="scoreband">
    ${scoreRing(summary.score, summary.grade)}
    <div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><span class="grade" style="background:${gradeColor}">Grade ${escapeHtml(summary.grade)}</span><span class="fmeta">Verified coverage ${summary.coverage}%</span></div>
      <div class="tiles">
        <div class="tile"><div class="k">Fail</div><div class="v" style="color:var(--bad)">${summary.counts.fail}</div></div>
        <div class="tile"><div class="k">Warning</div><div class="v" style="color:var(--warn)">${summary.counts.warn}</div></div>
        <div class="tile"><div class="k">Pass</div><div class="v" style="color:var(--ok)">${summary.counts.pass}</div></div>
        <div class="tile"><div class="k">Unknown</div><div class="v" style="color:var(--unk)">${summary.counts.unknown}</div></div>
      </div>
    </div>
  </div>

  <h2>Executive Summary</h2>
  <p>${escapeHtml(executiveSummary(report))}</p>
  ${actionable.length ? `<p><strong>Fix these first:</strong></p><ol class="top">${actionable.slice(0, 3).map((f) => `<li><strong>${escapeHtml(f.title)}:</strong> ${escapeHtml(f.summary)}</li>`).join('')}</ol>` : ''}

  <h2>Scan Details</h2>
  <table class="kv"><tbody>
    <tr><td>Computer</td><td>${escapeHtml(meta.hostname)}</td></tr>
    <tr><td>User</td><td>${escapeHtml(meta.username)}</td></tr>
    <tr><td>Operating system</td><td>${escapeHtml(meta.osCaption)} (build ${escapeHtml(meta.osBuild)})</td></tr>
    <tr><td>Privileges</td><td>${meta.isAdmin ? 'Administrator (full scan)' : 'Standard user (some checks use fallback sources or are Unknown)'}</td></tr>
    <tr><td>Scan started</td><td>${escapeHtml(when(meta.startedAt))}</td></tr>
    <tr><td>Scan finished</td><td>${escapeHtml(when(meta.finishedAt))} (${durationSec} seconds)</td></tr>
    <tr><td>Checks performed</td><td>${report.findings.length}</td></tr>
    <tr><td>Exploited vulnerability source</td><td>${escapeHtml(meta.kevSnapshot)}</td></tr>
    <tr><td>Generated by</td><td>Vigilo ${escapeHtml(meta.appVersion)}, offline and read-only</td></tr>
  </tbody></table>

  <h2>Priority Action Plan</h2>
  <p class="lead">Ordered by real-world risk: actively exploited issues first, then severity, then issues that are part of an attack path.</p>
  ${actionPlan}

  <h2>Attack Paths</h2>
  <p class="lead">Each path appears only when every weakness it needs is present. Steps are mapped to MITRE ATT&amp;CK techniques.</p>
  ${paths}

  <h2 class="pagebreak">Detailed Findings</h2>
  ${report.findings.map(findingHtml).join('')}

  ${startup}

  <h2>Methodology</h2>
  <p><strong>Read-only collection.</strong> Vigilo runs a fixed allowlist of read-only PowerShell probes. They read settings and never change them. No data is sent over the network.</p>
  <p><strong>Statuses.</strong> Pass means the setting is secure. Warning means it is partly secure. Fail means it is insecure. Unknown means Vigilo could not verify it, so it reports that instead of guessing.</p>
  <p><strong>Confidence.</strong> High confidence comes from authoritative sources such as dedicated cmdlets or effective policy. Medium confidence comes from fallback sources or pattern-based analysis.</p>
  <p><strong>Score.</strong> The score is the share of security weight satisfied. A pass earns the full weight of its check, a warning earns half and a fail earns none. Unknown checks are left out and reduce coverage instead. A failed critical check caps the grade at D.</p>
  <table style="max-width:320px"><thead><tr><th>Severity</th><th>Weight</th></tr></thead><tbody>${weights}</tbody></table>
  <p><strong>Limits.</strong> Update age is based on installed update dates, without contacting Microsoft. Startup analysis covers Run keys and Startup folders. Password policy applies to local accounts only.</p>

  <h2>Integrity and Privacy</h2>
  <div class="integrity">
    <p>The report data is sealed with a SHA-256 hash at the moment it is created. Any later change to the data produces a different hash. To verify, export the report as Sealed JSON and open it in the Vigilo web viewer.</p>
    <div class="hash">SHA-256 ${escapeHtml(sha256)}</div>
    <p style="margin-top:10px">This report was produced entirely on the scanned computer. Vigilo has no servers, no accounts and no telemetry.</p>
  </div>

  <div class="endnote"><span>Generated by Vigilo ${escapeHtml(meta.appVersion)} · github.com/Irtaza1927/Vigilo</span><span>Report ID ${escapeHtml(meta.scanId)}</span></div>
</div>`;

  return { css: REPORT_CSS, body };
}

/** builds the complete standalone html document for a sealed report. */
export function buildHtmlReport(sealed: SealedReport, options: { integrityOk?: boolean } = {}): string {
  const { css, body } = buildReportParts(sealed, options);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Vigilo ${escapeHtml(sealed.report.meta.appVersion)}">
<title>Vigilo Security Report: ${escapeHtml(sealed.report.meta.hostname)}</title>
<style>@page{size:A4;margin:14mm 12mm}html{background:#eef2f6}body{margin:0;padding:24px 0}@media print{html{background:#fff}body{padding:0}}${css}
.vr{box-shadow:0 10px 40px -12px rgba(15,23,42,.25);border-radius:6px}@media print{.vr{box-shadow:none;border-radius:0;padding:0;max-width:none}}</style>
</head><body>${body}</body></html>`;
}
