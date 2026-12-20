// check: is the outdated smbv1 file sharing protocol disabled, and is smb signing required?
// smbv1 is the entry point used by eternalblue, wannacry and notpetya.

import type { CheckDefinition, CheckResult, Evidence } from '../types';
import { bool, num, probeData, probeError, rec, show, str } from '../engine/read';

/** decides the smb status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'smb');
  if (!d) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read file sharing settings.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'smb') }] };
  }

  const cmdlet = rec(d, 'cmdlet');
  const reg = rec(d, 'registry');
  const clientStart = str(d.smb1ClientStart);
  const serverRunning = d.serverRunning === true;
  const evidence: Evidence[] = [];

  if (cmdlet) {
    evidence.push({ source: 'Get-SmbServerConfiguration', key: 'EnableSMB1Protocol', value: show(cmdlet.smb1) });
    evidence.push({ source: 'Get-SmbServerConfiguration', key: 'RequireSecuritySignature', value: show(cmdlet.requireSigning) });
  } else {
    // the cmdlet fails with confusing errors (like "the file name is too long") when the server service is stopped
    const why = !serverRunning ? 'Not available because the file sharing (Server) service is stopped' : str(d.cmdletError) || 'Not available (needs administrator)';
    evidence.push({ source: 'Get-SmbServerConfiguration', key: 'Result', value: why });
  }
  evidence.push({ source: 'Registry LanmanServer\\Parameters', key: 'SMB1', value: show(reg?.smb1) });
  evidence.push({ source: 'Registry LanmanServer\\Parameters', key: 'RequireSecuritySignature', value: show(reg?.requireSigning) });
  evidence.push({ source: 'Registry Services\\mrxsmb10', key: 'Start (SMBv1 client driver)', value: clientStart === 'Missing' ? 'Not installed' : show(clientStart) });
  evidence.push({ source: 'Get-Service LanmanServer', key: 'Running', value: serverRunning ? 'True' : 'False' });

  // work out smbv1 server state, preferring the cmdlet, then the registry, then the driver presence
  let smb1Server: boolean | null = cmdlet ? bool(cmdlet.smb1) : null;
  let confidence: 'high' | 'medium' = 'high';
  if (smb1Server === null) {
    confidence = 'medium';
    const regValue = num(reg?.smb1);
    if (regValue === 0) smb1Server = false;
    else if (regValue === 1) smb1Server = true;
    else if (clientStart === 'Missing') smb1Server = false;
  }
  const smb1Client = clientStart !== '' && clientStart !== 'Missing' && clientStart !== '4';
  const signing = cmdlet ? bool(cmdlet.requireSigning) : num(reg?.requireSigning) === 1 ? true : num(reg?.requireSigning) === 0 ? false : null;

  if (smb1Server === true || smb1Client) {
    const parts = [smb1Server === true ? 'server' : '', smb1Client ? 'client' : ''].filter(Boolean).join(' and ');
    return { status: 'fail', severity: 'critical', confidence, summary: `SMBv1 is enabled (${parts}). This is the protocol abused by WannaCry.`, evidence };
  }
  if (smb1Server === null) {
    return { status: 'unknown', confidence: 'low', summary: 'SMBv1 state could not be verified. Run Vigilo as administrator for a definite answer.', evidence };
  }
  if (serverRunning && signing === false) {
    return { status: 'warn', severity: 'medium', confidence, summary: 'SMBv1 is off, but SMB signing is not required, which allows relay attacks on shared folders.', evidence };
  }
  return { status: 'pass', confidence, summary: serverRunning ? 'SMBv1 is off and SMB signing is required.' : 'SMBv1 is off and file sharing is not running.', evidence };
}

export const smbCheck: CheckDefinition = {
  id: 'smb',
  title: 'File Sharing (SMB)',
  category: 'network',
  severity: 'critical',
  probeIds: ['smb'],
  plain: 'SMBv1 is a 30 year old file sharing language. In 2017 the WannaCry worm used a flaw in it to spread across hundreds of thousands of computers in a single day, with no click needed from anyone.',
  technical: 'Server state from Get-SmbServerConfiguration (elevated) or the LanmanServer SMB1 value; client state from the mrxsmb10 driver Start value (4 means disabled). RequireSecuritySignature is only weighed when LanmanServer is running. Linked to CVE-2017-0144 (EternalBlue), listed in the CISA KEV catalog.',
  remediation: {
    fix: 'Set-SmbServerConfiguration -EnableSMB1Protocol $false -RequireSecuritySignature $true -Force\nDisable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol -NoRestart',
    rollback: 'Set-SmbServerConfiguration -EnableSMB1Protocol $true -RequireSecuritySignature $false -Force\nEnable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol -NoRestart',
    mayBreak: 'Very old NAS drives, printers or Windows XP machines that only speak SMBv1 will stop connecting. Requiring signing can slightly slow very large file copies.',
    needsAdmin: true,
  },
  references: ['CIS Microsoft Windows Benchmark: SMB v1 and SMB signing settings', 'Microsoft Learn: How to detect, enable and disable SMBv1, SMBv2 and SMBv3', 'CISA Known Exploited Vulnerabilities Catalog'],
  techniques: [
    { id: 'T1210', name: 'Exploitation of Remote Services' },
    { id: 'T1570', name: 'Lateral Tool Transfer' },
  ],
  kevCves: ['CVE-2017-0144'],
  evaluate,
};
