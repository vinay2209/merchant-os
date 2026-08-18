import { createClient } from "@/lib/supabase/server";
import { updateOrgName } from "./actions";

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
        <p className="text-sm text-neutral-500">Workspace and platform notes</p>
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
        <h2 className="text-sm font-medium">About this prototype</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          MerchantOS is a portfolio prototype exploring an agentic intelligence layer for distributed retail &amp;
          fintech merchant networks — inspired by the merchant-network and payment infrastructure model of{" "}
          <span className="font-medium">Pay1</span>. It is not affiliated with, endorsed by, or built for Pay1;
          all data here comes from CSVs you import (including the bundled synthetic sample dataset), never a live
          Pay1 connection.
        </p>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          The four agents (Analyst, Merchant Growth, Risk, Business Development) are deterministic and rule-based —
          every answer is produced by a real SQL query against your imported data, not an external LLM call.
        </p>
      </section>
    </div>
  );
}
