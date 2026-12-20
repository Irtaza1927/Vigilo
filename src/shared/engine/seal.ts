// integrity sealing: a sha-256 hash over the exact report json makes any later edit detectable.
// the hashing function is injected so node (scanner) and webcrypto (browser viewer) can share this logic.

import type { ScanReport, SealedReport } from '../types';

/** a function that returns the lowercase hex sha-256 of a string. */
export type Sha256 = (text: string) => Promise<string>;

/** the canonical text that gets hashed. */
export function canonical(report: ScanReport): string {
  return JSON.stringify(report);
}

/** wraps a report with its hash. */
export async function seal(report: ScanReport, sha256: Sha256): Promise<SealedReport> {
  return { report, sha256: await sha256(canonical(report)) };
}

/** true when the stored hash still matches the report content. */
export async function verifySeal(sealed: SealedReport, sha256: Sha256): Promise<boolean> {
  return (await sha256(canonical(sealed.report))) === sealed.sha256;
}

/** sha-256 using the web crypto api, available in browsers and the electron renderer. */
export const webSha256: Sha256 = async (text) => {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
};
