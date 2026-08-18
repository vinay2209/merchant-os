// Deterministic, explainable churn/risk scoring — no ML model, no external
// call. Every factor is a plain calculation over real transaction data, and
// every score comes with the factor breakdown that produced it. This is
// intentionally simple: "working product > unnecessary ML complexity" for a
// portfolio demo, per the project's own ground rules.

export type ChurnInputs = {
  daysSinceLastTxn: number;
  cur30dVolume: number;
  prev30dVolume: number;
  topServiceShare: number; // 0..1, share of lifetime volume from the single largest service
};

export type ChurnFactor = {
  label: string;
  value: number; // 0-100 contribution before weighting
  weight: number; // 0-1
  detail: string;
};

export type ChurnScoreResult = {
  score: number; // 0-100, higher = more risk
  factors: ChurnFactor[];
  label: "Low" | "Medium" | "High";
};

const WEIGHTS = { recency: 0.4, trend: 0.35, concentration: 0.25 };

export function computeChurnScore(inputs: ChurnInputs): ChurnScoreResult {
  const recencyFactor = Math.min(100, (inputs.daysSinceLastTxn / 60) * 100);

  const declinePct =
    inputs.prev30dVolume > 0 ? Math.max(0, ((inputs.prev30dVolume - inputs.cur30dVolume) / inputs.prev30dVolume) * 100) : 0;
  const trendFactor = Math.min(100, declinePct);

  const concentrationFactor = Math.min(100, inputs.topServiceShare * 100);

  const score = Math.round(
    recencyFactor * WEIGHTS.recency + trendFactor * WEIGHTS.trend + concentrationFactor * WEIGHTS.concentration
  );

  const factors: ChurnFactor[] = [
    {
      label: "Recency",
      value: Math.round(recencyFactor),
      weight: WEIGHTS.recency,
      detail:
        inputs.daysSinceLastTxn >= 9999
          ? "No transactions on record."
          : `${inputs.daysSinceLastTxn} day${inputs.daysSinceLastTxn === 1 ? "" : "s"} since the last transaction.`,
    },
    {
      label: "Volume trend",
      value: Math.round(trendFactor),
      weight: WEIGHTS.trend,
      detail:
        declinePct > 0
          ? `Volume down ${declinePct.toFixed(0)}% vs. the prior 30 days.`
          : "Volume flat or growing vs. the prior 30 days.",
    },
    {
      label: "Service concentration",
      value: Math.round(concentrationFactor),
      weight: WEIGHTS.concentration,
      detail: `${Math.round(inputs.topServiceShare * 100)}% of lifetime volume comes from a single service.`,
    },
  ];

  const label: ChurnScoreResult["label"] = score >= 60 ? "High" : score >= 30 ? "Medium" : "Low";

  return { score, factors, label };
}
