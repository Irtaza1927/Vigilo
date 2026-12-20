// check: is the guest account disabled and does the local password policy resist guessing?
// note: this policy governs local accounts. microsoft account and windows hello pin sign ins follow their own rules.

import type { CheckDefinition, CheckResult, Evidence, Severity } from '../types';
import { bool, num, probeData, probeError, rec, show, str } from '../engine/read';

/** decides the account policy status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'accounts');
  if (!d) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read account settings.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'accounts') }] };
  }

  const guest = rec(d, 'guest');
  const guestEnabled = guest ? bool(guest.enabled) : null;
  const minLen = num(d.minPasswordLength);
  // a non-numeric lockout value is "never" (in any language), which means no lockout at all
  const lockoutRaw = str(d.lockoutThreshold);
  const lockout = num(d.lockoutThreshold) ?? (lockoutRaw ? 0 : null);
  const policyError = str(d.policyError);
  const evidence: Evidence[] = [
    { source: 'Get-LocalUser (SID ending -501)', key: guest ? `${str(guest.name)} enabled` : 'Guest account', value: guest ? show(guest.enabled) : str(d.guestError) || 'Not found' },
    { source: 'net accounts', key: 'Minimum password length', value: minLen === null ? policyError || 'Could not be read' : String(minLen) },
    { source: 'net accounts', key: 'Lockout threshold', value: lockout === null ? policyError || 'Could not be read' : lockoutRaw && num(lockoutRaw) === null ? `${lockoutRaw} (no lockout)` : String(lockout) },
  ];

  const issues: { severity: Severity; text: string; hard: boolean }[] = [];
  if (guestEnabled === true) issues.push({ severity: 'high', text: 'the Guest account is enabled', hard: true });
  if (minLen !== null && minLen < 8) issues.push({ severity: 'medium', text: `local passwords can be as short as ${minLen} characters`, hard: true });
  else if (minLen !== null && minLen < 14) issues.push({ severity: 'low', text: `minimum password length is ${minLen} (14 is recommended)`, hard: false });
  if (lockout === 0) issues.push({ severity: 'medium', text: 'there is no lockout after wrong passwords, so guessing is unlimited', hard: false });
  else if (lockout !== null && lockout > 10) issues.push({ severity: 'low', text: `lockout only happens after ${lockout} wrong passwords`, hard: false });

  const order: Severity[] = ['critical', 'high', 'medium', 'low'];
  if (issues.length > 0) {
    const worst = issues.slice().sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity))[0];
    const text = issues.map((i) => i.text).join('; ');
    const status = issues.some((i) => i.hard) ? 'fail' : 'warn';
    const partial = guestEnabled === null || minLen === null || lockout === null;
    return { status, severity: worst.severity, confidence: partial ? 'medium' : 'high', summary: text.charAt(0).toUpperCase() + text.slice(1) + '.', evidence };
  }
  // a pass needs every part verified; anything unread makes the whole check unknown, never a pass
  if (guestEnabled === null || minLen === null || lockout === null) {
    const missing = [guestEnabled === null ? 'the Guest account' : '', minLen === null ? 'the minimum password length' : '', lockout === null ? 'the lockout threshold' : ''].filter(Boolean).join(', ');
    return { status: 'unknown', confidence: 'low', summary: `Could not read ${missing}, so the account policy cannot be confirmed.`, evidence };
  }
  return { status: 'pass', confidence: 'high', summary: `Guest is disabled, passwords need ${minLen}+ characters and accounts lock after ${lockout} wrong attempts.`, evidence };
}

export const accountsCheck: CheckDefinition = {
  id: 'accounts',
  title: 'Accounts & Passwords',
  category: 'accounts',
  severity: 'medium',
  probeIds: ['accounts'],
  plain: 'Short passwords can be guessed by a program in minutes, and without a lockout it can keep guessing forever. An enabled Guest account is an extra door that nobody watches.',
  technical: 'Guest is matched by its well known RID 501 so the check works on non English Windows. Minimum password length and lockout threshold come from net accounts, read by label with a fixed line position fallback for translated Windows. A non-numeric lockout value means Never. A pass requires all three values to be read. These values apply to local accounts only; Microsoft account and Windows Hello PIN sign ins are governed separately.',
  remediation: {
    fix: "net accounts /minpwlen:14 /lockoutthreshold:10\nGet-LocalUser | Where-Object { $_.SID.Value -like 'S-1-5-21-*-501' } | Disable-LocalUser",
    rollback: 'net accounts /minpwlen:0 /lockoutthreshold:10',
    mayBreak: 'Local accounts must pick a 14+ character password at their next change. Ten wrong passwords in a row will lock that account for a few minutes. Undo returns the Windows 11 defaults (no minimum length, lockout after 10 attempts) and keeps Guest disabled, because re-enabling Guest would only add risk.',
    needsAdmin: true,
  },
  references: ['CIS Microsoft Windows Benchmark: Password Policy and Account Lockout Policy', 'CIS Microsoft Windows Benchmark: Accounts: Guest account status'],
  techniques: [
    { id: 'T1110', name: 'Brute Force' },
    { id: 'T1078', name: 'Valid Accounts' },
  ],
  kevCves: [],
  evaluate,
};
