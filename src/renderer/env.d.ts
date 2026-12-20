// global type declarations for the renderer.

import type { VigiloApi } from '../shared/api';

declare global {
  interface Window {
    /** present only inside the desktop app, injected by the preload script. */
    vigilo?: VigiloApi;
  }
}

export {};
