// a lightweight svg line chart for score history. no chart library needed.

import type { HistoryItem } from '../../shared/types';

/** draws the score trend, oldest on the left. */
export function TrendChart({ items }: { items: HistoryItem[] }) {
  const points = items.slice(0, 20).reverse();
  if (points.length < 2) {
    return <div className="flex h-40 items-center justify-center text-sm text-ink-400">Run at least two scans to see your trend.</div>;
  }
  const w = 1100;
  const h = 160;
  const pad = 16;
  const x = (i: number) => pad + (i / (points.length - 1)) * (w - pad * 2);
  const y = (score: number) => h - pad - (score / 100) * (h - pad * 2);
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1)},${h - pad} L${x(0)},${h - pad} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full" role="img" aria-label="Security score over time">
      <defs>
        <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5eead4" stopOpacity="0.35" />
          <stop offset="1" stopColor="#5eead4" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[25, 50, 75].map((g) => (
        <line key={g} x1={pad} x2={w - pad} y1={y(g)} y2={y(g)} stroke="rgb(255 255 255 / 0.05)" />
      ))}
      <path d={area} fill="url(#trend-fill)" />
      <path d={line} fill="none" stroke="#5eead4" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <circle key={p.scanId} cx={x(i)} cy={y(p.score)} r="4" fill="#07080c" stroke="#5eead4" strokeWidth="2">
          <title>{`${p.score} (${p.grade})`}</title>
        </circle>
      ))}
    </svg>
  );
}
