// the export page: save the report as a standalone html page or a sealed json file, with optional redaction.

import { useState } from 'react';
import { motion } from 'motion/react';
import { CircleCheck, Download, EyeOff, FileJson, FileText } from 'lucide-react';
import { redactReport } from '../../shared/engine/redact';
import { seal, webSha256 } from '../../shared/engine/seal';
import { buildHtmlReport } from '../../shared/report/html';
import type { ExportOptions } from '../../shared/types';
import { Button, Card } from '../components/ui';
import { downloadText } from '../lib/download';
import { useStore } from '../lib/store';

/** renders export options and performs the export. */
export function Export() {
  const { bundle, mode } = useStore();
  const [format, setFormat] = useState<ExportOptions['format']>('html');
  const [redact, setRedact] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!bundle) return <p className="text-ink-300">Run a scan first.</p>;
  const r = bundle.sealed.report;

  /** exports through the main process (save dialog) or in the browser (local download). */
  const onExport = async () => {
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'desktop' && window.vigilo && !r.meta.sample) {
        const result = await window.vigilo.exportReport(r.meta.scanId, { format, redact });
        setMessage(result.saved ? `Saved to ${result.path}` : null);
      } else {
        const sealed = await seal(redact ? redactReport(r) : r, webSha256);
        const name = `Vigilo-Report-${r.meta.finishedAt.slice(0, 10)}${redact ? '-redacted' : ''}.${format}`;
        if (format === 'html') downloadText(name, buildHtmlReport(sealed), 'text/html');
        else downloadText(name, JSON.stringify(sealed, null, 2), 'application/json');
        setMessage(`Downloaded ${name}`);
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const options = [
    { id: 'html' as const, icon: FileText, title: 'HTML Report', text: 'A standalone page anyone can open in a browser or print. No scripts, no tracking, works offline.' },
    { id: 'json' as const, icon: FileJson, title: 'Sealed JSON', text: 'The full machine-readable report with its SHA-256 seal. Open it in the Vigilo web viewer to verify and explore it.' },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Export Report</h1>
        <p className="mt-1 text-sm text-ink-300">Share your results with IT support, a friend or a forum, without sharing who you are.</p>
      </header>
      <div className="grid gap-5 md:grid-cols-2">
        {options.map((o) => (
          <button key={o.id} onClick={() => setFormat(o.id)} className={`no-drag glass rounded-3xl p-6 text-left transition ${format === o.id ? 'ring-1 ring-mint/50' : 'hover:bg-white/[0.04]'}`}>
            <div className="flex items-center justify-between">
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
              Replaces your computer name <code className="rounded bg-white/5 px-1 font-mono text-xs">{r.meta.hostname}</code> with [COMPUTER] and your user name{' '}
              <code className="rounded bg-white/5 px-1 font-mono text-xs">{r.meta.username}</code> with [USER] everywhere in the report, including file paths.
            </span>
          </span>
        </label>
      </Card>

      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={onExport} disabled={busy}>
          <Download size={16} /> {mode === 'desktop' && !r.meta.sample ? 'Save Report' : 'Download Report'}
        </Button>
        {message && <span className="text-sm text-ink-300">{message}</span>}
      </div>
    </div>
  );
}
