// the application frame: title bar (desktop), sidebar navigation and the scrolling content area.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ChevronRight, Download, History, LayoutDashboard, ListChecks, Lock, Menu, Route, ScanLine, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { timeAgo } from '../lib/format';
import { gradeColor } from '../lib/meta';
import { useStore, type Page } from '../lib/store';
import { AdminRestart } from './AdminRestart';
import { BackToTop } from './BackToTop';
import { MachineCard } from './MachineCard';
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
function Sidebar({ onClose, onLogo, onNavigate, className = '' }: { onClose?: () => void; onLogo: () => void; onNavigate?: () => void; className?: string }) {
  const { page, setPage, bundle, mode } = useStore();
  const report = bundle?.sealed.report;
  const issues = report ? report.summary.counts.fail + report.summary.counts.warn : 0;
  return (
    <aside className={`w-64 shrink-0 flex-col border-r border-white/[0.06] bg-ink-900/60 px-4 pb-4 backdrop-blur-xl ${mode === 'viewer' ? 'pt-6' : 'pt-14'} ${className}`}>
      <button onClick={onLogo} className="no-drag mb-8 flex items-center gap-3 rounded-lg px-2 py-1 text-left transition hover:bg-white/[0.04]" title="Back to top">
        <Logo size={30} />
        <div>
          <div className="text-[17px] font-semibold tracking-tight">Vigilo</div>
          <div className="text-[11px] text-ink-400">Scans everything. Sends nothing.</div>
        </div>
      </button>
      <nav className="space-y-1">
        {NAV.filter((n) => !(n.desktopOnly && mode === 'viewer')).map((n) => {
          const active = page === n.id;
          const Icon = n.icon;
          return (
            <button
              key={n.id}
              onClick={() => {
                setPage(n.id);
                onNavigate?.();
              }} className={`no-drag relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? 'text-ink-100' : 'text-ink-300 hover:bg-white/[0.04] hover:text-ink-100'}`}>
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
        {report && <MachineCard report={report} />}
      </div>
    </aside>
  );
}

/** explains a limited scan and offers the administrator restart. opens from the top bar. */
function ScanModeChip({ isAdmin, sample }: { isAdmin: boolean; sample: boolean }) {
  const [open, setOpen] = useState(false);
  if (sample) return <span className="rounded-full bg-warn/10 px-2.5 py-1 text-xs text-warn ring-1 ring-warn/25">Sample data</span>;
  if (isAdmin)
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-ok/10 px-2.5 py-1 text-xs text-ok ring-1 ring-ok/25">
        <ShieldCheck size={13} /> Full scan
      </span>
    );
  return (
    <div className="no-drag relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-1.5 rounded-full bg-warn/10 px-2.5 py-1 text-xs text-warn ring-1 ring-warn/25 transition hover:bg-warn/20">
        <ShieldAlert size={13} /> Limited scan
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute top-full right-0 z-50 mt-2 w-80 rounded-xl border border-white/10 bg-ink-850 p-4 shadow-2xl">
            <h3 className="text-sm font-medium text-ink-100">Vigilo is not running as administrator</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-300">Some settings, like BitLocker and file sharing, can only be read in full by an administrator. Without it, those checks use backup sources or show Unknown.</p>
            <div className="mt-3">
              <AdminRestart compact />
            </div>
            <p className="mt-3 text-xs text-ink-400">You can also right-click Vigilo and choose Run as administrator.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** the top bar of the desktop app: where you are, the current result and the scan mode. it is also the window drag area. */
function TopBar() {
  const { page, bundle, runScan, scanning } = useStore();
  const label = NAV.find((n) => n.id === page)?.label ?? '';
  const report = bundle?.sealed.report;
  const canScan = window.vigilo?.platform === 'win32';
  return (
    <div className="drag flex h-12 items-center gap-4 border-b border-white/[0.06] bg-ink-950/80 pr-[150px] pl-8 backdrop-blur-xl">
      <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
        <span className="text-ink-400">Vigilo</span>
        <ChevronRight size={14} className="text-ink-400" />
        <span className="font-medium text-ink-100">{label}</span>
      </nav>
      {report && (
        <div className="ml-auto flex items-center gap-3">
          <span className="flex items-center gap-2 text-xs text-ink-300">
            <span className="h-2 w-2 rounded-full" style={{ background: gradeColor(report.summary.grade) }} />
            Grade <span className="font-semibold text-ink-100">{report.summary.grade}</span>
            <span className="text-ink-400">({report.summary.score}/100)</span>
          </span>
          {!report.meta.sample && <span className="text-xs text-ink-400">Scanned {timeAgo(report.meta.finishedAt)}</span>}
          <ScanModeChip isAdmin={report.meta.isAdmin} sample={report.meta.sample} />
          {canScan && !report.meta.sample && (
            <button onClick={runScan} disabled={scanning} className="no-drag flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1 text-xs text-ink-200 transition hover:border-mint/50 hover:text-mint">
              <ScanLine size={13} /> Scan
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** the compact top bar shown on phones and tablets, with a button that opens the navigation drawer. */
function MobileBar({ onMenu }: { onMenu: () => void }) {
  const { page, bundle } = useStore();
  const label = NAV.find((n) => n.id === page)?.label ?? '';
  const summary = bundle?.sealed.report.summary;
  return (
    <div className="flex h-12 items-center gap-3 border-b border-white/[0.06] bg-ink-950/85 px-4 backdrop-blur-xl lg:hidden">
      <button onClick={onMenu} aria-label="Open menu" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-ink-200">
        <Menu size={18} />
      </button>
      <span className="text-sm font-medium text-ink-100">{label}</span>
      {summary && (
        <span className="ml-auto text-xs text-ink-400">
          Score <span className="font-semibold text-ink-100">{summary.score}</span> {summary.grade}
        </span>
      )}
    </div>
  );
}

/** the full app frame. children are the current page. on small screens the sidebar becomes a drawer. */
export function Shell({ children, banner, onClose }: { children: ReactNode; banner?: ReactNode; onClose?: () => void }) {
  const { page, mode } = useStore();
  const main = useRef<HTMLElement>(null);
  const [drawer, setDrawer] = useState(false);
  const toTop = () => main.current?.scrollTo({ top: 0, behavior: 'smooth' });

  // every page change starts at the top
  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [page]);

  return (
    <div className="relative flex h-full">
      <div className="aurora" />
      <div className="grid-bg" />
      {mode === 'desktop' && <div className="drag fixed top-0 left-0 z-40 h-10 w-64" />}
      <Sidebar onClose={onClose} onLogo={toTop} className="hidden lg:flex" />

      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" aria-label="Close menu" onClick={() => setDrawer(false)} />
            <motion.div className="absolute inset-y-0 left-0 flex" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', stiffness: 400, damping: 40 }}>
              <Sidebar
                className="flex bg-ink-900"
                onClose={onClose}
                onLogo={() => {
                  setDrawer(false);
                  toTop();
                }}
                onNavigate={() => setDrawer(false)}
              />
              <button onClick={() => setDrawer(false)} aria-label="Close menu" className="m-3 grid h-9 w-9 place-items-center self-start rounded-lg border border-white/10 bg-ink-900 text-ink-200">
                <X size={18} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main ref={main} className="relative min-w-0 flex-1 overflow-y-auto">
        <div className="sticky top-0 z-30">
          {mode === 'desktop' ? <div className="hidden lg:block"><TopBar /></div> : banner}
          <MobileBar onMenu={() => setDrawer(true)} />
        </div>
        {mode === 'desktop' && banner}
        <AnimatePresence mode="wait">
          <motion.div key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="mx-auto max-w-[1280px] px-4 pt-6 pb-24 md:px-8 md:pt-8">
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
      <BackToTop target={main} threshold={400} />
    </div>
  );
}
