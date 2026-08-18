"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";

export async function createCampaignForMerchant(merchantId: string, merchantName: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const orgId = await requireOrgId(supabase);

  const { error } = await supabase.from("campaigns").insert({
    org_id: orgId,
    name: `Reactivation — ${merchantName} — ${new Date().toISOString().slice(0, 10)}`,
    objective: "reactivation",
    channel: "sms",
    message:
      "Hi {{merchant_name}}, we've missed you! Resume transactions this week and get priority support plus a limited-time commission boost on your next 10 transactions.",
    target_merchant_ids: [merchantId],
    status: "draft",
    created_by: user?.id ?? null,
  });
  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/merchants/${merchantId}`);
  revalidatePath("/dashboard/campaigns");
}
