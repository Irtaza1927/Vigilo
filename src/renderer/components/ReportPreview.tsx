// a live, scrollable preview of the professional report, rendered in a shadow root so its styles stay isolated.

import { useEffect, useRef } from 'react';
import { buildReportParts } from '../../shared/report/html';
import type { SealedReport } from '../../shared/types';

/** renders the report exactly as it will be exported. */
export function ReportPreview({ sealed, integrityOk }: { sealed: SealedReport; integrityOk: boolean }) {
  const host = useRef<HTMLDivElement>(null);

  // rebuild the preview whenever the report or its redaction changes
  useEffect(() => {
    if (!host.current) return;
    const root = host.current.shadowRoot ?? host.current.attachShadow({ mode: 'open' });
    const { css, body } = buildReportParts(sealed, { integrityOk });
    root.innerHTML = `<style>:host{display:block}${css}.vr{border-radius:4px}</style>${body}`;
  }, [sealed, integrityOk]);

  return (
    <div className="h-[560px] overflow-y-auto rounded-2xl border border-white/10 bg-[#eef2f6] p-4">
      <div ref={host} />
    </div>
  );
}
