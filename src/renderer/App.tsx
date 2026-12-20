// root component. decides between the desktop app (inside electron) and the public web site.

import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowLeft, Download, Info, TriangleAlert, X } from 'lucide-react';
import type { ScanBundle } from '../shared/api';
import { DemoInfo } from './components/DemoInfo';
import { ScanOverlay } from './components/ScanOverlay';
import { Button } from './components/ui';
import { DOWNLOAD_URL } from './config';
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
    <div className="mx-4 mt-6 flex items-center gap-3 rounded-2xl md:mx-8 border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-[#fecaca]">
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

  // the desktop window keeps a short title in the taskbar
  useEffect(() => {
    document.title = 'Vigilo';
  }, []);
  return (
    <>
      <Shell banner={<ErrorBanner />}>
        <PageView />
      </Shell>
      <AnimatePresence>{scanning && <ScanOverlay done={progress.done} total={progress.total} />}</AnimatePresence>
    </>
  );
}

/** the sticky top bar of the web demo: a clear way back, what this is, and the download. */
function ViewerBar({ bundle, onClose }: { bundle: ScanBundle; onClose: () => void }) {
  const { meta } = bundle.sealed.report;
  const [info, setInfo] = useState(false);
  return (
    <>
      <div className="border-b border-white/[0.06] bg-ink-950/80 px-4 py-2.5 backdrop-blur-xl md:px-8 md:py-3">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-3">
          <Button variant="ghost" onClick={onClose} className="!py-1.5">
            <ArrowLeft size={15} /> <span className="hidden sm:inline">Back to Home</span><span className="sm:hidden">Home</span>
          </Button>
          {meta.sample && <span className="hidden rounded-full bg-warn/10 px-3 py-1.5 text-xs font-medium text-warn ring-1 ring-warn/25 sm:inline">Live demo with sample data</span>}
          <div className="ml-auto flex items-center gap-2">
            {meta.sample && (
              <Button variant="ghost" onClick={() => setInfo(true)} className="!py-1.5">
                <Info size={15} /> <span className="hidden lg:inline">How This Demo Was Made</span><span className="lg:hidden">About</span>
              </Button>
            )}
            <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
              <Button className="!py-1.5">
                <Download size={15} /> Get Vigilo
              </Button>
            </a>
          </div>
        </div>
      </div>
      <DemoInfo open={info} onClose={() => setInfo(false)} />
    </>
  );
}

/** the public web experience: landing page, then the read-only viewer once a report is open. */
function WebApp() {
  const [bundle, setBundle] = useState<ScanBundle | null>(null);

  // the web build scrolls like a normal page, the viewer manages its own scroll
  useEffect(() => {
    document.documentElement.classList.toggle('web', !bundle);
    window.scrollTo(0, 0);
  }, [bundle]);

  if (!bundle) return <Landing onOpen={setBundle} />;
  return (
    <StoreProvider mode="viewer" initial={bundle} key={bundle.sealed.sha256}>
      <Shell banner={<ViewerBar bundle={bundle} onClose={() => setBundle(null)} />} onClose={() => setBundle(null)}>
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
