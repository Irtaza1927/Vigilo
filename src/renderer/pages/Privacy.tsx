// the privacy proof page: shows, instead of just claiming, that nothing leaves the computer.
// it lists the live network kill switch counter, the four protection layers and every probe script verbatim.

import { useEffect, useState } from 'react';
import { ChevronDown, Code, FolderLock, Lock, ShieldCheck, Terminal, Trash2, WifiOff } from 'lucide-react';
import { PROBES } from '../../shared/probes';
import type { PrivacyStatus } from '../../shared/types';
import { CodeBlock } from '../components/CodeBlock';
import { Button, Card, CountUp } from '../components/ui';
import { useStore } from '../lib/store';

const LAYERS = [
  { icon: Code, title: 'Code Guard', text: 'An automated check fails the build if any network library or web request appears anywhere in the source code.' },
  { icon: WifiOff, title: 'Network Kill Switch', text: 'At runtime, every HTTP, HTTPS, WebSocket or FTP request from the app is cancelled before it leaves. The counter on this page is live.' },
  { icon: Lock, title: 'Sandboxed Interface', text: 'The interface runs in a Chromium sandbox with no Node.js access. It can only ask the system to "run a scan", never to run a command.' },
  { icon: Terminal, title: 'Read-Only Allowlist', text: 'Only the fixed, read-only PowerShell probes listed below can run, plus one fixed command that restarts Vigilo as administrator when you click that button. The probes read settings and never change them.' },
];

/** renders the privacy proof. */
export function Privacy() {
  const { mode, refreshHistory } = useStore();
  const [status, setStatus] = useState<PrivacyStatus | null>(null);
  const [openProbe, setOpenProbe] = useState<string | null>(null);

  // poll the live counters every two seconds while this page is open
  useEffect(() => {
    const api = window.vigilo;
    if (mode !== 'desktop' || !api) return;
    let alive = true;
    const load = async () => {
      const s = await api.privacy();
      if (alive) setStatus(s);
    };
    void load();
    const timer = setInterval(load, 2000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [mode]);

  /** asks the main process to delete history, which shows a native confirmation first. */
  const onClear = async () => {
    if (await window.vigilo?.clearHistory()) await refreshHistory();
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Privacy Proof</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-300">Vigilo does not ask you to trust a promise. Here is how it guarantees that your data stays on this computer, and how you can check it yourself.</p>
      </header>

      <div className="grid grid-cols-12 gap-5">
        <Card className="col-span-12 lg:col-span-5">
          <div className="flex h-full flex-col gap-6">
            <div className="flex items-center gap-2 text-mint">
              <ShieldCheck size={18} />
              <span className="text-sm">{mode === 'desktop' ? 'Live network monitor' : 'Live demo'}</span>
            </div>
            {mode === 'desktop' ? (
              <div>
                <div className="text-7xl leading-none font-semibold text-mint">0</div>
                <div className="mt-2 text-sm text-ink-200">network requests sent by Vigilo</div>
                <div className="mt-4 text-sm text-ink-400">
                  <CountUp value={status?.blockedRequests ?? 0} className="font-semibold text-ink-200" /> outgoing attempts blocked this session
                </div>
                {status && status.blockedSamples.length > 0 && <p className="mt-2 font-mono text-xs break-all text-ink-400">{status.blockedSamples.join(', ')}</p>}
              </div>
            ) : (
              <div>
                <div className="text-7xl leading-none font-semibold text-mint">0</div>
                <div className="mt-2 text-sm text-ink-200">bytes sent by this demo</div>
                <p className="mt-4 text-sm leading-relaxed text-ink-400">This demo runs entirely in your browser on sample data. The site is static files only, with no server that could receive anything. The desktop app goes further and blocks every network request while it runs.</p>
              </div>
            )}
          </div>
        </Card>
        <div className="col-span-12 grid gap-5 sm:grid-cols-2 lg:col-span-7">
          {LAYERS.map((l, i) => (
            <Card key={l.title} delay={0.04 * i} className="!p-5">
              <l.icon size={20} className="text-violet" />
              <h3 className="mt-3 text-sm font-semibold">{l.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-300">{l.text}</p>
            </Card>
          ))}
        </div>
      </div>

      <Card title={`Every Probe Vigilo Can Run (${PROBES.length})`}>
        <div className="space-y-2">
          {PROBES.map((p) => (
            <div key={p.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.02]">
              <button onClick={() => setOpenProbe(openProbe === p.id ? null : p.id)} className="no-drag flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className="w-20 font-mono text-xs text-mint">{p.id}</span>
                <span className="flex-1 text-sm text-ink-200">{p.description}</span>
                <ChevronDown size={16} className={`text-ink-400 transition ${openProbe === p.id ? 'rotate-180' : ''}`} />
              </button>
              {openProbe === p.id && (
                <div className="px-4 pb-4">
                  <CodeBlock label="Exact script, read-only" code={p.script.trim()} tone="muted" />
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      {mode === 'desktop' && (
        <Card title="Where Your Data Lives">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <FolderLock size={18} className="mt-0.5 text-mint" />
              <div>
                <p className="text-sm text-ink-200">Scan history is saved only in this folder on your computer:</p>
                <p className="mt-1 font-mono text-xs break-all text-ink-400">{status?.storagePath ?? 'Loading...'}</p>
              </div>
            </div>
            <Button variant="danger" onClick={onClear}>
              <Trash2 size={15} /> Delete Scan History
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
