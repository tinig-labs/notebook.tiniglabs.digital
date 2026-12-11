"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui";
import { download, toCsv } from "@/lib/csv";

/** Downloads rows as a CSV the notebook's Library can import. Built in the browser. */
export function DownloadCsv({ filename, rows, label = "Download CSV" }: { filename: string; rows: string[][]; label?: string }) {
  return (
    <Button type="button" variant="secondary" onClick={() => download(filename, new Blob([toCsv(rows)], { type: "text/csv" }))}>
      <Download size={16} aria-hidden="true" /> {label}
    </Button>
  );
}
