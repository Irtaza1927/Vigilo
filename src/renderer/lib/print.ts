// prints the professional report from inside the app, so the user can choose "save as pdf".
// the report is placed in a shadow root, which keeps its styles separate from the app's styles.
// all report text is escaped by the report builder, so injecting it here is safe.

import { buildReportParts } from '../../shared/report/html';
import type { SealedReport } from '../../shared/types';

/** opens the system print dialog with only the report visible. */
export function printReport(sealed: SealedReport, integrityOk = true): void {
  const { css, body } = buildReportParts(sealed, { integrityOk });
  let host = document.getElementById('vigilo-print');
  if (!host) {
    host = document.createElement('div');
    host.id = 'vigilo-print';
    document.body.appendChild(host);
  }
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${css}.vr{max-width:none;padding:0}</style>${body}`;

  // restore the normal view once the print dialog closes
  const done = (): void => {
    document.body.classList.remove('printing');
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  document.body.classList.add('printing');
  const title = document.title;
  document.title = `Vigilo-Report-${sealed.report.meta.finishedAt.slice(0, 10)}`;
  window.print();
  document.title = title;
}
