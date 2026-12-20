// restarts vigilo with administrator rights, only when the user clicks "restart as administrator".
// it asks windows to start this same app again through the normal uac prompt, then closes this copy.
// security notes:
// - the only things passed are this app's own executable and arguments, never anything from the ui.
// - every value is quoted as a powershell literal, so spaces or quotes in paths cannot break out.
// - if the user cancels the uac prompt, nothing happens and the current window stays open.
// - the microsoft store build cannot start its own exe directly, so it asks windows to open
//   the installed store app by its app id instead, which is the same thing the start menu does.

import { app } from 'electron';
import { execFile } from 'node:child_process';
import { join } from 'node:path';

const POWERSHELL = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

/** quotes a value as a single quoted powershell literal. */
function psLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

/** the app id set in the store package config (appx.applicationId in package.json). */
const STORE_APP_ID = 'Vigilo';

/**
 * finds the store app's user model id from the install path, for example
 * ...\WindowsApps\12345Name.Vigilo_1.0.0.0_x64__abc123\app\Vigilo.exe gives 12345Name.Vigilo_abc123!Vigilo.
 * returns null when the path does not look like a store install, so nothing unexpected is ever started.
 */
function storeAppUserModelId(): string | null {
  const parts = process.execPath.split(/[\\/]/);
  const at = parts.findIndex((p) => p.toLowerCase() === 'windowsapps');
  const fullName = at >= 0 ? parts[at + 1] : undefined;
  if (!fullName || !/^[A-Za-z0-9.\-_]+$/.test(fullName)) return null;
  const fields = fullName.split('_');
  if (fields.length < 5 || !fields[0] || !fields[fields.length - 1]) return null;
  return `${fields[0]}_${fields[fields.length - 1]}!${STORE_APP_ID}`;
}

/** works out what to start again: the portable exe, the packaged app, or electron with this project. */
function relaunchTarget(): { file: string; args: string[] } {
  const portable = process.env.PORTABLE_EXECUTABLE_FILE;
  if (portable) return { file: portable, args: [] };
  if (app.isPackaged) return { file: process.execPath, args: [] };
  return { file: process.execPath, args: [app.getAppPath()] };
}

/** asks windows to start vigilo elevated. resolves true when it started, false when the user said no. */
export function relaunchAsAdmin(): Promise<boolean> {
  if (process.platform !== 'win32') return Promise.resolve(false);
  let script: string;
  if (process.windowsStore) {
    const aumid = storeAppUserModelId();
    if (!aumid) return Promise.resolve(false);
    script = `Start-Process -FilePath ${psLiteral(`shell:AppsFolder\\${aumid}`)} -Verb RunAs`;
  } else {
    const { file, args } = relaunchTarget();
    const argList = args.length ? ` -ArgumentList @(${args.map((a) => psLiteral(`"${a}"`)).join(', ')})` : '';
    script = `Start-Process -FilePath ${psLiteral(file)}${argList} -Verb RunAs`;
  }
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  // let go of the single instance lock first, otherwise the new elevated copy would close itself
  app.releaseSingleInstanceLock();
  return new Promise((resolve) => {
    execFile(POWERSHELL, ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], { windowsHide: true, timeout: 60_000 }, (err) => {
      if (err) {
        // the user cancelled the uac prompt, so keep running and take the lock back
        app.requestSingleInstanceLock();
        resolve(false);
        return;
      }
      resolve(true);
      // give the new elevated copy a moment, then close this one
      setTimeout(() => app.quit(), 400);
    });
  });
}
