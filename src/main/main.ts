// electron main process entry point for vigilo.
// creates one hardened, sandboxed window and wires up the security layer and ipc handlers.

import { app, BrowserWindow, Menu } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { registerIpc } from './ipc';
import { hardenWebContents, lockDownSession } from './security';

const INDEX_HTML = join(__dirname, '..', 'dist', 'index.html');
const PRELOAD = join(__dirname, 'preload.cjs');

// every renderer runs in the chromium sandbox
app.enableSandbox();

// only one copy of vigilo may run at a time
const isPrimaryInstance = app.requestSingleInstanceLock();
if (!isPrimaryInstance) app.quit();

/** creates the main application window with strict web preferences. */
function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1080,
    minHeight: 700,
    show: false,
    backgroundColor: '#07080c',
    title: 'Vigilo',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#07080c', symbolColor: '#c7cbd6', height: 40 },
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });
  win.once('ready-to-show', () => win.show());
  void win.loadFile(INDEX_HTML);
  return win;
}

app.on('second-instance', () => {
  const [win] = BrowserWindow.getAllWindows();
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  if (!isPrimaryInstance) return;
  Menu.setApplicationMenu(null);
  lockDownSession();
  hardenWebContents();
  registerIpc(pathToFileURL(INDEX_HTML).href);
  createWindow();
});

app.on('window-all-closed', () => app.quit());
