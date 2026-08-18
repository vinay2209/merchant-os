"use client";

import { useState } from "react";
import type { PocPlan } from "@/lib/pocPlan";
import { FileText, ChevronDown, ChevronUp } from "lucide-react";

export function PocPlanReveal({ plan }: { plan: PocPlan }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <FileText size={15} className="text-brand" />
          Generate POC Plan
        </span>
        {open ? <ChevronUp size={16} className="text-neutral-400" /> : <ChevronDown size={16} className="text-neutral-400" />}
      </button>

      {open && (
        <div className="space-y-4 border-t border-neutral-100 px-4 py-4 text-sm dark:border-neutral-900">
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">Objective</h3>
            <p className="mt-1 text-neutral-700 dark:text-neutral-300">{plan.objective}</p>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">User</h3>
            <p className="mt-1 text-neutral-700 dark:text-neutral-300">{plan.user}</p>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">MVP features</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-neutral-700 dark:text-neutral-300">
              {plan.mvpFeatures.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">Architecture</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-neutral-700 dark:text-neutral-300">
              {plan.architecture.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">APIs required</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-neutral-700 dark:text-neutral-300">
              {plan.apisRequired.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">Database requirements</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-neutral-700 dark:text-neutral-300">
              {plan.databaseRequirements.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">AI requirements</h3>
            <p className="mt-1 text-neutral-700 dark:text-neutral-300">{plan.aiRequirements}</p>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">Security considerations</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-neutral-700 dark:text-neutral-300">
              {plan.securityConsiderations.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">Development phases</h3>
            <ol className="mt-1 space-y-1.5 text-neutral-700 dark:text-neutral-300">
              {plan.developmentPhases.map((p) => (
                <li key={p.phase}>
                  <span className="font-medium">{p.phase}:</span> {p.description}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="text-xs font-medium uppercase text-neutral-500">Success metrics</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-neutral-700 dark:text-neutral-300">
              {plan.successMetrics.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
