// visualises one attack path as a chain of att&ck technique nodes joined by animated connectors.

import { Fragment } from 'react';
import { motion } from 'motion/react';
import { Skull, Target } from 'lucide-react';
import type { AttackPath, Finding } from '../../shared/types';
import { STATUS } from '../lib/meta';
import { TechniqueChip } from './TechniqueChip';

/** renders the story, the weak checks it depends on and the step chain. */
export function AttackPathFlow({ path, findings, onOpenCheck, index }: { path: AttackPath; findings: Finding[]; onOpenCheck: (id: string) => void; index: number }) {
  const weak = path.checkIds.map((id) => findings.find((f) => f.checkId === id)).filter((f): f is Finding => !!f);
  return (
    <motion.article initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }} className="glass rounded-3xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-bad">
            <Target size={16} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">Attack Path</span>
          </div>
          <h3 className="mt-1 text-xl font-semibold text-ink-100">{path.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">{path.story}</p>
        </div>
        <div className="flex max-w-xs items-start gap-2 rounded-2xl border border-bad/25 bg-bad/[0.07] p-3 text-sm text-[#fecaca]">
          <Skull size={16} className="mt-0.5 shrink-0" />
          {path.impact}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-xs text-ink-400">Made possible by:</span>
        {weak.map((f) => (
          <button key={f.checkId} onClick={() => onOpenCheck(f.checkId)} className={`no-drag rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 transition hover:brightness-125 ${STATUS[f.status].bg} ${STATUS[f.status].text} ${STATUS[f.status].ring}`}>
            {f.title}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-y-3">
        {path.steps.map((step, i) => (
          <Fragment key={step.id + i}>
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white/[0.06] font-mono text-[11px] text-ink-300">{i + 1}</span>
              <TechniqueChip technique={step} />
            </div>
            {i < path.steps.length - 1 && (
              <svg width="44" height="12" className="mx-1 shrink-0" aria-hidden="true">
                <line x1="2" y1="6" x2="36" y2="6" stroke="#f87171" strokeOpacity="0.7" strokeWidth="1.5" className="flow-line" />
                <path d="M36 2 L42 6 L36 10" fill="none" stroke="#f87171" strokeOpacity="0.8" strokeWidth="1.5" />
              </svg>
            )}
          </Fragment>
        ))}
      </div>
    </motion.article>
  );
}
