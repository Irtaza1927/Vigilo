// check: do any programs that start automatically look like malware persistence?
// this is a heuristic check, so it warns instead of failing and reports medium confidence.
// it never deletes anything: the user reviews entries in task manager, which is reversible.

import type { CheckDefinition, CheckResult, Evidence, StartupEntry } from '../types';
import { arr, isRecord, probeData, probeError, str } from '../engine/read';

/** patterns that commonly appear in malicious autoruns, with a plain reason for each. */
const RULES: { pattern: RegExp; reason: string }[] = [
  { pattern: /\\appdata\\local\\temp\\|\\windows\\temp\\|\\temp\\/i, reason: 'Runs from a temporary folder' },
  { pattern: /\\users\\public\\/i, reason: 'Runs from the shared Public folder' },
  { pattern: /\s-(e|en|enc|encodedcommand)\s+[a-z0-9+/=]{16,}/i, reason: 'Uses a hidden (encoded) PowerShell command' },
  { pattern: /-w(indowstyle)?\s+hidden/i, reason: 'Starts in a hidden window' },
  { pattern: /\b(mshta|wscript|cscript)(\.exe)?\b/i, reason: 'Uses a Windows script host often abused by malware' },
  { pattern: /\bregsvr32(\.exe)?\b.*(\/i:|scrobj)/i, reason: 'Uses regsvr32 to load script code' },
  { pattern: /\bcertutil(\.exe)?\b.*-(urlcache|decode)/i, reason: 'Uses certutil to download or decode files' },
  { pattern: /\bbitsadmin(\.exe)?\b/i, reason: 'Uses bitsadmin, a common download tool for malware' },
  { pattern: /https?:\/\//i, reason: 'Contains a web address' },
  { pattern: /\.(pdf|docx?|xlsx?|jpe?g|png|txt)\.(exe|scr|bat|cmd|vbs|js)\b/i, reason: 'Uses a fake double file extension' },
];

/** scores one startup entry against the heuristic rules. */
export function analyseStartup(entry: { name: string; command: string; location: string; user: string }): StartupEntry {
  const reasons = RULES.filter((r) => r.pattern.test(entry.command)).map((r) => r.reason);
  return { ...entry, suspicious: reasons.length > 0, reasons };
}

/** reads and analyses all startup entries from raw probe output. */
export function readStartupEntries(raw: Parameters<CheckDefinition['evaluate']>[0]): StartupEntry[] {
  const d = probeData(raw, 'startup');
  return arr(d?.entries)
    .filter(isRecord)
    .map((e) => analyseStartup({ name: str(e.name), command: str(e.command), location: str(e.location), user: str(e.user) }));
}

/** decides the startup status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'startup');
  if (!d) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read startup programs.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'startup') }] };
  }
  const entries = readStartupEntries(raw);
  const flagged = entries.filter((e) => e.suspicious);
  const evidence: Evidence[] = entries.slice(0, 25).map((e) => ({
    source: `Win32_StartupCommand (${e.location || 'unknown location'})`,
    key: e.name || 'Unnamed entry',
    value: e.suspicious ? `${e.command}  [Flagged: ${e.reasons.join(', ')}]` : e.command,
  }));
  if (entries.length > 25) evidence.push({ source: 'Vigilo', key: 'More entries', value: `${entries.length - 25} more not shown` });

  if (flagged.length > 0) {
    return { status: 'warn', severity: 'high', confidence: 'medium', summary: `${flagged.length} of ${entries.length} startup entries look suspicious: ${flagged.map((f) => f.name).join(', ')}.`, evidence };
  }
  return { status: 'pass', confidence: 'medium', summary: entries.length === 0 ? 'No startup programs were found.' : `None of the ${entries.length} startup entries match known malware patterns.`, evidence };
}

export const startupCheck: CheckDefinition = {
  id: 'startup',
  title: 'Startup Programs',
  category: 'persistence',
  severity: 'high',
  probeIds: ['startup'],
  plain: 'Malware wants to survive a restart, so it adds itself to the list of programs that start when you sign in. Vigilo looks for the tell-tale signs, like programs hiding in temp folders or running hidden commands.',
  technical: 'Enumerates Win32_StartupCommand (Run and RunOnce keys plus Startup folders) and flags entries matching living-off-the-land patterns: temp or Public paths, encoded or hidden PowerShell, mshta, wscript, cscript, regsvr32 scriptlets, certutil, bitsadmin, URLs and double extensions. Scheduled tasks and services are out of scope.',
  remediation: {
    fix: "Start-Process taskmgr.exe -ArgumentList '/7 /startup'",
    rollback: 'Re-enable the entry from Task Manager > Startup apps.',
    mayBreak: 'Disabling a real app (like a cloud sync tool) means it will not open by itself after sign in. You can switch it back on at any time.',
    needsAdmin: false,
  },
  references: ['MITRE ATT&CK T1547.001 Registry Run Keys / Startup Folder', 'Microsoft Learn: Win32_StartupCommand class'],
  techniques: [{ id: 'T1547.001', name: 'Boot or Logon Autostart Execution: Registry Run Keys / Startup Folder' }],
  kevCves: [],
  evaluate,
};
