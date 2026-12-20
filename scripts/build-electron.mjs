// bundles the electron main process and preload script into dist-electron using esbuild.
// both are emitted as commonjs because sandboxed preload scripts must be commonjs.

import { build } from 'esbuild';

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  external: ['electron'],
  sourcemap: false,
  minify: false,
  logLevel: 'info',
};

await build({ ...shared, entryPoints: ['src/main/main.ts'], outfile: 'dist-electron/main.cjs' });
await build({ ...shared, entryPoints: ['src/preload/preload.ts'], outfile: 'dist-electron/preload.cjs' });
