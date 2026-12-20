// unit tests for the vigilo engine: checks, scoring, attack paths, redaction, sealing, validation and report safety.
// every check is tested against realistic powershell output, including failure and edge cases.

import { describe, expect, it } from 'vitest';
import { CHECKS } from '../src/shared/checks';
import { decodeProductState } from '../src/shared/checks/defender';
import { analyseStartup } from '../src/shared/checks/startup';
import { buildReport } from '../src/shared/engine/buildReport';
import { compareReports } from '../src/shared/engine/drift';
import { bundledKev, parseKev } from '../src/shared/engine/kev';
import { redactReport } from '../src/shared/engine/redact';
import { scoreFindings } from '../src/shared/engine/scoring';
import { seal, verifySeal, webSha256 } from '../src/shared/engine/seal';
import { validateSealed } from '../src/shared/engine/validate';
import { PROBES } from '../src/shared/probes';
import { buildHtmlReport, executiveSummary } from '../src/shared/report/html';
import { SAMPLE_RAW, buildSampleReport } from '../src/shared/sample';
import { isAllowedReference, attackUrl } from '../src/shared/api';
import type { RawResults } from '../src/shared/types';

/** runs one check by id against raw data. */
function run(id: string, raw: RawResults) {
  const check = CHECKS.find((c) => c.id === id);
  if (!check) throw new Error(`no check ${id}`);
  return check.evaluate(raw);
}

/** shorthand for a successful probe outcome. */
const ok = (data: unknown) => ({ ok: true as const, data });

describe('every check', () => {
  it('returns unknown, never pass, when its probe failed', () => {
    for (const c of CHECKS) {
      const raw: RawResults = Object.fromEntries(c.probeIds.map((p) => [p, { ok: false as const, error: 'Access denied' }]));
      expect(c.evaluate(raw).status, c.id).toBe('unknown');
    }
  });
  it('returns unknown when the probe returned nothing', () => {
    for (const c of CHECKS) {
      const raw: RawResults = Object.fromEntries(c.probeIds.map((p) => [p, ok(null)]));
      expect(c.evaluate(raw).status, c.id).toBe('unknown');
    }
  });
  it('has a fix and an undo for every check', () => {
    for (const c of CHECKS) {
      expect(c.remediation?.fix.length, c.id).toBeGreaterThan(5);
      expect(c.remediation?.rollback.length, c.id).toBeGreaterThan(5);
    }
  });
});

describe('updates', () => {
  const base = { hotfixes: [{ id: 'KB1', installedOn: '2026-12-01' }], rebootRequired: false, cbsRebootPending: false, serviceStartType: 'Manual', pausedUntil: '', today: '2026-12-20' };
  it('passes when recent', () => expect(run('updates', { updates: ok(base) }).status).toBe('pass'));
  it('warns after 35 days', () => expect(run('updates', { updates: ok({ ...base, hotfixes: [{ id: 'KB1', installedOn: '2026-11-10' }] }) }).status).toBe('warn'));
  it('fails after 60 days', () => expect(run('updates', { updates: ok({ ...base, hotfixes: [{ id: 'KB1', installedOn: '2026-09-01' }] }) }).status).toBe('fail'));
  it('fails critically when the service is disabled', () => {
    const r = run('updates', { updates: ok({ ...base, serviceStartType: 'Disabled' }) });
    expect([r.status, r.severity]).toEqual(['fail', 'critical']);
  });
  it('handles powershell collapsing a one item array into an object', () => {
    expect(run('updates', { updates: ok({ ...base, hotfixes: { id: 'KB1', installedOn: '2026-12-01' } }) }).status).toBe('pass');
  });
  it('warns when updates are paused', () => expect(run('updates', { updates: ok({ ...base, pausedUntil: '2027-01-15T00:00:00Z' }) }).status).toBe('warn'));
});

