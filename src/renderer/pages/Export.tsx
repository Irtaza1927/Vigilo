// the export page: save the professional report as pdf, a standalone html page or a sealed json file,
// with optional redaction and a live preview of exactly what will be exported.

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CircleCheck, Download, EyeOff, FileJson, FileText, FileType2, Info } from 'lucide-react';
import { redactReport } from '../../shared/engine/redact';
import { seal, webSha256 } from '../../shared/engine/seal';
import { buildHtmlReport } from '../../shared/report/html';
import type { ExportOptions, SealedReport } from '../../shared/types';
import { ReportPreview } from '../components/ReportPreview';
import { Button, Card } from '../components/ui';
import { downloadText } from '../lib/download';
import { printReport } from '../lib/print';
import { useStore } from '../lib/store';

const OPTIONS = [
  { id: 'pdf' as const, icon: FileType2, title: 'PDF Report', text: 'A branded, print-ready report with an executive summary, action plan, attack paths, every finding with its evidence, fixes and methodology.' },
  { id: 'html' as const, icon: FileText, title: 'HTML Report', text: 'The same professional report as a standalone web page. No scripts, no tracking, opens offline in any browser.' },
  { id: 'json' as const, icon: FileJson, title: 'Sealed JSON', text: 'The full machine-readable report with its SHA-256 seal. Open it in the Vigilo web viewer to verify and explore it.' },
];

/** renders export options, a live preview and performs the export. */
export function Export() {
  const { bundle, mode } = useStore();
  const [format, setFormat] = useState<ExportOptions['format']>('pdf');
  const [redact, setRedact] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<SealedReport | null>(null);
  const report = bundle?.sealed.report;
  const viaMain = mode === 'desktop' && !!window.vigilo && !!report && !report.meta.sample;

  // seal the (optionally redacted) report for the preview, exactly as it will be exported
  const source = useMemo(() => (report ? (redact ? redactReport(report) : report) : null), [report, redact]);
  useEffect(() => {
    let alive = true;
    if (source) void seal(source, webSha256).then((s) => alive && setPreview(s));
    return () => {
      alive = false;
    };
  }, [source]);

  if (!bundle || !report) return <p className="text-ink-300">Run a scan first.</p>;

  /** exports through the main process (save dialog) or in the browser (download or print to pdf). */
  const onExport = async () => {
    setBusy(true);
    setMessage(null);
    try {
      if (viaMain && window.vigilo) {
        const result = await window.vigilo.exportReport(report.meta.scanId, { format, redact });
        setMessage(result.saved ? `Saved to ${result.path}` : null);
      } else if (preview) {
        const name = `Vigilo-Report-${report.meta.finishedAt.slice(0, 10)}${redact ? '-redacted' : ''}`;
        if (format === 'pdf') {
          printReport(preview, bundle.integrityOk);
          setMessage('In the print window, choose "Save as PDF" as the destination.');
        } else if (format === 'html') {
          downloadText(`${name}.html`, buildHtmlReport(preview, { integrityOk: bundle.integrityOk }), 'text/html');
          setMessage(`Downloaded ${name}.html`);
        } else {
          downloadText(`${name}.json`, JSON.stringify(preview, null, 2), 'application/json');
          setMessage(`Downloaded ${name}.json`);
        }
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Export Report</h1>
        <p className="mt-1 text-sm text-ink-300">A professional, branded report you can hand to IT support, a client or a teacher, without revealing who you are.</p>
      </header>

      <div className="grid gap-5 md:grid-cols-3">
        {OPTIONS.map((o) => (
          <button key={o.id} onClick={() => setFormat(o.id)} className={`no-drag glass rounded-2xl p-6 text-left transition ${format === o.id ? 'ring-1 ring-mint/50' : ''}`}>
            <div className="flex h-6 items-center justify-between">
              <o.icon size={22} className={format === o.id ? 'text-mint' : 'text-ink-300'} />
              {format === o.id && <CircleCheck size={18} className="text-mint" />}
            </div>
            <h3 className="mt-4 font-semibold">{o.title}</h3>
            <p className="mt-1.5 text-sm text-ink-300">{o.text}</p>
          </button>
        ))}
      </div>

      <Card>
        <label className="no-drag flex cursor-pointer items-start gap-4">
          <span className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${redact ? 'bg-mint' : 'bg-ink-600'}`}>
            <input type="checkbox" className="sr-only" checked={redact} onChange={(e) => setRedact(e.target.checked)} />
            <motion.span layout className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${redact ? 'right-0.5' : 'left-0.5'}`} />
          </span>
          <span>
            <span className="flex items-center gap-2 font-semibold">
              <EyeOff size={16} /> Redaction Mode
            </span>
            <span className="mt-1 block text-sm text-ink-300">
              Replaces your computer name <code className="rounded bg-white/5 px-1 font-mono text-xs">{report.meta.hostname}</code> with [COMPUTER] and your user name{' '}
              <code className="rounded bg-white/5 px-1 font-mono text-xs">{report.meta.username}</code> with [USER] everywhere in the report, including file paths.
            </span>
          </span>
        </label>
      </Card>

      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={onExport} disabled={busy || !preview}>
          <Download size={16} /> {format === 'pdf' ? (viaMain ? 'Save PDF Report' : 'Save as PDF') : viaMain ? 'Save Report' : 'Download Report'}
        </Button>
        {message && (
          <span className="flex items-center gap-2 text-sm text-ink-300">
            <Info size={14} /> {message}
          </span>
        )}
      </div>

      {format !== 'json' && preview && (
        <Card title="Live Preview" action={<span className="text-xs text-ink-400">Exactly what will be exported</span>}>
          <ReportPreview sealed={preview} integrityOk={bundle.integrityOk} />
        </Card>
      )}
    </div>
  );
}
