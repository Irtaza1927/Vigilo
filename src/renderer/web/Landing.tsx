// the public landing page for the web build (vercel or netlify).
// it explains vigilo with its real content (the nine checks, what a finding contains), runs a live demo
// on clearly labelled sample data and opens report files locally.

import { useRef, useState, type DragEvent } from 'react';
import { motion } from 'motion/react';
import { BadgeCheck, Download, FileUp, Info, WifiOff } from 'lucide-react';
import type { ScanBundle } from '../../shared/api';
import { CHECKS } from '../../shared/checks';
import { getProbe } from '../../shared/probes';
import { buildSampleReport } from '../../shared/sample';
import { DemoInfo } from '../components/DemoInfo';
import { SentinelOrb } from '../components/SentinelOrb';
import { Button, GithubIcon, Logo } from '../components/ui';
import { DOWNLOAD_URL, GITHUB_URL } from '../config';
import { gradeColor, STATUS } from '../lib/meta';
import { sampleBundle } from '../lib/sample';
import { openReportFile } from './openReport';

// what every finding contains, described by what the user gets
const FINDING_PARTS = [
  { term: 'Evidence', text: 'The exact cmdlet or registry key that was read, and the value it returned. You can check every result yourself.' },
  { term: 'An honest status', text: 'Pass, Warning, Fail or Unknown. When a setting cannot be verified, Vigilo says so instead of guessing, and it does not count towards the score.' },
  { term: 'Fix and undo', text: 'A PowerShell command to fix the problem, a command to reverse it, and a note on what the change could break.' },
  { term: 'Attack context', text: 'The MITRE ATT&CK techniques involved, and whether a matching vulnerability is in the CISA list of actively exploited flaws.' },
  { term: 'Change history', text: 'Each scan is kept on your PC, so the next one can show what changed, such as a new program added to startup.' },
];

const STEPS = [
  { title: 'Download', text: 'Get the portable app from GitHub. There is no installer, account or sign up.' },
  { title: 'Scan', text: 'One click runs ten read-only probes. Nothing on your system is changed.' },
  { title: 'Fix', text: 'Work down the ranked list. Actively exploited weaknesses come first.' },
];

// the hero orb and floating cards show the real sample report, so they always match the live demo
const SAMPLE = buildSampleReport();
const SAMPLE_DOTS = SAMPLE.findings.map((f) => ({ color: STATUS[f.status].hex, label: `${f.title}: ${STATUS[f.status].label}` }));
const SAMPLE_TOP = SAMPLE.findings[0];