describe('firewall', () => {
  const p = (name: string, enabled: string, inbound = 'Block') => ({ name, enabled, inbound });
  it('passes when all profiles are on', () => expect(run('firewall', { firewall: ok({ profiles: [p('Domain', 'True'), p('Private', 'True'), p('Public', 'True')] }) }).status).toBe('pass'));
  it('fails critically when public is off', () => {
    const r = run('firewall', { firewall: ok({ profiles: [p('Domain', 'True'), p('Private', 'True'), p('Public', 'False')] }) });
    expect([r.status, r.severity]).toEqual(['fail', 'critical']);
  });
  it('warns when inbound is allowed by default', () => expect(run('firewall', { firewall: ok({ profiles: [p('Domain', 'True', 'Allow')] }) }).status).toBe('warn'));
});

describe('bitlocker', () => {
  it('passes with the cmdlet reporting full encryption', () => {
    const r = run('bitlocker', { bitlocker: ok({ drive: 'C:', cmdlet: { protection: 'On', volumeStatus: 'FullyEncrypted', percent: 100 }, shell: 1 }) });
    expect([r.status, r.confidence]).toEqual(['pass', 'high']);
  });
  it('fails when protection is suspended on an encrypted drive', () => {
    expect(run('bitlocker', { bitlocker: ok({ drive: 'C:', cmdlet: { protection: 'Off', volumeStatus: 'FullyEncrypted', percent: 100 }, shell: 5 }) }).status).toBe('fail');
  });
  it('falls back to the shell property at medium confidence without admin', () => {
    const r = run('bitlocker', { bitlocker: ok({ drive: 'C:', cmdlet: null, cmdletError: 'Access denied', shell: 1 }) });
    expect([r.status, r.confidence]).toEqual(['pass', 'medium']);
  });
  it('stays unknown when neither source is clear', () => {
    expect(run('bitlocker', { bitlocker: ok({ drive: 'C:', cmdlet: null, shell: null }) }).status).toBe('unknown');
  });
});

describe('defender', () => {
  const mp = { serviceEnabled: true, antivirusEnabled: true, realTime: true, tamper: true, signatureAge: 1, runningMode: 'Normal' };
  it('decodes security center product state', () => {
    expect(decodeProductState(397568)).toEqual({ enabled: true, upToDate: true });
    expect(decodeProductState(393472)).toEqual({ enabled: false, upToDate: true });
  });
  it('passes when everything is on', () => expect(run('defender', { defender: ok({ mp, av: [] }) }).status).toBe('pass'));
  it('fails critically when real-time is off', () => expect(run('defender', { defender: ok({ mp: { ...mp, realTime: false }, av: [] }) }).severity).toBe('critical'));
  it('credits a third-party antivirus when defender is passive', () => {
    const r = run('defender', { defender: ok({ mp: { ...mp, realTime: false, runningMode: 'Passive Mode' }, av: [{ name: 'ESET Security', state: 266240 }] }) });
    expect(r.status).toBe('pass');
  });
  it('warns on old signatures and missing tamper protection', () => {
    expect(run('defender', { defender: ok({ mp: { ...mp, signatureAge: 9 }, av: [] }) }).status).toBe('warn');
    expect(run('defender', { defender: ok({ mp: { ...mp, tamper: false }, av: [] }) }).status).toBe('warn');
  });
});

describe('smb', () => {
  it('fails when the cmdlet reports smbv1 on', () => expect(run('smb', { smb: ok({ cmdlet: { smb1: true, requireSigning: true }, registry: {}, smb1ClientStart: 'Missing', serverRunning: true }) }).status).toBe('fail'));
  it('fails when only the smbv1 client driver is enabled', () => expect(run('smb', { smb: ok({ cmdlet: { smb1: false, requireSigning: true }, registry: {}, smb1ClientStart: '3', serverRunning: true }) }).status).toBe('fail'));
  it('passes from registry fallback when smbv1 is not installed', () => {
    const r = run('smb', { smb: ok({ cmdlet: null, registry: { smb1: null, requireSigning: 1 }, smb1ClientStart: 'Missing', serverRunning: true }) });
    expect([r.status, r.confidence]).toEqual(['pass', 'medium']);
  });
  it('warns when signing is not required on a running server', () => expect(run('smb', { smb: ok({ cmdlet: { smb1: false, requireSigning: false }, registry: {}, smb1ClientStart: '4', serverRunning: true }) }).status).toBe('warn'));
  it('ignores signing when file sharing is not running', () => expect(run('smb', { smb: ok({ cmdlet: { smb1: false, requireSigning: false }, registry: {}, smb1ClientStart: '4', serverRunning: false }) }).status).toBe('pass'));
});

