// the attack paths page: shows how individual weaknesses combine into real attacks.

import { ShieldCheck } from 'lucide-react';
import { AttackPathFlow } from '../components/AttackPathFlow';
import { Card } from '../components/ui';
import { useStore } from '../lib/store';

/** lists every triggered attack path. */
export function AttackPaths() {
  const { bundle, goToFinding } = useStore();
  if (!bundle) return <p className="text-ink-300">Run a scan to see attack paths.</p>;
  const r = bundle.sealed.report;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Attack Paths</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-300">
          Attackers rarely use one weakness alone. Each path below appears only when every weakness it needs is present on this PC, and every step is mapped to MITRE ATT&amp;CK.
        </p>
      </header>
      {r.attackPaths.length === 0 ? (
        <Card>
          <div className="flex items-center gap-3 text-ok">
            <ShieldCheck size={20} />
            <span className="text-sm">No attack paths found. Your remaining weak spots (if any) do not chain together into a known attack.</span>
          </div>
        </Card>
      ) : (
        r.attackPaths.map((p, i) => <AttackPathFlow key={p.id} path={p} findings={r.findings} onOpenCheck={goToFinding} index={i} />)
      )}
    </div>
  );
}
