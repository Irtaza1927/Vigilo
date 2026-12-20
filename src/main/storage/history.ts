// local scan history, stored as sealed json files inside the app's own data folder.
// nothing is stored anywhere else and nothing is ever uploaded.
// scan ids are checked against a strict pattern before touching the disk, which blocks path traversal.

import { app } from 'electron';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { HistoryItem, SealedReport } from '../../shared/types';
import { verifySeal, webSha256 } from '../../shared/engine/seal';
import { validateSealed } from '../../shared/engine/validate';

const MAX_SCANS = 50;
const ID_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

/** the folder that holds saved scans. */
export function scansDir(): string {
  return join(app.getPath('userData'), 'scans');
}

/** builds a safe file path for a scan id, or throws for anything suspicious. */
function scanPath(scanId: string): string {
  if (!ID_PATTERN.test(scanId)) throw new Error('Invalid scan id');
  return join(scansDir(), `${scanId}.json`);
}

/** a loaded scan together with its integrity result. */
export interface StoredScan {
  sealed: SealedReport;
  integrityOk: boolean;
}

/** saves a sealed report and trims history to the newest max_scans entries. */
export async function saveScan(sealed: SealedReport): Promise<void> {
  await mkdir(scansDir(), { recursive: true });
  await writeFile(scanPath(sealed.report.meta.scanId), JSON.stringify(sealed), { encoding: 'utf8', mode: 0o600 });
  const all = await loadAll();
  for (const old of all.slice(MAX_SCANS)) {
    await rm(scanPath(old.sealed.report.meta.scanId), { force: true });
  }
}

/** loads one scan file, re-validates it and verifies its seal against the raw file content. */
async function loadFile(file: string): Promise<StoredScan | null> {
  try {
    const raw = JSON.parse(await readFile(join(scansDir(), file), 'utf8'));
    const integrityOk = await verifySeal(raw, webSha256);
    return { sealed: validateSealed(raw), integrityOk };
  } catch {
    return null;
  }
}

/** loads every saved scan, newest first. broken files are skipped. */
export async function loadAll(): Promise<StoredScan[]> {
  let files: string[] = [];
  try {
    files = (await readdir(scansDir())).filter((f) => f.endsWith('.json') && ID_PATTERN.test(f.slice(0, -5)));
  } catch {
    return [];
  }
  const loaded = (await Promise.all(files.map(loadFile))).filter((s): s is StoredScan => s !== null);
  return loaded.sort((a, b) => b.sealed.report.meta.finishedAt.localeCompare(a.sealed.report.meta.finishedAt));
}

/** returns the short history list for the drift view. */
export async function listHistory(): Promise<HistoryItem[]> {
  return (await loadAll()).map(({ sealed, integrityOk }) => ({
    scanId: sealed.report.meta.scanId,
    finishedAt: sealed.report.meta.finishedAt,
    score: sealed.report.summary.score,
    grade: sealed.report.summary.grade,
    integrityOk,
  }));
}

/** deletes every saved scan. only called after the user confirms in a native dialog. */
export async function clearHistory(): Promise<void> {
  await rm(scansDir(), { recursive: true, force: true });
}
