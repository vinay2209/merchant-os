import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/Sidebar";
import { MobileNav } from "@/components/MobileNav";
import { logout } from "@/app/auth/actions";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, org_id, orgs(name)")
    .eq("id", user.id)
    .single();

  const orgName =
    (profile?.orgs as unknown as { name: string } | null)?.name || "My Network";

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="hidden w-56 shrink-0 border-r border-neutral-200 dark:border-neutral-800 sm:block">
        <div className="border-b border-neutral-200 px-4 py-4 dark:border-neutral-800">
          <Link href="/dashboard" className="text-lg font-semibold tracking-tight">
            MerchantOS
          </Link>
          <div className="mt-0.5 truncate text-xs text-neutral-500">{orgName}</div>
        </div>
        <Sidebar />
      </aside>

      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
          <span className="rounded-full bg-amber-200 px-2 py-0.5 font-medium dark:bg-amber-900">Demo Mode</span>
          This environment uses synthetic data and simulated payment events — no real merchant, transaction, or Pay1 data.
        </div>
        <header className="flex items-center justify-between border-b border-neutral-200 px-6 py-3 dark:border-neutral-800">
          <div className="flex items-center gap-2 sm:hidden">
            <MobileNav orgName={orgName} />
            <span className="text-lg font-semibold">MerchantOS</span>
          </div>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden text-sm text-neutral-500 sm:inline">
              {profile?.full_name || user.email}
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                Log out
              </button>
            </form>
          </div>
        </header>
        <main className="flex-1 bg-neutral-50 p-6 dark:bg-neutral-950">{children}</main>
      </div>
    </div>
  );
}
