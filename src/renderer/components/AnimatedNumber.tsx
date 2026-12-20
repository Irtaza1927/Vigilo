// a number that animates smoothly from its previous value to the new one.

import { useEffect, useRef, useState } from 'react';
import { animate } from 'motion/react';

/** renders a number that tweens whenever value changes. */
export function AnimatedNumber({ value, className = '' }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  // tween from the last shown value, so rapid changes never jump back to zero
  useEffect(() => {
    const controls = animate(from.current, value, {
      duration: 0.7,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        from.current = v;
        setShown(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{shown}</span>;
}
