// opens a vigilo report file entirely inside the browser.
// steps: size limit, json parse, seal verification on the raw content, then strict schema validation.
// the file never leaves the device.

import type { ScanBundle } from '../../shared/api';
import { canonical, webSha256 } from '../../shared/engine/seal';
import { MAX_REPORT_BYTES, ReportValidationError, validateSealed } from '../../shared/engine/validate';
import { isRecord } from '../../shared/engine/read';
import type { ScanReport } from '../../shared/types';

/** reads, verifies and validates a report file. throws a readable error on any problem. */
export async function openReportFile(file: File): Promise<ScanBundle> {
  if (file.size > MAX_REPORT_BYTES) throw new ReportValidationError('This file is too large to be a Vigilo report.');
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    throw new ReportValidationError('This file is not valid JSON. Export the report as "Sealed JSON" from Vigilo.');
  }
  const integrityOk = isRecord(raw) && isRecord(raw.report) && typeof raw.sha256 === 'string' ? (await webSha256(canonical(raw.report as unknown as ScanReport))) === raw.sha256 : false;
  const sealed = validateSealed(raw);
  return { sealed, integrityOk, drift: [], previousScanId: null };
}
