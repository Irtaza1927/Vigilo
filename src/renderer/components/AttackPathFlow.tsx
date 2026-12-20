// shows one attack path as a kill chain: what makes it possible on this pc, then each attacker step
// in order, with its att&ck tactic and technique, joined by a vertical timeline.

import type { AttackPath, Finding } from '../../shared/types';
import { attackUrl } from '../../shared/api';
import { STATUS } from '../lib/meta';

/** renders a path as a two column block: conditions on the left, the step timeline on the right. */
export function AttackPathFlow({ path, findings, onOpenCheck, index }: { path: AttackPath; findings: Finding[]; onOpenCheck: (id: string) => void; index: number }) {
  const weak = path.checkIds.map((id) => findings.find((f) => f.checkId === id)).filter((f): f is Finding => !!f);
  return (
    <article className="grid gap-8 border-t border-white/[0.08] py-8 first:border-t-0 first:pt-2 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div>
        <p className="font-mono text-xs text-ink-400">Path {index + 1}</p>
        <h3 className="mt-1 text-xl font-semibold text-ink-100">{path.title}</h3>
        <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed text-ink-300">{path.story}</p>
        <p className="mt-4 max-w-[60ch] border-l-2 border-bad pl-3 text-[14px] text-ink-200">{path.impact}</p>

        <h4 className="mt-6 text-sm text-ink-400">Possible on this PC because of</h4>
        <ul className="mt-2 divide-y divide-white/[0.06] rounded-lg border border-white/[0.08]">
          {weak.map((f) => (
            <li key={f.checkId}>
              <button onClick={() => onOpenCheck(f.checkId)} className="no-drag flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-white/[0.03]">
                <span className={`h-2 w-2 rounded-[2px] ${f.status === 'fail' ? 'bg-bad' : 'bg-warn'}`} />
                <span className="flex-1 text-ink-100">{f.title}</span>
                <span className={STATUS[f.status].text}>{STATUS[f.status].label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <ol className="relative">
        {path.steps.map((step, i) => {
          const last = i === path.steps.length - 1;
          return (
            <li key={step.id + i} className="relative grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-x-3 gap-y-0.5 pb-5 last:pb-0 sm:grid-cols-[2rem_8.5rem_minmax(0,1fr)]">
              {!last && <span className="absolute top-6 bottom-0 left-[0.95rem] w-px bg-gradient-to-b from-bad/60 to-bad/15" aria-hidden="true" />}
              <span className={`relative z-10 grid h-7 w-7 place-items-center rounded-full border font-mono text-xs ${last ? 'border-bad bg-bad/15 text-[#fecaca]' : 'border-white/15 bg-ink-900 text-ink-300'}`}>{i + 1}</span>
              <span className="text-[13px] text-ink-400">{step.tactic ?? 'Step'}</span>
              {/* on phones the technique wraps under the tactic */}
              <a
                href={attackUrl(step.id)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (window.vigilo) {
                    e.preventDefault();
                    void window.vigilo.openReference(attackUrl(step.id));
                  }
                }}
                className="col-start-2 text-[14px] text-ink-100 hover:text-mint sm:col-start-auto"
              >
                <span className="mr-2 font-mono text-[12.5px] text-violet">{step.id}</span>
                {step.name}
              </a>
            </li>
          );
        })}
      </ol>
    </article>
  );
}
