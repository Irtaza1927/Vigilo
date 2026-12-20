// strict validation of report files opened in the viewer.
// a report file is untrusted input: it may be edited or crafted, so every field is type checked
// and size limited before the ui touches it. unknown extra fields are dropped by rebuilding the object.

import type { AttackPath, CheckStatus, Confidence, Evidence, Finding, ScanReport, SealedReport, Severity, StartupEntry, Technique, Category } from '../types';
import { isRecord } from './read';

const STATUSES: CheckStatus[] = ['pass', 'warn', 'fail', 'unknown'];
const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low'];
const CONFIDENCES: Confidence[] = ['high', 'medium', 'low'];
const CATEGORIES: Category[] = ['patching', 'network', 'encryption', 'protection', 'accounts', 'persistence', 'remote-access'];
const GRADES = ['A', 'B', 'C', 'D', 'F'] as const;

/** the largest report file the viewer accepts, in bytes. */
export const MAX_REPORT_BYTES = 2 * 1024 * 1024;

/** thrown when a report does not match the expected shape. */
export class ReportValidationError extends Error {}

/** fails validation with a readable message. */
function fail(path: string, what: string): never {
  throw new ReportValidationError(`Invalid report: ${path} ${what}.`);
}

/** reads a bounded string. */
function s(v: unknown, path: string, max = 4000): string {
  if (typeof v !== 'string') fail(path, 'must be text');
  if (v.length > max) fail(path, 'is too long');
  return v;
}

/** reads a finite number within a range. */
function n(v: unknown, path: string, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) fail(path, `must be a number from ${min} to ${max}`);
  return v;
}

/** reads a boolean. */
function b(v: unknown, path: string): boolean {
  if (typeof v !== 'boolean') fail(path, 'must be true or false');
  return v;
}

/** reads one value from a fixed list. */
function oneOf<T extends string>(v: unknown, list: readonly T[], path: string): T {
  if (typeof v !== 'string' || !list.includes(v as T)) fail(path, `must be one of ${list.join(', ')}`);
  return v as T;
}

/** reads a bounded array and maps each item. */
function list<T>(v: unknown, path: string, max: number, map: (item: unknown, p: string) => T): T[] {
  if (!Array.isArray(v)) fail(path, 'must be a list');
  if (v.length > max) fail(path, 'has too many items');
  return v.map((item, i) => map(item, `${path}[${i}]`));
}

/** reads a nested object. */
function o(v: unknown, path: string): Record<string, unknown> {
  if (!isRecord(v)) fail(path, 'must be an object');
  return v;
}

/** validates a technique reference. */
function technique(v: unknown, p: string): Technique {
  const r = o(v, p);
  const id = s(r.id, `${p}.id`, 20);
  if (!/^T\d{4}(\.\d{3})?$/.test(id)) fail(`${p}.id`, 'is not a valid ATT&CK id');
  const t: Technique = { id, name: s(r.name, `${p}.name`, 200) };
  if (r.tactic !== undefined) t.tactic = s(r.tactic, `${p}.tactic`, 60);
  return t;
}

/** validates one evidence row. */
function evidence(v: unknown, p: string): Evidence {
  const r = o(v, p);
  return { source: s(r.source, `${p}.source`, 300), key: s(r.key, `${p}.key`, 300), value: s(r.value, `${p}.value`, 4000) };
}

/** validates one finding. */
function finding(v: unknown, p: string): Finding {
  const r = o(v, p);
  const rem = r.remediation === null ? null : o(r.remediation, `${p}.remediation`);
  return {
    checkId: s(r.checkId, `${p}.checkId`, 50),
    title: s(r.title, `${p}.title`, 200),
    category: oneOf(r.category, CATEGORIES, `${p}.category`),
    status: oneOf(r.status, STATUSES, `${p}.status`),
    severity: oneOf(r.severity, SEVERITIES, `${p}.severity`),
    confidence: oneOf(r.confidence, CONFIDENCES, `${p}.confidence`),
    summary: s(r.summary, `${p}.summary`),
    plain: s(r.plain, `${p}.plain`),
    technical: s(r.technical, `${p}.technical`),
    evidence: list(r.evidence, `${p}.evidence`, 60, evidence),
    remediation: rem
      ? { fix: s(rem.fix, `${p}.fix`), rollback: s(rem.rollback, `${p}.rollback`), mayBreak: s(rem.mayBreak, `${p}.mayBreak`), needsAdmin: b(rem.needsAdmin, `${p}.needsAdmin`) }
      : null,
    references: list(r.references, `${p}.references`, 20, (x, q) => s(x, q, 400)),
    techniques: list(r.techniques, `${p}.techniques`, 20, technique),
    kevCves: list(r.kevCves, `${p}.kevCves`, 20, (x, q) => {
      const id = s(x, q, 30);
      if (!/^CVE-\d{4}-\d{4,}$/.test(id)) fail(q, 'is not a valid CVE id');
      return id;
    }),
    priority: n(r.priority, `${p}.priority`, 0, 1000),
  };
}

