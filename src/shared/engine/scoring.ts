// turns findings into a 0 to 100 score, a letter grade and a coverage figure.
// the score is the share of security weight you satisfy: a pass earns full weight, a warning half, a fail none.
// unknown results are left out of the score and lower coverage instead, so the score is never inflated by guesses.

import type { CheckStatus, Finding, ScoreSummary, Severity } from '../types';

/** how much each check matters, by severity. */
export const SEVERITY_WEIGHT: Record<Severity, number> = { critical: 10, high: 6, medium: 3, low: 1 };

/** how much credit each status earns. */
const CREDIT: Record<Exclude<CheckStatus, 'unknown'>, number> = { pass: 1, warn: 0.5, fail: 0 };

/** maps a numeric score to a letter grade. */
export function gradeFor(score: number): ScoreSummary['grade'] {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

/** computes the score summary. a failed critical check caps the grade at d, whatever the score. */
export function scoreFindings(findings: Finding[]): ScoreSummary {
  const counts: Record<CheckStatus, number> = { pass: 0, warn: 0, fail: 0, unknown: 0 };
  let earned = 0;
  let possible = 0;
  for (const f of findings) {
    counts[f.status] += 1;
    if (f.status === 'unknown') continue;
    const w = SEVERITY_WEIGHT[f.severity];
    possible += w;
    earned += w * CREDIT[f.status];
  }
  const score = possible > 0 ? Math.round((earned / possible) * 100) : 0;
  const coverage = findings.length > 0 ? Math.round(((findings.length - counts.unknown) / findings.length) * 100) : 0;
  let grade = gradeFor(score);
  const criticalFail = findings.some((f) => f.status === 'fail' && f.severity === 'critical');
  if (criticalFail && (grade === 'A' || grade === 'B' || grade === 'C')) grade = 'D';
  return { score, grade, coverage, counts };
}
