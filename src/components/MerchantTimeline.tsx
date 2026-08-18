import type { TimelineEvent } from "@/lib/timeline";
import { Flag, TrendingUp, TrendingDown, MoonStar, Megaphone, ReceiptText } from "lucide-react";

const ICONS: Record<TimelineEvent["kind"], typeof Flag> = {
  onboarding: Flag,
  growth: TrendingUp,
  decline: TrendingDown,
  inactivity: MoonStar,
  campaign: Megaphone,
  reconciliation: ReceiptText,
};

const COLORS: Record<TimelineEvent["kind"], string> = {
  onboarding: "text-neutral-500 bg-neutral-100 dark:bg-neutral-800",
  growth: "text-green-600 bg-green-100 dark:bg-green-950",
  decline: "text-red-600 bg-red-100 dark:bg-red-950",
  inactivity: "text-amber-600 bg-amber-100 dark:bg-amber-950",
  campaign: "text-blue-600 bg-blue-100 dark:bg-blue-950",
  reconciliation: "text-purple-600 bg-purple-100 dark:bg-purple-950",
};

export function MerchantTimeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return <p className="px-4 py-4 text-sm text-neutral-500">No timeline events yet.</p>;
  }

  return (
    <ol className="space-y-4 px-4 py-4">
      {events.map((e, i) => {
        const Icon = ICONS[e.kind];
        return (
          <li key={i} className="flex gap-3">
            <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${COLORS[e.kind]}`}>
              <Icon size={14} />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-medium">{e.label}</span>
                <span className="text-xs text-neutral-400">{e.date}</span>
              </div>
              <p className="text-xs text-neutral-500">{e.description}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
