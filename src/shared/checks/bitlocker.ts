// check: is the system drive encrypted with bitlocker?
// uses get-bitlockervolume (admin, high confidence) and falls back to the shell property (no admin, medium confidence).

import type { CheckDefinition, CheckResult, Evidence } from '../types';
import { num, probeData, probeError, rec, show, str } from '../engine/read';

/** maps the windows shell bitlocker property to a readable state. */
function shellState(value: number | null): 'on' | 'off' | 'encrypting' | 'suspended' | 'unknown' {
  if (value === 1 || value === 6) return 'on';
  if (value === 2) return 'off';
  if (value === 3) return 'encrypting';
  if (value === 5) return 'suspended';
  return 'unknown';
}

/** decides the encryption status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'bitlocker');
  if (!d) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read encryption status.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'bitlocker') }] };
  }

  const drive = str(d.drive) || 'C:';
  const cmdlet = rec(d, 'cmdlet');
  const shell = num(d.shell);
  const evidence: Evidence[] = [];

  if (cmdlet) {
    evidence.push({ source: 'Get-BitLockerVolume', key: `${drive} ProtectionStatus`, value: show(cmdlet.protection) });
    evidence.push({ source: 'Get-BitLockerVolume', key: `${drive} VolumeStatus`, value: show(cmdlet.volumeStatus) });
    evidence.push({ source: 'Get-BitLockerVolume', key: `${drive} EncryptionPercentage`, value: show(cmdlet.percent) });
  } else {
    evidence.push({ source: 'Get-BitLockerVolume', key: 'Result', value: str(d.cmdletError) || 'Not available (needs administrator)' });
  }
  evidence.push({ source: 'Shell property System.Volume.BitLockerProtection', key: drive, value: show(d.shell) });

  if (cmdlet) {
    const protection = str(cmdlet.protection).toLowerCase();
    const volume = str(cmdlet.volumeStatus).toLowerCase();
    if (protection === 'on' && volume === 'fullyencrypted') {
      return { status: 'pass', confidence: 'high', summary: `${drive} is fully encrypted and protected.`, evidence };
    }
    if (volume === 'encryptioninprogress') {
      return { status: 'warn', severity: 'low', confidence: 'high', summary: `${drive} is being encrypted right now.`, evidence };
    }
    if (protection === 'off' && volume === 'fullyencrypted') {
      return { status: 'fail', severity: 'high', confidence: 'high', summary: `${drive} is encrypted but protection is suspended, so the key is stored in the clear.`, evidence };
    }
    if (protection === 'off') {
      return { status: 'fail', severity: 'high', confidence: 'high', summary: `${drive} is not encrypted.`, evidence };
    }
  }

  const state = shellState(shell);
  if (state === 'on') return { status: 'pass', confidence: 'medium', summary: `${drive} reports BitLocker protection is on.`, evidence };
  if (state === 'off') return { status: 'fail', severity: 'high', confidence: 'medium', summary: `${drive} reports BitLocker is off.`, evidence };
  if (state === 'encrypting') return { status: 'warn', severity: 'low', confidence: 'medium', summary: `${drive} is being encrypted right now.`, evidence };
  if (state === 'suspended') return { status: 'fail', severity: 'high', confidence: 'medium', summary: `${drive} reports BitLocker protection is suspended.`, evidence };
  return { status: 'unknown', confidence: 'low', summary: 'Encryption status could not be verified. Run Vigilo as administrator for a definite answer.', evidence };
}

export const bitlockerCheck: CheckDefinition = {
  id: 'bitlocker',
  title: 'Disk Encryption',
  category: 'encryption',
  severity: 'high',
  probeIds: ['bitlocker'],
  plain: 'If your laptop is lost or stolen, anyone can pull out the drive and read every file on it, including saved passwords. Encryption turns the drive into unreadable noise without your sign in.',
  technical: 'Primary source is Get-BitLockerVolume for the system drive (requires elevation). Without elevation, the Shell.Application System.Volume.BitLockerProtection property is used at medium confidence (1 or 6 on, 2 off, 3 encrypting, 5 suspended). Protection Off on a FullyEncrypted volume means a clear key is in use.',
  remediation: {
    fix: 'control.exe /name Microsoft.BitLockerDriveEncryption',
    rollback: 'Disable-BitLocker -MountPoint $env:SystemDrive',
    mayBreak: 'Save the recovery key somewhere safe (your Microsoft account or a printout) before you restart. Without it, a hardware change can lock you out of your own data. Windows Home uses Device Encryption under Settings > Privacy & security instead.',
    needsAdmin: true,
  },
  references: ['CIS Microsoft Windows Benchmark: BitLocker Drive Encryption', 'Microsoft Learn: BitLocker overview'],
  techniques: [
    { id: 'T1005', name: 'Data from Local System' },
    { id: 'T1003', name: 'OS Credential Dumping' },
  ],
  kevCves: [],
  evaluate,
};