describe('accounts', () => {
  it('fails when guest is enabled', () => expect(run('accounts', { accounts: ok({ guest: { name: 'Gast', enabled: true }, minPasswordLength: 14, lockoutThreshold: 5 }) }).status).toBe('fail'));
  it('warns on no lockout', () => expect(run('accounts', { accounts: ok({ guest: { name: 'Guest', enabled: false }, minPasswordLength: 14, lockoutThreshold: 0 }) }).status).toBe('warn'));
  it('passes a strong policy', () => expect(run('accounts', { accounts: ok({ guest: { name: 'Guest', enabled: false }, minPasswordLength: 14, lockoutThreshold: 5 }) }).status).toBe('pass'));
  it('never passes when part of the policy could not be read', () => {
    expect(run('accounts', { accounts: ok({ guest: { name: 'Guest', enabled: false }, minPasswordLength: null, lockoutThreshold: null, policyError: 'Object reference not set' }) }).status).toBe('unknown');
    expect(run('accounts', { accounts: ok({ guest: { name: 'Guest', enabled: false }, minPasswordLength: null, lockoutThreshold: '10' }) }).status).toBe('unknown');
  });
  it('reads net accounts text values, including Never for no lockout', () => {
    expect(run('accounts', { accounts: ok({ guest: { name: 'Guest', enabled: false }, minPasswordLength: '0', lockoutThreshold: '10' }) }).status).toBe('fail');
    const never = run('accounts', { accounts: ok({ guest: { name: 'Guest', enabled: false }, minPasswordLength: '14', lockoutThreshold: 'Never' }) });
    expect([never.status, never.severity]).toEqual(['warn', 'medium']);
    expect(run('accounts', { accounts: ok({ guest: { name: 'Guest', enabled: false }, minPasswordLength: '14', lockoutThreshold: '5' }) }).status).toBe('pass');
  });
});

describe('startup', () => {
  it('flags hidden encoded powershell', () => expect(analyseStartup({ name: 'x', command: 'powershell -w hidden -enc SQBFAFgAIAAoAE4AZQB3AC0ATwBi', location: '', user: '' }).suspicious).toBe(true));
  it('flags temp folder executables', () => expect(analyseStartup({ name: 'x', command: 'C:\\Users\\a\\AppData\\Local\\Temp\\upd.exe', location: '', user: '' }).suspicious).toBe(true));
  it('does not flag normal apps', () => {
    expect(analyseStartup({ name: 'OneDrive', command: '"C:\\Users\\a\\AppData\\Local\\Microsoft\\OneDrive\\OneDrive.exe" /background', location: '', user: '' }).suspicious).toBe(false);
    expect(analyseStartup({ name: 'SecurityHealth', command: '%windir%\\system32\\SecurityHealthSystray.exe', location: '', user: '' }).suspicious).toBe(false);
  });
  it('warns rather than fails, because it is a heuristic', () => expect(run('startup', SAMPLE_RAW).status).toBe('warn'));
});

describe('rdp and uac', () => {
  it('passes when rdp is off', () => expect(run('rdp', { rdp: ok({ deny: 1, nla: 1 }) }).status).toBe('pass'));
  it('fails critically when rdp is on without nla', () => expect(run('rdp', { rdp: ok({ deny: 0, nla: 0 }) }).severity).toBe('critical'));
  it('lets group policy override local values', () => expect(run('rdp', { rdp: ok({ deny: 0, nla: 0, policyDeny: 1 }) }).status).toBe('pass'));
  it('fails when uac is off', () => expect(run('uac', { uac: ok({ enableLua: 0 }) }).status).toBe('fail'));
  it('fails when admin elevation is silent', () => expect(run('uac', { uac: ok({ enableLua: 1, consentPromptAdmin: 0, secureDesktop: 1 }) }).status).toBe('fail'));
});

