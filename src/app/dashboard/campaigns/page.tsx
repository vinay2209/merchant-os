import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusSelect } from "@/components/StatusSelect";
import { updateCampaignStatus, simulateCampaignResults } from "./actions";
import { fmtMoney } from "@/lib/analytics";
import { TrendingUp } from "lucide-react";

export default async function CampaignsPage() {
  const supabase = await createClient();
  const { data: campaigns } = await supabase.from("campaigns").select("*").order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Campaigns</h1>
          <p className="text-sm text-neutral-500">
            Drafted by the Merchant Growth Agent or the Merchant Action Center. All sends and results below are
            simulated — no real SMS/WhatsApp/email is ever sent.
          </p>
        </div>
        <Link href="/dashboard/agents" className="text-sm font-medium text-brand hover:underline">
          Open Agent Chat →
        </Link>
      </div>

      <div className="mt-4 space-y-3">
        {(campaigns || []).length === 0 && (
          <div className="rounded-lg border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-800">
            No campaigns yet. In Agent Chat, ask for a merchant list (e.g. &quot;show me the top 20 merchants to
            contact&quot;), then say &quot;create a reactivation campaign&quot; — or use the Merchant Action Center
            on any at-risk merchant&apos;s profile.
          </div>
        )}
        {(campaigns || []).map((c) => {
          const hasResults = c.sent_count !== null && c.sent_count !== undefined;
          const conversionPct = hasResults && c.sent_count > 0 ? ((c.reactivated_count ?? 0) / c.sent_count) * 100 : null;
          return (
            <div key={c.id} className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium capitalize dark:bg-neutral-800">{c.objective.replace(/_/g, " ")}</span>
                    <span className="text-xs uppercase text-neutral-500">{c.channel}</span>
                  </div>
                  <h3 className="mt-1.5 font-medium">{c.name}</h3>
                  <p className="mt-1 text-sm text-neutral-500">{c.message}</p>
                  <p className="mt-1.5 text-xs text-neutral-400">
                    {c.target_merchant_ids.length} merchant{c.target_merchant_ids.length === 1 ? "" : "s"} targeted
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!hasResults && (
                    <form action={simulateCampaignResults.bind(null, c.id)}>
                      <button
                        type="submit"
                        className="flex items-center gap-1.5 rounded-md border border-brand px-3 py-1.5 text-xs font-medium text-brand hover:bg-brand/10"
                      >
                        <TrendingUp size={13} />
                        Simulate results
                      </button>
                    </form>
                  )}
                  <StatusSelect
                    current={c.status}
                    options={["draft", "scheduled", "sent", "converted"]}
                    onChange={updateCampaignStatus.bind(null, c.id)}
                  />
                </div>
              </div>

              {hasResults && (
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-neutral-100 pt-3 dark:border-neutral-900 sm:grid-cols-5">
                  <div>
                    <div className="text-xs text-neutral-500">Targeted</div>
                    <div className="text-sm font-medium">{c.target_merchant_ids.length}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Sent</div>
                    <div className="text-sm font-medium">{c.sent_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Engaged</div>
                    <div className="text-sm font-medium">{c.engaged_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Reactivated</div>
                    <div className="text-sm font-medium">
                      {c.reactivated_count} <span className="text-neutral-400">({conversionPct?.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Est. incremental commission</div>
                    <div className="text-sm font-medium text-green-700 dark:text-green-400">{fmtMoney(c.estimated_value ?? 0)}/mo</div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
