"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateRiskAlertStatus(id: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("risk_alerts").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/risk");
  revalidatePath("/dashboard");
}
