// the typed contract between the sandboxed ui and the main process.
// the preload script exposes exactly these functions and nothing else.

import type { DriftChange, ExportOptions, HistoryItem, PrivacyStatus, SealedReport } from './types';

/** a scan result together with what changed since the previous scan. */
export interface ScanBundle {
  sealed: SealedReport;
  integrityOk: boolean;
  drift: DriftChange[];
  previousScanId: string | null;
}

/** the result of an export request. */
export interface ExportResult {
  saved: boolean;
  path?: string;
}

/** every capability the desktop ui is allowed to use. */
export interface VigiloApi {
  platform: string;
  runScan: () => Promise<ScanBundle>;
  latest: () => Promise<ScanBundle | null>;
  getScan: (scanId: string) => Promise<ScanBundle | null>;
  history: () => Promise<HistoryItem[]>;
  exportReport: (scanId: string, options: ExportOptions) => Promise<ExportResult>;
  privacy: () => Promise<PrivacyStatus>;
  clearHistory: () => Promise<boolean>;
  openReference: (url: string) => Promise<void>;
  relaunchAsAdmin: () => Promise<boolean>;
  onProgress: (callback: (progress: { done: number; total: number }) => void) => () => void;
}

/** the ipc channel names, kept in one place so main and preload can never drift apart. */
export const CHANNELS = {
  scan: 'vigilo:scan',
  latest: 'vigilo:latest',
  getScan: 'vigilo:get-scan',
  history: 'vigilo:history',
  exportReport: 'vigilo:export',
  privacy: 'vigilo:privacy',
  clearHistory: 'vigilo:clear-history',
  openReference: 'vigilo:open-reference',
  relaunchAsAdmin: 'vigilo:relaunch-admin',
} as const;

/** external sites the ui may open in the user's own browser, only after a click. */
export const REFERENCE_HOSTS = ['attack.mitre.org', 'www.cisa.gov', 'learn.microsoft.com', 'www.cisecurity.org'] as const;

/** builds the official mitre att&ck url for a technique id like t1021.001. */
export function attackUrl(id: string): string {
  const [base, sub] = id.split('.');
  return sub ? `https://attack.mitre.org/techniques/${base}/${sub}/` : `https://attack.mitre.org/techniques/${base}/`;
}

/** true when a url is https and points to one of the allowed reference hosts. */
export function isAllowedReference(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (REFERENCE_HOSTS as readonly string[]).includes(u.hostname) && !u.username && !u.password;
  } catch {
    return false;
  }
}
