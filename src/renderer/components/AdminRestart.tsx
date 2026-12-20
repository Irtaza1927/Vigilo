// the "restart as administrator" action, shown wherever vigilo explains a limited scan.

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button } from './ui';

/** a button that relaunches vigilo through the windows uac prompt, with feedback if it is cancelled. */
export function AdminRestart({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<'idle' | 'waiting' | 'cancelled'>('idle');
  if (!window.vigilo) return null;

  /** asks the main process to relaunch elevated. */
  const onClick = async () => {
    setState('waiting');
    const started = await window.vigilo!.relaunchAsAdmin();
    setState(started ? 'waiting' : 'cancelled');
  };

  return (
    <div>
      <Button onClick={onClick} disabled={state === 'waiting'} className={compact ? '!px-3 !py-1.5 !text-xs' : ''}>
        <ShieldCheck size={compact ? 13 : 15} /> {state === 'waiting' ? 'Waiting for Windows...' : 'Restart as Administrator'}
      </Button>
      {state === 'cancelled' && <p className="mt-2 text-xs text-ink-400">Windows did not allow it, or the prompt was cancelled. Vigilo keeps running as before. You can also close Vigilo, right-click it in the Start menu or on its file, and choose Run as administrator.</p>}
    </div>
  );
}
