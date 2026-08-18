const COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  inactive: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  churned: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
  open: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  actioned: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  dismissed: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
  investigating: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  resolved: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  draft: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
  scheduled: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  sent: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  converted: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  completed: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  low: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  high: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  matched: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  amount_mismatch: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  status_mismatch: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  missing_provider: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  missing_internal: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  pending: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  duplicate: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300",
  late_settlement: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  settled: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  success: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
        COLORS[status] || COLORS.draft
      }`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
