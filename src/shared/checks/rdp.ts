// check: is remote desktop off, or at least protected by network level authentication?
// group policy values win over local values, matching how windows applies them.

import type { CheckDefinition, CheckResult, Evidence } from '../types';
import { num, probeData, probeError, show } from '../engine/read';

/** decides the remote desktop status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'rdp');
  if (!d) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read Remote Desktop settings.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'rdp') }] };
  }

  const deny = num(d.policyDeny) ?? num(d.deny);
  const nla = num(d.policyNla) ?? num(d.nla);
  const port = num(d.port);
  const evidence: Evidence[] = [
    { source: 'Registry Terminal Server', key: 'fDenyTSConnections', value: show(d.deny) },
    { source: 'Registry Policies\\Terminal Services', key: 'fDenyTSConnections (policy)', value: show(d.policyDeny) },
    { source: 'Registry WinStations\\RDP-Tcp', key: 'UserAuthentication (NLA)', value: show(d.nla) },
    { source: 'Registry Policies\\Terminal Services', key: 'UserAuthentication (policy)', value: show(d.policyNla) },
    { source: 'Registry WinStations\\RDP-Tcp', key: 'PortNumber', value: show(d.port) },
  ];

  if (deny === 1) return { status: 'pass', confidence: 'high', summary: 'Remote Desktop is turned off.', evidence };
  if (deny === null) return { status: 'unknown', confidence: 'low', summary: 'Remote Desktop state could not be verified.', evidence };
  if (nla === 0) return { status: 'fail', severity: 'critical', confidence: 'high', summary: `Remote Desktop is on${port ? ` (port ${port})` : ''} without Network Level Authentication, so anyone can reach the login screen.`, evidence };
  return { status: 'warn', severity: 'low', confidence: 'high', summary: 'Remote Desktop is on and protected by Network Level Authentication. Turn it off if you do not use it.', evidence };
}

export const rdpCheck: CheckDefinition = {
  id: 'rdp',
  title: 'Remote Desktop',
  category: 'remote-access',
  severity: 'high',
  probeIds: ['rdp'],
  plain: 'Remote Desktop lets someone control your PC over the network. Attackers constantly scan for it and try thousands of passwords. If you never use it, it should be off.',
  technical: 'Effective fDenyTSConnections and UserAuthentication are taken from the Terminal Services policy key when present, otherwise from the local keys. RDP without NLA exposes the pre-authentication surface targeted by CVE-2019-0708 (BlueKeep), listed in the CISA KEV catalog.',
  remediation: {
    fix: "Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Terminal Server' -Name fDenyTSConnections -Value 1",
    rollback: "Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Terminal Server' -Name fDenyTSConnections -Value 0",
    mayBreak: 'You will not be able to connect to this PC with Remote Desktop. If you need it, keep it on and require NLA instead. If a Group Policy sets this value, change it there.',
    needsAdmin: true,
  },
  references: ['CIS Microsoft Windows Benchmark: Remote Desktop Services', 'CISA Known Exploited Vulnerabilities Catalog'],
  techniques: [
    { id: 'T1021.001', name: 'Remote Services: Remote Desktop Protocol' },
    { id: 'T1110', name: 'Brute Force' },
  ],
  kevCves: ['CVE-2019-0708'],
  evaluate,
};
