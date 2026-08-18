import type { SupabaseClient } from "@supabase/supabase-js";

// Resolves the org_id for the currently authenticated user from a
// session-bound Supabase client. Throws if there is no session or profile —
// callers should treat that as an auth failure (401).
export async function requireOrgId(supabase: SupabaseClient): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("UNAUTHENTICATED");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("org_id")
    .eq("id", user.id)
    .single();

  if (error || !profile) throw new Error("NO_ORG");

  return profile.org_id as string;
}
