// the full screen overlay shown while a scan runs: a radar sweep with honest progress.

import { motion } from 'motion/react';
import { Lock } from 'lucide-react';
import { Logo } from './ui';

/** shows probe progress. the numbers come straight from the main process. */
export function ScanOverlay({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 backdrop-blur-md">
      <div className="flex flex-col items-center text-center">
        <div className="relative h-64 w-64">
          <div className="absolute inset-0 rounded-full border border-mint/20" />
          <div className="absolute inset-8 rounded-full border border-mint/15" />
          <div className="absolute inset-16 rounded-full border border-mint/10" />
          <div className="radar-sweep absolute inset-0 rounded-full" />
          <div className="absolute inset-0 grid place-items-center">
            <Logo size={56} />
          </div>
        </div>
        <h2 className="mt-8 text-2xl font-semibold">Scanning your PC</h2>
        <p className="mt-2 text-sm text-ink-300">
          {done} of {total} read-only probes finished
        </p>
        <div className="mt-5 h-1.5 w-72 overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-mint to-violet" animate={{ width: `${pct}%` }} transition={{ duration: 0.4 }} />
        </div>
        <p className="mt-6 flex items-center gap-2 text-xs text-ink-400">
          <Lock size={12} /> Nothing is changed on your system and nothing leaves it.
        </p>
      </div>
    </motion.div>
  );
}
