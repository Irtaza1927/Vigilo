// a code block with a one-click copy button, used for fix and undo commands.

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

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

/** renders a labelled, copyable command. */
export function CodeBlock({ label, code, tone = 'mint' }: { label: string; code: string; tone?: 'mint' | 'muted' }) {
  const [copied, setCopied] = useState(false);

  /** copies the command and shows a short confirmation. */
  const onCopy = async () => {
    if (await copyText(code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-950/70">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2">
        <span className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${tone === 'mint' ? 'text-mint' : 'text-ink-300'}`}>{label}</span>
        <button onClick={onCopy} className="no-drag inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-300 transition hover:bg-white/5 hover:text-ink-100" aria-label={`Copy ${label}`}>
          {copied ? <Check size={13} className="text-ok" /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap break-all text-ink-100">{code}</pre>
    </div>
  );
}