/** validates one attack path. */
function attackPath(v: unknown, p: string): AttackPath {
  const r = o(v, p);
  return {
    id: s(r.id, `${p}.id`, 60),
    title: s(r.title, `${p}.title`, 200),
    story: s(r.story, `${p}.story`),
    impact: s(r.impact, `${p}.impact`),
    checkIds: list(r.checkIds, `${p}.checkIds`, 20, (x, q) => s(x, q, 50)),
    steps: list(r.steps, `${p}.steps`, 20, technique),
  };
}

/** validates one startup entry. */
function startup(v: unknown, p: string): StartupEntry {
  const r = o(v, p);
  return {
    name: s(r.name, `${p}.name`, 500),
    command: s(r.command, `${p}.command`, 4000),
    location: s(r.location, `${p}.location`, 500),
    user: s(r.user, `${p}.user`, 300),
    suspicious: b(r.suspicious, `${p}.suspicious`),
    reasons: list(r.reasons, `${p}.reasons`, 20, (x, q) => s(x, q, 200)),
  };
}

/** validates a full report and returns a clean copy containing only known fields. */
export function validateReport(input: unknown): ScanReport {
  const r = o(input, 'report');
  if (r.schema !== 'vigilo.report.v1') fail('report.schema', 'is not a Vigilo v1 report');
  const m = o(r.meta, 'meta');
  const sm = o(r.summary, 'summary');
  const c = o(sm.counts, 'summary.counts');
  return {
    schema: 'vigilo.report.v1',
    meta: {
      scanId: s(m.scanId, 'meta.scanId', 100),
      startedAt: s(m.startedAt, 'meta.startedAt', 40),
      finishedAt: s(m.finishedAt, 'meta.finishedAt', 40),
      hostname: s(m.hostname, 'meta.hostname', 200),
      username: s(m.username, 'meta.username', 200),
      osCaption: s(m.osCaption, 'meta.osCaption', 200),
      osBuild: s(m.osBuild, 'meta.osBuild', 50),
      isAdmin: b(m.isAdmin, 'meta.isAdmin'),
      appVersion: s(m.appVersion, 'meta.appVersion', 30),
      kevSnapshot: s(m.kevSnapshot, 'meta.kevSnapshot', 200),
      redacted: b(m.redacted, 'meta.redacted'),
      sample: b(m.sample, 'meta.sample'),
    },
    summary: {
      score: n(sm.score, 'summary.score', 0, 100),
      grade: oneOf(sm.grade, GRADES, 'summary.grade'),
      coverage: n(sm.coverage, 'summary.coverage', 0, 100),
      counts: { pass: n(c.pass, 'counts.pass', 0, 100), warn: n(c.warn, 'counts.warn', 0, 100), fail: n(c.fail, 'counts.fail', 0, 100), unknown: n(c.unknown, 'counts.unknown', 0, 100) },
    },
    findings: list(r.findings, 'findings', 50, finding),
    attackPaths: list(r.attackPaths, 'attackPaths', 20, attackPath),
    startupEntries: list(r.startupEntries, 'startupEntries', 500, startup),
  };
}

/** validates a sealed report file (report plus sha256). */
export function validateSealed(input: unknown): SealedReport {
  const r = o(input, 'file');
  const hash = s(r.sha256, 'sha256', 64);
  if (!/^[a-f0-9]{64}$/.test(hash)) fail('sha256', 'is not a valid SHA-256 hash');
  return { report: validateReport(r.report), sha256: hash };
}
