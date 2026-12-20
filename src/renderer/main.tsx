// renderer entry point: loads fonts and styles (bundled locally, never from a cdn) and mounts the app.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './styles.css';
import { App } from './App';

// feeds the cursor position to the card under it, which drives the hover spotlight in styles.css
document.addEventListener(
  'pointermove',
  (e) => {
    const card = (e.target as Element | null)?.closest?.('.glass') as HTMLElement | null;
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  },
  { passive: true },
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
