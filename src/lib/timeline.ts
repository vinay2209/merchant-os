// Derives a Merchant 360 timeline from real data already on hand — no
// separate "events" table. Every entry is computed, not authored.

export type TimelineEvent = {
  date: string;
  label: string;
  description: string;
  kind: "onboarding" | "growth" | "decline" | "inactivity" | "campaign" | "reconciliation";
};

type TrendPoint = { month: string; volume: number };
type CampaignRow = { created_at: string; name: string; status: string };

export function buildMerchantTimeline(
  onboardedDate: string,
  trend: TrendPoint[],
  campaigns: CampaignRow[],
  lastTxnDate: string | null,
  isCurrentlyInactive: boolean
): TimelineEvent[] {
  const events: TimelineEvent[] = [
    { date: onboardedDate, label: "Onboarded", description: "Merchant joined the network.", kind: "onboarding" },
  ];

  for (let i = 1; i < trend.length; i++) {
    const prev = trend[i - 1];
    const cur = trend[i];
    if (prev.volume <= 0) continue;
    const change = (cur.volume - prev.volume) / prev.volume;
    if (change >= 0.5 && cur.volume > 1000) {
      events.push({
        date: cur.month,
        label: "Growth",
        description: `Volume up ${(change * 100).toFixed(0)}% vs. the prior month.`,
        kind: "growth",
      });
    } else if (change <= -0.4 && prev.volume > 1000) {
      events.push({
        date: cur.month,
        label: "Decline",
        description: `Volume down ${Math.abs(change * 100).toFixed(0)}% vs. the prior month.`,
        kind: "decline",
      });
    }
  }

  if (isCurrentlyInactive && lastTxnDate) {
    events.push({
      date: lastTxnDate,
      label: "Went inactive",
      description: "No transactions recorded since this date.",
      kind: "inactivity",
    });
  }

  for (const c of campaigns) {
    events.push({
      date: c.created_at.slice(0, 10),
      label: `Campaign: ${c.name}`,
      description: `Status: ${c.status}.`,
      kind: "campaign",
    });
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}
