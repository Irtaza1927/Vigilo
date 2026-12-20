// one row of the findings ledger. collapsed, it reads like a line in an audit table.
// expanded, it shows what was found, the raw evidence and the remediation side by side.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronRight, Copy } from 'lucide-react';
import { attackUrl } from '../../shared/api';
import type { Finding } from '../../shared/types';
import { CATEGORY_ICON, CONFIDENCE, SEVERITY, STATUS } from '../lib/meta';

/** the left edge colour of a row, which encodes the status at a glance. */
const EDGE: Record<Finding['status'], string> = { fail: 'bg-bad', warn: 'bg-warn', pass: 'bg-ok/60', unknown: 'bg-unknown/60' };

/** copies text to the clipboard, with a fallback for restricted environments. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

/** the fix and undo commands as two tabs over one code panel. */
function Remediation({ finding }: { finding: Finding }) {
  const [tab, setTab] = useState<'fix' | 'undo'>('fix');
  const [copied, setCopied] = useState(false);
  const rem = finding.remediation;
  if (!rem) return null;
  const code = tab === 'fix' ? rem.fix : rem.rollback;

  /** copies the visible command. */
  const onCopy = async () => {
    if (await copyText(code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div>
      <div className="flex items-end justify-between border-b border-white/[0.08]">
        <div className="flex">
          {(['fix', 'undo'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`no-drag -mb-px border-b-2 px-3 py-2 text-sm transition ${tab === t ? 'border-mint text-ink-100' : 'border-transparent text-ink-400 hover:text-ink-200'}`}>
              {t === 'fix' ? 'Fix' : 'Undo'}
            </button>
          ))}
        </div>
        <button onClick={onCopy} className="no-drag mb-1.5 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-300 hover:bg-white/5 hover:text-ink-100">
          {copied ? <Check size={13} className="text-ok" /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="mt-2 overflow-x-auto rounded-md bg-ink-950 px-3 py-2.5 font-mono text-[12px] leading-relaxed whitespace-pre-wrap break-all text-ink-100">{code}</pre>
      <p className="mt-2 text-xs text-ink-400">{rem.needsAdmin ? 'Run in PowerShell as administrator. ' : ''}Vigilo never runs this for you.</p>
      <p className="mt-3 border-l-2 border-warn/60 pl-3 text-sm text-ink-300">
        <span className="text-ink-100">Side effects: </span>
        {rem.mayBreak}
      </p>
    </div>
  );
}

/** renders one finding as an expandable ledger row. */
export function FindingCard({ finding, focused, defaultOpen = false }: { finding: Finding; focused: boolean; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(focused || defaultOpen);
  const [view, setView] = useState<'plain' | 'technical'>('plain');
  const ref = useRef<HTMLDivElement>(null);
  const Icon = CATEGORY_ICON[finding.category];
  const actionable = finding.status === 'fail' || finding.status === 'warn';
  const status = STATUS[finding.status];

  // when the user arrives from another page, open and scroll to this row
  useEffect(() => {
    if (focused) {
      setOpen(true);
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focused]);

  return (
    <div ref={ref} className={`relative border-b border-white/[0.06] last:border-b-0 ${open ? 'bg-white/[0.025]' : ''}`}>
      <span className={`absolute inset-y-0 left-0 w-[3px] ${EDGE[finding.status]}`} aria-hidden="true" />
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="no-drag grid w-full grid-cols-[2rem_minmax(0,1fr)_4.5rem_1.25rem] md:grid-cols-[2.5rem_minmax(0,1fr)_7rem_6.5rem_9rem_1.5rem] items-center gap-3 py-3.5 pr-3 pl-4 text-left md:pr-4 md:pl-5 transition hover:bg-white/[0.03]">
        <span className="font-mono text-xs text-ink-400 tabular-nums">{finding.priority > 0 ? String(finding.priority).padStart(2, '0') : '--'}</span>
        <span className="flex min-w-0 items-center gap-3">
          <Icon size={16} className="hidden shrink-0 text-ink-400 sm:block" />
          <span className="min-w-0">
            <span className="block text-[14px] font-medium text-ink-100">{finding.title}</span>
            <span className="block truncate text-[13px] text-ink-400">{finding.summary}</span>
          </span>
        </span>
        <span className={`flex items-center gap-2 text-[13px] ${status.text}`}>
          <span className={`h-2 w-2 rounded-[2px] ${EDGE[finding.status]}`} />
          {status.label}
        </span>
        <span className={`hidden text-[13px] md:block ${actionable ? SEVERITY[finding.severity].text : 'text-ink-400'}`}>{actionable ? SEVERITY[finding.severity].label : 'n/a'}</span>
        <span className="hidden truncate font-mono text-[12px] text-[#fca5a5] md:block">{actionable && finding.kevCves.length > 0 ? finding.kevCves.join(', ') : ''}</span>
        <ChevronRight size={16} className={`text-ink-400 transition-transform ${open ? 'rotate-90' : ''}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
            <div className="grid gap-8 px-4 pt-1 pb-7 md:pr-6 md:pl-[4.25rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
              <div className="space-y-5">
                <div>
                  <div className="flex gap-4 text-sm">
                    {(['plain', 'technical'] as const).map((v) => (
                      <button key={v} onClick={() => setView(v)} className={`no-drag pb-1 transition ${view === v ? 'border-b border-ink-100 text-ink-100' : 'text-ink-400 hover:text-ink-200'}`}>
                        {v === 'plain' ? 'In plain words' : 'Technical detail'}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 max-w-[68ch] text-[14px] leading-relaxed text-ink-200">{view === 'plain' ? finding.plain : finding.technical}</p>
                </div>

                <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-1.5 text-[13px]">
                  <dt className="text-ink-400">Check ID</dt>
                  <dd className="font-mono text-ink-200">{finding.checkId}</dd>
                  <dt className="text-ink-400">Confidence</dt>
                  <dd className="text-ink-200">{CONFIDENCE[finding.confidence]}</dd>
                  <dt className="text-ink-400">ATT&amp;CK</dt>
                  <dd className="space-y-0.5">
                    {finding.techniques.map((t) => (
                      <a
                        key={t.id}
                        href={attackUrl(t.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (window.vigilo) {
                            e.preventDefault();
                            void window.vigilo.openReference(attackUrl(t.id));
                          }
                        }}
                        className="block text-ink-200 hover:text-mint"
                      >
                        <span className="font-mono text-violet">{t.id}</span> {t.name}
                      </a>
                    ))}
                  </dd>
                  {finding.kevCves.length > 0 && (
                    <>
                      <dt className="text-ink-400">Exploited CVE</dt>
                      <dd className="text-ink-200">
                        <span className="font-mono text-[#fca5a5]">{finding.kevCves.join(', ')}</span>, listed in the CISA KEV catalog
                      </dd>
                    </>
                  )}
                  <dt className="text-ink-400">References</dt>
                  <dd className="text-ink-300">
                    {finding.references.map((r) => (
                      <span key={r} className="block">
                        {r}
                      </span>
                    ))}
                  </dd>
                </dl>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="mb-2 text-sm text-ink-300">Evidence collected</h4>
                  <table className="w-full table-fixed text-left text-[12.5px]">
                    <tbody>
                      {finding.evidence.map((e, i) => (
                        <tr key={i} className="border-t border-white/[0.06] align-top first:border-t-0">
                          <td className="w-[40%] py-1.5 pr-3 text-ink-400 [overflow-wrap:anywhere]">
                            <span className="block text-ink-200">{e.key}</span>
                            <span className="block text-[11.5px]">{e.source}</span>
                          </td>
                          <td className="py-1.5 font-mono text-[12px] break-all text-ink-100">{e.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {actionable && <Remediation finding={finding} />}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
