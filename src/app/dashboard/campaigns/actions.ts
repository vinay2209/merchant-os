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

// Simulated campaign performance — ratios mirror a plausible SMS/WhatsApp
// reactivation funnel (~37% engagement, ~39% of those engaged convert), and
// the estimated value is grounded in the *actual* historical monthly
// commission of the targeted merchants, not an arbitrary constant. This is
// demo/synthetic data, clearly labelled as such in the UI — no real message
// is ever sent.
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
  const engagedCount = Math.round(sentCount * ENGAGEMENT_RATE);
  const reactivatedCount = Math.round(engagedCount * REACTIVATION_OF_ENGAGED_RATE);
  const totalAvgMonthlyCommission = await getMerchantsTotalAvgMonthlyCommission(supabase, targetIds);
  const conversionRatio = sentCount > 0 ? reactivatedCount / sentCount : 0;
  const estimatedValue = Math.round(totalAvgMonthlyCommission * conversionRatio);

  const { error } = await supabase
    .from("campaigns")
    .update({
      status: "converted",
      sent_count: sentCount,
      engaged_count: engagedCount,
      reactivated_count: reactivatedCount,
      estimated_value: estimatedValue,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/campaigns");
}
