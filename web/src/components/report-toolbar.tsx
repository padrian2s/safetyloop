"use client";

import { useState } from "react";
import { Check, Link2, Printer } from "lucide-react";
import { Button } from "./ui";

/**
 * "Download PDF" is the browser's own print-to-PDF. It needs no server-side
 * renderer, works offline, and produces a file the OS already knows how to
 * share. A queued server-side renderer is the Phase 2 upgrade (PRD RP-1).
 */
export function ReportToolbar({ inspectionId }: { inspectionId: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="no-print flex flex-wrap gap-2">
      <Button variant="primary" onClick={() => window.print()}>
        <Printer size={16} /> Descarcă PDF
      </Button>
      <Button
        onClick={async () => {
          const url = `${window.location.origin}/inspections/${inspectionId}`;
          if (navigator.share) {
            try {
              await navigator.share({ title: "Raport de inspecție", url });
              return;
            } catch {
              /* user dismissed — fall through to copy */
            }
          }
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check size={16} /> : <Link2 size={16} />}
        {copied ? "Link copiat" : "Distribuie"}
      </Button>
    </div>
  );
}
