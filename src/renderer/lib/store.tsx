// app wide state: the current scan, history, navigation and scanning progress.
// the same store powers the desktop app (talks to the main process) and the web viewer (works on a loaded file).

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ScanBundle } from '../../shared/api';
import type { HistoryItem } from '../../shared/types';

export type Page = 'overview' | 'findings' | 'paths' | 'history' | 'privacy' | 'export';
export type Mode = 'desktop' | 'viewer';

interface StoreValue {
  mode: Mode;
  bundle: ScanBundle | null;
  history: HistoryItem[];
  page: Page;
  focusCheck: string | null;
  scanning: boolean;
  progress: { done: number; total: number };
  error: string | null;
  booting: boolean;
  setPage: (page: Page) => void;
  goToFinding: (checkId: string) => void;
  clearFocus: () => void;
  runScan: () => Promise<void>;
  openScan: (scanId: string) => Promise<void>;
  refreshHistory: () => Promise<void>;
  dismissError: () => void;
  loadBundle: (bundle: ScanBundle) => void;
  clearBundle: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

/** provides the store. pass an initial bundle in viewer mode. */
export function StoreProvider({ mode, initial, children }: { mode: Mode; initial?: ScanBundle; children: ReactNode }) {
  const api = mode === 'desktop' ? window.vigilo ?? null : null;
  const [bundle, setBundle] = useState<ScanBundle | null>(initial ?? null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [page, setPageState] = useState<Page>('overview');
  const [focusCheck, setFocusCheck] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 10 });
  const [error, setError] = useState<string | null>(null);
  const [booting, setBooting] = useState(mode === 'desktop');

  /** reloads the scan history list from disk. */
  const refreshHistory = useCallback(async () => {
    if (api) setHistory(await api.history());
  }, [api]);

  // on start, load the most recent saved scan so the dashboard is never empty after the first run
  useEffect(() => {
    if (!api) return;
    let alive = true;
    (async () => {
      try {
        const [latest, items] = await Promise.all([api.latest(), api.history()]);
        if (!alive) return;
        setBundle(latest);
        setHistory(items);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive) setBooting(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [api]);

  // subscribe to scan progress events from the main process
  useEffect(() => (api ? api.onProgress(setProgress) : undefined), [api]);

  /** starts a full scan through the main process. */
  const runScan = useCallback(async () => {
    if (!api || scanning) return;
    setScanning(true);
    setError(null);
    setProgress({ done: 0, total: 10 });
    try {
      const result = await api.runScan();
      setBundle(result);
      setPageState('overview');
      await refreshHistory();
    } catch (e) {
      setError(cleanError(e));
    } finally {
      setScanning(false);
    }
  }, [api, scanning, refreshHistory]);

  /** loads an older scan from history. */
  const openScan = useCallback(
    async (scanId: string) => {
      if (!api) return;
      const found = await api.getScan(scanId);
      if (found) {
        setBundle(found);
        setPageState('overview');
      }
    },
    [api],
  );

  /** navigates to a page and clears any finding focus. */
  const setPage = useCallback((next: Page) => {
    setFocusCheck(null);
    setPageState(next);
  }, []);

  /** jumps to the findings page with one finding expanded. */
  const goToFinding = useCallback((checkId: string) => {
    setFocusCheck(checkId);
    setPageState('findings');
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      mode, bundle, history, page, focusCheck, scanning, progress, error, booting,
      setPage, goToFinding, clearFocus: () => setFocusCheck(null), runScan, openScan, refreshHistory, dismissError: () => setError(null),
      loadBundle: (b: ScanBundle) => { setBundle(b); setError(null); setPageState('overview'); },
      clearBundle: () => { setBundle(null); setPageState('overview'); },
    }),
    [mode, bundle, history, page, focusCheck, scanning, progress, error, booting, setPage, goToFinding, runScan, openScan, refreshHistory],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** strips electron's "error invoking remote method" prefix from ipc errors. */
function cleanError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  return msg.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
}

/** reads the store. must be used inside storeprovider. */
export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside StoreProvider');
  return value;
}
