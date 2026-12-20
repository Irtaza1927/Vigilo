// the export page: save the branded pdf report, with optional redaction and a live preview
// of exactly what the pdf will contain.

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Download, EyeOff, Info } from 'lucide-react';
import { redactReport } from '../../shared/engine/redact';
import { seal, webSha256 } from '../../shared/engine/seal';
import type { SealedReport } from '../../shared/types';
import { ReportPreview } from '../components/ReportPreview';
import { Button } from '../components/ui';
import { printReport } from '../lib/print';
import { useStore } from '../lib/store';

/** renders the pdf export with redaction and a live preview. */
export function Export() {
  const { bundle, mode } = useStore();
  const [redact, setRedact] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<SealedReport | null>(null);
  const report = bundle?.sealed.report;
  const viaMain = mode === 'desktop' && !!window.vigilo && !!report && !report.meta.sample;

  // build the (optionally redacted) report for the preview, exactly as it will be exported
  const source = useMemo(() => (report ? (redact ? redactReport(report) : report) : null), [report, redact]);
  useEffect(() => {
    let alive = true;
    if (source) void seal(source, webSha256).then((s) => alive && setPreview(s));
    return () => {
      alive = false;
    };
  }, [source]);

  if (!bundle || !report) return <p className="text-ink-300">Run a scan first.</p>;

  /** saves the pdf through the main process, or opens the print dialog in the browser. */
  const onExport = async () => {
    setBusy(true);
    setMessage(null);
    try {
      if (viaMain && window.vigilo) {
        const result = await window.vigilo.exportReport(report.meta.scanId, { redact });
        setMessage(result.saved ? `Saved to ${result.path}` : null);
      } else if (preview) {
        printReport(preview, bundle.integrityOk);
        setMessage('In the print window, choose Save as PDF as the destination.');
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Export Report</h1>
          <p className="mt-1 max-w-[70ch] text-sm text-ink-300">
            A branded PDF with an executive summary, a ranked action plan, attack paths, every finding with its evidence and fix, and the scoring method. Hand it to IT support, a client or a teacher.
          </p>
        </div>
        <Button onClick={onExport} disabled={busy || !preview}>
          <Download size={16} /> {viaMain ? 'Save PDF Report' : 'Save as PDF'}
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-ink-900/60 px-5 py-4">
        <label className="no-drag flex cursor-pointer items-start gap-4">
          <span className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${redact ? 'bg-mint' : 'bg-ink-600'}`}>
            <input type="checkbox" className="sr-only" checked={redact} onChange={(e) => setRedact(e.target.checked)} />
            <motion.span layout className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${redact ? 'right-0.5' : 'left-0.5'}`} />
          </span>
          <span>
            <span className="flex items-center gap-2 font-medium">
              <EyeOff size={16} /> Hide my computer and user name
            </span>
            <span className="mt-1 block text-sm text-ink-300">
              Replaces <code className="rounded bg-white/5 px-1 font-mono text-xs">{report.meta.hostname}</code> with [COMPUTER] and{' '}
              <code className="rounded bg-white/5 px-1 font-mono text-xs">{report.meta.username}</code> with [USER] everywhere in the report, including file paths.
            </span>
          </span>
        </label>
        {message && (
          <span className="flex items-center gap-2 text-sm text-ink-300">
            <Info size={14} /> {message}
          </span>
        )}
      </div>

      {preview && (
        <section>
          <h2 className="mb-3 text-sm text-ink-400">Preview of the PDF</h2>
          <ReportPreview sealed={preview} integrityOk={bundle.integrityOk} />
        </section>
      )}
    </div>
  );
}
