"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateOpportunityStatus(id: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("opportunities").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/opportunities");
  revalidatePath("/dashboard");
}
