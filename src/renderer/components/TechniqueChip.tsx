// a mitre att&ck technique chip that opens the official technique page.
// in the desktop app the link opens in the user's own browser after a click; the app itself sends nothing.

import { ArrowUpRight } from 'lucide-react';
import { attackUrl } from '../../shared/api';
import type { Technique } from '../../shared/types';

/** renders a clickable technique reference. */
export function TechniqueChip({ technique }: { technique: Technique }) {
  const url = attackUrl(technique.id);
  const className = 'no-drag group inline-flex items-center gap-1.5 rounded-lg border border-violet/25 bg-violet/[0.07] px-2 py-1 text-xs text-ink-200 transition hover:border-violet/50 hover:text-ink-100';
  const content = (
    <>
      <span className="font-mono text-violet">{technique.id}</span>
      <span>{technique.name}</span>
      <ArrowUpRight size={12} className="opacity-50 transition group-hover:opacity-100" />
    </>
  );
  if (window.vigilo) {
    return (
      <button className={className} onClick={() => void window.vigilo?.openReference(url)} title="Open in your browser">
        {content}
      </button>
    );
  }
  return (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  );
}
