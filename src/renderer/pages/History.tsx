// history and drift: score trend over time, every saved scan with its integrity status, and changes since last scan.

import { BadgeCheck, ShieldX } from 'lucide-react';
import { TrendChart } from '../components/TrendChart';
import { Card } from '../components/ui';
import { formatDateTime } from '../lib/format';
import { gradeColor } from '../lib/meta';
import { useStore } from '../lib/store';

/** renders trend, drift and the scan list. */
export function History() {
  const { history, bundle, openScan } = useStore();
  const currentId = bundle?.sealed.report.meta.scanId;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">History &amp; Drift</h1>
        <p className="mt-1 text-sm text-ink-300">Every scan is saved only on this computer and sealed with a SHA-256 hash, so any later edit is detected.</p>
      </header>

      <Card title="Score Trend">
        <TrendChart items={history} />
      </Card>

      {bundle && bundle.drift.length > 0 && (
        <Card title="What Changed Since the Previous Scan">
          <ul className="space-y-2">
            {bundle.drift.map((d, i) => (
              <li key={i} className="flex items-start gap-3 rounded-2xl bg-white/[0.02] p-3 text-sm">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${d.direction === 'better' ? 'bg-ok' : d.direction === 'worse' ? 'bg-bad' : 'bg-ink-400'}`} />
                <span className="min-w-0">
                  <span className="font-medium text-ink-100">{d.title}</span>
                  {(d.kind === 'status' || d.kind === 'score') && (
                    <span className="text-ink-300">
                      : {d.from} to {d.to}
                    </span>
                  )}
                  {d.kind === 'startup-added' && <span className="block font-mono text-xs break-all text-ink-400">{d.to}</span>}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title={`Saved Scans (${history.length})`}>
        {history.length === 0 ? (
          <p className="text-sm text-ink-400">No saved scans yet.</p>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {history.map((h) => (
              <button key={h.scanId} onClick={() => openScan(h.scanId)} className={`no-drag flex w-full items-center gap-4 px-2 py-3 text-left transition hover:bg-white/[0.03] ${h.scanId === currentId ? 'bg-white/[0.04]' : ''}`}>
                <span className="w-10 text-center text-lg font-bold" style={{ color: gradeColor(h.grade) }}>
                  {h.grade}
                </span>
                <span className="w-12 font-mono text-sm text-ink-200">{h.score}</span>
                <span className="flex-1 text-sm text-ink-300">{formatDateTime(h.finishedAt)}</span>
                {h.integrityOk ? (
                  <span className="flex items-center gap-1 text-xs text-ok">
                    <BadgeCheck size={14} /> Verified
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs text-bad">
                    <ShieldX size={14} /> Modified after scan
                  </span>
                )}
                {h.scanId === currentId && <span className="text-xs text-mint">Viewing</span>}
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
