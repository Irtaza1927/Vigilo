// ipc handlers: the only bridge between the sandboxed ui and the system.
// every handler checks that the call came from our own bundled page and validates its arguments.

import { app, BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from 'electron';
import { writeFile } from 'node:fs/promises';
import { CHANNELS, isAllowedReference, type ExportResult, type ScanBundle } from '../shared/api';
import { PROBES } from '../shared/probes';
import { redactReport } from '../shared/engine/redact';
import { seal, webSha256 } from '../shared/engine/seal';
import { buildHtmlReport } from '../shared/report/html';
import type { ExportOptions, PrivacyStatus } from '../shared/types';
import { bundleWithDrift, runScan } from './scanner/scan';
import { clearHistory, listHistory, loadAll, scansDir } from './storage/history';
import { getBlockedStats } from './security';

let scanning = false;

/** normalises a file url so encoding and drive letter case differences cannot cause false mismatches. */
function normaliseUrl(url: string): string {
  try {
    return decodeURIComponent(url.split('#')[0].split('?')[0]).toLowerCase();
  } catch {
    return '';
  }
}

/** throws unless the ipc call comes from the app's own local page. */
function assertTrusted(event: IpcMainInvokeEvent, trustedUrl: string): void {
  const url = event.senderFrame?.url ?? '';
  if (!url.startsWith('file:') || normaliseUrl(url) !== normaliseUrl(trustedUrl)) throw new Error('Untrusted caller');
}

/** validates a scan id argument from the ui. */
function asScanId(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9-]{8,64}$/.test(value)) throw new Error('Invalid scan id');
  return value;
}

/** validates export options from the ui. */
function asExportOptions(value: unknown): ExportOptions {
  const v = value as Partial<ExportOptions> | null;
  if (!v || (v.format !== 'html' && v.format !== 'json') || typeof v.redact !== 'boolean') throw new Error('Invalid export options');
  return { format: v.format, redact: v.redact };
}

/** finds a stored scan and the one saved right before it. */
async function findWithPrevious(scanId?: string): Promise<ScanBundle | null> {
  const all = await loadAll();
  const index = scanId ? all.findIndex((s) => s.sealed.report.meta.scanId === scanId) : 0;
  if (index < 0 || !all[index]) return null;
  return bundleWithDrift(all[index], all[index + 1]);
}

/** registers every ipc handler. trusted url is the file url of the bundled index.html. */
export function registerIpc(trustedUrl: string): void {
  // wraps a handler with the caller check so no handler can forget it
  const handle = (channel: string, fn: (event: IpcMainInvokeEvent, ...args: unknown[]) => unknown): void => {
    ipcMain.handle(channel, async (event, ...args) => {
      assertTrusted(event, trustedUrl);
      return fn(event, ...args);
    });
  };

  handle(CHANNELS.scan, async (event) => {
    if (scanning) throw new Error('A scan is already running.');
    scanning = true;
    try {
      return await runScan((done, total) => event.sender.send('vigilo:progress', { done, total }));
    } finally {
      scanning = false;
    }
  });

  handle(CHANNELS.latest, () => findWithPrevious());
  handle(CHANNELS.getScan, (_e, id) => findWithPrevious(asScanId(id)));
  handle(CHANNELS.history, () => listHistory());

  handle(CHANNELS.exportReport, async (event, id, opts) => {
    const scanId = asScanId(id);
    const options = asExportOptions(opts);
    const found = await findWithPrevious(scanId);
    if (!found) throw new Error('Scan not found');
    const report = options.redact ? redactReport(found.sealed.report) : found.sealed.report;
    const sealed = await seal(report, webSha256);
    const content = options.format === 'html' ? buildHtmlReport(sealed) : JSON.stringify(sealed, null, 2);
    const stamp = report.meta.finishedAt.slice(0, 10);
    const win = BrowserWindow.fromWebContents(event.sender);
    const dialogOptions = {
      title: 'Save Vigilo Report',
      defaultPath: `Vigilo-Report-${stamp}${options.redact ? '-redacted' : ''}.${options.format}`,
      filters: [options.format === 'html' ? { name: 'HTML Report', extensions: ['html'] } : { name: 'Vigilo Report', extensions: ['json'] }],
    };
    const result = win ? await dialog.showSaveDialog(win, dialogOptions) : await dialog.showSaveDialog(dialogOptions);
    if (result.canceled || !result.filePath) return { saved: false } satisfies ExportResult;
    await writeFile(result.filePath, content, 'utf8');
    return { saved: true, path: result.filePath } satisfies ExportResult;
  });

  handle(CHANNELS.privacy, (): PrivacyStatus => ({
    ...getBlockedStats(),
    storagePath: scansDir(),
    probes: PROBES.map((p) => ({ id: p.id, description: p.description, script: p.script.trim() })),
  }));

  handle(CHANNELS.clearHistory, async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const confirmOptions = {
      type: 'warning' as const,
      buttons: ['Cancel', 'Delete History'],
      defaultId: 0,
      cancelId: 0,
      title: 'Delete Scan History',
      message: 'Delete all saved scans from this computer?',
      detail: 'This permanently removes your scan history and drift data. It cannot be undone.',
    };
    const { response } = win ? await dialog.showMessageBox(win, confirmOptions) : await dialog.showMessageBox(confirmOptions);
    if (response !== 1) return false;
    await clearHistory();
    return true;
  });

  handle(CHANNELS.openReference, async (_e, url) => {
    if (typeof url !== 'string' || !isAllowedReference(url)) throw new Error('Link not allowed');
    await shell.openExternal(url);
  });

  app.on('will-quit', () => {
    for (const channel of Object.values(CHANNELS)) ipcMain.removeHandler(channel);
  });
}
