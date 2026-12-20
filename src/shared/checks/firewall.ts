// check: is windows defender firewall on for every network profile?
// reads the active (effective) policy store, so group policy overrides are already applied.

import type { CheckDefinition, CheckResult, Evidence } from '../types';
import { arr, isRecord, probeData, probeError, str } from '../engine/read';

/** decides the firewall status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'firewall');
  const profiles = arr(d?.profiles).filter(isRecord);
  if (!d || profiles.length === 0) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read firewall profiles.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'firewall') || 'No profiles returned' }] };
  }

  const evidence: Evidence[] = profiles.map((p) => ({
    source: 'Get-NetFirewallProfile (ActiveStore)',
    key: `${str(p.name)} profile`,
    value: `Enabled: ${str(p.enabled) || 'Unknown'}, Inbound: ${str(p.inbound) || 'Unknown'}`,
  }));

  const off = profiles.filter((p) => str(p.enabled).toLowerCase() === 'false').map((p) => str(p.name));
  const unclear = profiles.filter((p) => !['true', 'false'].includes(str(p.enabled).toLowerCase()));
  const allowInbound = profiles.filter((p) => str(p.inbound).toLowerCase() === 'allow').map((p) => str(p.name));

  if (off.length > 0) {
    const publicOff = off.some((n) => n.toLowerCase() === 'public');
    return { status: 'fail', severity: publicOff ? 'critical' : 'high', confidence: 'high', summary: `The firewall is off for: ${off.join(', ')}.`, evidence };
  }
  if (unclear.length > 0) {
    return { status: 'unknown', confidence: 'medium', summary: 'Some firewall profiles did not report a clear on or off state.', evidence };
  }
  if (allowInbound.length > 0) {
    return { status: 'warn', severity: 'medium', confidence: 'high', summary: `The firewall is on, but allows all incoming connections by default on: ${allowInbound.join(', ')}.`, evidence };
  }
  return { status: 'pass', confidence: 'high', summary: 'The firewall is on for all network profiles.', evidence };
}

export const firewallCheck: CheckDefinition = {
  id: 'firewall',
  title: 'Firewall',
  category: 'network',
  severity: 'high',
  probeIds: ['firewall'],
  plain: 'The firewall is a door guard for your network connection. With it off, any device on the same Wi-Fi (a cafe, a hostel, a university network) can try to talk directly to services running on your PC.',
  technical: 'Reads Get-NetFirewallProfile from the ActiveStore, which reflects the merged local and Group Policy result. A disabled Public profile is rated critical because it applies on untrusted networks. DefaultInboundAction Allow is flagged as a weakness.',
  remediation: {
    fix: 'Set-NetFirewallProfile -Profile Domain,Private,Public -Enabled True -DefaultInboundAction Block',
    rollback: 'Set-NetFirewallProfile -Profile Domain,Private,Public -Enabled False',
    mayBreak: 'Apps that accept incoming connections, like game servers or local dev servers, may ask for permission the next time they start.',
    needsAdmin: true,
  },
  references: ['CIS Microsoft Windows Benchmark: Windows Defender Firewall with Advanced Security', 'Microsoft Learn: Windows Firewall overview'],
  techniques: [
    { id: 'T1210', name: 'Exploitation of Remote Services' },
    { id: 'T1046', name: 'Network Service Discovery' },
  ],
  kevCves: [],
  evaluate,
};
