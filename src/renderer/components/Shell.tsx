// the application frame: title bar (desktop), sidebar navigation and the scrolling content area.

import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Download, FileUp, History, LayoutDashboard, ListChecks, Lock, Route, ShieldCheck } from 'lucide-react';
import { useStore, type Page } from '../lib/store';
import { Logo } from './ui';

const NAV: { id: Page; label: string; icon: typeof LayoutDashboard; desktopOnly?: boolean }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'findings', label: 'Findings', icon: ListChecks },
  { id: 'paths', label: 'Attack Paths', icon: Route },
  { id: 'history', label: 'History & Drift', icon: History, desktopOnly: true },
  { id: 'privacy', label: 'Privacy Proof', icon: Lock },
  { id: 'export', label: 'Export Report', icon: Download },
];

/** the left navigation rail with counters and the machine card. */
function Sidebar({ onClose }: { onClose?: () => void }) {
  const { page, setPage, bundle, mode } = useStore();
  const report = bundle?.sealed.report;
  const issues = report ? report.summary.counts.fail + report.summary.counts.warn : 0;
  return (
    <aside className={`flex w-64 shrink-0 flex-col border-r border-white/[0.06] bg-ink-900/60 px-4 pb-4 backdrop-blur-xl ${mode === 'viewer' ? 'pt-6' : 'pt-14'}`}>
      <div className="mb-8 flex items-center gap-3 px-2">
        <Logo size={30} />
        <div>
          <div className="text-[17px] font-semibold tracking-tight">Vigilo</div>
          <div className="text-[11px] text-ink-400">Scans everything. Sends nothing.</div>
        </div>
      </div>
      <nav className="space-y-1">
        {NAV.filter((n) => !(n.desktopOnly && mode === 'viewer')).map((n) => {
          const active = page === n.id;
          const Icon = n.icon;
          return (
            <button key={n.id} onClick={() => setPage(n.id)} className={`no-drag relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? 'text-ink-100' : 'text-ink-300 hover:bg-white/[0.04] hover:text-ink-100'}`}>
              {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl border border-white/10 bg-white/[0.07]" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />}
              <Icon size={17} className="relative" />
              <span className="relative flex-1 text-left">{n.label}</span>
              {n.id === 'findings' && issues > 0 && <span className="relative rounded-full bg-bad/15 px-2 py-0.5 text-[11px] font-semibold text-bad">{issues}</span>}
              {n.id === 'paths' && report && report.attackPaths.length > 0 && <span className="relative rounded-full bg-violet/15 px-2 py-0.5 text-[11px] font-semibold text-violet">{report.attackPaths.length}</span>}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        {mode === 'viewer' && onClose && (
          <button onClick={onClose} className="no-drag flex w-full items-center justify-center gap-2 rounded-xl border border-mint/30 bg-mint/10 px-3 py-2.5 text-sm font-semibold text-mint transition hover:bg-mint/20">
            <ArrowLeft size={15} /> Back to Home
          </button>
        )}
        {report && (
          <div className="glass rounded-2xl p-3">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-mint/25 to-violet/25 text-xs font-bold">{report.meta.hostname.slice(0, 2).toUpperCase()}</div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{report.meta.hostname}</div>
                <div className="truncate text-[11px] text-ink-400">{report.meta.osCaption.replace('Microsoft ', '')}</div>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-400">
              {mode === 'viewer' ? <FileUp size={12} /> : <ShieldCheck size={12} className={report.meta.isAdmin ? 'text-ok' : 'text-warn'} />}
              {mode === 'viewer' ? 'Viewing a report file' : report.meta.isAdmin ? 'Full scan (administrator)' : 'Limited scan (not administrator)'}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

/** the full app frame. children are the current page. */
export function Shell({ children, banner, onClose }: { children: ReactNode; banner?: ReactNode; onClose?: () => void }) {
  const { page, mode } = useStore();
  return (
    <div className="relative flex h-full">
      <div className="aurora" />
      <div className="grid-bg" />
      {mode === 'desktop' && <div className="drag fixed inset-x-0 top-0 z-40 h-10" />}
      <Sidebar onClose={onClose} />
      <main className="relative flex-1 overflow-y-auto">
        {banner}
        <AnimatePresence mode="wait">
          <motion.div key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className={`mx-auto max-w-[1280px] px-8 pb-12 ${mode === 'viewer' ? 'pt-8' : 'pt-14'}`}>
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
