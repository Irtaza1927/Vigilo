// the findings page: every check with filters, ordered by priority.

import { useMemo, useState } from 'react';
import type { CheckStatus } from '../../shared/types';
import { FindingCard } from '../components/FindingCard';
import { STATUS } from '../lib/meta';
import { useStore } from '../lib/store';

type Filter = 'all' | CheckStatus;

/** lists findings with status filter chips. */
export function Findings() {
  const { bundle, focusCheck } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const findings = useMemo(() => bundle?.sealed.report.findings ?? [], [bundle]);
  const shown = filter === 'all' ? findings : findings.filter((f) => f.status === filter);
  if (!bundle) return <p className="text-ink-300">Run a scan to see findings.</p>;

  const filters: Filter[] = ['all', 'fail', 'warn', 'unknown', 'pass'];
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Findings</h1>
        <p className="mt-1 text-sm text-ink-300">Ordered by what attackers exploit first. Open any finding to see the raw proof, the fix and the undo.</p>
      </header>
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => {
          const count = f === 'all' ? findings.length : findings.filter((x) => x.status === f).length;
          const active = filter === f;
          return (
            <button key={f} onClick={() => setFilter(f)} className={`no-drag rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${active ? 'border-white/20 bg-white/10 text-ink-100' : 'border-white/[0.07] text-ink-400 hover:text-ink-100'}`}>
              {f === 'all' ? 'All' : STATUS[f].label} <span className="ml-1 opacity-60">{count}</span>
            </button>
          );
        })}
      </div>
      <div className="space-y-3">
        {shown.map((f) => (
          <FindingCard key={f.checkId} finding={f} focused={focusCheck === f.checkId} />
        ))}
        {shown.length === 0 && <p className="text-sm text-ink-400">Nothing in this group.</p>}
      </div>
    </div>
  );
}
