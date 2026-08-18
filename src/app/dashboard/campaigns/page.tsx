import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusSelect } from "@/components/StatusSelect";
import { updateCampaignStatus } from "./actions";

export default async function CampaignsPage() {
  const supabase = await createClient();
  const { data: campaigns } = await supabase.from("campaigns").select("*").order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Campaigns</h1>
          <p className="text-sm text-neutral-500">
            Drafted by the Merchant Growth Agent — ask it to &quot;create a reactivation campaign&quot; from Agent
            Chat after reviewing a merchant list.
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
            contact&quot;), then say &quot;create a reactivation campaign.&quot;
          </div>
        )}
        {(campaigns || []).map((c) => (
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
              <StatusSelect current={c.status} options={["draft", "active", "completed"]} onChange={updateCampaignStatus.bind(null, c.id)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
