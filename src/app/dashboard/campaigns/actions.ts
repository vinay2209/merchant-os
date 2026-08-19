"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMerchantsTotalAvgMonthlyCommission } from "@/lib/analytics";
import { requireOrgId } from "@/lib/org";

export async function updateCampaignStatus(id: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("campaigns").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/campaigns");
}

// Simulated campaign performance. Rates mirror a plausible SMS/WhatsApp
// reactivation funnel (~37% engagement, ~39% of those engaged convert),
// applied per-merchant (not as a population-level round()) so a
// single-merchant campaign — exactly what the Merchant Action Center
// produces — gets a real simulated outcome instead of always rounding down
// to zero. The first targeted merchant is always counted as engaged so a
// "send" never demos as a visible no-op; everything past that, including
// every reactivation roll, is a genuine per-merchant coin flip. The
// estimated value sums the *actual* historical monthly commission of only
// the merchants that reactivated in this simulation — not a scaled
// population average. This is demo/synthetic data; no real message is ever sent.
const ENGAGEMENT_RATE = 0.366;
const REACTIVATION_OF_ENGAGED_RATE = 0.393;

export async function simulateCampaignResults(id: string) {
  const supabase = await createClient();
  await requireOrgId(supabase); // throws if unauthenticated; RLS scopes the row below regardless

  const { data: campaign, error: fetchErr } = await supabase
    .from("campaigns")
    .select("target_merchant_ids")
    .eq("id", id)
    .single();
  if (fetchErr || !campaign) throw new Error(fetchErr?.message || "Campaign not found");

  const targetIds: string[] = campaign.target_merchant_ids || [];
  const sentCount = targetIds.length;

  const reactivatedIds: string[] = [];
  let engagedCount = 0;
  targetIds.forEach((merchantId, i) => {
    const engaged = i === 0 || Math.random() < ENGAGEMENT_RATE;
    if (!engaged) return;
    engagedCount += 1;
    if (Math.random() < REACTIVATION_OF_ENGAGED_RATE) reactivatedIds.push(merchantId);
  });

  const estimatedValue = Math.round(await getMerchantsTotalAvgMonthlyCommission(supabase, reactivatedIds));

  const { error } = await supabase
    .from("campaigns")
    .update({
      status: "converted",
      sent_count: sentCount,
      engaged_count: engagedCount,
      reactivated_count: reactivatedIds.length,
      estimated_value: estimatedValue,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/campaigns");
}
