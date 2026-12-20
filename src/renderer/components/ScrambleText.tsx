// a "decrypting" text effect: random glyphs resolve into the real text from left to right.
// it plays once when it scrolls into view and again on hover. screen readers always get the real text.
// layout safety: the real text is always rendered (invisibly) to reserve its exact size, and the
// animated glyphs are drawn on top of it, clipped to that box. so the page can never shift or wrap.
// glyphs also match the case of the letter they replace, which keeps their width close to the original.

import { useCallback, useEffect, useRef, useState } from 'react';

const UPPER = 'ABCDEFGHKNOPRSTUVXYZ';
const LOWER = 'abcdeghknopqrsuvxyz';
const DIGITS = '0123456789';
const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** picks a random glyph of the same kind (upper, lower, digit) as the original character. */
function glyphFor(ch: string): string {
  const set = /[A-Z]/.test(ch) ? UPPER : /[a-z]/.test(ch) ? LOWER : /[0-9]/.test(ch) ? DIGITS : '';
  return set ? set[Math.floor(Math.random() * set.length)] : ch;
}

/** renders text that decrypts itself on view and on hover, without ever changing the layout. */
export function ScrambleText({ text, className = '', duration = 800, delay = 0 }: { text: string; className?: string; duration?: number; delay?: number }) {
  const [shown, setShown] = useState(text);
  const ref = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** runs one decrypt animation. */
  const play = useCallback(() => {
    if (reducedMotion) return;
    cancelAnimationFrame(frame.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const fixed = Math.floor(p * text.length);
        let out = '';
        for (let i = 0; i < text.length; i++) out += i < fixed ? text[i] : glyphFor(text[i]);
        setShown(out);
        if (p < 1) frame.current = requestAnimationFrame(tick);
        else setShown(text);
      };
      frame.current = requestAnimationFrame(tick);
    }, delay);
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
      clearTimeout(timer.current);
    };
  }, [play]);

  return (
    <span ref={ref} className={`relative inline-block ${className}`} onMouseEnter={play} aria-label={text}>
      {/* the real text reserves the exact space, so nothing around it can move */}
      <span aria-hidden="true" className="invisible">
        {text}
      </span>
      {/* the animated glyphs sit on top, clipped to the same box. they repeat the styling so gradient text still paints */}
      <span aria-hidden="true" className={`absolute inset-0 overflow-x-clip overflow-y-visible whitespace-nowrap ${className}`}>
        {shown}
      </span>
    </span>
  );
}
