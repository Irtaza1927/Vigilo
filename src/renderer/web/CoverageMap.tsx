// an att&ck style coverage map for the website: tactics as columns, techniques as cells.
// pointing at a check highlights the techniques it helps stop; pointing at a technique
// highlights the checks that cover it. all data comes from the real checks and attack path rules.

import { useMemo, useState } from 'react';
import { attackUrl } from '../../shared/api';
import { CHECKS } from '../../shared/checks';
import { ATTACK_PATH_RULES } from '../../shared/engine/attackPaths';

// att&ck enterprise tactics in kill chain order
const TACTIC_ORDER = ['Execution', 'Persistence', 'Privilege Escalation', 'Defense Evasion', 'Credential Access', 'Discovery', 'Lateral Movement', 'Collection', 'Impact'];

interface Cell {
  id: string;
  name: string;
  checks: string[];
}

/** builds the tactic columns from the attack path rules and the checks that map to each technique. */
function buildColumns(): { tactic: string; cells: Cell[] }[] {
  const byTactic = new Map<string, Map<string, Cell>>();
  for (const rule of ATTACK_PATH_RULES) {
    for (const step of rule.steps) {
      const tactic = step.tactic ?? 'Other';
      if (!byTactic.has(tactic)) byTactic.set(tactic, new Map());
      const col = byTactic.get(tactic)!;
      if (!col.has(step.id)) {
        col.set(step.id, { id: step.id, name: step.name, checks: CHECKS.filter((c) => c.techniques.some((t) => t.id === step.id)).map((c) => c.id) });
      }
    }
  }
  return TACTIC_ORDER.filter((t) => byTactic.has(t)).map((tactic) => ({ tactic, cells: [...byTactic.get(tactic)!.values()] }));
}

/** renders the interactive coverage map. */
export function CoverageMap() {
  const columns = useMemo(buildColumns, []);
  const [check, setCheck] = useState<string | null>(null);
  const [tech, setTech] = useState<string | null>(null);
  const techChecks = tech ? columns.flatMap((c) => c.cells).find((c) => c.id === tech)?.checks ?? [] : [];
  const total = columns.reduce((n, c) => n + c.cells.length, 0);

  /** true when a cell should light up for the current hover. */
  const lit = (cell: Cell) => (check ? cell.checks.includes(check) : tech === cell.id);

  return (
    <div>
      <div className="flex flex-wrap gap-2" onMouseLeave={() => setCheck(null)}>
        {CHECKS.map((c) => {
          const active = check === c.id || techChecks.includes(c.id);
          return (
            <button
              key={c.id}
              onMouseEnter={() => setCheck(c.id)}
              onFocus={() => setCheck(c.id)}
              onBlur={() => setCheck(null)}
              onClick={() => setCheck(check === c.id ? null : c.id)}
              className={`rounded-md border px-3 py-1.5 text-sm transition ${active ? 'border-mint/60 bg-mint/10 text-ink-100' : 'border-white/[0.1] text-ink-300 hover:text-ink-100'}`}
            >
              {c.title}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-ink-400 lg:hidden">Swipe sideways to see all tactics.</p>
      <div className="mt-2 overflow-x-auto rounded-xl border border-white/[0.08] bg-ink-900/60 lg:mt-5">
        <div className="grid min-w-[980px] divide-x divide-white/[0.06]" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }} onMouseLeave={() => setTech(null)}>
          {columns.map((col) => (
            <div key={col.tactic} className="min-w-0">
              <div className="border-b border-white/[0.08] px-3 py-2.5">
                <div className="text-[13px] font-medium text-ink-100">{col.tactic}</div>
                <div className="text-xs text-ink-400">
                  {col.cells.length} {col.cells.length === 1 ? 'technique' : 'techniques'}
                </div>
              </div>
              <div className="space-y-1.5 p-2">
                {col.cells.map((cell) => {
                  const on = lit(cell);
                  const dim = (check || tech) && !on;
                  return (
                    <a
                      key={cell.id}
                      href={attackUrl(cell.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onMouseEnter={() => {
                        setCheck(null);
                        setTech(cell.id);
                      }}
                      className={`block rounded-md border px-2.5 py-2 transition ${on ? 'border-mint/60 bg-mint/[0.12]' : 'border-white/[0.06] bg-white/[0.02]'} ${dim ? 'opacity-35' : ''}`}
                    >
                      <span className="block font-mono text-[11.5px] text-violet">{cell.id}</span>
                      <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-200">{cell.name}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-400">
        {check
          ? `${CHECKS.find((c) => c.id === check)?.title} helps stop the highlighted techniques.`
          : tech
            ? techChecks.length
              ? `Covered by: ${techChecks.map((id) => CHECKS.find((c) => c.id === id)?.title).join(', ')}.`
              : 'This technique is the final impact of an attack path. Fixing the checks earlier in the chain prevents it.'
            : `${total} techniques across ${columns.length} tactics. Point at a check or a technique to see how they connect.`}
      </p>
      <p className="mt-2 max-w-[90ch] text-xs leading-relaxed text-ink-400">
        Some techniques belong to more than one tactic in ATT&amp;CK. Each is shown under the stage it plays in Vigilo&apos;s attack paths. The links between checks and techniques are Vigilo&apos;s own analysis, not an official MITRE mapping. Select any technique to open its page on attack.mitre.org.
      </p>
    </div>
  );
}
