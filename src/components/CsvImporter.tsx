"use client";

import { useState } from "react";
import Papa from "papaparse";
import { UploadCloud, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";

type Props = {
  label: string;
  endpoint: string;
  templateHref: string;
  columns: string[];
  chunkSize?: number;
  onDone?: (totalInserted: number) => void;
};

type Row = Record<string, string>;

export function CsvImporter({ label, endpoint, templateHref, columns, chunkSize = 500, onDone }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [inserted, setInserted] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  function handleFile(file: File) {
    setFileName(file.name);
    setInserted(null);
    setErrors([]);
    setParseError(null);
    Papa.parse<Row>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        if (result.errors.length > 0) {
          setParseError(result.errors[0].message);
        }
        setRows(result.data);
      },
      error: (err) => setParseError(err.message),
    });
  }

  async function upload() {
    if (rows.length === 0) return;
    setUploading(true);
    setInserted(0);
    setErrors([]);
    let total = 0;
    const allErrors: string[] = [];

    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: chunk }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        total += json.inserted || 0;
        if (json.errors?.length) allErrors.push(...json.errors);
      } else {
        allErrors.push(json.error || `Upload failed for rows ${i + 1}-${i + chunk.length}`);
      }
      setProgress(Math.min(100, Math.round(((i + chunk.length) / rows.length) * 100)));
      setInserted(total);
    }

    setErrors(allErrors);
    setUploading(false);
    onDone?.(total);
  }

  return (
    <div className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">{label}</h3>
        <a href={templateHref} download className="text-xs font-medium text-brand hover:underline">
          Download template
        </a>
      </div>
      <p className="mt-1 text-xs text-neutral-500">
        Expected columns: <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-900">{columns.join(", ")}</code>
      </p>

      <div className="mt-4">
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-neutral-300 px-4 py-6 text-sm text-neutral-500 hover:border-brand hover:text-brand dark:border-neutral-700">
          <UploadCloud size={18} />
          {fileName ? fileName : "Choose a CSV file"}
          <input
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </label>
      </div>

      {parseError && (
        <p className="mt-2 text-sm text-red-600">{parseError}</p>
      )}

      {rows.length > 0 && !uploading && inserted === null && (
        <div className="mt-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Parsed <strong>{rows.length}</strong> rows. Preview of first row:
          </p>
          <pre className="mt-2 overflow-x-auto rounded bg-neutral-100 p-2 text-xs dark:bg-neutral-900">
            {JSON.stringify(rows[0], null, 2)}
          </pre>
          <button
            onClick={upload}
            className="mt-3 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
          >
            Import {rows.length} rows
          </button>
        </div>
      )}

      {uploading && (
        <div className="mt-4 flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 size={16} className="animate-spin" />
          Importing… {progress}%
        </div>
      )}

      {inserted !== null && !uploading && (
        <div className="mt-4 flex items-start gap-2 text-sm">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-600" />
          <div>
            <p className="text-green-700 dark:text-green-400">
              Imported {inserted} of {rows.length} rows.
            </p>
            {errors.length > 0 && (
              <div className="mt-1 flex items-start gap-2 text-amber-600">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <p>
                  {errors.length} row(s) skipped: {errors.slice(0, 5).join("; ")}
                  {errors.length > 5 ? "…" : ""}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
