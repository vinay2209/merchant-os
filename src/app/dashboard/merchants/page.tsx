import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";

export default async function MerchantsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;
  const supabase = await createClient();

  let query = supabase.from("merchants").select("*").order("name").limit(300);
  if (q) query = query.ilike("name", `%${q}%`);
  if (status) query = query.eq("status", status);

  const { data: merchants } = await query;

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Merchants</h1>
          <p className="text-sm text-neutral-500">{merchants?.length ?? 0} shown</p>
        </div>
      </div>

      <form className="mt-4 flex gap-2" action="/dashboard/merchants">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by name…"
          className="w-64 rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-brand dark:border-neutral-700"
        />
        <button type="submit" className="rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900">
          Search
        </button>
        <div className="ml-auto flex gap-1.5">
          {["active", "inactive", "churned"].map((s) => (
            <Link
              key={s}
              href={`/dashboard/merchants?status=${s}`}
              className={`rounded-full border px-3 py-1.5 text-xs capitalize ${
                status === s ? "border-brand bg-brand/10 text-brand" : "border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
              }`}
            >
              {s}
            </Link>
          ))}
          {status && (
            <Link href="/dashboard/merchants" className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs text-neutral-500 dark:border-neutral-700">
              Clear
            </Link>
          )}
        </div>
      </form>

      <div className="mt-4 overflow-x-auto rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-left text-xs uppercase text-neutral-500 dark:border-neutral-900">
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Category</th>
              <th className="px-4 py-2 font-medium">State / City</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 text-right font-medium">Risk score</th>
              <th className="px-4 py-2 font-medium">Onboarded</th>
            </tr>
          </thead>
          <tbody>
            {(merchants || []).map((m) => (
              <tr key={m.id} className="border-b border-neutral-50 last:border-0 dark:border-neutral-900">
                <td className="px-4 py-2">
                  <Link href={`/dashboard/merchants/${m.id}`} className="font-medium hover:underline">
                    {m.name}
                  </Link>
                  <div className="text-xs text-neutral-500">{m.external_id}</div>
                </td>
                <td className="px-4 py-2 text-neutral-500">{m.category}</td>
                <td className="px-4 py-2 text-neutral-500">
                  {m.state}{m.city ? `, ${m.city}` : ""}
                </td>
                <td className="px-4 py-2">
                  <StatusBadge status={m.status} />
                </td>
                <td className="px-4 py-2 text-right">{Number(m.risk_score).toFixed(0)}</td>
                <td className="px-4 py-2 text-neutral-500">{m.onboarded_date}</td>
              </tr>
            ))}
            {(merchants || []).length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                  No merchants match. <Link href="/dashboard/merchants" className="underline">Clear filters</Link> or{" "}
                  <Link href="/dashboard/import" className="underline">import data</Link>.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
