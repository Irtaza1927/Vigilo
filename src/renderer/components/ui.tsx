// small reusable ui building blocks: cards, pills, buttons, counters and the logo.

import { useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { animate, motion } from 'motion/react';
import type { CheckStatus, Severity } from '../../shared/types';
import { SEVERITY, STATUS } from '../lib/meta';

/** a glass surface card with an optional header row. */
export function Card({ title, action, className = '', children, delay = 0 }: { title?: ReactNode; action?: ReactNode; className?: string; children: ReactNode; delay?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`glass rounded-2xl p-5 ${className}`}
    >
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[13px] font-semibold tracking-wide text-ink-200">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </motion.section>
  );
}

/** a coloured pill showing a check status. */
export function StatusPill({ status }: { status: CheckStatus }) {
  const s = STATUS[status];
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${s.text} ${s.bg} ${s.ring}`}>
      <Icon size={13} strokeWidth={2.4} />
      {s.label}
    </span>
  );
}

/** a small label showing severity. */
export function SeverityTag({ severity }: { severity: Severity }) {
  return <span className={`text-xs font-semibold ${SEVERITY[severity].text}`}>{SEVERITY[severity].label}</span>;
}

/** a neutral chip. */
export function Chip({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'danger' | 'mint' }) {
  const tones = {
    neutral: 'border-white/10 text-ink-200',
    danger: 'border-bad/40 bg-bad/10 text-[#fca5a5]',
    mint: 'border-mint/30 bg-mint/10 text-mint',
  };
  return <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs ${tones[tone]}`}>{children}</span>;
}

/** primary and secondary buttons. */
export function Button({ variant = 'primary', className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  const styles = {
    primary: 'btn-shine bg-gradient-to-r from-mint to-[#7dd3fc] text-ink-950 shadow-[0_0_30px_-6px_rgb(94_234_212/0.6)] hover:shadow-[0_0_40px_-4px_rgb(94_234_212/0.8)] active:scale-[0.98]',
    ghost: 'border border-white/10 bg-white/[0.03] text-ink-100 hover:border-white/20 hover:bg-white/[0.07] active:scale-[0.98]',
    danger: 'border border-bad/30 bg-bad/10 text-[#fca5a5] hover:bg-bad/20',
  };
  return (
    <button
      className={`no-drag inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** animates a number from 0 up to its value. */
export function CountUp({ value, className = '' }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const controls = animate(0, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [value]);
  return <span className={className}>{shown}</span>;
}

/** the vigilo shield logo. */
export function Logo({ size = 28 }: { size?: number }) {
  // each logo needs its own gradient id; a shared id breaks when another copy is hidden
  const id = `vg-logo-${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5eead4" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <path d="M32 4 54 12v18c0 14-9.5 24.5-22 30C19.5 54.5 10 44 10 30V12z" fill="none" stroke={`url(#${id})`} strokeWidth="4.5" strokeLinejoin="round" />
      <circle cx="32" cy="30" r="8" fill={`url(#${id})`} />
    </svg>
  );
}

/** a simple github mark (lucide no longer ships brand icons). */
export function GithubIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}
