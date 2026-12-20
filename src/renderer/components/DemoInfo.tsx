// explains exactly where the demo report comes from, so the sample can never be mistaken for a real scan.

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cpu, FlaskConical, ShieldCheck, X } from 'lucide-react';
import { SAMPLE_RAW, buildSampleReport } from '../../shared/sample';

const SAMPLE_SUMMARY = buildSampleReport().summary;

const ISSUES = [
  'Public firewall profile switched off',
  'BitLocker not enabled on the system drive',
  'SMBv1 file sharing turned on (the WannaCry entry point)',
  'Defender on, but Tamper Protection off',
  'Local minimum password length set to 0',
  'A hidden, encoded PowerShell command added to startup',
];

/** a modal that describes how the sample report was produced. */
export function DemoInfo({ open, onClose }: { open: boolean; onClose: () => void }) {
  // close on escape for keyboard users
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-ink-950/75 p-6 backdrop-blur-sm" onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-title"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="glass max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-ink-900/95 p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-warn/15 text-warn">
                  <FlaskConical size={20} />
                </div>
                <div>
                  <h2 id="demo-title" className="text-xl font-semibold">How This Demo Was Made</h2>
                  <p className="text-sm text-ink-400">Sample data, real engine</p>
                </div>
              </div>
              <button onClick={onClose} className="no-drag rounded-full p-2 text-ink-400 hover:bg-white/5 hover:text-ink-100" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="mt-6 space-y-5 text-sm leading-relaxed text-ink-200">
              <p>
                This report describes a <strong>fictional Windows 11 Pro laptop</strong> called <span className="font-mono text-mint">DEMO-LAPTOP</span>, used by a fictional person named Alex. No real computer was scanned.
              </p>
              <div className="flex gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                <Cpu size={18} className="mt-0.5 shrink-0 text-violet" />
                <p>
                  <strong>How it works:</strong> on a real PC, Vigilo runs {Object.keys(SAMPLE_RAW).length} read-only PowerShell probes and feeds their raw output into its engine. For this demo, that raw output was written by hand to match a typical, poorly configured laptop. It then went through the <strong>exact same engine</strong> that real scans use: the same 9 checks, scoring, attack path rules, CISA KEV matching and SHA-256 seal.
                </p>
              </div>
              <div>
                <p className="mb-2 font-semibold text-ink-100">Problems built into this fictional laptop:</p>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {ISSUES.map((i) => (
                    <li key={i} className="flex gap-2 text-ink-300">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-3 rounded-2xl border border-ok/20 bg-ok/[0.06] p-4">
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-ok" />
                <p>Everything you see (the score of {SAMPLE_SUMMARY.score}, grade {SAMPLE_SUMMARY.grade}, the attack paths, the fixes) was calculated live in your browser from that data. To see results for your own PC, download Vigilo for Windows and run a scan.</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
