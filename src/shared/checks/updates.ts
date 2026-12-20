// check: is windows receiving and applying security updates?
// reads the newest installed hotfix date, pending restarts, paused updates and the update service.
// it works fully offline: we never ask microsoft's servers what is missing, because that would use the network.

import type { CheckDefinition, CheckResult, Evidence } from '../types';
import { arr, daysBetween, isRecord, probeData, probeError, show, str } from '../engine/read';

/** decides the update status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'updates');
  if (!d) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read update information.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'updates') }] };
  }

  const evidence: Evidence[] = [];
  const today = str(d.today);
  const hotfixes = arr(d.hotfixes).filter(isRecord);
  const latest = hotfixes[0];
  const latestDate = latest ? str(latest.installedOn) : '';
  const age = latestDate && today ? daysBetween(latestDate, today) : null;
  const startType = str(d.serviceStartType);
  const paused = str(d.pausedUntil);
  const reboot = d.rebootRequired === true || d.cbsRebootPending === true;

  evidence.push({ source: 'Get-HotFix', key: 'Newest update', value: latest ? `${str(latest.id)} on ${latestDate}` : 'None found' });
  if (age !== null) evidence.push({ source: 'Calculated', key: 'Days since last update', value: String(age) });
  evidence.push({ source: 'Get-Service wuauserv', key: 'StartType', value: show(startType) });
  evidence.push({ source: 'Registry (Auto Update / CBS)', key: 'Restart pending', value: reboot ? 'True' : 'False' });
  evidence.push({ source: 'Registry (WindowsUpdate\\UX\\Settings)', key: 'PauseUpdatesExpiryTime', value: show(paused) });

  if (startType === 'Disabled') {
    return { status: 'fail', severity: 'critical', confidence: 'high', summary: 'The Windows Update service is disabled, so no security fixes can install.', evidence };
  }
  if (age === null) {
    return { status: 'unknown', confidence: 'low', summary: 'No dated update history was found, so update age cannot be verified.', evidence };
  }
  if (age > 60) {
    return { status: 'fail', severity: 'high', confidence: 'high', summary: `The last update was installed ${age} days ago. At least two monthly security releases are missing.`, evidence };
  }
  const pausedActive = paused !== '' && !Number.isNaN(Date.parse(paused)) && Date.parse(paused) > Date.parse(today + 'T00:00:00Z');
  if (age > 35 || pausedActive) {
    return { status: 'warn', severity: 'medium', confidence: 'high', summary: pausedActive ? 'Updates are paused. Security fixes will not install until the pause ends.' : `The last update was installed ${age} days ago. One monthly security release is likely missing.`, evidence };
  }
  if (reboot) {
    return { status: 'warn', severity: 'low', confidence: 'high', summary: 'Updates are installed but need a restart before they protect you.', evidence };
  }
  return { status: 'pass', confidence: 'high', summary: `Updates are current. The last one was installed ${age} days ago.`, evidence };
}

export const updatesCheck: CheckDefinition = {
  id: 'updates',
  title: 'Windows Updates',
  category: 'patching',
  severity: 'high',
  probeIds: ['updates'],
  plain: 'Updates are how Microsoft fixes security holes. Attackers study each monthly fix and quickly target computers that have not installed it. An unpatched PC is the easiest kind to break into.',
  technical: 'Uses the newest dated Win32_QuickFixEngineering entry as a patch age proxy, plus RebootRequired and CBS RebootPending keys, the wuauserv start type and PauseUpdatesExpiryTime. Thresholds: over 35 days warns (one Patch Tuesday missed), over 60 days fails. No online update search is performed, to keep the scan offline.',
  remediation: {
    fix: "Set-Service -Name wuauserv -StartupType Manual\nStart-Process 'ms-settings:windowsupdate'",
    rollback: 'Set-Service -Name wuauserv -StartupType Disabled',
    mayBreak: 'Installing updates may restart your PC. Save your work first.',
    needsAdmin: true,
  },
  references: ['CIS Microsoft Windows Benchmark: Windows Update settings', 'Microsoft Learn: Windows Update for Business overview'],
  techniques: [
    { id: 'T1203', name: 'Exploitation for Client Execution' },
    { id: 'T1068', name: 'Exploitation for Privilege Escalation' },
  ],
  kevCves: [],
  evaluate,
};
