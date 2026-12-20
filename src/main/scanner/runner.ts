// runs allowlisted, read-only powershell probes and returns their parsed json output.
// security notes:
// - powershell is called by its absolute system path, so a fake powershell.exe on the path cannot hijack it.
// - scripts are passed with -encodedcommand, so no shell parsing or quoting tricks are possible.
// - only probes from the frozen allowlist in shared/probes.ts can run. there is no way to pass custom code.
// - each probe has a timeout and an output size limit.

import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { getProbe, PROBES } from '../../shared/probes';
import type { ProbeOutcome, RawResults } from '../../shared/types';

const POWERSHELL = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const TIMEOUT_MS = 45_000;
const MAX_OUTPUT = 4 * 1024 * 1024;
const CONCURRENCY = 4;

/** wraps a probe body so it always prints json on success or an error message on failure. */
function wrapScript(body: string): string {
  return [
    "$ErrorActionPreference = 'Stop'",
    "$ProgressPreference = 'SilentlyContinue'",
    'try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }',
    'try {',
    `  $result = & {${body}\n  }`,
    '  [Console]::Out.Write((ConvertTo-Json -InputObject $result -Depth 6 -Compress))',
    '} catch {',
    '  [Console]::Error.Write([string]$_.Exception.Message)',
    '  exit 1',
    '}',
  ].join('\n');
}

/** encodes a script the way powershell -encodedcommand expects (utf-16le, base64). */
function encode(script: string): string {
  return Buffer.from(script, 'utf16le').toString('base64');
}

/** runs one allowlisted probe by id. never throws: failures become an error outcome. */
export function runProbe(id: string): Promise<ProbeOutcome> {
  const probe = getProbe(id);
  if (!probe) return Promise.resolve({ ok: false, error: 'Probe is not on the allowlist' });
  const args = ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', encode(wrapScript(probe.script))];
  return new Promise((resolve) => {
    execFile(POWERSHELL, args, { timeout: TIMEOUT_MS, maxBuffer: MAX_OUTPUT, windowsHide: true, encoding: 'utf8' }, (err, stdout, stderr) => {
      if (err) {
        const reason = (stderr || '').trim() || (err.killed ? 'Timed out' : err.message);
        resolve({ ok: false, error: reason.slice(0, 500) });
        return;
      }
      const text = stdout.replace(/^\uFEFF/, '').trim();
      if (!text) {
        resolve({ ok: true, data: null });
        return;
      }
      try {
        resolve({ ok: true, data: JSON.parse(text) });
      } catch {
        resolve({ ok: false, error: 'Probe returned output that is not valid JSON' });
      }
    });
  });
}

/** runs every probe on the allowlist with limited parallelism and reports progress. */
export async function runAllProbes(onProgress?: (done: number, total: number) => void): Promise<RawResults> {
  const ids = PROBES.map((p) => p.id);
  const results: RawResults = {};
  let next = 0;
  let done = 0;

  // each worker keeps pulling the next probe id until none are left
  const worker = async (): Promise<void> => {
    while (next < ids.length) {
      const id = ids[next++];
      results[id] = await runProbe(id);
      done += 1;
      onProgress?.(done, ids.length);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return results;
}
