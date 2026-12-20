// the overview dashboard: score orb, key numbers, priority fixes, the check map and attack path preview.

import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Info, Flame, Radar, Route, ScanLine, ShieldCheck, Sparkles, TrendingDown, TrendingUp, WifiOff } from 'lucide-react';
import { CHECKS } from '../../shared/checks';
import { DemoInfo } from '../components/DemoInfo';
import { ScrambleText } from '../components/ScrambleText';
import { SentinelOrb } from '../components/SentinelOrb';
import { Button, Card, Chip, CountUp, SeverityTag, StatusPill } from '../components/ui';
import { displayName, formatDateTime, greeting, timeAgo } from '../lib/format';
import { CATEGORY_ICON, gradeColor, STATUS } from '../lib/meta';
import { sampleBundle } from '../lib/sample';
import { useStore } from '../lib/store';

/** the first-run screen before any scan exists. */
function FirstRun() {
  const { runScan, scanning, loadBundle } = useStore();
  const isWindows = window.vigilo?.platform === 'win32';
  return (
    <div className="grid min-h-[calc(100vh-8rem)] items-center gap-10 lg:grid-cols-2">
      <div>
        <Chip tone="mint">
          <Sparkles size={12} /> Offline security scanner for Windows
        </Chip>
        <h1 className="mt-5 text-5xl leading-[1.05] font-semibold tracking-tight">
          Know exactly how safe
          <br />
          <span className="bg-gradient-to-r from-mint to-violet bg-clip-text text-transparent">your PC really is.</span>
        </h1>
        <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-300">
          Vigilo reads your security settings, shows proof for every finding, explains how attackers could chain weaknesses together and hands you a copy-paste fix with an undo. It never touches the internet.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={runScan} disabled={scanning || !isWindows}>
            <ScanLine size={16} /> Run First Scan
          </Button>
          <Button variant="ghost" onClick={async () => loadBundle(await sampleBundle())}>
            Preview With Sample Data
          </Button>
        </div>
        {!isWindows && <p className="mt-4 text-sm text-warn">Scanning works on Windows only. You can still explore the sample report.</p>}
        <div className="mt-10 grid max-w-lg grid-cols-3 gap-3 text-xs text-ink-300">
          {[
            [WifiOff, 'Zero network'],
            [ShieldCheck, 'Read-only'],
            [Radar, 'Proof for every result'],
          ].map(([Icon, label]) => {
            const I = Icon as typeof WifiOff;
            return (
              <div key={label as string} className="glass flex items-center gap-2 rounded-2xl px-3 py-3">
                <I size={15} className="text-mint" /> {label as string}
              </div>
            );
          })}
        </div>
      </div>
      <SentinelOrb className="h-[460px]" color="#5eead4" dots={CHECKS.map((c) => ({ color: '#6b7387', label: `${c.title}: Not scanned yet` }))} scanning={scanning} hint />
    </div>
  );
}

