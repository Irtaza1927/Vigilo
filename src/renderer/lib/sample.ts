// builds a sealed, clearly labelled sample bundle for demos (web viewer and non-windows desktop preview).

import type { ScanBundle } from '../../shared/api';
import { buildSampleReport } from '../../shared/sample';
import { seal, webSha256 } from '../../shared/engine/seal';

/** returns the sample report wrapped as a scan bundle. */
export async function sampleBundle(): Promise<ScanBundle> {
  const sealed = await seal(buildSampleReport(), webSha256);
  return { sealed, integrityOk: true, drift: [], previousScanId: null };
}
