// redaction mode: removes the computer name and user name from a report so it can be shared safely.
// it walks every string in the report, so nothing is missed in evidence, commands or summaries.

import type { ScanReport } from '../types';

/** escapes a value for literal use inside a regular expression. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** recursively replaces sensitive tokens in every string of a json-like value. */
function scrub(value: unknown, replacers: [RegExp, string][]): unknown {
  if (typeof value === 'string') return replacers.reduce((s, [re, to]) => s.replace(re, to), value);
  if (Array.isArray(value)) return value.map((v) => scrub(v, replacers));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrub(v, replacers)]));
  }
  return value;
}

/** returns a redacted deep copy of the report. the original is never modified. */
export function redactReport(report: ScanReport): ScanReport {
  const tokens: [string, string][] = [
    [report.meta.hostname, '[COMPUTER]'],
    [report.meta.username, '[USER]'],
  ];
  const replacers = tokens
    .filter(([t]) => t && t.length >= 2 && !t.startsWith('['))
    .sort((a, b) => b[0].length - a[0].length)
    .map(([t, to]) => [new RegExp(escapeRegExp(t), 'gi'), to] as [RegExp, string]);
  const copy = scrub(report, replacers) as ScanReport;
  return { ...copy, meta: { ...copy.meta, hostname: '[COMPUTER]', username: '[USER]', redacted: true } };
}
