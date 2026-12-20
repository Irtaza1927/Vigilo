// the heart of the engine: runs every check against raw probe output and assembles a complete report.
// it is pure (no node, no browser apis) so the same code runs in the scanner, the ui and the tests.

import type { Finding, RawResults, ScanMeta, ScanReport, Severity } from '../types';
import { CHECKS } from '../checks';
import { readStartupEntries } from '../checks/startup';
import { buildAttackPaths } from './attackPaths';
import { scoreFindings } from './scoring';
import type { KevCatalog } from './kev';

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** runs a single check safely. a crashing evaluator becomes an unknown result instead of breaking the scan. */
function runCheck(check: (typeof CHECKS)[number], raw: RawResults, kev: KevCatalog): Finding {
  let result;
  try {
    result = check.evaluate(raw);
  } catch (err) {
    result = { status: 'unknown' as const, confidence: 'low' as const, summary: 'This check hit an internal error and was skipped.', evidence: [{ source: 'Vigilo', key: 'Error', value: err instanceof Error ? err.message : String(err) }] };
  }
  return {
    checkId: check.id,
    title: check.title,
    category: check.category,
    status: result.status,
    severity: result.severity ?? check.severity,
    confidence: result.confidence,
    summary: result.summary,
    plain: check.plain,
    technical: check.technical,
    evidence: result.evidence,
    remediation: check.remediation,
    references: check.references,
    techniques: check.techniques,
    kevCves: check.kevCves.filter((cve) => kev.cves.has(cve)),
    priority: 0,
  };
}

/** orders findings: actively exploited first, then severity, then attack path members, then fails before warnings. */
export function prioritise(findings: Finding[], pathCheckIds: Set<string>): Finding[] {
  const weight = (f: Finding): number => {
    if (f.status === 'pass') return 100_000;
    if (f.status === 'unknown') return 50_000;
    return (f.kevCves.length > 0 ? 0 : 1000) + SEVERITY_RANK[f.severity] * 100 + (pathCheckIds.has(f.checkId) ? 0 : 50) + (f.status === 'fail' ? 0 : 10);
  };
  const sorted = findings.slice().sort((a, b) => weight(a) - weight(b));
  let rank = 0;
  return sorted.map((f) => ({ ...f, priority: f.status === 'fail' || f.status === 'warn' ? ++rank : 0 }));
}

/** builds the full report from raw probe output and scan metadata. */
export function buildReport(raw: RawResults, meta: Omit<ScanMeta, 'kevSnapshot'>, kev: KevCatalog): ScanReport {
  const evaluated = CHECKS.map((c) => runCheck(c, raw, kev));
  const attackPaths = buildAttackPaths(evaluated);
  const inPaths = new Set(attackPaths.flatMap((p) => p.checkIds));
  const findings = prioritise(evaluated, inPaths);
  return {
    schema: 'vigilo.report.v1',
    meta: { ...meta, kevSnapshot: kev.label },
    summary: scoreFindings(findings),
    findings,
    attackPaths,
    startupEntries: readStartupEntries(raw),
  };
}
