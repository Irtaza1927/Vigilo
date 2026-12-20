// the public landing page for the web build (vercel or netlify).
// it explains vigilo with its real content: the nine checks, a live fix simulator driven by the real
// engine, an att&ck coverage map, how privacy is enforced, and answers to common questions.

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown, Download, Info, WifiOff } from 'lucide-react';
import type { ScanBundle } from '../../shared/api';
import { CHECKS } from '../../shared/checks';
import { getProbe, PROBES } from '../../shared/probes';
import { buildSampleReport } from '../../shared/sample';
import { BackToTop } from '../components/BackToTop';
import { DemoInfo } from '../components/DemoInfo';
import { SentinelOrb } from '../components/SentinelOrb';
import { Button, GithubIcon, Logo } from '../components/ui';
import { DOWNLOAD_URL, GITHUB_URL } from '../config';
import { gradeColor, STATUS } from '../lib/meta';
import { sampleBundle } from '../lib/sample';
import { CoverageMap } from './CoverageMap';
import { FixSimulator } from './FixSimulator';

// the hero orb, cards and previews all come from the real sample report, so they always match the demo
const SAMPLE = buildSampleReport();
const SAMPLE_DOTS = SAMPLE.findings.map((f) => ({ color: STATUS[f.status].hex, label: `${f.title}: ${STATUS[f.status].label}` }));
// the "dots = checks" label line follows the first failing (red) satellite as it orbits
const ANCHOR_DOT = Math.max(0, SAMPLE.findings.findIndex((f) => f.status === 'fail'));

const SECTIONS = [
  { id: 'checks', label: 'Checks' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'attack', label: 'ATT&CK' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'faq', label: 'FAQ' },
];

const PRIVACY_LAYERS = [
  { title: 'No network code', text: 'A check in the build fails if any networking library, fetch call or socket appears anywhere in the source.' },
  { title: 'Network blocked at runtime', text: 'Every HTTP, HTTPS, WebSocket and FTP request from the app is cancelled and counted. The counter is on the Privacy screen.' },
  { title: 'Sandboxed interface', text: 'The window runs in the Chromium sandbox with no Node.js access. It can ask for a scan, never for a command.' },
  { title: `${PROBES.length} fixed, read-only probes`, text: 'Only a frozen list of PowerShell scripts can run, and each one only reads settings. The app shows every script in full.' },
];

const FAQ = [
  { q: 'Windows says "Windows protected your PC". Is Vigilo safe?', a: 'That message appears for any new app that is not yet code-signed. Click More info, then Run anyway. The full source code is on GitHub, so you or anyone can check exactly what it does.' },
  { q: 'Does Vigilo change anything on my PC?', a: 'No. Every probe only reads settings. Fix commands are shown for you to copy and run yourself, each with an undo command.' },
  { q: 'Do I need to run it as administrator?', a: 'It works without, but some settings like BitLocker and SMB can only be read fully by an administrator. Without it, those checks use fallback sources or show Unknown rather than guessing.' },
  { q: 'Does it send my data anywhere?', a: 'No. There are no servers, accounts or telemetry. The app blocks its own network access while it runs. Reports are saved only where you choose.' },
  { q: 'Does it work on Mac or Linux?', a: 'Not yet. The checks read Windows-specific settings such as the registry, Defender and BitLocker. The live demo on this page works on any device.' },
  { q: 'Is it free?', a: 'Yes. Vigilo is free and open source under the MIT License.' },
];

/** highlights the nav link of the section currently in view. */
function useActiveSection(): string {
  const [active, setActive] = useState('');
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: [0, 0.25, 0.5] },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return active;
}

