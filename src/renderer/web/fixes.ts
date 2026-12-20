// the six fixes in the website's simulator. each one changes a copy of the demo laptop's raw probe
// output exactly the way the real windows setting would change, then the real engine rescores it.
// nothing here fakes a score: every number on screen comes from the real report builder.

import type { RawResults } from '../../shared/types';
import { SAMPLE_RAW } from '../../shared/sample';

/** one simulated fix: what the user switches on and how it changes the raw data. */
export interface SimFix {
  id: string;
  checkId: string;
  label: string;
  detail: string;
  apply: (raw: RawResults) => void;
}

/** reads a probe's data object for in-place edits on a cloned copy. */
function data(raw: RawResults, id: string): Record<string, unknown> {
  const outcome = raw[id];
  if (!outcome || !outcome.ok) throw new Error(`sample probe ${id} missing`);
  return outcome.data as Record<string, unknown>;
}

export const SIM_FIXES: readonly SimFix[] = [
  {
    id: 'smb',
    checkId: 'smb',
    label: 'Disable SMBv1',
    detail: 'Removes the file sharing protocol that WannaCry used to spread.',
    apply: (raw) => {
      const d = data(raw, 'smb');
      d.cmdlet = { smb1: false, requireSigning: true };
      d.smb1ClientStart = '4';
    },
  },
  {
    id: 'firewall',
    checkId: 'firewall',
    label: 'Turn on the Public firewall',
    detail: 'Blocks unsolicited connections on cafe, hotel and campus Wi-Fi.',
    apply: (raw) => {
      const d = data(raw, 'firewall');
      d.profiles = (d.profiles as Record<string, unknown>[]).map((p) => ({ ...p, enabled: 'True' }));
    },
  },
  {
    id: 'bitlocker',
    checkId: 'bitlocker',
    label: 'Encrypt the drive with BitLocker',
    detail: 'Makes the files unreadable if the laptop is lost or stolen.',
    apply: (raw) => {
      const d = data(raw, 'bitlocker');
      d.cmdlet = { protection: 'On', volumeStatus: 'FullyEncrypted', percent: 100, method: 'XtsAes256' };
      d.shell = 1;
    },
  },
  {
    id: 'startup',
    checkId: 'startup',
    label: 'Remove the hidden startup entry',
    detail: 'Deletes the encoded PowerShell command that ran at every sign in.',
    apply: (raw) => {
      const d = data(raw, 'startup');
      d.entries = (d.entries as Record<string, unknown>[]).filter((e) => e.name !== 'WinUpdateHelper');
    },
  },
  {
    id: 'passwords',
    checkId: 'accounts',
    label: 'Require 14-character passwords',
    detail: 'Stops short local passwords that can be guessed in minutes.',
    apply: (raw) => {
      data(raw, 'accounts').minPasswordLength = 14;
    },
  },
  {
    id: 'tamper',
    checkId: 'defender',
    label: 'Turn on Tamper Protection',
    detail: 'Stops malware from quietly switching Defender off.',
    apply: (raw) => {
      const d = data(raw, 'defender');
      d.mp = { ...(d.mp as Record<string, unknown>), tamper: true };
    },
  },
];

/** returns a fresh copy of the demo laptop's raw data with the chosen fixes applied. */
export function rawWithFixes(enabled: ReadonlySet<string>): RawResults {
  const raw = structuredClone(SAMPLE_RAW);
  for (const fix of SIM_FIXES) if (enabled.has(fix.id)) fix.apply(raw);
  return raw;
}
