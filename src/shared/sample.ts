// sample scan data used by the web demo and the tests.
// it is clearly labelled as sample data everywhere it appears, so it can never be mistaken for a real scan.

import type { RawResults, ScanReport } from './types';
import { buildReport } from './engine/buildReport';
import { bundledKev } from './engine/kev';

/** realistic raw probe output for a moderately misconfigured windows 11 laptop. */
export const SAMPLE_RAW: RawResults = {
  system: { ok: true, data: { hostname: 'DEMO-LAPTOP', username: 'alex', caption: 'Microsoft Windows 11 Pro', build: '26100', ubr: '2605', displayVersion: '24H2', isAdmin: true } },
  updates: { ok: true, data: { hotfixes: [{ id: 'KB5050009', installedOn: '2026-11-30' }], rebootRequired: false, cbsRebootPending: false, serviceStartType: 'Manual', pausedUntil: '', today: '2026-12-20' } },
  firewall: { ok: true, data: { profiles: [{ name: 'Domain', enabled: 'True', inbound: 'Block' }, { name: 'Private', enabled: 'True', inbound: 'Block' }, { name: 'Public', enabled: 'False', inbound: 'Block' }] } },
  bitlocker: { ok: true, data: { drive: 'C:', cmdlet: { protection: 'Off', volumeStatus: 'FullyDecrypted', percent: 0, method: 'None' }, cmdletError: null, shell: 2 } },
  defender: { ok: true, data: { mp: { serviceEnabled: true, antivirusEnabled: true, realTime: true, tamper: false, signatureAge: 2, runningMode: 'Normal' }, mpError: null, av: [{ name: 'Windows Defender', state: 397568 }], avError: null } },
  smb: { ok: true, data: { cmdlet: { smb1: true, requireSigning: false }, cmdletError: null, registry: { smb1: null, requireSigning: 0 }, smb1ClientStart: '3', serverRunning: true } },
  accounts: { ok: true, data: { guest: { name: 'Guest', enabled: false }, guestError: null, minPasswordLength: 0, lockoutThreshold: 10, policyError: null } },
  startup: { ok: true, data: { entries: [
    { name: 'OneDrive', command: '"C:\\Users\\alex\\AppData\\Local\\Microsoft\\OneDrive\\OneDrive.exe" /background', location: 'HKU\\S-1-5-21\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', user: 'DEMO-LAPTOP\\alex' },
    { name: 'SecurityHealth', command: '%windir%\\system32\\SecurityHealthSystray.exe', location: 'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', user: 'Public' },
    { name: 'WinUpdateHelper', command: 'powershell.exe -w hidden -enc SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQA', location: 'HKU\\S-1-5-21\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', user: 'DEMO-LAPTOP\\alex' },
  ] } },
  rdp: { ok: true, data: { deny: 1, nla: 1, port: 3389, policyDeny: null, policyNla: null } },
  uac: { ok: true, data: { enableLua: 1, consentPromptAdmin: 5, secureDesktop: 1 } },
};

/** the scan metadata of the fictional demo laptop. */
export const SAMPLE_META = {
  scanId: 'sample-0001',
  startedAt: '2026-12-20T05:00:00.000Z',
  finishedAt: '2026-12-20T05:00:07.000Z',
  hostname: 'DEMO-LAPTOP',
  username: 'alex',
  osCaption: 'Microsoft Windows 11 Pro',
  osBuild: '26100.2605',
  isAdmin: true,
  appVersion: '1.0.0',
  redacted: false,
  sample: true,
};

/** builds a report for the demo laptop from any raw data. the fix simulator passes modified copies. */
export function buildSampleReportFrom(raw: RawResults): ScanReport {
  return buildReport(raw, SAMPLE_META, bundledKev());
}

/** builds the labelled sample report. */
export function buildSampleReport(): ScanReport {
  return buildSampleReportFrom(SAMPLE_RAW);
}