/** the landing page. onopen receives the sample bundle for the live demo. */
export function Landing({ onOpen }: { onOpen: (bundle: ScanBundle) => void }) {
  const [demoInfo, setDemoInfo] = useState(false);
  const dotLine = useRef<SVGLineElement>(null);
  const dotRing = useRef<HTMLSpanElement>(null);

  /** moves the label line and ring onto the orbiting red dot every frame, without re-rendering react. */
  const followDot = useCallback((x: number, y: number, behind: boolean) => {
    dotLine.current?.setAttribute('x2', x.toFixed(2));
    dotLine.current?.setAttribute('y2', y.toFixed(2));
    if (dotRing.current) {
      dotRing.current.style.left = `${x}%`;
      dotRing.current.style.top = `${y}%`;
      dotRing.current.style.opacity = behind ? '0.25' : '1';
    }
  }, []);
  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const active = useActiveSection();

  // the header gains a background once the page scrolls
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const demo = async () => onOpen(await sampleBundle());
  const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <div className="relative min-h-full overflow-x-clip">
      <div className="aurora" />
      <div className="grid-bg" />

      <header className={`sticky top-0 z-40 transition-colors duration-300 ${scrolled ? 'border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl' : 'border-b border-transparent'}`}>
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <button onClick={toTop} className="flex items-center gap-2.5 rounded-lg" aria-label="Vigilo, back to top">
            <Logo size={28} />
            <span className="text-lg font-semibold tracking-tight">Vigilo</span>
          </button>
          <div className="hidden items-center gap-1 text-sm md:flex">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className={`rounded-md px-3 py-1.5 transition ${active === s.id ? 'bg-white/[0.07] text-ink-100' : 'text-ink-300 hover:text-ink-100'}`}>
                {s.label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm text-ink-300 hover:text-ink-100 sm:inline-flex">
              <GithubIcon /> GitHub
            </a>
            <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
              <Button className="!py-1.5">
                <Download size={15} /> Download
              </Button>
            </a>
          </div>
        </nav>
      </header>

      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-8 px-6 pt-12 pb-24 lg:grid-cols-[1.1fr_1fr]">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
          <p className="text-sm text-ink-400">Free, open source security scanner for Windows 10 and 11</p>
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
          <button onClick={() => setDemoInfo(true)} className="mt-4 flex items-start gap-1.5 text-left text-xs text-ink-400 transition hover:text-ink-100">
            <Info size={13} /> The demo uses sample data from a fictional laptop. See how it was made.
          </button>
        </motion.div>

        <div className="relative h-[420px] md:h-[480px]">
          <SentinelOrb className="absolute inset-0" color={gradeColor(SAMPLE.summary.grade)} dots={SAMPLE_DOTS} hint anchorIndex={ANCHOR_DOT} onAnchor={followDot} />

          {/* thin leader lines turn the orb into a labelled diagram */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line x1="81" y1="14" x2="58" y2="40" stroke="rgb(199 203 214 / 0.35)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <line ref={dotLine} x1="10" y1="76" x2="9" y2="53" stroke="rgb(199 203 214 / 0.35)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-200" style={{ left: '58%', top: '40%' }} />
          <span ref={dotRing} className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink-200/70 transition-opacity duration-300" style={{ left: '9%', top: '53%' }} />

          <div className="glass pointer-events-none absolute top-[4%] right-0 rounded-lg px-3.5 py-2.5">
            <div className="text-[11px] text-ink-400">Core = score</div>
            <div className="text-xl font-semibold">
              {SAMPLE.summary.score} <span style={{ color: gradeColor(SAMPLE.summary.grade) }}>{SAMPLE.summary.grade}</span>
            </div>
          </div>
          <div className="glass pointer-events-none absolute top-[76%] left-0 rounded-lg px-3.5 py-2.5">
            <div className="text-[11px] text-ink-400">Dots = checks</div>
            <div className="mt-1 flex items-center gap-3 text-xs text-ink-200">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-bad" />Fail</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-warn" />Warn</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ok" />Pass</span>
            </div>
          </div>
          <div className="glass pointer-events-none absolute top-[76%] right-2 rounded-lg px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-sm font-medium text-mint">
              <WifiOff size={14} /> 0 bytes sent
            </div>
          </div>
        </div>
      </section>

      <section id="checks" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-6 pb-28">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-end">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">The nine checks</h2>
          <p className="max-w-[60ch] text-ink-300">The settings attackers most often find weak on home and small-office PCs. Each maps to MITRE ATT&amp;CK, and two are linked to flaws that CISA lists as exploited in real attacks.</p>
        </div>
        {/* phones get a stacked list instead of the wide table */}
        <ul className="mt-8 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-ink-900/60 md:hidden">
          {CHECKS.map((c) => (
            <li key={c.id} className="px-4 py-3.5">
              <div className="font-medium text-ink-100">{c.title}</div>
              <p className="mt-1 text-sm text-ink-300">{getProbe(c.probeIds[0])?.description}</p>
              <p className="mt-1.5 font-mono text-[12px]">
                <span className="text-violet">{c.techniques.map((t) => t.id).join(', ')}</span>
                {c.kevCves.length > 0 && <span className="ml-2 text-[#fca5a5]">{c.kevCves.join(', ')}</span>}
              </p>
            </li>
          ))}
        </ul>
        <div className="mt-8 hidden overflow-x-auto rounded-xl border border-white/[0.08] bg-ink-900/60 md:block">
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

      <section id="simulator" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-6 pb-28">
        <div className="mb-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-end">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Fix the demo laptop</h2>
          <p className="max-w-[62ch] text-ink-300">
            The fictional laptop from the demo starts at {SAMPLE.summary.score} out of 100. Switch on a fix and Vigilo&apos;s real engine rescores it on the spot. Watch which fixes break which attacks.
          </p>
        </div>
        <FixSimulator />
      </section>

      <section id="attack" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-6 pb-28">
        <div className="mb-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-end">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Mapped to MITRE ATT&amp;CK</h2>
          <p className="max-w-[62ch] text-ink-300">ATT&amp;CK is the shared language security teams use to describe how attackers work. This is every technique Vigilo&apos;s checks and attack paths cover, arranged by stage of an attack.</p>
        </div>
        <CoverageMap />
      </section>

      <section id="privacy" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-6 pb-28">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,2fr)]">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Private by construction</h2>
            <p className="mt-4 max-w-[42ch] text-ink-300">A security tool should not need your trust. These four safeguards are built into the code, and each one can be checked in the source.</p>
          </div>
          <ol className="grid gap-x-10 sm:grid-cols-2">
            {PRIVACY_LAYERS.map((l, i) => (
              <li key={l.title} className="border-t border-white/[0.08] py-5">
                <span className="font-mono text-xs text-mint">Safeguard {i + 1}</span>
                <h3 className="mt-1.5 font-medium text-ink-100">{l.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-400">{l.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="faq" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-6 pb-28">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,2fr)]">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Questions</h2>
          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {FAQ.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q}>
                  <button onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-6 py-4 text-left">
                    <span className="font-medium text-ink-100">{item.q}</span>
                    <ChevronDown size={18} className={`shrink-0 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && <p className="max-w-[68ch] pb-5 text-ink-300">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-white/[0.1] bg-ink-900/70 px-5 py-7 md:flex-row md:items-center md:px-8">
          <div>
            <h2 className="text-2xl font-semibold">Check your own PC</h2>
            <p className="mt-2 text-sm text-ink-400">Windows 10 or 11, 64-bit. Portable app, no installer and no account.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
              <Button>
                <Download size={16} /> Download for Windows
              </Button>
            </a>
            <Button variant="ghost" onClick={demo}>
              Try the Demo
            </Button>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 text-sm sm:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]">
          <div>
            <button onClick={toTop} className="flex items-center gap-2 rounded-lg">
              <Logo size={22} />
              <span className="font-semibold">Vigilo</span>
            </button>
            <p className="mt-3 max-w-[40ch] text-ink-400">Scans everything. Sends nothing. Made by Irtaza Zahid and released under the MIT License.</p>
          </div>
          <div>
            <h3 className="text-ink-200">Product</h3>
            <ul className="mt-3 space-y-2 text-ink-400">
              <li>
                <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink-100">Download</a>
              </li>
              <li>
                <button onClick={demo} className="hover:text-ink-100">Live demo</button>
              </li>
              <li>
                <a href="#checks" className="hover:text-ink-100">The nine checks</a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-ink-200">Source</h3>
            <ul className="mt-3 space-y-2 text-ink-400">
              <li>
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink-100">GitHub repository</a>
              </li>
              <li>
                <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noopener noreferrer" className="hover:text-ink-100">Report an issue</a>
              </li>
              <li>
                <a href={`${GITHUB_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer" className="hover:text-ink-100">MIT License</a>
              </li>
              <li>
                <a href="./privacy.html" className="hover:text-ink-100">Privacy Policy</a>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      <BackToTop threshold={700} />
      <DemoInfo open={demoInfo} onClose={() => setDemoInfo(false)} />
    </div>
  );
}
