import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { updateOrgName } from "./actions";
import { RunEngineButton } from "@/components/RunEngineButton";
import { TrendingDown, AlertTriangle, ReceiptText, Radar } from "lucide-react";

const SCENARIOS = [
  {
    icon: TrendingDown,
    label: "Merchant Growth",
    description: "Merchants with declining or inactive activity, ready for reactivation.",
    href: "/dashboard/merchants?status=inactive",
  },
  {
    icon: AlertTriangle,
    label: "Payment Failure",
    description: "Merchants with an elevated transaction failure rate.",
    href: "/dashboard/risk?alert_type=failure_spike",
  },
  {
    icon: ReceiptText,
    label: "Reconciliation",
    description: "Settlement mismatches against the synthetic provider ledger.",
    href: "/dashboard/reconciliation",
  },
  {
    icon: Radar,
    label: "Business Opportunity",
    description: "The scored Arutva Opportunity Radar.",
    href: "/dashboard/radar",
  },
];

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("org_id, orgs(name)")
    .eq("id", user!.id)
    .single();

  const orgName = (profile?.orgs as unknown as { name: string } | null)?.name || "";

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-neutral-500">Workspace, demo controls, and platform notes</p>
      </div>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="text-sm font-medium">Workspace name</h2>
        <p className="mt-1 text-xs text-neutral-500">Shown in the sidebar.</p>
        <form action={updateOrgName} className="mt-3 flex gap-2">
          <input
            name="name"
            defaultValue={orgName}
            className="flex-1 rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-brand dark:border-neutral-700"
          />
          <button type="submit" className="rounded-md bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-brand-dark">
            Save
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="text-sm font-medium">Reset Demo Data</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Clears everything in this workspace and reseeds a fresh synthetic merchant network, then re-runs the
          Opportunity and Risk engines — useful before repeating a demo. Takes a few seconds. Re-run reconciliation
          separately from the Reconciliation page if you need that scenario too.
        </p>
        <div className="mt-3">
          <RunEngineButton
            endpoint="/api/demo/reset"
            label="Reset demo data"
            resultTemplate="Reseeded {merchants} merchants and {transactions} transactions; generated {opportunities} opportunities and {riskAlerts} risk alerts."
          />
        </div>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="text-sm font-medium">Demo scenarios</h2>
        <p className="mt-1 text-xs text-neutral-500">One-click jumps into a specific view, for a reliable interview demo flow.</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SCENARIOS.map(({ icon: Icon, label, description, href }) => (
            <Link
              key={label}
              href={href}
              className="rounded-md border border-neutral-200 p-3 text-sm hover:border-brand dark:border-neutral-800"
            >
              <div className="flex items-center gap-2 font-medium">
                <Icon size={14} className="text-brand" />
                {label}
              </div>
              <p className="mt-1 text-xs text-neutral-500">{description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="text-sm font-medium">About this prototype</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          MerchantOS is a portfolio prototype exploring an agentic intelligence layer for distributed retail &amp;
          fintech merchant networks — inspired by the merchant-network and payment infrastructure model of{" "}
          <span className="font-medium">Pay1</span> and the AI positioning of Arutva Technologies. It is not
          affiliated with, endorsed by, or built for either company; all data here is synthetic — imported CSVs
          (including the bundled sample dataset) or generated by Reset Demo Data above, never a live connection to
          any real system.
        </p>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          The four agents (Analyst, Merchant Growth, Risk, Business Development) are deterministic and rule-based —
          every answer is produced by a real SQL query against your imported data, not an external LLM call.
        </p>
      </section>
    </div>
  );
}
