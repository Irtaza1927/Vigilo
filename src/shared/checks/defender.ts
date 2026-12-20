// check: is real-time antivirus protection active and up to date?
// reads microsoft defender status and also windows security center, so a third-party antivirus is credited correctly.

import type { CheckDefinition, CheckResult, Evidence } from '../types';
import { arr, bool, isRecord, num, probeData, probeError, rec, show, str } from '../engine/read';

/** decodes the security center productstate bit field into on and up-to-date flags. */
export function decodeProductState(state: number): { enabled: boolean; upToDate: boolean } {
  return { enabled: ((state >> 12) & 0xf) === 1, upToDate: (state & 0xff) === 0x00 };
}

/** decides the antivirus status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'defender');
  if (!d) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read antivirus status.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'defender') }] };
  }

  const evidence: Evidence[] = [];
  const mp = rec(d, 'mp');
  const products = arr(d.av).filter(isRecord).map((p) => {
    const state = num(p.state) ?? 0;
    return { name: str(p.name), state, ...decodeProductState(state) };
  });
  const thirdParty = products.filter((p) => p.enabled && !/defender/i.test(p.name));

  if (mp) {
    evidence.push({ source: 'Get-MpComputerStatus', key: 'RealTimeProtectionEnabled', value: show(mp.realTime) });
    evidence.push({ source: 'Get-MpComputerStatus', key: 'AntivirusSignatureAge (days)', value: show(mp.signatureAge) });
    evidence.push({ source: 'Get-MpComputerStatus', key: 'IsTamperProtected', value: show(mp.tamper) });
    evidence.push({ source: 'Get-MpComputerStatus', key: 'AMRunningMode', value: show(mp.runningMode) });
  } else {
    evidence.push({ source: 'Get-MpComputerStatus', key: 'Result', value: str(d.mpError) || 'Not available' });
  }
  for (const p of products) {
    evidence.push({ source: 'SecurityCenter2 AntiVirusProduct', key: p.name || 'Unnamed product', value: `State 0x${p.state.toString(16)} (${p.enabled ? 'On' : 'Off'}, ${p.upToDate ? 'Up to date' : 'Out of date'})` });
  }

  const passive = /passive/i.test(str(mp?.runningMode));
  if (thirdParty.length > 0 && (!mp || passive || bool(mp.realTime) === false)) {
    const p = thirdParty[0];
    if (!p.upToDate) return { status: 'warn', severity: 'medium', confidence: 'medium', summary: `${p.name} is on, but reports out of date protection.`, evidence };
    return { status: 'pass', confidence: 'medium', summary: `Protected by ${p.name}.`, evidence };
  }
  if (!mp) {
    return { status: 'unknown', confidence: 'low', summary: 'No antivirus status could be verified.', evidence };
  }

  const realTime = bool(mp.realTime);
  const age = num(mp.signatureAge);
  const tamper = bool(mp.tamper);

  if (realTime === false) return { status: 'fail', severity: 'critical', confidence: 'high', summary: 'Real-time protection is off. Malware can run without being stopped.', evidence };
  if (realTime === null) return { status: 'unknown', confidence: 'low', summary: 'Real-time protection state is unclear.', evidence };
  if (age !== null && age > 14) return { status: 'fail', severity: 'high', confidence: 'high', summary: `Virus definitions are ${age} days old and miss recent threats.`, evidence };
  if (age !== null && age > 7) return { status: 'warn', severity: 'medium', confidence: 'high', summary: `Virus definitions are ${age} days old.`, evidence };
  if (tamper === false) return { status: 'warn', severity: 'medium', confidence: 'high', summary: 'Protection is on, but Tamper Protection is off, so malware could switch Defender off.', evidence };
  return { status: 'pass', confidence: 'high', summary: 'Real-time protection is on, definitions are current and Tamper Protection is on.', evidence };
}

export const defenderCheck: CheckDefinition = {
  id: 'defender',
  title: 'Antivirus Protection',
  category: 'protection',
  severity: 'critical',
  probeIds: ['defender'],
  plain: 'Antivirus is the security camera that watches every file as it opens. With it off or outdated, a fake invoice or cracked game can install malware without anything noticing.',
  technical: 'Reads Get-MpComputerStatus (RealTimeProtectionEnabled, AntivirusSignatureAge, IsTamperProtected, AMRunningMode) and root/SecurityCenter2 AntiVirusProduct. productState bits 12 to 15 equal 1 mean enabled; low byte 0x00 means signatures are current. A third-party product is credited when Defender is passive or off.',
  remediation: {
    fix: 'Set-MpPreference -DisableRealtimeMonitoring $false\nUpdate-MpSignature',
    rollback: 'Set-MpPreference -DisableRealtimeMonitoring $true',
    mayBreak: 'Nothing usually breaks. Tamper Protection can only be switched on by you in Windows Security > Virus & threat protection > Manage settings.',
    needsAdmin: true,
  },
  references: ['CIS Microsoft Windows Benchmark: Microsoft Defender Antivirus', 'Microsoft Learn: Get-MpComputerStatus'],
  techniques: [
    { id: 'T1562.001', name: 'Impair Defenses: Disable or Modify Tools' },
    { id: 'T1204', name: 'User Execution' },
  ],
  kevCves: [],
  evaluate,
};