/** the main dashboard. */
export function Overview() {
  const { bundle, mode, runScan, scanning, goToFinding, setPage, booting, clearBundle } = useStore();
  const [demoInfo, setDemoInfo] = useState(false);
  if (booting) return null;
  if (!bundle) return <FirstRun />;

  const r = bundle.sealed.report;
  const { summary } = r;
  const color = gradeColor(summary.grade);
  const actionable = r.findings.filter((f) => f.status === 'fail' || f.status === 'warn');
  const kevCount = actionable.filter((f) => f.kevCves.length > 0).length;
  const top = actionable.slice(0, 4);
  const scoreChange = bundle.drift.find((d) => d.kind === 'score');
  const criticalCap = summary.score >= 70 && r.findings.some((f) => f.status === 'fail' && f.severity === 'critical');

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-400">{formatDateTime(r.meta.finishedAt)}</p>
          <h1 className="mt-1 text-[34px] font-semibold tracking-tight">
            {greeting()}, {displayName(r.meta.username)}
          </h1>
          <p className="mt-1 text-sm text-ink-300">
            {actionable.length === 0 ? 'Nothing needs your attention right now.' : `${actionable.length} thing${actionable.length === 1 ? '' : 's'} to fix, scanned ${timeAgo(r.meta.finishedAt)}.`}
            {r.meta.sample && <span className="ml-2 text-warn">Sample data</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {mode === 'desktop' && r.meta.sample && (
            <>
              <Button variant="ghost" onClick={() => setDemoInfo(true)}>
                <Info size={15} /> How This Demo Was Made
              </Button>
              <Button variant="ghost" onClick={clearBundle}>
                <ArrowLeft size={15} /> Exit Preview
              </Button>
            </>
          )}
          <Chip tone="mint">
            <WifiOff size={12} /> Zero network
          </Chip>
          {mode === 'desktop' && window.vigilo?.platform === 'win32' && !r.meta.sample && (
            <Button onClick={runScan} disabled={scanning}>
              <ScanLine size={16} /> Scan Again
            </Button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-12 gap-5">
        <Card className="relative col-span-12 overflow-hidden lg:col-span-5 lg:row-span-2" delay={0.02}>
          <div className="absolute inset-x-0 top-0 h-[300px]">
            <SentinelOrb className="h-full w-full" color={color} dots={r.findings.map((f) => ({ color: STATUS[f.status].hex, label: `${f.title}: ${STATUS[f.status].label}` }))} scanning={scanning} hint />
          </div>
          <div className="pointer-events-none relative flex h-full min-h-[440px] flex-col justify-end">
            <ScrambleText text="SECURITY SCORE" className="text-[11px] font-semibold tracking-[0.16em] text-ink-400" />
            <div className="mt-1 flex items-end gap-3">
              <CountUp value={summary.score} className="text-7xl leading-none font-semibold tracking-tight" />
              <span className="mb-2 text-ink-400">/ 100</span>
              <span className="mb-1.5 ml-auto rounded-2xl px-4 py-1.5 text-2xl font-bold" style={{ color, background: `${color}1a`, boxShadow: `0 0 40px -10px ${color}` }}>
                {summary.grade}
              </span>
            </div>
            {criticalCap && <p className="mt-2 text-xs text-ink-400">A critical failure caps the grade at D.</p>}
            {scoreChange && (
              <p className={`mt-2 flex items-center gap-1.5 text-sm ${scoreChange.direction === 'better' ? 'text-ok' : 'text-bad'}`}>
                {scoreChange.direction === 'better' ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
                {scoreChange.from} to {scoreChange.to} since your last scan
              </p>
            )}
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs text-ink-400">
                <span>Verified coverage</span>
                <span>{summary.coverage}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <motion.div className="h-full rounded-full bg-gradient-to-r from-mint to-violet" initial={{ width: 0 }} animate={{ width: `${summary.coverage}%` }} transition={{ duration: 1 }} />
              </div>
              {summary.counts.unknown > 0 && <p className="mt-2 text-xs text-ink-400">{summary.counts.unknown} check{summary.counts.unknown === 1 ? '' : 's'} could not be verified{r.meta.isAdmin ? '' : '. Run as administrator for full coverage'}.</p>}
            </div>
          </div>
        </Card>

        <div className="col-span-12 grid grid-cols-2 gap-5 lg:col-span-7 xl:grid-cols-4">
          {[
            { label: 'To Fix', value: actionable.length, hint: `${summary.counts.fail} fail, ${summary.counts.warn} warning`, tone: 'text-bad' },
            { label: 'Actively Exploited', value: kevCount, hint: 'Listed in CISA KEV', tone: 'text-[#fb923c]' },
            { label: 'Attack Paths', value: r.attackPaths.length, hint: 'Chained weaknesses', tone: 'text-violet' },
            { label: 'Passed', value: summary.counts.pass, hint: `of ${r.findings.length} checks`, tone: 'text-ok' },
          ].map((s, i) => (
            <Card key={s.label} delay={0.06 + i * 0.04} className="!p-4">
              <div className="text-xs text-ink-400">{s.label}</div>
              <CountUp value={s.value} className={`mt-2 block text-4xl font-semibold ${s.tone}`} />
              <div className="mt-1 text-[11px] text-ink-400">{s.hint}</div>
            </Card>
          ))}
        </div>

        <Card
          title="Fix These First"
          className="col-span-12 lg:col-span-7"
          delay={0.12}
          action={
            <button onClick={() => setPage('findings')} className="no-drag flex items-center gap-1 text-xs text-ink-400 hover:text-ink-100">
              All findings <ArrowRight size={13} />
            </button>
          }
        >
          {top.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl bg-ok/[0.07] p-4 text-sm text-ok">
              <ShieldCheck size={18} /> Every verified check passed. Nice work.
            </div>
          ) : (
            <ol className="space-y-2">
              {top.map((f) => {
                const Icon = CATEGORY_ICON[f.category];
                return (
                  <li key={f.checkId}>
                    <button onClick={() => goToFinding(f.checkId)} className="no-drag group flex w-full items-center gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.02] p-3 text-left transition hover:border-white/10 hover:bg-white/[0.05]">
                      <span className="w-5 font-mono text-xs text-ink-400">{f.priority}</span>
                      <span className={`grid h-9 w-9 place-items-center rounded-xl ${STATUS[f.status].bg} ${STATUS[f.status].text}`}>
                        <Icon size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                          {f.title}
                          {f.kevCves.length > 0 && <Flame size={13} className="text-bad" />}
                        </span>
                        <span className="block truncate text-xs text-ink-400">{f.summary}</span>
                      </span>
                      <SeverityTag severity={f.severity} />
                      <ArrowRight size={15} className="text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-ink-100" />
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        <Card title="Check Map" className="col-span-12 lg:col-span-7" delay={0.16}>
          <div className="grid grid-cols-3 gap-2">
            {r.findings
              .slice()
              .sort((a, b) => a.title.localeCompare(b.title))
              .map((f) => {
                const Icon = CATEGORY_ICON[f.category];
                return (
                  <button key={f.checkId} onClick={() => goToFinding(f.checkId)} className={`no-drag flex items-center gap-2.5 rounded-2xl p-3 text-left ring-1 transition hover:brightness-125 ${STATUS[f.status].bg} ${STATUS[f.status].ring}`}>
                    <Icon size={16} className={STATUS[f.status].text} />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink-100">{f.title}</span>
                      <span className={`text-[11px] ${STATUS[f.status].text}`}>{STATUS[f.status].label}</span>
                    </span>
                  </button>
                );
              })}
          </div>
        </Card>

        <Card
          title="Attack Paths"
          className="col-span-12 lg:col-span-5"
          delay={0.2}
          action={
            r.attackPaths.length > 0 && (
              <button onClick={() => setPage('paths')} className="no-drag flex items-center gap-1 text-xs text-ink-400 hover:text-ink-100">
                Explore <ArrowRight size={13} />
              </button>
            )
          }
        >
          {r.attackPaths.length === 0 ? (
            <p className="text-sm text-ink-300">None of your weak spots chain together into a known attack path.</p>
          ) : (
            <div className="space-y-2">
              {r.attackPaths.map((p) => (
                <button key={p.id} onClick={() => setPage('paths')} className="no-drag flex w-full items-start gap-3 rounded-2xl border border-bad/15 bg-bad/[0.05] p-3 text-left transition hover:bg-bad/[0.09]">
                  <Route size={16} className="mt-0.5 shrink-0 text-bad" />
                  <span>
                    <span className="block text-sm font-semibold">{p.title}</span>
                    <span className="block text-xs text-ink-400">{p.steps.length} steps · {p.impact}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>

        {bundle.drift.length > 0 && (
          <Card title="Since Your Last Scan" className="col-span-12" delay={0.24}>
            <div className="flex flex-wrap gap-2">
              {bundle.drift.map((d, i) => (
                <span key={i} className={`rounded-xl px-3 py-1.5 text-xs ring-1 ${d.direction === 'better' ? 'bg-ok/10 text-ok ring-ok/25' : d.direction === 'worse' ? 'bg-bad/10 text-bad ring-bad/25' : 'bg-white/[0.04] text-ink-200 ring-white/10'}`}>
                  {d.kind === 'status' || d.kind === 'score' ? `${d.title}: ${d.from} to ${d.to}` : d.title}
                </span>
              ))}
            </div>
          </Card>
        )}

        {summary.counts.unknown > 0 && (
          <div className="col-span-12 flex items-center gap-2 text-xs text-ink-400">
            <StatusPill status="unknown" /> means Vigilo could not verify a setting, so it does not guess.
          </div>
        )}
      </div>
      <DemoInfo open={demoInfo} onClose={() => setDemoInfo(false)} />
    </div>
  );
}
