// small, defensive helpers for reading untrusted probe output.
// powershell json can be null, a single object instead of an array, a number instead of a bool, etc.
// these helpers normalise all of that so every check can stay short and never crash.

import type { RawResults } from '../types';

/** returns the parsed data of a probe, or undefined when the probe failed or is missing. */
export function probeData(raw: RawResults, id: string): Record<string, unknown> | undefined {
  const outcome = raw[id];
  if (!outcome || !outcome.ok) return undefined;
  const data = outcome.data;
  return isRecord(data) ? data : undefined;
}

/** returns the error text of a failed probe, or an empty string. */
export function probeError(raw: RawResults, id: string): string {
  const outcome = raw[id];
  if (!outcome) return 'Probe did not run';
  return outcome.ok ? '' : outcome.error;
}

/** true when the value is a plain object. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** reads a nested object, or undefined. */
export function rec(obj: Record<string, unknown> | undefined, key: string): Record<string, unknown> | undefined {
  const v = obj?.[key];
  return isRecord(v) ? v : undefined;
}

/** reads a value as a boolean. accepts true/false, 1/0 and "true"/"false". returns null when unclear. */
export function bool(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1 ? true : value === 0 ? false : null;
  if (typeof value === 'string') {
    const v = value.trim().toLowerCase();
    if (v === 'true' || v === '1') return true;
    if (v === 'false' || v === '0') return false;
  }
  return null;
}

/** reads a value as a finite number, or null. */
export function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

/** reads a value as a trimmed string, or an empty string. */
export function str(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

/** wraps a value in an array. powershell collapses one-item arrays into a single object. */
export function arr(value: unknown): unknown[] {
  if (value === null || value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

/** turns any value into a short display string for the evidence table. */
export function show(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Not set';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  return String(value);
}

/** whole days between two yyyy-mm-dd dates. returns null if either date is invalid. */
export function daysBetween(from: string, to: string): number | null {
  const a = Date.parse(from + 'T00:00:00Z');
  const b = Date.parse(to + 'T00:00:00Z');
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86_400_000);
}
