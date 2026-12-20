// preload script: runs in an isolated context and exposes a tiny, typed api to the ui.
// the ui never gets ipcrenderer itself, only these fixed functions.

import { contextBridge, ipcRenderer } from 'electron';
import { CHANNELS, type VigiloApi } from '../shared/api';

/** listens for scan progress events from the main process. returns an unsubscribe function. */
function onProgress(callback: (progress: { done: number; total: number }) => void): () => void {
  const listener = (_event: unknown, progress: { done: number; total: number }): void => callback(progress);
  ipcRenderer.on('vigilo:progress', listener);
  return () => ipcRenderer.removeListener('vigilo:progress', listener);
}

const api: VigiloApi = {
  platform: process.platform,
  runScan: () => ipcRenderer.invoke(CHANNELS.scan),
  latest: () => ipcRenderer.invoke(CHANNELS.latest),
  getScan: (scanId) => ipcRenderer.invoke(CHANNELS.getScan, scanId),
  history: () => ipcRenderer.invoke(CHANNELS.history),
  exportReport: (scanId, options) => ipcRenderer.invoke(CHANNELS.exportReport, scanId, options),
  privacy: () => ipcRenderer.invoke(CHANNELS.privacy),
  clearHistory: () => ipcRenderer.invoke(CHANNELS.clearHistory),
  openReference: (url) => ipcRenderer.invoke(CHANNELS.openReference, url),
  relaunchAsAdmin: () => ipcRenderer.invoke(CHANNELS.relaunchAsAdmin),
  onProgress,
};

contextBridge.exposeInMainWorld('vigilo', api);
