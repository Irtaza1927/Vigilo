// orchestrates a full scan: run probes, build the report, seal it, save it and compute drift.

import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ScanBundle } from '../../shared/api';
import { buildReport } from '../../shared/engine/buildReport';
import { compareReports } from '../../shared/engine/drift';
import { bundledKev, parseKev, type KevCatalog } from '../../shared/engine/kev';
import { probeData, str } from '../../shared/engine/read';
import { seal, webSha256 } from '../../shared/engine/seal';
import { loadAll, saveScan, type StoredScan } from '../storage/history';
import { runAllProbes } from './runner';

/** loads a user supplied cisa kev file from the data folder if present and valid, else the bundled subset. */
async function loadKev(): Promise<KevCatalog> {
  try {
    const text = await readFile(join(app.getPath('userData'), 'kev.json'), 'utf8');
    return parseKev(JSON.parse(text), 'User supplied CISA file') ?? bundledKev();
  } catch {
    return bundledKev();
  }
}

/** builds a scan bundle with drift against the scan that came before it. */
export function bundleWithDrift(current: StoredScan, previous: StoredScan | undefined): ScanBundle {
  return {
    sealed: current.sealed,
    integrityOk: current.integrityOk,
    drift: previous ? compareReports(previous.sealed.report, current.sealed.report) : [],
    previousScanId: previous ? previous.sealed.report.meta.scanId : null,
  };
}

/** runs a complete scan. windows only. */
export async function runScan(onProgress?: (done: number, total: number) => void): Promise<ScanBundle> {
  if (process.platform !== 'win32') throw new Error('Vigilo can only scan Windows computers.');
  const startedAt = new Date().toISOString();
  const [raw, kev] = await Promise.all([runAllProbes(onProgress), loadKev()]);
  const sys = probeData(raw, 'system');
  const build = [str(sys?.build), str(sys?.ubr)].filter(Boolean).join('.');

  const report = buildReport(
    raw,
    {
      scanId: randomUUID(),
      startedAt,
      finishedAt: new Date().toISOString(),
      hostname: str(sys?.hostname) || 'Unknown',
      username: str(sys?.username) || 'Unknown',
      osCaption: str(sys?.caption) || 'Windows',
      osBuild: build || 'Unknown',
      isAdmin: sys?.isAdmin === true,
      appVersion: app.getVersion(),
      redacted: false,
      sample: false,
    },
    kev,
  );

  const sealed = await seal(report, webSha256);
  const previous = (await loadAll())[0];
  await saveScan(sealed);
  return bundleWithDrift({ sealed, integrityOk: true }, previous);
}
