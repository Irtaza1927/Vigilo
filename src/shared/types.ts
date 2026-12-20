// core data types shared by the scanner (main process), the desktop ui and the web viewer.
// keeping one source of truth here means a report made by the scanner always matches what the ui expects.

/** how a single check ended. unknown means we could not verify it, so we never guess. */
export type CheckStatus = 'pass' | 'warn' | 'fail' | 'unknown';

/** how bad a problem is if the check fails. */
export type Severity = 'critical' | 'high' | 'medium' | 'low';

/** how sure we are about a result, based on the quality of the evidence source. */
export type Confidence = 'high' | 'medium' | 'low';

/** the broad area a check belongs to, used for grouping and icons. */
export type Category = 'patching' | 'network' | 'encryption' | 'protection' | 'accounts' | 'persistence' | 'remote-access';

/** one piece of raw proof that backs a finding (a registry value, a cmdlet property, etc). */
export interface Evidence {
  source: string;
  key: string;
  value: string;
}

/** a mitre att&ck technique reference. tactic is the att&ck stage it serves in an attack path. */
export interface Technique {
  id: string;
  name: string;
  tactic?: string;
}

/** a copy-paste remediation with its undo command and its side effects. */
export interface Remediation {
  fix: string;
  rollback: string;
  mayBreak: string;
  needsAdmin: boolean;
}

/** a single evaluated finding, ready to be shown in the ui or in a report. */
export interface Finding {
  checkId: string;
  title: string;
  category: Category;
  status: CheckStatus;
  severity: Severity;
  confidence: Confidence;
  summary: string;
  plain: string;
  technical: string;
  evidence: Evidence[];
  remediation: Remediation | null;
  references: string[];
  techniques: Technique[];
  kevCves: string[];
  priority: number;
}

/** an attacker story built by chaining several failed checks together. */
export interface AttackPath {
  id: string;
  title: string;
  story: string;
  impact: string;
  checkIds: string[];
  steps: Technique[];
}

/** a single change between two scans, used by drift detection. */
export interface DriftChange {
  kind: 'status' | 'startup-added' | 'startup-removed' | 'score';
  checkId?: string;
  title: string;
  from: string;
  to: string;
  direction: 'better' | 'worse' | 'neutral';
}

/** information about the scanned machine and the scan context. */
export interface ScanMeta {
  scanId: string;
  startedAt: string;
  finishedAt: string;
  hostname: string;
  username: string;
  osCaption: string;
  osBuild: string;
  isAdmin: boolean;
  appVersion: string;
  kevSnapshot: string;
  redacted: boolean;
  sample: boolean;
}

/** the score block of a report. */
export interface ScoreSummary {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  coverage: number;
  counts: Record<CheckStatus, number>;
}

/** the complete scan result. this object is what gets hashed, saved and exported. */
export interface ScanReport {
  schema: 'vigilo.report.v1';
  meta: ScanMeta;
  summary: ScoreSummary;
  findings: Finding[];
  attackPaths: AttackPath[];
  startupEntries: StartupEntry[];
}

/** a report wrapped with its integrity hash, the on-disk and export format. */
export interface SealedReport {
  report: ScanReport;
  sha256: string;
}

/** one autorun entry as read from windows. */
export interface StartupEntry {
  name: string;
  command: string;
  location: string;
  user: string;
  suspicious: boolean;
  reasons: string[];
}

/** raw probe output keyed by probe id. values are parsed json or an error marker. */
export type RawResults = Record<string, ProbeOutcome>;

/** the outcome of running one read-only powershell probe. */
export type ProbeOutcome = { ok: true; data: unknown } | { ok: false; error: string };

/** what each check returns before scoring and prioritising are applied. */
export interface CheckResult {
  status: CheckStatus;
  severity?: Severity;
  confidence: Confidence;
  summary: string;
  evidence: Evidence[];
}

/** the static definition of a check: what it is, what it reads and how it judges the result. */
export interface CheckDefinition {
  id: string;
  title: string;
  category: Category;
  severity: Severity;
  probeIds: string[];
  plain: string;
  technical: string;
  remediation: Remediation | null;
  references: string[];
  techniques: Technique[];
  kevCves: string[];
  evaluate: (raw: RawResults) => CheckResult;
}

/** a single history row shown in the drift view. */
export interface HistoryItem {
  scanId: string;
  finishedAt: string;
  score: number;
  grade: ScoreSummary['grade'];
  integrityOk: boolean;
}

/** options for exporting a report. */
export interface ExportOptions {
  format: 'html' | 'json' | 'pdf';
  redact: boolean;
}

/** live privacy counters reported by the main process. */
export interface PrivacyStatus {
  blockedRequests: number;
  blockedSamples: string[];
  storagePath: string;
  probes: { id: string; description: string; script: string }[];
}
