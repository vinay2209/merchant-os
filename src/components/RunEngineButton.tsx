"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlayCircle } from "lucide-react";

// resultTemplate uses {key} placeholders filled from the JSON response,
// e.g. "Generated {settlements} settlements, {results} results." — a plain
// string (not a function) so this stays passable from a Server Component.
export function RunEngineButton({
  endpoint,
  label,
  resultTemplate,
}: {
  endpoint: string;
  label: string;
  resultTemplate: string;
}) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch(endpoint, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Run failed");
      const filled = resultTemplate.replace(/\{(\w+)\}/g, (_, key) => String(json[key] ?? "?"));
      setResult(filled);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <button
        onClick={run}
        disabled={running}
        className="flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
      >
        {running ? <Loader2 size={14} className="animate-spin" /> : <PlayCircle size={14} />}
        {label}
      </button>
      {result && <p className="mt-2 text-sm text-green-700 dark:text-green-400">{result}</p>}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
