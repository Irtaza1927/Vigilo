// the public landing page for the web build (vercel or netlify).
// it explains vigilo, runs a live demo on sample data and opens report files locally.

import { useRef, useState, type DragEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BadgeCheck, CircleHelp, Download, FileUp, Fingerprint, History, Info, Route, ScanLine, Undo2, WifiOff } from 'lucide-react';
import type { ScanBundle } from '../../shared/api';
import { buildSampleReport } from '../../shared/sample';
import { DemoInfo } from '../components/DemoInfo';
import { ScrambleText } from '../components/ScrambleText';
import { SentinelOrb } from '../components/SentinelOrb';
import { Button, Chip, GithubIcon, Logo } from '../components/ui';
import { gradeColor, STATUS } from '../lib/meta';
import { DOWNLOAD_URL, GITHUB_URL } from '../config';
import { sampleBundle } from '../lib/sample';
import { openReportFile } from './openReport';

const FEATURES = [
  { icon: Fingerprint, title: 'Proof, Not Claims', text: 'Every finding shows the exact registry value or system property it came from.' },
  { icon: CircleHelp, title: 'Never Guesses', text: 'If a setting cannot be verified, Vigilo says Unknown instead of pretending.' },
  { icon: Route, title: 'Attack Paths', text: 'See how separate weaknesses chain into a real attack, mapped to MITRE ATT&CK.' },
  { icon: Undo2, title: 'Fix and Undo', text: 'Copy-paste fixes with an undo command and an honest note on what could break.' },
  { icon: History, title: 'Drift Detection', text: 'Spot what changed since your last scan, like a new program sneaking into startup.' },
  { icon: WifiOff, title: 'Verifiable Zero Network', text: 'A build-time code guard and a runtime kill switch prove nothing leaves your PC.' },
];

const STEPS = [
  { n: '01', title: 'Download', text: 'Grab the portable Windows app. No installer, no account, no sign up.' },
  { n: '02', title: 'Scan', text: 'One click runs read-only checks in seconds. Nothing on your system changes.' },
  { n: '03', title: 'Fix', text: 'Follow the priority list. Attackers\u2019 favourite weaknesses come first.' },
];

// the hero orb and floating cards show the real sample report, so they always match the live demo
const SAMPLE = buildSampleReport();
const SAMPLE_DOTS = SAMPLE.findings.map((f) => ({ color: STATUS[f.status].hex, label: `${f.title}: ${STATUS[f.status].label}` }));
const SAMPLE_TOP = SAMPLE.findings[0];
const HEADLINE = ['Scans', 'everything.'];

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
          <a href="#features" className="hover:text-ink-100">Features</a>
          <a href="#how" className="hover:text-ink-100">How It Works</a>
          <a href="#viewer" className="hover:text-ink-100">Report Viewer</a>
        </div>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
          <GithubIcon /> GitHub
        </a>
      </nav>

      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-8 px-6 pt-10 pb-24 lg:grid-cols-[1.1fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <Chip tone="mint">
            <ScanLine size={12} /> Open source · Windows · 100% offline
          </Chip>
          <h1 className="mt-6 text-5xl leading-[1.02] font-semibold tracking-tight md:text-7xl">
            {HEADLINE.map((word, i) => (
              <motion.span key={word} className="mr-[0.25em] inline-block" initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.1 + i * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                {word}
              </motion.span>
            ))}
            <br />
            <ScrambleText text="Sends nothing." delay={450} duration={1100} className="text-shimmer cursor-default bg-gradient-to-r from-mint via-[#7dd3fc] via-60% to-violet bg-clip-text text-transparent" />
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-300">
            Vigilo checks your PC&apos;s security settings, proves every result, shows how attackers could chain your weak spots together and gives you a fix with an undo. Your data never leaves your machine.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
              <Button className="!px-6 !py-3">
                <Download size={17} /> Get Vigilo for Windows
              </Button>
            </a>
            <Button variant="ghost" className="!px-6 !py-3" onClick={demo}>
              Try the Live Demo <ArrowRight size={16} />
            </Button>
          </div>
          <button onClick={() => setDemoInfo(true)} className="mt-4 flex items-center gap-1.5 text-xs text-ink-400 transition hover:text-ink-100">
            <Info size={13} /> The demo uses sample data from a fictional laptop. See how it was made.
          </button>
        </motion.div>

        <div className="relative h-[480px]">
          <SentinelOrb className="absolute inset-0" color={gradeColor(SAMPLE.summary.grade)} dots={SAMPLE_DOTS} hint />
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="glass pointer-events-none absolute top-10 right-0 rounded-2xl px-4 py-3">
            <div className="text-[11px] text-ink-400">Security Score</div>
            <div className="text-2xl font-semibold">
              {SAMPLE.summary.score}{' '}
              <span className="text-base" style={{ color: gradeColor(SAMPLE.summary.grade) }}>
                Grade {SAMPLE.summary.grade}
              </span>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 }} className="glass pointer-events-none absolute bottom-16 left-0 rounded-2xl px-4 py-3">
            <div className="text-[11px] text-bad">Actively exploited</div>
            <div className="text-sm font-semibold">
              {SAMPLE_TOP.title} ({SAMPLE_TOP.kevCves[0] ?? 'priority 1'})
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="glass pointer-events-none absolute right-6 bottom-10 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-mint">
              <WifiOff size={15} /> 0 network requests
            </div>
          </motion.div>
        </div>
      </section>

      <section id="features" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
          <ScrambleText text="Built like a security tool." />
          <br className="md:hidden" /> <span className="text-ink-300">Explained like a friend.</span>
        </h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="glass rounded-3xl p-6">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-mint/20 to-violet/20">
                <f.icon size={20} className="text-mint" />
              </div>
              <h3 className="mt-5 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="how" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
          <ScrambleText text="Three steps." /> <span className="text-ink-300">No account.</span>
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="glass rounded-3xl p-6">
              <div className="font-mono text-sm text-violet">{s.n}</div>
              <h3 className="mt-3 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="viewer" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`glass flex flex-col items-center rounded-[2rem] border-dashed px-6 py-14 text-center transition ${dragging ? 'ring-2 ring-mint/60' : ''}`}
        >
          <FileUp size={30} className="text-mint" />
          <h2 className="mt-4 text-2xl font-semibold">Open a Vigilo Report</h2>
          <p className="mt-2 max-w-lg text-sm text-ink-300">Drop a sealed JSON report here. It is checked and verified in your browser only. Nothing is uploaded.</p>
          <div className="mt-6 flex gap-3">
            <Button onClick={() => input.current?.click()}>Choose File</Button>
            <Button variant="ghost" onClick={demo}>
              Use Sample Report
            </Button>
          </div>
          <input ref={input} type="file" accept=".json,application/json" className="hidden" onChange={(e) => void handleFile(e.target.files?.[0])} />
          {error && <p className="mt-4 text-sm text-bad">{error}</p>}
          <p className="mt-6 flex items-center gap-1.5 text-xs text-ink-400">
            <BadgeCheck size={13} /> Reports are sealed with SHA-256. Edited files are flagged.
          </p>
        </div>
      </section>

      <footer className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] px-6 py-8 text-sm text-ink-400">
        <div className="flex items-center gap-2">
          <Logo size={20} /> Vigilo. Scans everything. Sends nothing.
        </div>
        <div>Made by Irtaza Zahid · MIT License</div>
      </footer>
      <DemoInfo open={demoInfo} onClose={() => setDemoInfo(false)} />
    </div>
  );
}
