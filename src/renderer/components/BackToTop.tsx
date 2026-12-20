// a small round button in the bottom right corner that scrolls back to the top.
// it only appears after the user has scrolled down, and works with the window or any scroll container.

import { useEffect, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp } from 'lucide-react';

/** shows the button once the given container (or the window) is scrolled past a threshold. */
export function BackToTop({ target, threshold = 500 }: { target?: RefObject<HTMLElement | null>; threshold?: number }) {
  const [visible, setVisible] = useState(false);

  // watch the scroll position of the container, or of the window when no container is given
  useEffect(() => {
    const el = target?.current ?? null;
    const read = () => (el ? el.scrollTop : window.scrollY);
    const onScroll = () => setVisible(read() > threshold);
    const source: HTMLElement | Window = el ?? window;
    source.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => source.removeEventListener('scroll', onScroll);
  }, [target, threshold]);

  /** scrolls smoothly to the top. */
  const toTop = () => (target?.current ?? window).scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          onClick={toTop}
          aria-label="Back to top"
          title="Back to top"
          className="no-drag fixed right-6 bottom-6 z-40 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-ink-800/90 text-ink-100 shadow-lg backdrop-blur transition hover:border-mint/50 hover:text-mint"
        >
          <ArrowUp size={18} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
