// a "decrypting" text effect: random glyphs resolve into the real text from left to right.
// it plays once when it scrolls into view and again on hover. screen readers always get the real text.

import { useCallback, useEffect, useRef, useState } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*<>/=+';
const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** renders text that decrypts itself on view and on hover. */
export function ScrambleText({ text, className = '', duration = 900, delay = 0 }: { text: string; className?: string; duration?: number; delay?: number }) {
  const [shown, setShown] = useState(text);
  const ref = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);

  /** runs one decrypt animation. */
  const play = useCallback(() => {
    if (reducedMotion) return;
    cancelAnimationFrame(frame.current);
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      const fixed = Math.floor(p * text.length);
      let out = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        out += i < fixed || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      setShown(out);
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [text, duration, delay]);

  // play the first time the text becomes visible
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        play();
        io.disconnect();
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [play]);

  return (
    <span ref={ref} className={className} onMouseEnter={play} aria-label={text}>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}
