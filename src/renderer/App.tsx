// root component. decides between the desktop app (inside electron) and the public web site.

import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { BadgeCheck, ShieldX, TriangleAlert, X } from 'lucide-react';
import type { ScanBundle } from '../shared/api';
import { ScanOverlay } from './components/ScanOverlay';
import { Shell } from './components/Shell';
import { StoreProvider, useStore } from './lib/store';
import { AttackPaths } from './pages/AttackPaths';
import { Export } from './pages/Export';
import { Findings } from './pages/Findings';
import { History } from './pages/History';
import { Overview } from './pages/Overview';
import { Privacy } from './pages/Privacy';
import { Landing } from './web/Landing';

/** renders the page selected in the store. */
function PageView() {
  const { page } = useStore();
  switch (page) {
    case 'findings':
      return <Findings />;
    case 'paths':
      return <AttackPaths />;
    case 'history':
      return <History />;
    case 'privacy':
      return <Privacy />;
    case 'export':
      return <Export />;
    default:
      return <Overview />;
  }
}

/** a dismissible error banner shown at the top of the content area. */
function ErrorBanner() {
  const { error, dismissError } = useStore();
  if (!error) return null;
  return (
    <div className="mx-8 mt-12 flex items-center gap-3 rounded-2xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-[#fecaca]">
      <TriangleAlert size={16} />
      <span className="flex-1">{error}</span>
      <button onClick={dismissError} className="no-drag" aria-label="Dismiss">
        <X size={16} />
      </button>
    </div>
  );
}

/** the desktop experience: shell, pages and the scan overlay. */
function DesktopApp() {
  const { scanning, progress } = useStore();
  return (
    <>
      <Shell banner={<ErrorBanner />}>
        <PageView />
      </Shell>
      <AnimatePresence>{scanning && <ScanOverlay done={progress.done} total={progress.total} />}</AnimatePresence>
    </>
  );
}

/** the banner shown above a report opened in the web viewer. */
function IntegrityBanner({ bundle }: { bundle: ScanBundle }) {
  const { meta } = bundle.sealed.report;
  const ok = bundle.integrityOk;
  return (
    <div className={`mx-8 mt-6 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${ok ? 'border-ok/25 bg-ok/[0.07] text-ok' : 'border-bad/30 bg-bad/10 text-[#fecaca]'}`}>
      {ok ? <BadgeCheck size={16} /> : <ShieldX size={16} />}
      <span>{ok ? 'Integrity verified: this report has not been changed since it was created.' : 'Warning: this report was modified after it was created. Do not trust its contents.'}</span>
      {meta.sample && <span className="ml-auto text-warn">Sample data for demonstration</span>}
      {meta.redacted && !meta.sample && <span className="ml-auto text-ink-300">Redacted report</span>}
    </div>
  );
}

/** the public web experience: landing page, then the read-only viewer once a report is open. */
function WebApp() {
  const [bundle, setBundle] = useState<ScanBundle | null>(null);

  // the web build scrolls like a normal page, the viewer manages its own scroll
  useEffect(() => {
    document.body.classList.toggle('web', !bundle);
    window.scrollTo(0, 0);
  }, [bundle]);

  if (!bundle) return <Landing onOpen={setBundle} />;
  return (
    <StoreProvider mode="viewer" initial={bundle} key={bundle.sealed.sha256}>
      <Shell banner={<IntegrityBanner bundle={bundle} />} onClose={() => setBundle(null)}>
        <PageView />
      </Shell>
    </StoreProvider>
  );
}

/** picks desktop or web mode based on whether the preload api exists. */
export function App() {
  if (window.vigilo) {
    return (
      <StoreProvider mode="desktop">
        <DesktopApp />
      </StoreProvider>
    );
  }
  return <WebApp />;
}