describe('report engine', () => {
  const report = buildSampleReport();

  it('builds the sample report with expected results', () => {
    const status = Object.fromEntries(report.findings.map((f) => [f.checkId, f.status]));
    expect(status).toMatchObject({ updates: 'pass', firewall: 'fail', bitlocker: 'fail', defender: 'warn', smb: 'fail', accounts: 'fail', startup: 'warn', rdp: 'pass', uac: 'pass' });
  });
  it('puts actively exploited issues first', () => {
    expect(report.findings[0].checkId).toBe('smb');
    expect(report.findings[0].kevCves).toEqual(['CVE-2017-0144']);
  });
  it('caps the grade at d when a critical check fails', () => {
    expect(['D', 'F']).toContain(report.summary.grade);
  });
  it('builds only attack paths whose requirements are all weak', () => {
    const ids = report.attackPaths.map((p) => p.id).sort();
    expect(ids).toEqual(['network-worm', 'silent-persistence', 'stolen-laptop']);
  });
  it('scores unknown as coverage loss, not as a pass', () => {
    const all = scoreFindings(report.findings.map((f) => ({ ...f, status: 'unknown' as const })));
    expect([all.score, all.coverage]).toEqual([0, 0]);
    const perfect = scoreFindings(report.findings.map((f) => ({ ...f, status: 'pass' as const })));
    expect([perfect.score, perfect.grade, perfect.coverage]).toEqual([100, 'A', 100]);
  });
  it('survives a check that throws', () => {
    const broken = buildReport({ ...SAMPLE_RAW, firewall: ok({ profiles: [{ get name() { throw new Error('boom'); } }] }) }, report.meta, bundledKev());
    expect(broken.findings.find((f) => f.checkId === 'firewall')?.status).toBe('unknown');
  });
  it('only reports kev cves that exist in the loaded catalog', () => {
    const empty = buildReport(SAMPLE_RAW, report.meta, { label: 'empty', cves: new Set() });
    expect(empty.findings.every((f) => f.kevCves.length === 0)).toBe(true);
    expect(parseKev({ vulnerabilities: [{ cveID: 'not-a-cve' }] }, 'x')).toBeNull();
  });
});

describe('privacy and integrity', () => {
  const report = buildSampleReport();

  it('redacts host and user names from every string', () => {
    const text = JSON.stringify(redactReport(report));
    expect(text).not.toMatch(/DEMO-LAPTOP/i);
    expect(text).not.toMatch(/\\alex\\/i);
    expect(text).toContain('[COMPUTER]');
  });
  it('detects any change to a sealed report', async () => {
    const sealed = await seal(report, webSha256);
    expect(await verifySeal(sealed, webSha256)).toBe(true);
    const tampered = JSON.parse(JSON.stringify(sealed));
    tampered.report.summary.score = 100;
    expect(await verifySeal(tampered, webSha256)).toBe(false);
  });
  it('accepts a valid sealed file and rejects malformed ones', async () => {
    const sealed = JSON.parse(JSON.stringify(await seal(report, webSha256)));
    expect(validateSealed(sealed).report.findings.length).toBe(CHECKS.length);
    expect(() => validateSealed({ ...sealed, sha256: 'xyz' })).toThrow();
    expect(() => validateSealed({ ...sealed, report: { ...sealed.report, schema: 'other' } })).toThrow();
    const bad = JSON.parse(JSON.stringify(sealed));
    bad.report.findings[0].status = 'hacked';
    expect(() => validateSealed(bad)).toThrow();
  });
  it('escapes attacker controlled text in the html report', async () => {
    const evil = buildReport(
      { ...SAMPLE_RAW, startup: ok({ entries: [{ name: '<img src=x onerror=alert(1)>', command: '<script>alert(1)</script>', location: 'HKCU', user: 'u' }] }) },
      report.meta,
      bundledKev(),
    );
    const html = buildHtmlReport(await seal(evil, webSha256));
    expect(html).not.toContain('<script>alert(1)');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain("default-src 'none'");
  });
  it('builds a complete branded report with every finding', async () => {
    const html = buildHtmlReport(await seal(report, webSha256));
    expect(html).toContain('Generated offline by Vigilo');
    expect(html).toContain('<svg class="logo"');
    for (const section of ['Executive Summary', 'Scan Details', 'Priority Action Plan', 'Attack Paths', 'Detailed Findings', 'Methodology', 'Privacy']) expect(html).toContain(section);
    for (const f of report.findings) expect(html).toContain(f.title.replace('&', '&amp;'));
    expect(html).toContain('Sample data.');
    expect(executiveSummary(report)).toContain(`scored it ${report.summary.score} out of 100`);
  });
  it('detects a new startup entry between scans', () => {
    const later = buildReport(
      { ...SAMPLE_RAW, startup: ok({ entries: [...(SAMPLE_RAW.startup as { data: { entries: unknown[] } }).data.entries, { name: 'Miner', command: 'C:\\Users\\Public\\m.exe', location: 'HKCU', user: 'u' }] }) },
      report.meta,
      bundledKev(),
    );
    const changes = compareReports(report, later);
    expect(changes.some((c) => c.kind === 'startup-added' && c.direction === 'worse')).toBe(true);
  });
  it('only allows https links to known reference sites', () => {
    expect(isAllowedReference(attackUrl('T1021.001'))).toBe(true);
    expect(attackUrl('T1021.001')).toBe('https://attack.mitre.org/techniques/T1021/001/');
    expect(isAllowedReference('http://attack.mitre.org/')).toBe(false);
    expect(isAllowedReference('https://evil.example/')).toBe(false);
    expect(isAllowedReference('https://user:pass@attack.mitre.org/')).toBe(false);
  });
});