/** the landing page. onopen receives a verified report bundle. */
export function Landing({ onOpen }: { onOpen: (bundle: ScanBundle) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [demoInfo, setDemoInfo] = useState(false);

  /** verifies and opens a dropped or picked file. */
  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      onOpen(await openReportFile(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  /** handles files dropped on the drop zone. */
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files[0]);
  };

  const demo = async () => onOpen(await sampleBundle());

  return (
    <div className="relative min-h-full overflow-x-hidden">
      <div className="aurora" />
      <div className="grid-bg" />

      <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <Logo size={28} />
          <span className="text-lg font-semibold tracking-tight">Vigilo</span>
        </div>
        <div className="hidden items-center gap-8 text-sm text-ink-300 md:flex">
          <a href="#checks" className="hover:text-ink-100">The checks</a>
          <a href="#how" className="hover:text-ink-100">How it works</a>
          <a href="#viewer" className="hover:text-ink-100">Open a report</a>
        </div>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
          <GithubIcon /> GitHub
        </a>
      </nav>

      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-8 px-6 pt-10 pb-24 lg:grid-cols-[1.1fr_1fr]">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
          <p className="text-sm text-ink-400">Open source security scanner for Windows 10 and 11</p>
          <h1 className="mt-5 text-5xl leading-[1.02] font-semibold tracking-tight md:text-7xl">
            Scans everything.
            <br />
            <span className="text-shimmer bg-gradient-to-r from-mint via-[#7dd3fc] via-60% to-violet bg-clip-text text-transparent">Sends nothing.</span>
          </h1>
          <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-ink-300">
            Vigilo checks your PC&apos;s security settings, shows the evidence behind every result, explains how weak spots chain into attacks and gives you a fix with an undo. Your data never leaves your machine.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
              <Button className="!px-6 !py-3">
                <Download size={17} /> Download for Windows
              </Button>
            </a>
            <Button variant="ghost" className="!px-6 !py-3" onClick={demo}>
              Try the Demo
            </Button>
          </div>
          <button onClick={() => setDemoInfo(true)} className="mt-4 flex items-center gap-1.5 text-xs text-ink-400 transition hover:text-ink-100">
            <Info size={13} /> The demo uses sample data from a fictional laptop. See how it was made.
          </button>
        </motion.div>

        <div className="relative h-[480px]">
          <SentinelOrb className="absolute inset-0" color={gradeColor(SAMPLE.summary.grade)} dots={SAMPLE_DOTS} hint />
          <div className="glass pointer-events-none absolute top-10 right-0 rounded-xl px-4 py-3">
            <div className="text-xs text-ink-400">Security score</div>
            <div className="text-2xl font-semibold">
              {SAMPLE.summary.score}{' '}
              <span className="text-base" style={{ color: gradeColor(SAMPLE.summary.grade) }}>
                Grade {SAMPLE.summary.grade}
              </span>
            </div>
          </div>
          <div className="glass pointer-events-none absolute bottom-16 left-0 rounded-xl px-4 py-3">
            <div className="text-xs text-bad">Actively exploited</div>
            <div className="text-sm font-semibold">
              {SAMPLE_TOP.title} ({SAMPLE_TOP.kevCves[0] ?? 'priority 1'})
            </div>
          </div>
          <div className="glass pointer-events-none absolute right-6 bottom-10 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-mint">
              <WifiOff size={15} /> 0 network requests
            </div>
          </div>
        </div>
      </section>

      <section id="checks" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-end">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">The nine checks</h2>
          <p className="max-w-[60ch] text-ink-300">Chosen because they are the settings attackers most often find weak on home and small-office PCs. Each one maps to MITRE ATT&amp;CK, and two are linked to flaws that CISA lists as exploited in real attacks.</p>
        </div>
        <div className="mt-8 overflow-x-auto rounded-xl border border-white/[0.08] bg-ink-900/60">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-white/[0.08] text-xs text-ink-400">
              <tr>
                <th className="px-5 py-3 font-normal">Check</th>
                <th className="px-5 py-3 font-normal">What Vigilo reads</th>
                <th className="px-5 py-3 font-normal">ATT&amp;CK</th>
                <th className="px-5 py-3 font-normal">Exploited CVE</th>
              </tr>
            </thead>
            <tbody>
              {CHECKS.map((c) => (
                <tr key={c.id} className="border-b border-white/[0.05] align-top last:border-b-0">
                  <td className="px-5 py-3 font-medium whitespace-nowrap text-ink-100">{c.title}</td>
                  <td className="px-5 py-3 text-ink-300">{getProbe(c.probeIds[0])?.description}</td>
                  <td className="px-5 py-3 font-mono text-[12.5px] whitespace-nowrap text-violet">{c.techniques.map((t) => t.id).join(', ')}</td>
                  <td className="px-5 py-3 font-mono text-[12.5px] whitespace-nowrap text-[#fca5a5]">{c.kevCves.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="relative z-10 mx-auto grid max-w-6xl gap-10 px-6 pb-24 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">What every result gives you</h2>
          <p className="mt-4 max-w-[40ch] text-ink-300">A score alone does not tell you what to do. Each of the nine results comes with the same five things.</p>
        </div>
        <dl className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {FINDING_PARTS.map((p) => (
            <div key={p.term} className="grid gap-2 py-5 sm:grid-cols-[11rem_minmax(0,1fr)]">
              <dt className="font-medium text-ink-100">{p.term}</dt>
              <dd className="max-w-[62ch] text-ink-300">{p.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="how" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">How it works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t border-white/15 pt-5">
              <span className="font-mono text-sm text-mint">Step {i + 1}</span>
              <h3 className="mt-2 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 max-w-[38ch] text-ink-300">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="viewer" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex flex-col items-start gap-6 rounded-xl border border-dashed px-8 py-10 transition md:flex-row md:items-center md:justify-between ${dragging ? 'border-mint bg-mint/[0.05]' : 'border-white/15 bg-ink-900/50'}`}
        >
          <div className="flex items-start gap-4">
            <FileUp size={26} className="mt-1 shrink-0 text-mint" />
            <div>
              <h2 className="text-2xl font-semibold">Open a Vigilo report</h2>
              <p className="mt-2 max-w-[56ch] text-sm text-ink-300">Drop a sealed JSON report here, or choose one. It is verified and shown in your browser. Nothing is uploaded.</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-400">
                <BadgeCheck size={13} /> Reports carry a SHA-256 seal, so an edited file is flagged.
              </p>
              {error && <p className="mt-3 text-sm text-bad">{error}</p>}
            </div>
          </div>
          <div className="flex shrink-0 gap-3">
            <Button onClick={() => input.current?.click()}>Choose File</Button>
            <Button variant="ghost" onClick={demo}>
              Use Sample Report
            </Button>
          </div>
          <input ref={input} type="file" accept=".json,application/json" className="hidden" onChange={(e) => void handleFile(e.target.files?.[0])} />
        </div>
      </section>

      <footer className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] px-6 py-8 text-sm text-ink-400">
        <div className="flex items-center gap-2">
          <Logo size={20} /> Vigilo. Scans everything. Sends nothing.
        </div>
        <div>Made by Irtaza Zahid. MIT License.</div>
      </footer>
      <DemoInfo open={demoInfo} onClose={() => setDemoInfo(false)} />
    </div>
  );
}
