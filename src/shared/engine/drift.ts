// drift detection: compares two scans and lists what got better or worse.
// a new startup entry between scans is one of the strongest signs of new persistence.

import type { CheckStatus, DriftChange, ScanReport } from '../types';

const STATUS_RANK: Record<CheckStatus, number> = { fail: 0, warn: 1, unknown: 2, pass: 3 };
const STATUS_LABEL: Record<CheckStatus, string> = { pass: 'Pass', warn: 'Warning', fail: 'Fail', unknown: 'Unknown' };

/** builds a stable identity for a startup entry. */
function startupKey(e: { name: string; command: string }): string {
  return `${e.name}\u0000${e.command}`.toLowerCase();
}

/** lists every change from the previous scan to the current one. */
export function compareReports(previous: ScanReport, current: ScanReport): DriftChange[] {
  const changes: DriftChange[] = [];

  if (previous.summary.score !== current.summary.score) {
    changes.push({
      kind: 'score',
      title: 'Security score',
      from: String(previous.summary.score),
      to: String(current.summary.score),
      direction: current.summary.score > previous.summary.score ? 'better' : 'worse',
    });
  }

  const before = new Map(previous.findings.map((f) => [f.checkId, f]));
  for (const f of current.findings) {
    const old = before.get(f.checkId);
    if (!old || old.status === f.status) continue;
    const diff = STATUS_RANK[f.status] - STATUS_RANK[old.status];
    const unknownInvolved = f.status === 'unknown' || old.status === 'unknown';
    changes.push({
      kind: 'status',
      checkId: f.checkId,
      title: f.title,
      from: STATUS_LABEL[old.status],
      to: STATUS_LABEL[f.status],
      direction: unknownInvolved ? 'neutral' : diff > 0 ? 'better' : 'worse',
    });
  }

  const oldStartup = new Map(previous.startupEntries.map((e) => [startupKey(e), e]));
  const newStartup = new Map(current.startupEntries.map((e) => [startupKey(e), e]));
  for (const [key, e] of newStartup) {
    if (!oldStartup.has(key)) changes.push({ kind: 'startup-added', title: `New startup entry: ${e.name}`, from: '', to: e.command, direction: e.suspicious ? 'worse' : 'neutral' });
  }
  for (const [key, e] of oldStartup) {
    if (!newStartup.has(key)) changes.push({ kind: 'startup-removed', title: `Startup entry removed: ${e.name}`, from: e.command, to: '', direction: 'neutral' });
  }
  return changes;
}
