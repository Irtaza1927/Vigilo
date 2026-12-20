// runtime security hardening for the electron app.
// the most important part is the network kill switch: every http, https, websocket or ftp request
// from any window is cancelled and counted. this turns "we do not send data" into something
// the user can verify live on the privacy screen.

import { app, session, type WebContents } from 'electron';

let blockedRequests = 0;
const blockedSamples: string[] = [];

/** returns live counters for the privacy screen. */
export function getBlockedStats(): { blockedRequests: number; blockedSamples: string[] } {
  return { blockedRequests, blockedSamples: blockedSamples.slice() };
}

/** blocks all network traffic and denies every browser permission for the default session. */
export function lockDownSession(): void {
  const ses = session.defaultSession;

  // cancel anything that is not a local file, and remember a few examples for transparency
  ses.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
    blockedRequests += 1;
    if (blockedSamples.length < 10) blockedSamples.push(details.url.slice(0, 120));
    callback({ cancel: true });
  });

  // deny every permission except writing to the clipboard, which the copy buttons need
  ses.setPermissionRequestHandler((_wc, permission, callback) => callback(permission === 'clipboard-sanitized-write'));
  ses.setPermissionCheckHandler((_wc, permission) => permission === 'clipboard-sanitized-write');
}

/** stops any window from navigating away, opening popups or embedding webviews. */
export function hardenWebContents(): void {
  app.on('web-contents-created', (_event, contents: WebContents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', (event, url) => {
      if (url !== contents.getURL()) event.preventDefault();
    });
    contents.on('will-attach-webview', (event) => event.preventDefault());
  });
}
