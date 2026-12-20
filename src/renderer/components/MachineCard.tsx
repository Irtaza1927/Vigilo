// the computer card at the bottom of the sidebar. clicking it opens a panel with the details of
// the scanned pc and, when vigilo ran without administrator rights, how to get a full scan.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronUp, FileUp, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ScanReport } from '../../shared/types';
import { formatDateTime } from '../lib/format';
import { AdminRestart } from './AdminRestart';

/** renders the clickable machine card with its details panel. */
export function MachineCard({ report }: { report: ScanReport }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { meta } = report;
  const seconds = Math.max(0, Math.round((Date.parse(meta.finishedAt) - Date.parse(meta.startedAt)) / 1000));

  // close on escape or on a click anywhere outside the card
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const rows: [string, string][] = [
    ['Computer', meta.hostname],
    ['User', meta.username],
    ['Windows', meta.osCaption.replace('Microsoft ', '')],
    ['Build', meta.osBuild],
    ['Privileges', meta.isAdmin ? 'Administrator' : 'Standard user'],
    ['Last scan', formatDateTime(meta.finishedAt)],
    ['Scan time', `${seconds} seconds`],
  ];

  return (
    <div ref={box} className="relative">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 bottom-full left-0 z-50 mb-2 rounded-xl border border-white/10 bg-ink-850 p-4 shadow-2xl"
            role="dialog"
            aria-label="This computer"
          >
            <h3 className="text-sm font-medium text-ink-100">{meta.sample ? 'Demo computer' : 'This computer'}</h3>
            <dl className="mt-3 space-y-1.5 text-[12.5px]">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
                  <dt className="text-ink-400">{k}</dt>
                  <dd className="break-words text-ink-100">{v}</dd>
                </div>
              ))}
            </dl>
            {meta.sample ? (
              <p className="mt-3 border-t border-white/[0.08] pt-3 text-xs text-ink-400">This is a fictional laptop used for the demo. No real computer was scanned.</p>
            ) : meta.isAdmin ? (
              <p className="mt-3 flex gap-2 border-t border-white/[0.08] pt-3 text-xs text-ok">
                <ShieldCheck size={14} className="shrink-0" /> Full scan. Every check could read its primary source.
              </p>
            ) : (
              <div className="mt-3 border-t border-white/[0.08] pt-3 text-xs text-ink-300">
                <p className="flex gap-2 text-warn">
                  <ShieldAlert size={14} className="shrink-0" /> Limited scan
                </p>
                <p className="mt-1.5 leading-relaxed">BitLocker and file sharing settings were read from backup sources, at medium confidence. Restart Vigilo as administrator for a full scan.</p>
                <div className="mt-3">
                  <AdminRestart compact />
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="no-drag glass w-full rounded-2xl p-3 text-left">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-mint/25 to-violet/25 text-xs font-bold">{meta.hostname.slice(0, 2).toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{meta.hostname}</div>
            <div className="truncate text-[11px] text-ink-400">{meta.osCaption.replace('Microsoft ', '')}</div>
          </div>
          <ChevronUp size={15} className={`shrink-0 text-ink-400 transition-transform ${open ? '' : 'rotate-180'}`} />
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-400">
          {meta.sample ? <FileUp size={12} /> : <ShieldCheck size={12} className={meta.isAdmin ? 'text-ok' : 'text-warn'} />}
          {meta.sample ? 'Fictional demo laptop' : meta.isAdmin ? 'Full scan (administrator)' : 'Limited scan (not administrator)'}
        </div>
      </button>
    </div>
  );
}
