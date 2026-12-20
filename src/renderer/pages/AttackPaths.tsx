// the attack paths page: shows how individual weaknesses on this pc combine into real attacks.

import { AttackPathFlow } from '../components/AttackPathFlow';
import { useStore } from '../lib/store';

/** lists every triggered attack path as a kill chain. */
export function AttackPaths() {
  const { bundle, goToFinding } = useStore();
  if (!bundle) return <p className="text-ink-300">Run a scan to see attack paths.</p>;
  const r = bundle.sealed.report;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Attack Paths</h1>
        <p className="mt-1 max-w-[72ch] text-sm text-ink-300">
          Attackers rarely rely on one weakness. A path is listed only when every weakness it needs was found on this PC. Each step names its MITRE ATT&amp;CK tactic and technique, so you can see where fixing one check breaks the chain.
        </p>
      </header>
      <div className="rounded-xl border border-white/[0.08] bg-ink-900/60 px-4 py-4 md:px-7">
        {r.attackPaths.length === 0 ? (
          <p className="py-4 text-sm text-ink-300">No attack paths. The weaknesses found, if any, do not combine into a known chain.</p>
        ) : (
          r.attackPaths.map((p, i) => <AttackPathFlow key={p.id} path={p} findings={r.findings} onOpenCheck={goToFinding} index={i} />)
        )}
      </div>
    </div>
  );
}
