// offline handling of the cisa known exploited vulnerabilities (kev) catalog.
// vigilo ships a small bundled subset and accepts the official cisa json file dropped in by the user.
// it never downloads the catalog itself.

import bundled from '../data/kev.json';
import { arr, isRecord, str } from './read';

/** a loaded kev catalog: a label for reports and a fast lookup set of cve ids. */
export interface KevCatalog {
  label: string;
  cves: Set<string>;
}

const CVE_PATTERN = /^CVE-\d{4}-\d{4,}$/;

/** parses any object in the official cisa kev format. returns null if it does not look valid. */
export function parseKev(input: unknown, label: string): KevCatalog | null {
  if (!isRecord(input)) return null;
  const list = arr(input.vulnerabilities).filter(isRecord);
  const cves = new Set(list.map((v) => str(v.cveID).toUpperCase()).filter((id) => CVE_PATTERN.test(id)));
  if (cves.size === 0) return null;
  const version = str(input.catalogVersion);
  return { label: version ? `${label} (${version}, ${cves.size} entries)` : `${label} (${cves.size} entries)`, cves };
}

/** returns the catalog bundled with the app. */
export function bundledKev(): KevCatalog {
  return parseKev(bundled, 'Bundled subset') ?? { label: 'Bundled subset (empty)', cves: new Set() };
}
