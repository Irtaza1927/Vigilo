// an expandable card for one finding: summary, plain or technical explanation, evidence, fix, undo and risks.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Flame, Lightbulb, ShieldAlert, TriangleAlert } from 'lucide-react';
import type { Finding } from '../../shared/types';
import { CATEGORY_ICON, CONFIDENCE, STATUS } from '../lib/meta';
import { CodeBlock } from './CodeBlock';
import { TechniqueChip } from './TechniqueChip';
import { Chip, SeverityTag, StatusPill } from './ui';

/** renders one finding. auto-expands and scrolls into view when focused. */
export function FindingCard({ finding, focused }: { finding: Finding; focused: boolean }) {
  const [open, setOpen] = useState(focused);
  const [view, setView] = useState<'plain' | 'technical'>('plain');
  const ref = useRef<HTMLElement>(null);
  const Icon = CATEGORY_ICON[finding.category];
  const actionable = finding.status === 'fail' || finding.status === 'warn';

  // when the user arrives from another page, open and scroll to this card
  useEffect(() => {
    if (focused) {
      setOpen(true);
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focused]);

  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass overflow-hidden rounded-3xl ${focused ? 'ring-1 ring-mint/40' : ''}`}
    >
      <button onClick={() => setOpen((o) => !o)} className="no-drag flex w-full items-start gap-4 p-5 text-left" aria-expanded={open}>
        <div className={`mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${STATUS[finding.status].bg} ${STATUS[finding.status].text}`}>
          <Icon size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {finding.priority > 0 && <span className="font-mono text-xs text-ink-400">#{finding.priority}</span>}
            <h3 className="text-[15px] font-semibold text-ink-100">{finding.title}</h3>
            <StatusPill status={finding.status} />
            {finding.kevCves.length > 0 && actionable && (
              <Chip tone="danger">
                <Flame size={12} /> Actively exploited
              </Chip>
            )}
          </div>
          <p className="mt-1.5 text-sm text-ink-300">{finding.summary}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-400">
            {actionable && <SeverityTag severity={finding.severity} />}
            <span>{CONFIDENCE[finding.confidence]}</span>
            <span>{finding.evidence.length} evidence items</span>
          </div>
        </div>
        <ChevronDown size={18} className={`mt-1 shrink-0 text-ink-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
            <div className="space-y-5 border-t border-white/[0.06] px-5 pt-5 pb-6">
              <div>
                <div className="mb-3 inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1 text-xs">
                  {(['plain', 'technical'] as const).map((v) => (
                    <button key={v} onClick={() => setView(v)} className={`no-drag rounded-full px-3 py-1 font-semibold transition ${view === v ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-200'}`}>
                      {v === 'plain' ? 'Explain Simply' : 'Technical Detail'}
                    </button>
                  ))}
                </div>
                <p className="flex gap-2 text-sm leading-relaxed text-ink-200">
                  <Lightbulb size={16} className="mt-0.5 shrink-0 text-mint" />
                  {view === 'plain' ? finding.plain : finding.technical}
                </p>
              </div>

              <div>
                <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">Evidence</h4>
                <div className="overflow-hidden rounded-2xl border border-white/[0.07]">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-white/[0.03] text-ink-400">
                      <tr>
                        <th className="px-4 py-2 font-medium">Source</th>
                        <th className="px-4 py-2 font-medium">Key</th>
                        <th className="px-4 py-2 font-medium">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {finding.evidence.map((e, i) => (
                        <tr key={i} className="border-t border-white/[0.05] align-top">
                          <td className="px-4 py-2 text-ink-300">{e.source}</td>
                          <td className="px-4 py-2 text-ink-200">{e.key}</td>
                          <td className="px-4 py-2 font-mono text-[12px] break-all text-ink-100">{e.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {actionable && finding.remediation && (
                <div className="space-y-3">
                  <div className="grid gap-3 lg:grid-cols-2">
                    <CodeBlock label={finding.remediation.needsAdmin ? 'Fix (PowerShell as Administrator)' : 'Fix'} code={finding.remediation.fix} />
                    <CodeBlock label="Undo" code={finding.remediation.rollback} tone="muted" />
                  </div>
                  <div className="flex gap-2 rounded-2xl border border-warn/20 bg-warn/[0.06] p-3 text-sm text-ink-200">
                    <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" />
                    <span>
                      <strong className="text-ink-100">What could break: </strong>
                      {finding.remediation.mayBreak}
                    </span>
                  </div>
                  <p className="flex items-center gap-2 text-xs text-ink-400">
                    <ShieldAlert size={13} /> Vigilo never runs fixes for you. Review each command, then run it yourself.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {finding.kevCves.map((cve) => (
                  <Chip key={cve} tone="danger">
                    <Flame size={12} /> {cve} in CISA KEV
                  </Chip>
                ))}
                {finding.techniques.map((t) => (
                  <TechniqueChip key={t.id} technique={t} />
                ))}
              </div>
              <p className="text-xs text-ink-400">References: {finding.references.join(' · ')}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
