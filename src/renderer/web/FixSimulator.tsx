// the "fix the demo laptop" simulator on the website.
// visitors switch fixes on and watch the real engine rescore the laptop: the score climbs, the orb
// changes colour and attack paths break one by one. the last fix shows the real command vigilo gives.

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, RotateCcw } from 'lucide-react';
import { CHECKS } from '../../shared/checks';
import { ATTACK_PATH_RULES } from '../../shared/engine/attackPaths';
import { buildSampleReport, buildSampleReportFrom } from '../../shared/sample';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { CodeBlock } from '../components/CodeBlock';
import { SentinelOrb } from '../components/SentinelOrb';
import { gradeColor, STATUS } from '../lib/meta';
import { rawWithFixes, SIM_FIXES } from './fixes';

// the attack paths the demo laptop starts with; the simulator tracks each one until it is blocked
const START = buildSampleReport();
const START_PATHS = ATTACK_PATH_RULES.filter((r) => START.attackPaths.some((p) => p.id === r.id));

/** renders the interactive simulator. */
export function FixSimulator() {
  const [enabled, setEnabled] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<string | null>(null);

  // rescore with the real engine every time a switch changes
  const report = useMemo(() => buildSampleReportFrom(rawWithFixes(enabled)), [enabled]);
  const color = gradeColor(report.summary.grade);
  const open = new Set(report.attackPaths.map((p) => p.id));
  const lastFix = SIM_FIXES.find((f) => f.id === last);
  const lastCommand = lastFix ? CHECKS.find((c) => c.id === lastFix.checkId)?.remediation?.fix : undefined;
  const allDone = enabled.size === SIM_FIXES.length;

  /** switches one fix on or off. */
  const toggle = (id: string) => {
    setEnabled((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setLast(null);
      } else {
        next.add(id);
        setLast(id);
      }
      return next;
    });
  };

  /** names the fixes that broke a path, from the checks it required. */
  const blockedBy = (requires: readonly string[]) =>
    SIM_FIXES.filter((f) => enabled.has(f.id) && requires.includes(f.checkId))
      .map((f) => f.label)
      .join(' and ');

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="rounded-xl border border-white/[0.08] bg-ink-900/70">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3">
          <span className="text-sm text-ink-300">
            {enabled.size} of {SIM_FIXES.length} fixes applied
          </span>
          <div className="flex gap-2 text-sm">
            <button onClick={() => setEnabled(new Set(SIM_FIXES.map((f) => f.id)))} disabled={allDone} className="rounded-md px-2.5 py-1 text-ink-300 transition hover:bg-white/5 hover:text-ink-100 disabled:opacity-40">
              Fix all
            </button>
            <button
              onClick={() => {
                setEnabled(new Set());
                setLast(null);
              }}
              disabled={enabled.size === 0}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-ink-300 transition hover:bg-white/5 hover:text-ink-100 disabled:opacity-40"
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        </div>
        <ul>
          {SIM_FIXES.map((f) => {
            const on = enabled.has(f.id);
            const finding = report.findings.find((x) => x.checkId === f.checkId);
            return (
              <li key={f.id} className="border-b border-white/[0.05] last:border-b-0">
                <button onClick={() => toggle(f.id)} role="switch" aria-checked={on} className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-white/[0.03]">
                  <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-mint' : 'bg-ink-600'}`}>
                    <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} className={`absolute top-0.5 grid h-5 w-5 place-items-center rounded-full bg-white shadow ${on ? 'right-0.5' : 'left-0.5'}`}>
                      {on && <Check size={12} className="text-ink-900" strokeWidth={3} />}
                    </motion.span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block font-medium transition ${on ? 'text-ink-300 line-through decoration-ink-400/60' : 'text-ink-100'}`}>{f.label}</span>
                    <span className="block text-sm text-ink-400">{f.detail}</span>
                  </span>
                  {finding && <span className={`shrink-0 text-xs ${STATUS[finding.status].text}`}>{STATUS[finding.status].label}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900/70">
          <SentinelOrb className="h-64" color={color} dots={report.findings.map((f) => ({ color: STATUS[f.status].hex, label: `${f.title}: ${STATUS[f.status].label}` }))} />
          <div className="pointer-events-none absolute top-4 left-5">
            <div className="text-xs text-ink-400">Demo laptop score</div>
            <div className="flex items-baseline gap-2">
              <AnimatedNumber value={report.summary.score} className="text-5xl font-semibold" />
              <motion.span key={report.summary.grade} initial={{ scale: 1.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-xl font-bold" style={{ color }}>
                {report.summary.grade}
              </motion.span>
            </div>
          </div>
          <AnimatePresence>
            {allDone && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute right-5 bottom-4 left-5 rounded-lg border border-ok/30 bg-ok/10 px-3 py-2 text-sm text-ok">
                Every check passes. All attack paths are blocked.
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-ink-900/70 px-5 py-4">
          <h3 className="text-sm text-ink-400">Attack paths on this laptop</h3>
          <ul className="mt-2 space-y-2">
            {START_PATHS.map((p) => {
              const isOpen = open.has(p.id);
              return (
                <li key={p.id} className="flex items-start gap-3 text-sm">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-[2px] ${isOpen ? 'bg-bad' : 'bg-ok'}`} />
                  <span className="min-w-0 flex-1">
                    <span className={isOpen ? 'text-ink-100' : 'text-ink-400 line-through'}>{p.title}</span>
                    <span className={`block text-xs ${isOpen ? 'text-bad' : 'text-ok'}`}>{isOpen ? 'Open' : `Blocked by: ${blockedBy(p.requires)}`}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <AnimatePresence mode="wait">
          {lastFix && lastCommand && (
            <motion.div key={lastFix.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl border border-white/[0.08] bg-ink-900/70 p-4">
              <h3 className="text-sm font-medium text-ink-100">How to do this on a real PC</h3>
              <p className="mt-1 mb-3 text-sm text-ink-400">
                On this page the switch only changes the demo. In the Vigilo app, every problem comes with the command below. You copy it, open PowerShell as administrator and run it yourself. Vigilo never runs anything for you.
              </p>
              <CodeBlock label={`PowerShell fix for "${lastFix.label}"`} code={lastCommand} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
