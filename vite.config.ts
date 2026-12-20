// vite config for the react ui.
// the same ui is built twice: for the desktop app (dist/) and for the web viewer (dist-web/, --mode web).
// base './' keeps every asset path relative, which electron's file:// loading needs.

import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** relaxes connect-src only while the dev server runs, so hot reload works. production keeps connect-src 'none'. */
function devCsp(): Plugin {
  return {
    name: 'vigilo-dev-csp',
    apply: 'serve',
    transformIndexHtml: (html) => html.replace("connect-src 'none'", "connect-src 'self' ws: wss:"),
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), devCsp()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
  },
});
