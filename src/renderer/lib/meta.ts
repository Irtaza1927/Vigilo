// display metadata for statuses, severities and categories: labels, colours and icons in one place.

import { Bug, CircleAlert, CircleCheck, CircleHelp, CircleX, HardDrive, KeyRound, MonitorSmartphone, Network, RefreshCw, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { Category, CheckStatus, Confidence, Severity } from '../../shared/types';

/** label, colour classes, hex colour and icon for each check status. */
export const STATUS: Record<CheckStatus, { label: string; text: string; bg: string; ring: string; hex: string; icon: LucideIcon }> = {
  fail: { label: 'Fail', text: 'text-bad', bg: 'bg-bad/10', ring: 'ring-bad/30', hex: '#f87171', icon: CircleX },
  warn: { label: 'Warning', text: 'text-warn', bg: 'bg-warn/10', ring: 'ring-warn/30', hex: '#fbbf24', icon: CircleAlert },
  pass: { label: 'Pass', text: 'text-ok', bg: 'bg-ok/10', ring: 'ring-ok/30', hex: '#34d399', icon: CircleCheck },
  unknown: { label: 'Unknown', text: 'text-unknown', bg: 'bg-unknown/10', ring: 'ring-unknown/30', hex: '#8b93a7', icon: CircleHelp },
};

/** label and colour for each severity. */
export const SEVERITY: Record<Severity, { label: string; text: string }> = {
  critical: { label: 'Critical', text: 'text-bad' },
  high: { label: 'High', text: 'text-[#fb923c]' },
  medium: { label: 'Medium', text: 'text-warn' },
  low: { label: 'Low', text: 'text-ink-300' },
};

/** label for each confidence level. */
export const CONFIDENCE: Record<Confidence, string> = { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' };

/** icon for each category. */
export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  patching: RefreshCw,
  network: Network,
  encryption: HardDrive,
  protection: ShieldCheck,
  accounts: KeyRound,
  persistence: Bug,
  'remote-access': MonitorSmartphone,
};

/** colour that represents a grade, used by the orb and score text. */
export function gradeColor(grade: string): string {
  if (grade === 'A') return '#34d399';
  if (grade === 'B') return '#5eead4';
  if (grade === 'C') return '#fbbf24';
  if (grade === 'D') return '#fb923c';
  return '#f87171';
}
