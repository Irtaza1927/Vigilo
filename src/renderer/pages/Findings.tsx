// the findings page: every check in one audit ledger, ordered by priority, with status filters.

import { useMemo, useState } from 'react';
import type { CheckStatus } from '../../shared/types';
import { FindingCard } from '../components/FindingCard';
import { STATUS } from '../lib/meta';
import { useStore } from '../lib/store';

type Filter = 'all' | CheckStatus;

/** lists findings in a ledger with status filters. */
export function Findings() {
  const { bundle, focusCheck } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const findings = useMemo(() => bundle?.sealed.report.findings ?? [], [bundle]);
  const shown = filter === 'all' ? findings : findings.filter((f) => f.status === filter);
  if (!bundle) return <p className="text-ink-300">Run a scan to see findings.</p>;

  const filters: Filter[] = ['all', 'fail', 'warn', 'unknown', 'pass'];
  const issues = findings.filter((f) => f.status === 'fail' || f.status === 'warn').length;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Findings</h1>
          <p className="mt-1 max-w-[70ch] text-sm text-ink-300">
            {issues === 0 ? 'Every verified check passed.' : `${issues} of ${findings.length} checks need attention.`} Rows are ranked by real-world risk: actively exploited first, then severity. Open a row for the raw evidence and the fix.
          </p>
        </div>
        <div className="flex max-w-full overflow-x-auto rounded-lg border border-white/[0.08] p-0.5 text-[13px]" role="tablist">
          {filters.map((f) => {
            const count = f === 'all' ? findings.length : findings.filter((x) => x.status === f).length;
            const active = filter === f;
            return (
              <button key={f} role="tab" aria-selected={active} onClick={() => setFilter(f)} className={`no-drag rounded-md px-3 py-1.5 whitespace-nowrap transition ${active ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-100'}`}>
                {f === 'all' ? 'All' : STATUS[f].label} <span className="ml-1 tabular-nums opacity-60">{count}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900/60">
        <div className="grid grid-cols-[2rem_minmax(0,1fr)_4.5rem_1.25rem] md:grid-cols-[2.5rem_minmax(0,1fr)_7rem_6.5rem_9rem_1.5rem] gap-3 border-b border-white/[0.08] py-2.5 pr-3 pl-4 text-xs text-ink-400 md:pr-4 md:pl-5">
          <span>Rank</span>
          <span>Check and result</span>
          <span>Status</span>
          <span className="hidden md:block">Severity</span>
          <span className="hidden md:block">Exploited CVE</span>
          <span />
        </div>
        {shown.map((f) => (
          <FindingCard key={f.checkId} finding={f} focused={focusCheck === f.checkId} />
        ))}
        {shown.length === 0 && <p className="px-5 py-6 text-sm text-ink-400">No checks have this status.</p>}
      </div>
    </div>
  );
}
