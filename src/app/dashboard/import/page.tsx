"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CsvImporter } from "@/components/CsvImporter";
import { Loader2, Sparkles } from "lucide-react";

export default function ImportPage() {
  const router = useRouter();
  const [merchantsDone, setMerchantsDone] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);

  async function runScan() {
    setScanning(true);
    setScanResult(null);
    const res = await fetch("/api/engine/run", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setScanning(false);
    if (res.ok) {
      setScanResult(
        `Generated ${json.opportunities} opportunities and ${json.riskAlerts} risk alerts.`
      );
    } else {
      setScanResult(json.error || "Scan failed.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-xl font-semibold">Import merchant data</h1>
      <p className="mt-1 text-sm text-neutral-500">
        No live external data connector here — this is a portfolio prototype. Bring your own
        CSVs, or grab the bundled sample dataset below to see the platform live in under a
        minute.
      </p>

      <div className="mt-4 rounded-lg border border-brand/30 bg-brand/5 p-4 text-sm">
        <p className="font-medium">Don&apos;t have data handy?</p>
        <p className="mt-1 text-neutral-600 dark:text-neutral-400">
          Download the sample network —{" "}
          <a href="/sample-data/merchants_sample.csv" download className="font-medium text-brand hover:underline">
            merchants_sample.csv
          </a>{" "}
          and{" "}
          <a href="/sample-data/transactions_sample.csv" download className="font-medium text-brand hover:underline">
            transactions_sample.csv
          </a>{" "}
          — then import them below in order.
        </p>
      </div>

      <div className="mt-6 space-y-6">
        <div>
          <p className="mb-2 text-sm font-medium text-neutral-500">Step 1</p>
          <CsvImporter
            label="Merchants"
            endpoint="/api/import/merchants"
            templateHref="/sample-data/merchants_template.csv"
            columns={["external_id", "name", "category", "state", "city", "status", "onboarded_date"]}
            onDone={(n) => n > 0 && setMerchantsDone(true)}
          />
        </div>

        <div className={merchantsDone ? "" : "opacity-60"}>
          <p className="mb-2 text-sm font-medium text-neutral-500">Step 2</p>
          <CsvImporter
            label="Transactions"
            endpoint="/api/import/transactions"
            templateHref="/sample-data/transactions_template.csv"
            columns={["merchant_external_id", "service_code", "amount", "commission", "status", "txn_date"]}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-neutral-500">Step 3</p>
          <div className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
            <h3 className="flex items-center gap-2 font-medium">
              <Sparkles size={16} className="text-brand" />
              Run the Opportunity &amp; Risk Engine
            </h3>
            <p className="mt-1 text-sm text-neutral-500">
              Scans every merchant&apos;s transaction behaviour to generate cross-sell,
              reactivation, upsell, credit and partner opportunities, plus risk alerts.
              Re-run any time after importing more data.
            </p>
            <button
              onClick={runScan}
              disabled={scanning}
              className="mt-3 flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {scanning && <Loader2 size={14} className="animate-spin" />}
              Run scan
            </button>
            {scanResult && (
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{scanResult}</p>
            )}
            {scanResult && !scanning && (
              <button
                onClick={() => router.push("/dashboard")}
                className="ml-3 mt-2 text-sm font-medium text-brand hover:underline"
              >
                Go to dashboard →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