describe('probe allowlist', () => {
  it('is frozen', () => {
    expect(Object.isFrozen(PROBES)).toBe(true);
    expect(PROBES.every((p) => Object.isFrozen(p))).toBe(true);
  });
  it('contains only read-only commands and no network use', () => {
    const writeVerbs = /\b(Set|Remove|Enable|Disable|Add|Clear|Install|Uninstall|Update|Stop|Restart|Start|Invoke|Register|Unregister|Rename|Move|Copy|Write|Export|Import|New-Item|Out-File)-[A-Za-z]/;
    for (const p of PROBES) {
      expect(p.script, p.id).not.toMatch(writeVerbs);
      expect(p.script, p.id).not.toMatch(/https?:|Net\.WebClient|Invoke-WebRequest|DownloadString|Test-NetConnection/i);
    }
  });
  it('covers every probe a check needs', () => {
    const ids = new Set(PROBES.map((p) => p.id));
    for (const c of CHECKS) for (const id of c.probeIds) expect(ids.has(id), `${c.id} needs ${id}`).toBe(true);
  });
});

describe('website fix simulator', () => {
  it('turns each fixed check into a pass', async () => {
    const { SIM_FIXES, rawWithFixes } = await import('../src/renderer/web/fixes');
    const { buildSampleReportFrom } = await import('../src/shared/sample');
    for (const fix of SIM_FIXES) {
      const r = buildSampleReportFrom(rawWithFixes(new Set([fix.id])));
      expect(r.findings.find((f) => f.checkId === fix.checkId)?.status, fix.id).toBe('pass');
    }
  });
  it('reaches 100 and grade A with no attack paths when everything is fixed', async () => {
    const { SIM_FIXES, rawWithFixes } = await import('../src/renderer/web/fixes');
    const { buildSampleReportFrom, SAMPLE_RAW } = await import('../src/shared/sample');
    const before = JSON.stringify(SAMPLE_RAW);
    const r = buildSampleReportFrom(rawWithFixes(new Set(SIM_FIXES.map((f) => f.id))));
    expect([r.summary.score, r.summary.grade, r.attackPaths.length]).toEqual([100, 'A', 0]);
    expect(JSON.stringify(SAMPLE_RAW)).toBe(before);
  });
});

describe('real windows regressions', () => {
  it('explains a failed smb cmdlet when the server service is stopped', () => {
    const r = run('smb', { smb: ok({ cmdlet: null, cmdletError: 'The file name is too long.', registry: { smb1: 0, requireSigning: null }, smb1ClientStart: 'Missing', serverRunning: false }) });
    expect(r.status).toBe('pass');
    expect(r.evidence[0].value).toContain('Server) service is stopped');
  });
});
